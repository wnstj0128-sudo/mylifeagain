import { createHash } from 'node:crypto';
import { PrismaClient, type Prisma } from '@prisma/client';
import { z } from 'zod';
import type { CityTickResult, SocietyRankingEntry, SocietyState } from './types.js';

const RULESET_VERSION = 'society-v1';
const LIFE_BOARD = 'LIFE';

const societyStateEnvelopeSchema = z.object({
  seed: z.number().int(),
  tick: z.number().int().nonnegative(),
  persons: z.array(z.object({ id: z.string(), cash: z.number(), professionId: z.string() }).passthrough()),
  jobs: z.array(z.object({ id: z.string() }).passthrough()),
  jobPostings: z.array(z.object({ id: z.string() }).passthrough()),
  companies: z.array(z.object({ id: z.string(), cash: z.number() }).passthrough()),
  products: z.array(z.object({ id: z.string(), companyId: z.string() }).passthrough()),
  consumption: z.array(z.object({ id: z.string() }).passthrough()),
  salaries: z.array(z.object({ id: z.string() }).passthrough()),
  properties: z.array(z.object({ id: z.string() }).passthrough()),
  rents: z.array(z.object({ id: z.string() }).passthrough()),
  banks: z.array(z.object({ id: z.string() }).passthrough()),
  bankAccounts: z.array(z.object({ id: z.string() }).passthrough()),
  loans: z.array(z.object({ id: z.string() }).passthrough()),
  stockListings: z.array(z.object({ id: z.string(), symbol: z.string(), price: z.number() }).passthrough()),
  stockHoldings: z.array(z.object({ personId: z.string(), listingId: z.string() }).passthrough()),
  districts: z.array(z.object({ id: z.string() }).passthrough()),
  government: z.object({ id: z.string(), socialFund: z.number() }).passthrough(),
  rankings: z.array(z.object({ personId: z.string(), rank: z.number().int() }).passthrough()),
  transactions: z.array(z.object({ id: z.string() }).passthrough()),
  events: z.array(z.object({ id: z.string() }).passthrough()),
  news: z.array(z.object({ id: z.string() }).passthrough()),
  metrics: z.object({ unemploymentRate: z.number(), averageRent: z.number() }).passthrough()
}).passthrough();

const sha256 = (value: string): string => createHash('sha256').update(value).digest('hex');
const sessionIdForSeed = (seed: number): string => `demo-seed-${seed}`;
const auditId = (seed: number, kind: string, tick: number, suffix = ''): string =>
  `society-${seed}-${kind}-${String(tick).padStart(6, '0')}${suffix}`;

const clampBasis = (value: number): number => Math.max(-10_000, Math.min(10_000, Math.round(value)));

const lifeTier = (score: number): string => {
  if (score >= 8_000) return 'LEGEND';
  if (score >= 6_000) return 'VISIONARY';
  if (score >= 4_000) return 'PIONEER';
  if (score >= 2_000) return 'BUILDER';
  return 'NEW LIFE';
};

export interface SocietyStateRepository {
  loadLatest(seed: number): Promise<SocietyState | undefined>;
  persistTick(result: CityTickResult): Promise<void>;
  close(): Promise<void>;
}

export class SocietySnapshotIntegrityError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SocietySnapshotIntegrityError';
  }
}

export interface SocietyPersistenceError {
  operation: 'restore' | 'persist' | 'close';
  error: unknown;
}

export type SocietyPersistenceStatus = 'ready' | 'degraded';

/**
 * Serializes database writes and turns persistence into a fail-open boundary.
 * A locked, missing, or incompatible database must never stop the deterministic
 * in-memory city simulation used by the competition demo.
 */
export class ResilientSocietyPersistence {
  private pending: Promise<void> = Promise.resolve();
  private currentStatus: SocietyPersistenceStatus = 'ready';

  constructor(
    private readonly repository: SocietyStateRepository,
    private readonly onError?: (failure: SocietyPersistenceError) => void
  ) {}

  get status(): SocietyPersistenceStatus {
    return this.currentStatus;
  }

  async restore(seed: number): Promise<SocietyState | undefined> {
    try {
      const state = await this.repository.loadLatest(seed);
      this.currentStatus = 'ready';
      return state;
    } catch (error) {
      this.currentStatus = 'degraded';
      this.onError?.({ operation: 'restore', error });
      return undefined;
    }
  }

