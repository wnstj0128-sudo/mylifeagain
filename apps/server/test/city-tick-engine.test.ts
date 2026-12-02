import { describe, expect, it } from 'vitest';
import {
  CITY_TICK_PHASES,
  CityTickEngine,
  createSeedSociety,
  type AiDecisionProposal
} from '../src/society/index.js';

describe('CityTickEngine', () => {
  it('runs the declared deterministic phase order and leaves the input immutable', () => {
    const seed = createSeedSociety(2026);
    const original = structuredClone(seed);
    const result = new CityTickEngine().runTick(seed);

    expect(result.report.phaseOrder).toEqual(CITY_TICK_PHASES);
    expect(result.state.tick).toBe(1);
    expect(seed).toEqual(original);
    expect(result.state).not.toBe(seed);
  });

  it('connects production, consumption, pay, housing, banking and public finance in one tick', () => {
    const before = createSeedSociety(2026);
    const result = new CityTickEngine().runTick(before);
    const { state, report } = result;

    const mobility = state.companies.find(({ id }) => id === 'company-mobility');
    const food = state.companies.find(({ id }) => id === 'company-kitchen');
    const deliveryEv = state.products.find(({ id }) => id === 'product-delivery-ev');
    const doyun = state.persons.find(({ id }) => id === 'person-doyun');
    const yuna = state.persons.find(({ id }) => id === 'person-yuna');
    const bank = state.banks.find(({ id }) => id === 'bank-city');
    const governmentBefore = before.government.socialFund;

    expect(report.metrics.productionUnits).toBeGreaterThan(0);
    expect(deliveryEv?.inventory).toBe(1);
    expect(doyun?.ownedProductTypeIds).toContain('product-delivery-ev');
    expect(mobility?.currentRevenue).toBe(4_200);
    expect(food?.currentRevenue).toBe(360);
    expect(report.metrics.salaryAmount).toBe(2_480);
    expect(report.metrics.rentAmount).toBe(3_100);
    expect(bank?.reserves).toBeGreaterThan(before.banks[0]?.reserves ?? 0);
    expect(yuna?.rentArrears).toBeGreaterThan(0);
    expect(yuna?.cash).toBe(620);
    expect(report.metrics.benefitsPaid).toBe(420);
    expect(state.government.socialFund).toBeGreaterThan(governmentBefore);

    expect(state.transactions.some(({ phase }) => phase === 'Consumption')).toBe(true);
    expect(state.transactions.some(({ phase }) => phase === 'Salary')).toBe(true);
    expect(state.transactions.some(({ phase }) => phase === 'Rent')).toBe(true);
    expect(state.transactions.some(({ phase }) => phase === 'Loan')).toBe(true);
    expect(state.transactions.some(({ phase }) => phase === 'CompanyExpense')).toBe(true);
    expect(state.transactions.some(({ phase }) => phase === 'PublicFund')).toBe(true);
  });

  it('turns product sales into a job posting and hires a matching unemployed citizen', () => {
    const { state, report } = new CityTickEngine().runTick(createSeedSociety());
    const jiho = state.persons.find(({ id }) => id === 'person-jiho');
    const mobility = state.companies.find(({ id }) => id === 'company-mobility');
    const posting = state.jobPostings.find(
      ({ companyId, professionId }) => companyId === 'company-mobility' && professionId === 'vehicle_software_developer'
    );
    const softwareLabor = state.jobs.find(({ id }) => id === 'vehicle_software_developer');

    expect(report.metrics.jobsCreated).toBeGreaterThanOrEqual(2);
    expect(report.metrics.jobsFilled).toBe(1);
    expect(posting?.status).toBe('FILLED');
    expect(posting?.hiredPersonId).toBe('person-jiho');
    expect(jiho?.status).toBe('EMPLOYED');
    expect(jiho?.employerId).toBe('company-mobility');
    expect(mobility?.employeeIds).toContain('person-jiho');
    expect(softwareLabor?.laborSupply).toBe(1);
  });

  it('derives property values, corporate result, stock price, news and ranking from evidence', () => {
    const before = createSeedSociety();
    const { state } = new CityTickEngine().runTick(before);
    const mobility = state.companies.find(({ id }) => id === 'company-mobility');
    const listing = state.stockListings.find(({ id }) => id === 'stock-rvm');
    const district = state.districts.find(({ id }) => id === 'district-industrial');

    expect(district?.propertyDemandIndex).not.toBe(before.districts[1]?.propertyDemandIndex);
    expect(state.metrics.averageRent).toBeGreaterThan(0);
    expect(mobility?.currentProfit).toBe(
      (mobility?.currentRevenue ?? 0) - (mobility?.currentSalaryExpense ?? 0) - (mobility?.currentOperatingExpense ?? 0)
    );
    expect(listing?.history.at(-1)).toEqual({ tick: 1, price: listing?.price });
    expect(listing?.price).not.toBe(before.stockListings[0]?.price);
    expect(state.events[0]?.evidenceIds.length).toBeGreaterThan(0);
    expect(state.news[0]?.body).toContain((mobility?.currentRevenue ?? 0).toLocaleString('ko-KR'));
    expect(state.news[0]?.evidenceIds).toContain('company-mobility');
    expect(state.rankings).toHaveLength(state.persons.length);
    expect(state.rankings.map(({ rank }) => rank)).toEqual([1, 2, 3, 4, 5, 6]);
  });

  it('accepts only intent-level AI proposals and computes investment amount on the server', () => {
    const acceptedProposal: AiDecisionProposal = {
      type: 'INVEST',
      proposalId: 'proposal-invest-1',
      personId: 'person-doyun',
      listingId: 'stock-rvm',
      reason: '성장 기업의 장기 성과에 참여하고 싶다'
    };
    const seed = createSeedSociety();
    const beforeCash = seed.persons.find(({ id }) => id === 'person-doyun')?.cash ?? 0;
    const result = new CityTickEngine().runTick(seed, [acceptedProposal]);
    const decision = result.report.decisions[0];
    const holding = result.state.stockHoldings.find(
      ({ personId, listingId }) => personId === 'person-doyun' && listingId === 'stock-rvm'
    );

    expect(decision).toMatchObject({
      proposalId: 'proposal-invest-1',
      accepted: true,
      serverComputedAmount: 120
    });
    expect(holding?.quantity).toBe(1);
    expect(result.state.transactions.some(
      ({ phase, amount }) => phase === 'NpcDecision' && amount === decision?.serverComputedAmount
    )).toBe(true);
    expect(result.state.persons.find(({ id }) => id === 'person-doyun')?.cash).toBeLessThan(beforeCash);
  });

  it('rejects a forged AI amount instead of applying it to money or stock', () => {
    const forged = {
      type: 'INVEST',
      proposalId: 'proposal-forged',
      personId: 'person-doyun',
      listingId: 'stock-rvm',
      reason: '규칙을 우회한다',
      amount: 999_999_999
    } as unknown as AiDecisionProposal;
    const baseline = new CityTickEngine().runTick(createSeedSociety());
    const attacked = new CityTickEngine().runTick(createSeedSociety(), [forged]);

    expect(attacked.report.decisions[0]).toMatchObject({
      accepted: false,
      reason: 'proposal_contains_forbidden_fields'
    });
    expect(attacked.state.persons.find(({ id }) => id === 'person-doyun')?.cash)
      .toBe(baseline.state.persons.find(({ id }) => id === 'person-doyun')?.cash);
    expect(attacked.state.stockHoldings).toEqual(baseline.state.stockHoldings);
  });

  it('replays the same seed and proposals identically across multiple city ticks', () => {
    const run = (): unknown => {
      const engine = new CityTickEngine();
      let state = createSeedSociety(777);
      for (let index = 0; index < 3; index += 1) state = engine.runTick(state).state;
      return state;
    };

    expect(run()).toEqual(run());
  });
});
