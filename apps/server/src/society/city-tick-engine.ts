import { createEmptyTickMetrics } from './seed.js';
import {
  CITY_TICK_PHASES,
  type AiDecisionContext,
  type AiDecisionProposal,
  type AiDecisionProvider,
  type CityTickPhase,
  type CityTickResult,
  type SocietyCompany,
  type SocietyDistrict,
  type SocietyJobDefinition,
  type SocietyPerson,
  type SocietyProperty,
  type SocietyState,
  type ValidatedDecision
} from './types.js';

const clone = <T>(value: T): T => structuredClone(value);
const clamp = (value: number, min: number, max: number): number => Math.max(min, Math.min(max, value));
const rounded = (value: number): number => Math.round(value);

export class SocietyRuleError extends Error {
  constructor(readonly code: string, message: string) {
    super(message);
    this.name = 'SocietyRuleError';
  }
}

export interface CityTickEngineOptions {
  aiDecisionProvider?: AiDecisionProvider;
  maxAiProposalsPerTick?: number;
}

/**
 * Deterministic, server-authoritative city simulation.
 *
 * AI may propose a high-importance intent, but every mutation happens inside
 * this class after entity permission and economy rules compute the numbers.
 */
export class CityTickEngine {
  private readonly aiDecisionProvider: AiDecisionProvider | undefined;
  private readonly maxAiProposalsPerTick: number;
  private state!: SocietyState;
  private decisions: ValidatedDecision[] = [];
  private sequence = 0;
  private explicitProposals: readonly AiDecisionProposal[] | undefined;

  constructor(options: CityTickEngineOptions = {}) {
    this.aiDecisionProvider = options.aiDecisionProvider;
    this.maxAiProposalsPerTick = clamp(options.maxAiProposalsPerTick ?? 12, 0, 50);
  }

  runTick(input: SocietyState, proposals?: readonly AiDecisionProposal[]): CityTickResult {
    this.validateState(input);
    this.state = clone(input);
    this.state.tick += 1;
    this.state.metrics = createEmptyTickMetrics();
    this.decisions = [];
    this.sequence = 0;
    this.explicitProposals = proposals;
    this.resetCompanyPeriodState();

    for (const phase of CITY_TICK_PHASES) this.executePhase(phase);

    this.recalculateLaborMarket();
    this.validateState(this.state);
    return {
      state: clone(this.state),
      report: {
        tick: this.state.tick,
        phaseOrder: [...CITY_TICK_PHASES],
        decisions: clone(this.decisions),
        metrics: clone(this.state.metrics)
      }
    };
  }

  private executePhase(phase: CityTickPhase): void {
    switch (phase) {
      case 'Production': this.production(); break;
      case 'Consumption': this.consumption(); break;
      case 'Salary': this.salary(); break;
      case 'Rent': this.rent(); break;
      case 'Loan': this.loan(); break;
      case 'CompanyExpense': this.companyExpense(); break;
      case 'JobCreation': this.jobCreation(); break;
      case 'JobSearch': this.jobSearch(); break;
      case 'NpcDecision': this.npcDecision(); break;
      case 'PropertyDemand': this.propertyDemand(); break;
      case 'CorporateResult': this.corporateResult(); break;
      case 'StockMarket': this.stockMarket(); break;
      case 'PublicFund': this.publicFund(); break;
      case 'WorldEvent': this.worldEvent(); break;
      case 'News': this.news(); break;
      case 'Ranking': this.ranking(); break;
    }
  }

  private production(): void {
    for (const company of this.sorted(this.state.companies)) {
      const product = this.state.products.find(({ id }) => id === company.productTypeId);
      if (!product || company.employeeIds.length === 0) continue;
      const skillTotal = company.employeeIds.reduce((total, personId) => {
        const person = this.state.persons.find(({ id }) => id === personId);
        if (!person) return total;
        return total + Math.max(...Object.values(person.skills), 0);
      }, 0);
      const units = clamp(Math.floor(skillTotal / 55), 1, company.productionCapacity);
      product.inventory += units;
      company.unitsProduced = units;
      company.pendingProductionCost = units * product.unitCost;
      this.state.metrics.productionUnits += units;
    }
  }