  enqueue(result: CityTickResult): void {
    const immutableResult = structuredClone(result);
    this.pending = this.pending
      .then(async () => {
        await this.repository.persistTick(immutableResult);
        this.currentStatus = 'ready';
      })
      .catch((error: unknown) => {
        this.currentStatus = 'degraded';
        this.onError?.({ operation: 'persist', error });
      });
  }

  async flush(): Promise<void> {
    await this.pending;
  }

  async close(): Promise<void> {
    await this.flush();
    try {
      await this.repository.close();
    } catch (error) {
      this.currentStatus = 'degraded';
      this.onError?.({ operation: 'close', error });
    }
  }
}

export interface PrismaSocietyRepositoryOptions {
  ownsClient?: boolean;
}

/** Prisma adapter for the immutable City Tick audit trail and latest snapshot. */
export class PrismaSocietyRepository implements SocietyStateRepository {
  private readonly ownsClient: boolean;

  constructor(
    private readonly prisma: PrismaClient,
    options: PrismaSocietyRepositoryOptions = {}
  ) {
    this.ownsClient = options.ownsClient ?? false;
  }

  async loadLatest(seed: number): Promise<SocietyState | undefined> {
    const sessionId = sessionIdForSeed(seed);
    const [snapshot, tickRun] = await Promise.all([
      this.prisma.citySnapshot.findUnique({ where: { sessionId } }),
      this.prisma.cityTickRun.findFirst({
        where: { sessionId, status: 'COMMITTED' },
        orderBy: { tickNumber: 'desc' }
      })
    ]);

    if (!snapshot && !tickRun) return undefined;
    if (!snapshot || !tickRun?.resultHash || snapshot.tick !== tickRun.tickNumber) {
      throw new SocietySnapshotIntegrityError('Society snapshot and committed tick audit do not match.');
    }
    if (sha256(snapshot.stateJson) !== tickRun.resultHash) {
      throw new SocietySnapshotIntegrityError('Society snapshot checksum verification failed.');
    }

    let value: unknown;
    try {
      value = JSON.parse(snapshot.stateJson);
    } catch (error) {
      throw new SocietySnapshotIntegrityError(
        `Society snapshot JSON could not be parsed: ${error instanceof Error ? error.message : 'unknown parse error'}`
      );
    }
    const parsed = societyStateEnvelopeSchema.safeParse(value);
    if (!parsed.success || parsed.data.seed !== seed || parsed.data.tick !== tickRun.tickNumber) {
      throw new SocietySnapshotIntegrityError('Society snapshot shape, seed, or tick is invalid.');
    }
    return parsed.data as unknown as SocietyState;
  }

  async persistTick(result: CityTickResult): Promise<void> {
    const { state, report } = result;
    const sessionId = sessionIdForSeed(state.seed);
    const stateJson = JSON.stringify(state);
    const resultHash = sha256(stateJson);
    const inputHash = sha256(JSON.stringify({
      seed: state.seed,
      previousTick: Math.max(0, state.tick - 1),
      phases: report.phaseOrder,
      decisions: report.decisions
    }));

    await this.prisma.$transaction(async (tx) => {
      await tx.gameSession.upsert({
        where: { id: sessionId },
        update: { phase: 'CITY', seed: state.seed },
        create: { id: sessionId, phase: 'CITY', aiMode: 'mock', seed: state.seed }
      });

      const tickRun = await tx.cityTickRun.upsert({
        where: { sessionId_tickNumber: { sessionId, tickNumber: state.tick } },
        update: {
          status: 'COMMITTED',
          rulesetVersion: RULESET_VERSION,
          inputHash,
          resultHash,
          committedAt: new Date(),
          failureReason: null
        },
        create: {
          id: auditId(state.seed, 'tick', state.tick),
          sessionId,
          tickNumber: state.tick,
          status: 'COMMITTED',
          seed: state.seed,
          rulesetVersion: RULESET_VERSION,
          inputHash,
          resultHash,
          committedAt: new Date()
        }
      });

      await tx.citySnapshot.upsert({
        where: { sessionId },
        update: { tick: state.tick, socialFund: Math.round(state.government.socialFund), stateJson },
        create: {
          id: `society-city-${state.seed}`,
          sessionId,
          tick: state.tick,
          socialFund: Math.round(state.government.socialFund),
          stateJson
        }
      });

      const resultIds = await this.persistListedCompanyResults(tx, sessionId, tickRun.id, state);
      await this.persistStockPrices(tx, sessionId, state, resultIds);
      await this.persistRanking(tx, sessionId, tickRun.id, state);
    });
  }

