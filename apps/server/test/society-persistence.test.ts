import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { PrismaClient } from '@prisma/client';
import type { ApiEnvelope } from '@second-life/shared';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { buildApp } from '../src/app.js';
import {
  PrismaSocietyRepository,
  ResilientSocietyPersistence,
  createSocietyRuntime,
  shouldEnableSocietyPersistence,
  type CityTickResult,
  type SocietyState,
  type SocietyStateRepository
} from '../src/society/index.js';

class MemorySocietyRepository implements SocietyStateRepository {
  state: SocietyState | undefined;
  writes: CityTickResult[] = [];
  closed = false;

  async loadLatest(): Promise<SocietyState | undefined> {
    return this.state ? structuredClone(this.state) : undefined;
  }

  async persistTick(result: CityTickResult): Promise<void> {
    this.writes.push(structuredClone(result));
    this.state = structuredClone(result.state);
  }

  async close(): Promise<void> {
    this.closed = true;
  }
}

class FailingSocietyRepository implements SocietyStateRepository {
  async loadLatest(): Promise<SocietyState | undefined> {
    throw new Error('database offline');
  }

  async persistTick(): Promise<void> {
    throw new Error('database locked');
  }

  async close(): Promise<void> {
    throw new Error('disconnect failed');
  }
}

describe('resilient society persistence boundary', () => {
  it('serializes tick writes and restores the latest immutable snapshot', async () => {
    const repository = new MemorySocietyRepository();
    const persistence = new ResilientSocietyPersistence(repository);
    const runtime = createSocietyRuntime({ seed: 2026, tickSeconds: 0 });
    const first = runtime.advance();
    const second = runtime.advance();

    persistence.enqueue(first);
    persistence.enqueue(second);
    await persistence.flush();

    expect(repository.writes.map(({ state }) => state.tick)).toEqual([1, 2]);
    expect((await persistence.restore(2026))?.tick).toBe(2);
    expect(persistence.status).toBe('ready');
    await persistence.close();
    expect(repository.closed).toBe(true);
  });

  it('fails open when restore, write, and disconnect are unavailable', async () => {
    const failures: string[] = [];
    const persistence = new ResilientSocietyPersistence(
      new FailingSocietyRepository(),
      ({ operation }) => failures.push(operation)
    );
    const runtime = createSocietyRuntime({ seed: 2026, tickSeconds: 0 });

    await expect(persistence.restore(2026)).resolves.toBeUndefined();
    const result = runtime.advance();
    persistence.enqueue(result);
    await expect(persistence.flush()).resolves.toBeUndefined();

    expect(result.state.tick).toBe(1);
    expect(persistence.status).toBe('degraded');
    await expect(persistence.close()).resolves.toBeUndefined();
    expect(failures).toEqual(['restore', 'persist', 'close']);
  });

  it('connects an injected runtime to persistence through Fastify lifecycle', async () => {
    const repository = new MemorySocietyRepository();
    const persistence = new ResilientSocietyPersistence(repository);
    const runtime = createSocietyRuntime({ seed: 2026, tickSeconds: 0 });
    const app = await buildApp({
      societyRuntime: runtime,
      societyPersistence: persistence,
      allowManualSocietyTick: true,
      staticDir: false
    });
    await app.ready();
    const response = await app.inject({ method: 'POST', url: '/api/society/tick', payload: {} });
    const health = await app.inject({ method: 'GET', url: '/api/health' });

    expect(response.statusCode).toBe(200);
    expect((health.json() as ApiEnvelope<{ societyPersistence: string }>).data?.societyPersistence).toBe('ready');
    await app.close();
    expect(repository.writes).toHaveLength(1);
    expect(repository.writes[0]?.state.tick).toBe(1);
    expect(repository.closed).toBe(true);
  });

  it('only enables auto mode when a database URL exists', () => {
    expect(shouldEnableSocietyPersistence({ SOCIETY_PERSISTENCE: 'off', DATABASE_URL: 'file:test.db' })).toBe(false);
    expect(shouldEnableSocietyPersistence({ SOCIETY_PERSISTENCE: 'auto' })).toBe(false);
    expect(shouldEnableSocietyPersistence({ SOCIETY_PERSISTENCE: 'auto', DATABASE_URL: 'file:test.db' })).toBe(true);
    expect(shouldEnableSocietyPersistence({ SOCIETY_PERSISTENCE: 'prisma' })).toBe(true);
  });
});

const databasePath = fileURLToPath(new URL('../prisma/dev.db', import.meta.url));
const hasMigratedDevelopmentDatabase = existsSync(databasePath);