  private consumption(): void {
    for (const person of this.sorted(this.state.persons)) {
      for (const category of person.desiredProductCategories) {
        const choices = this.state.products
          .filter((product) => product.category === category && product.inventory > 0)
          .filter((product) => !product.durable || !person.ownedProductTypeIds.includes(product.id))
          .sort((left, right) => left.unitPrice - right.unitPrice || left.id.localeCompare(right.id));
        const product = choices[0];
        if (!product || person.cash < product.unitPrice + 300) continue;
        const company = this.requireCompany(product.companyId);
        person.cash -= product.unitPrice;
        company.cash += product.unitPrice;
        company.currentRevenue += product.unitPrice;
        company.unitsSold += 1;
        product.inventory -= 1;
        if (product.durable) person.ownedProductTypeIds.push(product.id);
        if (category === 'FOOD') person.energy = clamp(person.energy + rounded(product.utility * 0.08), 0, 100);
        this.state.consumption.push({
          id: this.nextId('consumption'),
          tick: this.state.tick,
          personId: person.id,
          companyId: company.id,
          productId: product.id,
          quantity: 1,
          amount: product.unitPrice
        });
        this.state.metrics.consumptionAmount += product.unitPrice;
        this.recordTransaction('Consumption', person.id, company.id, product.unitPrice, `${product.name} 구매`);
      }
    }
  }

  private salary(): void {
    for (const company of this.sorted(this.state.companies)) {
      for (const personId of [...company.employeeIds].sort()) {
        const person = this.state.persons.find(({ id }) => id === personId);
        if (!person) continue;
        const amount = company.wageOffer;
        const paid = company.cash >= amount;
        if (paid) {
          company.cash -= amount;
          company.currentSalaryExpense += amount;
          person.cash += amount;
          person.jobSatisfaction = clamp(person.jobSatisfaction + 1, 0, 100);
          this.state.metrics.salaryAmount += amount;
          this.recordTransaction('Salary', company.id, person.id, amount, `${company.name} 급여`);
        } else {
          company.debt += amount;
          person.jobSatisfaction = clamp(person.jobSatisfaction - 10, 0, 100);
        }
        this.state.salaries.push({
          id: this.nextId('salary'),
          tick: this.state.tick,
          companyId: company.id,
          personId,
          amount,
          paid
        });
      }
    }
  }

  private rent(): void {
    for (const property of this.sorted(this.state.properties)) {
      for (const tenantId of [...property.tenantIds].sort()) {
        const person = this.state.persons.find(({ id }) => id === tenantId);
        if (!person) continue;
        const amount = property.monthlyRent;
        const paid = person.cash >= amount + 100;
        if (paid) {
          person.cash -= amount;
          person.rentArrears = Math.max(0, person.rentArrears - amount);
          person.creditScore = clamp(person.creditScore + 1, 300, 850);
          this.creditPropertyOwner(property, amount);
          this.state.metrics.rentAmount += amount;
          this.recordTransaction('Rent', person.id, property.ownerId, amount, `${property.id} 임대료`);
        } else {
          person.rentArrears += amount;
          person.creditScore = clamp(person.creditScore - 12, 300, 850);
        }
        this.state.rents.push({
          id: this.nextId('rent'),
          tick: this.state.tick,
          propertyId: property.id,
          tenantId,
          amount,
          paid
        });
      }
    }
  }

  private loan(): void {
    for (const loan of this.sorted(this.state.loans)) {
      if (loan.status === 'PAID') continue;
      const person = this.requirePerson(loan.borrowerId);
      const bank = this.state.banks.find(({ id }) => id === loan.bankId);
      if (!bank) throw new SocietyRuleError('BANK_NOT_FOUND', `Missing bank ${loan.bankId}`);
      const interest = Math.max(1, rounded(loan.principalRemaining * loan.interestRate / 12));
      const amount = Math.min(loan.scheduledPayment, loan.principalRemaining + interest);
      if (person.cash >= amount + 100) {
        person.cash -= amount;
        bank.reserves += amount;
        loan.principalRemaining = Math.max(0, loan.principalRemaining - Math.max(0, amount - interest));
        loan.missedPayments = 0;
        loan.status = loan.principalRemaining === 0 ? 'PAID' : 'ACTIVE';
        person.creditScore = clamp(person.creditScore + 2, 300, 850);
        this.state.metrics.loanPaymentAmount += amount;
        this.recordTransaction('Loan', person.id, bank.id, amount, `${loan.id} 원리금 상환`);
      } else {
        loan.principalRemaining += interest;
        loan.missedPayments += 1;
        loan.status = 'DELINQUENT';
        person.creditScore = clamp(person.creditScore - 18, 300, 850);
      }
      person.debt = this.state.loans
        .filter(({ borrowerId, status }) => borrowerId === person.id && status !== 'PAID')
        .reduce((total, item) => total + item.principalRemaining, 0);
    }
  }

