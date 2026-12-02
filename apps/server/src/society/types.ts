export const CITY_TICK_PHASES = [
  'Production',
  'Consumption',
  'Salary',
  'Rent',
  'Loan',
  'CompanyExpense',
  'JobCreation',
  'JobSearch',
  'NpcDecision',
  'PropertyDemand',
  'CorporateResult',
  'StockMarket',
  'PublicFund',
  'WorldEvent',
  'News',
  'Ranking'
] as const;

export type CityTickPhase = (typeof CITY_TICK_PHASES)[number];
export type Money = number;
export type PersonStatus = 'EMPLOYED' | 'UNEMPLOYED' | 'SELF_EMPLOYED';
export type ProductCategory = 'FOOD' | 'TRANSPORT' | 'DIGITAL' | 'HOUSING_SERVICE';
export type PropertyOwnerType = 'GOVERNMENT' | 'COMPANY';

export interface SocietyPerson {
  id: string;
  name: string;
  districtId: string;
  professionId: string;
  skills: Record<string, number>;
  status: PersonStatus;
  employerId?: string;
  propertyId?: string;
  cash: Money;
  debt: Money;
  creditScore: number;
  reputation: number;
  jobSatisfaction: number;
  riskTolerance: number;
  energy: number;
  rentArrears: Money;
  desiredProductCategories: ProductCategory[];
  ownedProductTypeIds: string[];
}

export interface SocietyJobDefinition {
  id: string;
  industryId: string;
  baseSalary: Money;
  requiredSkillId: string;
  laborDemand: number;
  laborSupply: number;
  averageSalary: Money;
  jobOpenings: number;
}

export interface SocietyJobPosting {
  id: string;
  companyId: string;
  professionId: string;
  districtId: string;
  salary: Money;
  requiredSkill: number;
  createdTick: number;
  status: 'OPEN' | 'FILLED' | 'CLOSED';
  hiredPersonId?: string;
}

export interface SocietyCompany {
  id: string;
  name: string;
  districtId: string;
  industryId: string;
  productTypeId: string;
  employeeIds: string[];
  preferredProfessionId: string;
  cash: Money;
  debt: Money;
  wageOffer: Money;
  operatingCost: Money;
  productionCapacity: number;
  reputation: number;
  marketShare: number;
  valuation: Money;
  currentRevenue: Money;
  currentSalaryExpense: Money;
  currentOperatingExpense: Money;
  currentProfit: Money;
  previousProfit: Money;
  unitsProduced: number;
  unitsSold: number;
  pendingProductionCost: Money;
}

export interface SocietyProduct {
  id: string;
  name: string;
  companyId: string;
  category: ProductCategory;
  unitPrice: Money;
  unitCost: Money;
  quality: number;
  utility: number;
  inventory: number;
  durable: boolean;
}

export interface ConsumptionRecord {
  id: string;
  tick: number;
  personId: string;
  companyId: string;
  productId: string;
  quantity: number;
  amount: Money;
}

export interface SalaryRecord {
  id: string;
  tick: number;
  companyId: string;
  personId: string;
  amount: Money;
  paid: boolean;
}

export interface SocietyProperty {
  id: string;
  districtId: string;
  ownerType: PropertyOwnerType;
  ownerId: string;
  quality: number;
  capacity: number;
  tenantIds: string[];
  monthlyRent: Money;
  marketValue: Money;
  vacancyTicks: number;
}

export interface RentRecord {
  id: string;
  tick: number;
  propertyId: string;
  tenantId: string;
  amount: Money;
  paid: boolean;
}

export interface SocietyBank {
  id: string;
  name: string;
  reserves: Money;
  baseInterestRate: number;
}

export interface SocietyBankAccount {
  id: string;
  bankId: string;
  personId: string;
  depositBalance: Money;
}

export interface SocietyLoan {
  id: string;
  bankId: string;
  borrowerId: string;
  principalRemaining: Money;
  interestRate: number;
  scheduledPayment: Money;
  missedPayments: number;
  status: 'ACTIVE' | 'PAID' | 'DELINQUENT';
}

export interface SocietyStockListing {
  id: string;
  companyId: string;
  symbol: string;
  price: Money;
  previousPrice: Money;
  sharesOutstanding: number;
  sharesAvailable: number;
  history: Array<{ tick: number; price: Money }>;
}