  async close(): Promise<void> {
    if (this.ownsClient) await this.prisma.$disconnect();
  }

  private async persistListedCompanyResults(
    tx: Prisma.TransactionClient,
    sessionId: string,
    tickRunId: string,
    state: SocietyState
  ): Promise<Map<string, string>> {
    const databaseListings = await tx.stockListing.findMany({
      where: { sessionId },
      select: { id: true, ticker: true, companyId: true }
    });
    const resultIds = new Map<string, string>();

    for (const databaseListing of databaseListings) {
      const listing = state.stockListings.find(({ symbol }) => symbol === databaseListing.ticker);
      const company = listing
        ? state.companies.find(({ id }) => id === listing.companyId)
        : undefined;
      if (!listing || !company) continue;

      const product = state.products.find(({ companyId }) => companyId === company.id);
      const costOfGoods = product ? Math.round(product.unitCost * company.unitsSold) : 0;
      const tax = state.transactions
        .filter(({ tick, phase, fromAccountId }) =>
          tick === state.tick && phase === 'PublicFund' && fromAccountId === company.id)
        .reduce((sum, transaction) => sum + transaction.amount, 0);
      const previousProfit = company.previousProfit;
      const growthBasis = previousProfit === 0
        ? (company.currentProfit > 0 ? 10_000 : 0)
        : clampBasis(((company.currentProfit - previousProfit) / Math.abs(previousProfit)) * 10_000);
      const companyResultHash = sha256(JSON.stringify({ tick: state.tick, company }));
      const corporateResult = await tx.corporateResult.upsert({
        where: {
          companyId_periodEndTick: {
            companyId: databaseListing.companyId,
            periodEndTick: state.tick
          }
        },
        update: {
          tickRunId,
          revenue: Math.round(company.currentRevenue),
          costOfGoods,
          payroll: Math.round(company.currentSalaryExpense),
          rent: 0,
          interest: 0,
          tax: Math.round(tax),
          netIncome: Math.round(company.currentProfit - tax),
          closingCash: Math.round(company.cash),
          closingDebt: Math.round(company.debt),
          growthBasis,
          marketShareBasis: Math.round(company.marketShare * 10_000),
          productQualityBasis: Math.round((product?.quality ?? 0) * 100),
          reputationBasis: Math.round(company.reputation * 100),
          resultHash: companyResultHash
        },
        create: {
          id: auditId(state.seed, 'corporate', state.tick, `-${databaseListing.ticker.toLowerCase()}`),
          sessionId,
          companyId: databaseListing.companyId,
          tickRunId,
          periodStartTick: Math.max(0, state.tick - 1),
          periodEndTick: state.tick,
          revenue: Math.round(company.currentRevenue),
          costOfGoods,
          payroll: Math.round(company.currentSalaryExpense),
          rent: 0,
          interest: 0,
          tax: Math.round(tax),
          netIncome: Math.round(company.currentProfit - tax),
          closingCash: Math.round(company.cash),
          closingDebt: Math.round(company.debt),
          growthBasis,
          marketShareBasis: Math.round(company.marketShare * 10_000),
          productQualityBasis: Math.round((product?.quality ?? 0) * 100),
          reputationBasis: Math.round(company.reputation * 100),
          resultHash: companyResultHash
        }
      });
      resultIds.set(databaseListing.id, corporateResult.id);
    }
    return resultIds;
  }

  private async persistStockPrices(
    tx: Prisma.TransactionClient,
    sessionId: string,
    state: SocietyState,
    corporateResultIds: ReadonlyMap<string, string>
  ): Promise<void> {
    const databaseListings = await tx.stockListing.findMany({
      where: { sessionId },
      select: { id: true, ticker: true, companyId: true }
    });
    for (const databaseListing of databaseListings) {
      const listing = state.stockListings.find(({ symbol }) => symbol === databaseListing.ticker);
      const company = listing
        ? state.companies.find(({ id }) => id === listing.companyId)
        : undefined;
      if (!listing || !company) continue;
      const fundamentalPrice = Math.max(1, Math.round(company.valuation / Math.max(1, listing.sharesOutstanding)));
      const corporateResultId = corporateResultIds.get(databaseListing.id);
      const evidenceIds = [corporateResultId, ...state.news.flatMap(({ evidenceIds: ids }) => ids)]
        .filter((id): id is string => Boolean(id));

      await tx.stockPriceSnapshot.upsert({
        where: {
          stockListingId_tickNumber: {
            stockListingId: databaseListing.id,
            tickNumber: state.tick
          }
        },
        update: {
          closePrice: Math.round(listing.price),
          fundamentalPrice,
          volume: 0,
          ...(corporateResultId ? { corporateResultId } : {}),
          evidenceJson: JSON.stringify(evidenceIds)
        },
        create: {
          id: auditId(state.seed, 'stock', state.tick, `-${databaseListing.ticker.toLowerCase()}`),
          sessionId,
          stockListingId: databaseListing.id,
          tickNumber: state.tick,
          closePrice: Math.round(listing.price),
          fundamentalPrice,
          volume: 0,
          ...(corporateResultId ? { corporateResultId } : {}),
          evidenceJson: JSON.stringify(evidenceIds)
        }
      });
      await tx.stockListing.update({
        where: { id: databaseListing.id },
        data: {
          lastPrice: Math.round(listing.price),
          fundamentalPrice,
          lastClosedTick: state.tick
        }
      });
    }
  }