  private companyExpense(): void {
    for (const company of this.sorted(this.state.companies)) {
      const tax = rounded(company.currentRevenue * this.state.government.taxRate);
      const nonTaxExpense = company.pendingProductionCost + company.operatingCost;
      const amount = nonTaxExpense + tax;
      const paid = Math.min(company.cash, amount);
      const unpaid = amount - paid;
      const taxPaid = Math.min(tax, paid);
      const marketExpensePaid = paid - taxPaid;
      company.cash -= paid;
      company.debt += unpaid;
      company.currentOperatingExpense = amount;
      this.state.government.socialFund += taxPaid;
      this.state.government.totalTaxCollected += taxPaid;
      this.state.metrics.companyExpenseAmount += paid;
      if (marketExpensePaid > 0) {
        this.recordTransaction('CompanyExpense', company.id, 'market-resource-supply', marketExpensePaid, '생산 재료·운영 서비스 비용');
      }
      if (taxPaid > 0) this.recordTransaction('CompanyExpense', company.id, this.state.government.id, taxPaid, '기업 거래세');
    }
  }

  private jobCreation(): void {
    for (const company of this.sorted(this.state.companies)) {
      const demandTarget = Math.min(
        company.productionCapacity,
        Math.max(1, company.unitsSold + 2)
      );
      const alreadyOpen = this.state.jobPostings.some(
        (posting) => posting.companyId === company.id && posting.status === 'OPEN'
      );
      if (company.employeeIds.length >= demandTarget || alreadyOpen || company.currentRevenue <= 0) continue;
      const job = this.requireJob(company.preferredProfessionId);
      const salaryPressure = job.laborDemand > Math.max(1, job.laborSupply) ? 1.05 : 1;
      const salary = rounded(Math.max(company.wageOffer, job.baseSalary) * salaryPressure);
      company.wageOffer = salary;
      this.state.jobPostings.push({
        id: this.nextId('posting'),
        companyId: company.id,
        professionId: job.id,
        districtId: company.districtId,
        salary,
        requiredSkill: 55,
        createdTick: this.state.tick,
        status: 'OPEN'
      });
      job.laborDemand += 1;
      job.jobOpenings += 1;
      this.state.metrics.jobsCreated += 1;
    }
  }

  private jobSearch(): void {
    const candidates = this.sorted(this.state.persons.filter(({ status }) => status === 'UNEMPLOYED'));
    for (const person of candidates) {
      const matches = this.state.jobPostings
        .filter(({ status }) => status === 'OPEN')
        .map((posting) => ({ posting, job: this.requireJob(posting.professionId) }))
        .filter(({ posting, job }) => (person.skills[job.requiredSkillId] ?? 0) >= posting.requiredSkill)
        .sort((left, right) => right.posting.salary - left.posting.salary || left.posting.id.localeCompare(right.posting.id));
      const match = matches[0];
      if (match) this.hire(person, match.posting.id, 'JobSearch');
    }
  }