export interface SocietyStockHolding {
  personId: string;
  listingId: string;
  quantity: number;
  averagePrice: Money;
}

export interface SocietyDistrict {
  id: string;
  name: string;
  employmentCapacity: number;
  population: number;
  vacancyRate: number;
  propertyDemandIndex: number;
  averageRent: Money;
  commercialActivity: number;
  prosperity: number;
}

export interface SocietyGovernment {
  id: string;
  socialFund: Money;
  taxRate: number;
  unemploymentBenefit: Money;
  publicHousingOwnerId: string;
  totalTaxCollected: Money;
  totalBenefitsPaid: Money;
}

export interface SocietyRankingEntry {
  personId: string;
  rank: number;
  lifeRankScore: number;
  wealthScore: number;
  careerScore: number;
  cityImpactScore: number;
  comebackScore: number;
}

export interface SocietyWorldEvent {
  id: string;
  type: 'EMPLOYMENT_SUPPORT' | 'HOUSING_PRESSURE' | 'INDUSTRY_GROWTH' | 'STABLE_DAY';
  headline: string;
  evidenceIds: string[];
  startedTick: number;
  remainingTicks: number;
}

export interface SocietyNewsItem {
  id: string;
  tick: number;
  headline: string;
  body: string;
  evidenceIds: string[];
}

export interface SocietyTransaction {
  id: string;
  tick: number;
  phase: CityTickPhase;
  fromAccountId: string;
  toAccountId: string;
  amount: Money;
  reason: string;
}

export interface SocietyTickMetrics {
  productionUnits: number;
  consumptionAmount: Money;
  salaryAmount: Money;
  rentAmount: Money;
  loanPaymentAmount: Money;
  companyExpenseAmount: Money;
  jobsCreated: number;
  jobsFilled: number;
  benefitsPaid: Money;
  unemploymentRate: number;
  averageRent: Money;
}

export interface SocietyState {
  seed: number;
  tick: number;
  persons: SocietyPerson[];
  jobs: SocietyJobDefinition[];
  jobPostings: SocietyJobPosting[];
  companies: SocietyCompany[];
  products: SocietyProduct[];
  consumption: ConsumptionRecord[];
  salaries: SalaryRecord[];
  properties: SocietyProperty[];
  rents: RentRecord[];
  banks: SocietyBank[];
  bankAccounts: SocietyBankAccount[];
  loans: SocietyLoan[];
  stockListings: SocietyStockListing[];
  stockHoldings: SocietyStockHolding[];
  districts: SocietyDistrict[];
  government: SocietyGovernment;
  rankings: SocietyRankingEntry[];
  transactions: SocietyTransaction[];
  events: SocietyWorldEvent[];
  news: SocietyNewsItem[];
  metrics: SocietyTickMetrics;
}

/**
 * AI output deliberately contains no amount, price, multiplier, stat or balance.
 * It can only name an intent and existing world entities. Rule execution computes
 * every numerical consequence after permission and economic validation.
 */
export type AiDecisionProposal =
  | {
      type: 'APPLY_TO_JOB';
      proposalId: string;
      personId: string;
      jobPostingId: string;
      reason: string;
    }
  | {
      type: 'RELOCATE';
      proposalId: string;
      personId: string;
      preferredDistrictId: string;
      reason: string;
    }
  | {
      type: 'INVEST';
      proposalId: string;
      personId: string;
      listingId: string;
      reason: string;
    };

export interface AiDecisionContext {
  tick: number;
  people: ReadonlyArray<{
    id: string;
    status: PersonStatus;
    professionId: string;
    districtId: string;
    goalHint: string;
  }>;
  openJobPostingIds: readonly string[];
  districtIds: readonly string[];
  stockListingIds: readonly string[];
}

export interface AiDecisionProvider {
  propose(context: AiDecisionContext): readonly AiDecisionProposal[];
}

export interface ValidatedDecision {
  proposalId: string;
  proposalType: AiDecisionProposal['type'] | 'INVALID';
  accepted: boolean;
  reason: string;
  serverComputedAmount?: Money;
}

export interface CityTickReport {
  tick: number;
  phaseOrder: readonly CityTickPhase[];
  decisions: ValidatedDecision[];
  metrics: SocietyTickMetrics;
}

export interface CityTickResult {
  state: SocietyState;
  report: CityTickReport;
}