  private async persistRanking(
    tx: Prisma.TransactionClient,
    sessionId: string,
    tickRunId: string,
    state: SocietyState
  ): Promise<void> {
    const inputHash = sha256(JSON.stringify(state.rankings));
    const snapshot = await tx.rankingSnapshot.upsert({
      where: {
        sessionId_tickNumber_boardType: {
          sessionId,
          tickNumber: state.tick,
          boardType: LIFE_BOARD
        }
      },
      update: { tickRunId, inputHash },
      create: {
        id: auditId(state.seed, 'ranking', state.tick),
        sessionId,
        tickRunId,
        tickNumber: state.tick,
        boardType: LIFE_BOARD,
        inputHash
      }
    });
    await tx.rankingEntry.deleteMany({ where: { snapshotId: snapshot.id } });
    if (state.rankings.length === 0) return;
    const databaseNpcs = await tx.npcAgent.findMany({
      where: { sessionId },
      select: { id: true, professionId: true }
    });
    const usedNpcIds = new Set<string>();
    const mappedEntries = state.rankings.flatMap((entry) => {
      const person = state.persons.find(({ id }) => id === entry.personId);
      const databaseNpc = databaseNpcs.find(({ id }) => id === entry.personId)
        ?? databaseNpcs.find(({ id, professionId }) =>
          !usedNpcIds.has(id) && professionId === person?.professionId);
      if (!databaseNpc || usedNpcIds.has(databaseNpc.id)) return [];
      usedNpcIds.add(databaseNpc.id);
      return [this.toRankingEntry(snapshot.id, state, entry, databaseNpc.id)];
    });
    if (mappedEntries.length === 0) return;
    await tx.rankingEntry.createMany({
      data: mappedEntries
    });
  }

  private toRankingEntry(
    snapshotId: string,
    state: SocietyState,
    entry: SocietyRankingEntry,
    npcId: string
  ): Prisma.RankingEntryCreateManyInput {
    const person = state.persons.find(({ id }) => id === entry.personId);
    const evidenceIds = state.news[0]?.evidenceIds ?? [];
    return {
      id: `${snapshotId}-${String(entry.rank).padStart(4, '0')}`,
      snapshotId,
      subjectKey: entry.personId,
      subjectType: 'SOCIETY_PERSON',
      npcId,
      rank: entry.rank,
      totalScore: Math.round(entry.lifeRankScore),
      economicPower: Math.round(entry.wealthScore),
      careerAchievement: Math.round(entry.careerScore),
      cityContribution: Math.round(entry.cityImpactScore),
      trustReputation: Math.round((person?.reputation ?? 0) * 10),
      lifeAchievement: Math.round(entry.comebackScore),
      tierTitle: lifeTier(entry.lifeRankScore),
      evidenceJson: JSON.stringify(evidenceIds)
    };
  }
}

export const createPrismaSocietyPersistence = (
  onError?: (failure: SocietyPersistenceError) => void
): ResilientSocietyPersistence => {
  const client = new PrismaClient();
  return new ResilientSocietyPersistence(
    new PrismaSocietyRepository(client, { ownsClient: true }),
    onError
  );
};

export const shouldEnableSocietyPersistence = (env: NodeJS.ProcessEnv = process.env): boolean => {
  const mode = (env.SOCIETY_PERSISTENCE ?? 'auto').trim().toLowerCase();
  if (['off', 'false', 'disabled', 'memory'].includes(mode)) return false;
  if (['on', 'true', 'prisma', 'required'].includes(mode)) return true;
  return mode === 'auto' && Boolean(env.DATABASE_URL?.trim());
};