  private npcDecision(): void {
    for (const person of this.state.persons) {
      person.energy = clamp(person.energy - (person.status === 'EMPLOYED' ? 4 : 1), 0, 100);
      if (person.status === 'UNEMPLOYED') person.jobSatisfaction = clamp(person.jobSatisfaction - 1, 0, 100);
    }

    const context: AiDecisionContext = {
      tick: this.state.tick,
      people: this.state.persons.map((person) => ({
        id: person.id,
        status: person.status,
        professionId: person.professionId,
        districtId: person.districtId,
        goalHint: person.status === 'UNEMPLOYED' ? 'find_stable_work' : 'improve_life'
      })),
      openJobPostingIds: this.state.jobPostings.filter(({ status }) => status === 'OPEN').map(({ id }) => id),
      districtIds: this.state.districts.map(({ id }) => id),
      stockListingIds: this.state.stockListings.map(({ id }) => id)
    };
    const proposals = this.explicitProposals ?? this.aiDecisionProvider?.propose(clone(context)) ?? [];
    const limited = proposals.slice(0, this.maxAiProposalsPerTick);
    const seen = new Set<string>();
    for (const proposal of limited) {
      if (seen.has(proposal.proposalId)) {
        this.decisions.push({
          proposalId: proposal.proposalId,
          proposalType: proposal.type,
          accepted: false,
          reason: 'duplicate_proposal'
        });
        continue;
      }
      seen.add(proposal.proposalId);
      this.decisions.push(this.validateAndExecuteProposal(proposal));
    }
  }

  private propertyDemand(): void {
    for (const district of this.sorted(this.state.districts)) {
      const residents = this.state.persons.filter(({ districtId }) => districtId === district.id);
      const localEmployees = residents.filter(({ status }) => status === 'EMPLOYED').length;
      const properties = this.state.properties.filter(({ districtId }) => districtId === district.id);
      const totalCapacity = properties.reduce((total, property) => total + property.capacity, 0);
      const occupied = properties.reduce((total, property) => total + property.tenantIds.length, 0);
      district.population = residents.length;
      district.vacancyRate = totalCapacity === 0 ? 1 : Number(((totalCapacity - occupied) / totalCapacity).toFixed(4));
      district.propertyDemandIndex = clamp(
        rounded(35 + localEmployees * 7 + residents.length * 5 + district.commercialActivity * 0.2 - district.vacancyRate * 20),
        0,
        100
      );
      const rentChange = clamp((district.propertyDemandIndex - 50) / 1_000, -0.03, 0.03);
      for (const property of properties) {
        property.monthlyRent = Math.max(100, rounded(property.monthlyRent * (1 + rentChange)));
        property.marketValue = Math.max(10_000, rounded(property.marketValue * (1 + rentChange * 0.75)));
        property.vacancyTicks = property.tenantIds.length === 0 ? property.vacancyTicks + 1 : 0;
      }
      district.averageRent = properties.length === 0
        ? 0
        : rounded(properties.reduce((total, property) => total + property.monthlyRent, 0) / properties.length);
      district.prosperity = clamp(
        rounded(district.prosperity * 0.8 + district.propertyDemandIndex * 0.12 + district.commercialActivity * 0.08),
        0,
        100
      );
    }
    this.state.metrics.averageRent = this.averageRent();
  }

  private corporateResult(): void {
    const totalRevenue = this.state.companies.reduce((total, company) => total + company.currentRevenue, 0);
    for (const company of this.sorted(this.state.companies)) {
      const priorProfit = company.previousProfit;
      company.currentProfit = company.currentRevenue - company.currentSalaryExpense - company.currentOperatingExpense;
      company.marketShare = totalRevenue === 0 ? 0 : Number((company.currentRevenue / totalRevenue).toFixed(4));
      const product = this.state.products.find(({ id }) => id === company.productTypeId);
      const quality = product?.quality ?? 50;
      const growth = company.currentProfit - priorProfit;
      company.valuation = Math.max(
        1_000,
        rounded(company.valuation * 0.92 + Math.max(0, company.cash - company.debt) * 0.8 + quality * 120 + growth * 2)
      );
      company.reputation = clamp(
        company.reputation + (company.unitsSold > 0 ? 1 : -1) + (company.currentProfit >= 0 ? 1 : -1),
        0,
        100
      );
      company.previousProfit = company.currentProfit;
    }
  }