describe.skipIf(!hasMigratedDevelopmentDatabase).sequential('Prisma society audit integration', () => {
  const seed = 880_000 + (process.pid % 10_000) + (Date.now() % 1_000);
  const sessionId = `demo-seed-${seed}`;
  const databaseUrl = `file:${databasePath.replaceAll('\\', '/')}`;
  const prisma = new PrismaClient({ datasources: { db: { url: databaseUrl } } });
  const companyId = `test-society-company-${seed}`;
  const listingId = `test-society-listing-${seed}`;
  const npcId = `test-society-npc-${seed}`;
  const repository = new PrismaSocietyRepository(prisma);

  beforeAll(async () => {
    await prisma.gameSession.create({
      data: { id: sessionId, phase: 'CITY', aiMode: 'mock', seed }
    });
    await prisma.company.create({
      data: { id: companyId, ownerId: `test-society-owner-${seed}`, name: 'Persistence Test Mobility', cash: 20_000 }
    });
    await prisma.npcAgent.create({
      data: {
        id: npcId,
        sessionId,
        name: 'Persistence Test Citizen',
        ageGroup: '30s',
        professionId: 'vehicle_designer',
        skillsJson: '{}',
        money: 5_200,
        debt: 2_000,
        energy: 78,
        reputation: 62,
        riskTolerance: 0.42,
        traitsJson: '[]',
        currentGoal: 'test audit persistence',
        longTermGoal: 'test restart hydration',
        relationshipsJson: '[]',
        memorySummary: '',
        recentEventsJson: '[]'
      }
    });
    await prisma.stockListing.create({
      data: {
        id: listingId,
        sessionId,
        companyId,
        ticker: 'RVM',
        sharesOutstanding: 1_000,
        publicFloatShares: 300,
        lastPrice: 120,
        fundamentalPrice: 120,
        priceFloor: 1,
        priceCeiling: 1_000,
        listedTick: 0,
        lastClosedTick: 0
      }
    });
  });

  afterAll(async () => {
    await prisma.citySnapshot.deleteMany({ where: { sessionId } });
    await prisma.npcAgent.deleteMany({ where: { sessionId } });
    await prisma.gameSession.deleteMany({ where: { id: sessionId } });
    await prisma.company.deleteMany({ where: { id: companyId } });
    await prisma.$disconnect();
  });

  it('atomically records tick, corporate, stock and ranking audits and rehydrates after restart', async () => {
    const runtime = createSocietyRuntime({ seed, tickSeconds: 0 });
    const result = runtime.advance();
    await repository.persistTick(result);

    const [tickRun, snapshot, corporateResult, stockPrice, rankingSnapshot] = await Promise.all([
      prisma.cityTickRun.findUnique({ where: { sessionId_tickNumber: { sessionId, tickNumber: 1 } } }),
      prisma.citySnapshot.findUnique({ where: { sessionId } }),
      prisma.corporateResult.findUnique({ where: { companyId_periodEndTick: { companyId, periodEndTick: 1 } } }),
      prisma.stockPriceSnapshot.findUnique({ where: { stockListingId_tickNumber: { stockListingId: listingId, tickNumber: 1 } } }),
      prisma.rankingSnapshot.findUnique({
        where: { sessionId_tickNumber_boardType: { sessionId, tickNumber: 1, boardType: 'LIFE' } },
        include: { entries: true }
      })
    ]);

    expect(tickRun).toMatchObject({ status: 'COMMITTED', seed, tickNumber: 1, rulesetVersion: 'society-v1' });
    expect(snapshot?.tick).toBe(1);
    expect(corporateResult?.tickRunId).toBe(tickRun?.id);
    expect(stockPrice).toMatchObject({ closePrice: result.state.stockListings[0]?.price, corporateResultId: corporateResult?.id });
    expect(rankingSnapshot?.entries).toHaveLength(1);
    expect(rankingSnapshot?.entries[0]).toMatchObject({ npcId, subjectKey: 'person-haeun' });
    await expect(repository.loadLatest(seed)).resolves.toEqual(result.state);
  });

  it('rejects a corrupted snapshot instead of booting malformed economic state', async () => {
    await prisma.citySnapshot.update({ where: { sessionId }, data: { stateJson: '{"tick":1}' } });
    await expect(repository.loadLatest(seed)).rejects.toThrow('checksum verification failed');
    const persistence = new ResilientSocietyPersistence(repository);
    await expect(persistence.restore(seed)).resolves.toBeUndefined();
    expect(persistence.status).toBe('degraded');
  });
});