  private stockMarket(): void {
    for (const listing of this.sorted(this.state.stockListings)) {
      const company = this.requireCompany(listing.companyId);
      const fundamental = Math.max(
        10,
        company.valuation / listing.sharesOutstanding
          + company.reputation * 0.8
          + company.currentProfit / Math.max(1, listing.sharesOutstanding) * 6
          - company.debt / Math.max(1, listing.sharesOutstanding)
      );
      const desired = rounded(listing.price * 0.7 + fundamental * 0.3);
      const minimum = rounded(listing.price * 0.92);
      const maximum = rounded(listing.price * 1.08);
      listing.previousPrice = listing.price;
      listing.price = clamp(desired, Math.max(1, minimum), Math.max(1, maximum));
      listing.history.push({ tick: this.state.tick, price: listing.price });
    }
  }

  private publicFund(): void {
    const eligible = this.sorted(this.state.persons.filter(
      (person) => person.status === 'UNEMPLOYED' && person.cash < 1_000
    ));
    for (const person of eligible) {
      const amount = Math.min(this.state.government.unemploymentBenefit, this.state.government.socialFund);
      if (amount <= 0) break;
      this.state.government.socialFund -= amount;
      this.state.government.totalBenefitsPaid += amount;
      person.cash += amount;
      person.reputation = clamp(person.reputation + 1, 0, 100);
      this.state.metrics.benefitsPaid += amount;
      this.recordTransaction('PublicFund', this.state.government.id, person.id, amount, '재취업 생활 지원금');
    }
  }

  private worldEvent(): void {
    for (const event of this.state.events) event.remainingTicks = Math.max(0, event.remainingTicks - 1);
    const unemploymentRate = this.unemploymentRate();
    const averageVacancy = this.state.districts.length === 0
      ? 0
      : this.state.districts.reduce((sum, district) => sum + district.vacancyRate, 0) / this.state.districts.length;
    const bestCompany = [...this.state.companies].sort(
      (left, right) => right.currentRevenue - left.currentRevenue || left.id.localeCompare(right.id)
    )[0];
    const type = unemploymentRate >= 0.2
      ? 'EMPLOYMENT_SUPPORT'
      : averageVacancy <= 0.1
        ? 'HOUSING_PRESSURE'
        : (bestCompany?.currentRevenue ?? 0) >= 3_000
          ? 'INDUSTRY_GROWTH'
          : 'STABLE_DAY';
    const headline = type === 'EMPLOYMENT_SUPPORT'
      ? `실업률 ${rounded(unemploymentRate * 100)}%, 시청이 재취업 연계 확대`
      : type === 'HOUSING_PRESSURE'
        ? `평균 공실률 ${rounded(averageVacancy * 100)}%, 주거 공급 점검`
        : type === 'INDUSTRY_GROWTH'
          ? `${bestCompany?.name ?? '지역 기업'} 매출 증가로 채용 수요 확대`
          : '도시 경제가 안정적인 흐름을 유지';
    const evidenceIds = type === 'INDUSTRY_GROWTH' && bestCompany ? [bestCompany.id] : this.state.districts.map(({ id }) => id);
    this.state.events.unshift({
      id: this.nextId('event'),
      type,
      headline,
      evidenceIds,
      startedTick: this.state.tick,
      remainingTicks: 2
    });
  }

  private news(): void {
    const company = [...this.state.companies].sort(
      (left, right) => right.currentRevenue - left.currentRevenue || left.id.localeCompare(right.id)
    )[0];
    const event = this.state.events[0];
    if (!company || !event) return;
    const product = this.state.products.find(({ id }) => id === company.productTypeId);
    const evidenceIds = [company.id, ...(product ? [product.id] : []), event.id];
    this.state.news.unshift({
      id: this.nextId('news'),
      tick: this.state.tick,
      headline: event.headline,
      body: `${company.name}은 이번 도시일에 ${company.unitsSold}개를 판매해 ${company.currentRevenue.toLocaleString('ko-KR')} CC의 매출을 기록했습니다. `
        + `도시 평균 월세는 ${this.state.metrics.averageRent.toLocaleString('ko-KR')} CC이며 실업률은 ${rounded(this.unemploymentRate() * 100)}%입니다.`,
      evidenceIds
    });
  }

  private ranking(): void {
    const entries = this.state.persons.map((person) => {
      const property = person.propertyId ? this.state.properties.find(({ id }) => id === person.propertyId) : undefined;
      const holdingsValue = this.state.stockHoldings
        .filter(({ personId }) => personId === person.id)
        .reduce((total, holding) => {
          const listing = this.state.stockListings.find(({ id }) => id === holding.listingId);
          return total + holding.quantity * (listing?.price ?? 0);
        }, 0);
      const wealthScore = clamp(rounded((person.cash + holdingsValue - person.debt) / 20), 0, 1_500);
      const careerScore = clamp(
        rounded((person.status === 'EMPLOYED' ? 600 : 180) + person.jobSatisfaction * 7),
        0,
        1_500
      );
      const cityImpactScore = clamp(
        rounded(person.reputation * 10 + person.ownedProductTypeIds.length * 120),
        0,
        1_500
      );
      const comebackScore = clamp(
        rounded((person.rentArrears === 0 ? 120 : 0) + Math.max(0, person.creditScore - 550) * 2),
        0,
        1_500
      );
      const housingScore = property ? property.quality * 6 : 0;
      return {
        personId: person.id,
        rank: 0,
        lifeRankScore: clamp(wealthScore + careerScore + cityImpactScore + comebackScore + housingScore, 0, 10_000),
        wealthScore,
        careerScore,
        cityImpactScore,
        comebackScore
      };
    });
    entries.sort((left, right) => right.lifeRankScore - left.lifeRankScore || left.personId.localeCompare(right.personId));
    entries.forEach((entry, index) => { entry.rank = index + 1; });
    this.state.rankings = entries;
    this.state.metrics.unemploymentRate = this.unemploymentRate();
  }

  private validateAndExecuteProposal(proposal: AiDecisionProposal): ValidatedDecision {
    if (!this.hasOnlyAllowedProposalKeys(proposal)) {
      return this.rejected(proposal, 'proposal_contains_forbidden_fields');
    }
    const person = this.state.persons.find(({ id }) => id === proposal.personId);
    if (!person) return this.rejected(proposal, 'person_not_found');

    if (proposal.type === 'APPLY_TO_JOB') {
      const posting = this.state.jobPostings.find(({ id }) => id === proposal.jobPostingId);
      if (!posting || posting.status !== 'OPEN') return this.rejected(proposal, 'job_not_open');
      if (person.status !== 'UNEMPLOYED') return this.rejected(proposal, 'person_not_unemployed');
      const job = this.requireJob(posting.professionId);
      if ((person.skills[job.requiredSkillId] ?? 0) < posting.requiredSkill) {
        return this.rejected(proposal, 'skill_requirement_not_met');
      }
      this.hire(person, posting.id, 'NpcDecision');
      return { proposalId: proposal.proposalId, proposalType: proposal.type, accepted: true, reason: 'rules_approved' };
    }

    if (proposal.type === 'RELOCATE') {
      if (!this.state.districts.some(({ id }) => id === proposal.preferredDistrictId)) {
        return this.rejected(proposal, 'district_not_found');
      }
      const property = this.state.properties
        .filter(({ districtId }) => districtId === proposal.preferredDistrictId)
        .filter((candidate) => candidate.tenantIds.length < candidate.capacity)
        .filter((candidate) => candidate.monthlyRent <= Math.max(300, rounded(person.cash * 0.3)))
        .sort((left, right) => left.monthlyRent - right.monthlyRent || left.id.localeCompare(right.id))[0];
      if (!property) return this.rejected(proposal, 'no_affordable_vacancy');
      this.moveResident(person, property);
      return {
        proposalId: proposal.proposalId,
        proposalType: proposal.type,
        accepted: true,
        reason: 'rules_approved',
        serverComputedAmount: property.monthlyRent
      };
    }

    const listing = this.state.stockListings.find(({ id }) => id === proposal.listingId);
    if (!listing || listing.sharesAvailable < 1) return this.rejected(proposal, 'stock_unavailable');
    const serverQuantity = 1;
    const serverAmount = listing.price * serverQuantity;
    if (person.cash < serverAmount + 500 || person.riskTolerance < 0.2) {
      return this.rejected(proposal, 'economic_validation_failed');
    }
    const company = this.requireCompany(listing.companyId);
    person.cash -= serverAmount;
    company.cash += serverAmount;
    listing.sharesAvailable -= serverQuantity;
    const holding = this.state.stockHoldings.find(
      ({ personId, listingId }) => personId === person.id && listingId === listing.id
    );
    if (holding) {
      holding.averagePrice = rounded((holding.averagePrice * holding.quantity + serverAmount) / (holding.quantity + serverQuantity));
      holding.quantity += serverQuantity;
    } else {
      this.state.stockHoldings.push({
        personId: person.id,
        listingId: listing.id,
        quantity: serverQuantity,
        averagePrice: listing.price
      });
    }
    this.recordTransaction('NpcDecision', person.id, company.id, serverAmount, `${listing.symbol} 규칙 기반 1주 투자`);
    return {
      proposalId: proposal.proposalId,
      proposalType: proposal.type,
      accepted: true,
      reason: 'rules_approved',
      serverComputedAmount: serverAmount
    };
  }

  private hasOnlyAllowedProposalKeys(proposal: AiDecisionProposal): boolean {
    if (!proposal || typeof proposal !== 'object') return false;
    const common = ['type', 'proposalId', 'personId', 'reason'];
    const expected = proposal.type === 'APPLY_TO_JOB'
      ? [...common, 'jobPostingId']
      : proposal.type === 'RELOCATE'
        ? [...common, 'preferredDistrictId']
        : proposal.type === 'INVEST'
          ? [...common, 'listingId']
          : [];
    if (expected.length === 0) return false;
    const record = proposal as unknown as Record<string, unknown>;
    if (Object.keys(record).some((key) => !expected.includes(key))) return false;
    return expected.every((key) => typeof record[key] === 'string' && String(record[key]).trim().length > 0);
  }

  private rejected(proposal: AiDecisionProposal, reason: string): ValidatedDecision {
    return {
      proposalId: typeof proposal.proposalId === 'string' ? proposal.proposalId : 'invalid-proposal',
      proposalType: ['APPLY_TO_JOB', 'RELOCATE', 'INVEST'].includes(proposal.type) ? proposal.type : 'INVALID',
      accepted: false,
      reason
    };
  }

  private hire(person: SocietyPerson, postingId: string, phase: 'JobSearch' | 'NpcDecision'): void {
    const posting = this.state.jobPostings.find(({ id }) => id === postingId);
    if (!posting || posting.status !== 'OPEN') return;
    const company = this.requireCompany(posting.companyId);
    posting.status = 'FILLED';
    posting.hiredPersonId = person.id;
    person.status = 'EMPLOYED';
    person.employerId = company.id;
    person.professionId = posting.professionId;
    person.jobSatisfaction = clamp(person.jobSatisfaction + 18, 0, 100);
    if (!company.employeeIds.includes(person.id)) company.employeeIds.push(person.id);
    const job = this.requireJob(posting.professionId);
    job.jobOpenings = Math.max(0, job.jobOpenings - 1);
    this.state.metrics.jobsFilled += 1;
    if (phase === 'NpcDecision') person.reputation = clamp(person.reputation + 1, 0, 100);
  }

  private moveResident(person: SocietyPerson, property: SocietyProperty): void {
    if (person.propertyId) {
      const previous = this.state.properties.find(({ id }) => id === person.propertyId);
      if (previous) previous.tenantIds = previous.tenantIds.filter((id) => id !== person.id);
    }
    property.tenantIds.push(person.id);
    person.propertyId = property.id;
    person.districtId = property.districtId;
  }

  private recalculateLaborMarket(): void {
    for (const job of this.state.jobs) {
      job.laborSupply = this.state.persons.filter(({ professionId }) => professionId === job.id).length;
      job.jobOpenings = this.state.jobPostings.filter(
        ({ professionId, status }) => professionId === job.id && status === 'OPEN'
      ).length;
      const salaries = this.state.jobPostings
        .filter(({ professionId }) => professionId === job.id)
        .map(({ salary }) => salary);
      if (salaries.length > 0) job.averageSalary = rounded(salaries.reduce((sum, salary) => sum + salary, 0) / salaries.length);
    }
  }

  private resetCompanyPeriodState(): void {
    for (const company of this.state.companies) {
      company.currentRevenue = 0;
      company.currentSalaryExpense = 0;
      company.currentOperatingExpense = 0;
      company.currentProfit = 0;
      company.unitsProduced = 0;
      company.unitsSold = 0;
      company.pendingProductionCost = 0;
    }
  }

  private creditPropertyOwner(property: SocietyProperty, amount: number): void {
    if (property.ownerType === 'GOVERNMENT') {
      this.state.government.socialFund += amount;
      return;
    }
    this.requireCompany(property.ownerId).cash += amount;
  }

  private recordTransaction(
    phase: CityTickPhase,
    fromAccountId: string,
    toAccountId: string,
    amount: number,
    reason: string
  ): void {
    if (!Number.isInteger(amount) || amount <= 0) {
      throw new SocietyRuleError('INVALID_TRANSACTION_AMOUNT', `Invalid ${phase} amount: ${amount}`);
    }
    this.state.transactions.push({
      id: this.nextId('transaction'),
      tick: this.state.tick,
      phase,
      fromAccountId,
      toAccountId,
      amount,
      reason
    });
  }

  private nextId(prefix: string): string {
    this.sequence += 1;
    return `${prefix}-${this.state.seed}-${String(this.state.tick).padStart(4, '0')}-${String(this.sequence).padStart(4, '0')}`;
  }

  private unemploymentRate(): number {
    if (this.state.persons.length === 0) return 0;
    return Number((this.state.persons.filter(({ status }) => status === 'UNEMPLOYED').length / this.state.persons.length).toFixed(4));
  }

  private averageRent(): number {
    if (this.state.properties.length === 0) return 0;
    return rounded(this.state.properties.reduce((total, property) => total + property.monthlyRent, 0) / this.state.properties.length);
  }

  private requirePerson(id: string): SocietyPerson {
    const person = this.state.persons.find((candidate) => candidate.id === id);
    if (!person) throw new SocietyRuleError('PERSON_NOT_FOUND', `Missing person ${id}`);
    return person;
  }

  private requireCompany(id: string): SocietyCompany {
    const company = this.state.companies.find((candidate) => candidate.id === id);
    if (!company) throw new SocietyRuleError('COMPANY_NOT_FOUND', `Missing company ${id}`);
    return company;
  }

  private requireJob(id: string): SocietyJobDefinition {
    const job = this.state.jobs.find((candidate) => candidate.id === id);
    if (!job) throw new SocietyRuleError('JOB_NOT_FOUND', `Missing job ${id}`);
    return job;
  }

  private sorted<T extends { id: string }>(values: readonly T[]): T[] {
    return [...values].sort((left, right) => left.id.localeCompare(right.id));
  }

  private validateState(state: SocietyState): void {
    const nonNegative = [
      ...state.persons.flatMap((person) => [person.cash, person.debt, person.rentArrears]),
      ...state.companies.flatMap((company) => [company.cash, company.debt]),
      ...state.products.map((product) => product.inventory),
      ...state.banks.map((bank) => bank.reserves),
      ...state.loans.map((loan) => loan.principalRemaining),
      state.government.socialFund
    ];
    if (nonNegative.some((value) => !Number.isFinite(value) || value < 0)) {
      throw new SocietyRuleError('INVALID_NUMERIC_STATE', 'Economic state contains a negative or non-finite value.');
    }
    for (const company of state.companies) {
      for (const employeeId of company.employeeIds) {
        const person = state.persons.find(({ id }) => id === employeeId);
        if (!person || person.employerId !== company.id || person.status !== 'EMPLOYED') {
          throw new SocietyRuleError('EMPLOYMENT_RELATION_INVALID', `${employeeId} employment is not bidirectional.`);
        }
      }
    }
    for (const person of state.persons.filter(({ status }) => status === 'EMPLOYED')) {
      const employer = state.companies.find(({ id }) => id === person.employerId);
      if (!employer?.employeeIds.includes(person.id)) {
        throw new SocietyRuleError('EMPLOYMENT_RELATION_INVALID', `${person.id} employer is not bidirectional.`);
      }
    }
    for (const district of state.districts) this.validateDistrict(district);
  }

  private validateDistrict(district: SocietyDistrict): void {
    if (district.vacancyRate < 0 || district.vacancyRate > 1) {
      throw new SocietyRuleError('DISTRICT_VACANCY_INVALID', `${district.id} vacancy rate is outside 0..1.`);
    }
  }
}
