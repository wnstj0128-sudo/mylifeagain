import {
  CareerInterpreterAgent,
  CityNewsAgent,
  createAiSuite,
  MockAiProvider,
  SafeAiGateway,
  type AiProvider,
  type AiSuite,
  type AiTask
} from '@second-life/ai-core';
import { PROFESSIONS } from '@second-life/game-data';
import type { GameSnapshot, WorkChoice } from '@second-life/shared';
import { beforeEach, describe, expect, it } from 'vitest';
import { createGameEngine, type GameEngine } from '../src/game-engine.js';

const ai = () => createAiSuite({
  DEMO_MODE: 'true',
  AI_PROVIDER: 'mock',
  DEMO_SEED: '2026'
} as NodeJS.ProcessEnv, 2026);

const failingAi = (behavior: 'throw' | 'invalid'): AiSuite => {
  const broken: AiProvider = {
    id: `broken-${behavior}`,
    mode: 'live',
    async invoke(_task: AiTask): Promise<unknown> {
      if (behavior === 'throw') throw new Error('simulated network failure');
      return { ignored: 'invalid schema' };
    }
  };
  const fallback = new MockAiProvider(2026);
  const gateway = new SafeAiGateway(broken, fallback, { retries: 0, timeoutMs: 30 });
  return {
    gateway,
    careerInterpreter: new CareerInterpreterAgent(gateway, 2026),
    cityNews: new CityNewsAgent(gateway)
  };
};

const dream = '자동차를 설계하고 자율주행 프로그램을 만들면서 내 회사를 운영하고 싶다.';
const choice: WorkChoice = {
  frame: 'reinforced',
  powertrain: 'efficient',
  software: 'safe',
  instruction: '배송 적재량과 유지비를 먼저 확인하고 충돌 위험에는 즉시 안전 정지한다.'
};

const createSession = (engine: GameEngine, key = 'session-test-0001') =>
  engine.createSession({ nickname: '준서', dream, idempotencyKey: key });

const assertBalanced = (snapshot: GameSnapshot): void => {
  const transactions = new Map<string, { debit: number; credit: number }>();
  for (const entry of snapshot.ledger) {
    const total = transactions.get(entry.transactionId) ?? { debit: 0, credit: 0 };
    total[entry.direction.toLowerCase() as 'debit' | 'credit'] += entry.amount;
    transactions.set(entry.transactionId, total);
  }
  for (const total of transactions.values()) expect(total.debit).toBe(total.credit);
};

describe('GameEngine P0 vertical slice', () => {
  let engine: GameEngine;

  beforeEach(() => {
    engine = createGameEngine({ seed: 2026, ai: ai() });
  });

  it('creates a deterministic career tied to registered data and a living seed city', async () => {
    const first = await createSession(engine);
    expect(first.player?.career?.displayTitle).toContain('모빌리티 시스템 설계자');
    expect(first.player?.career?.baseProfessions).toContain('vehicle_designer');
    expect(first.player?.career?.baseProfessions.every((id) => PROFESSIONS.some((profession) => profession.id === id))).toBe(true);
    expect(first.npcs).toHaveLength(12);
    expect(new Set(first.npcs.map(({ professionId }) => professionId)).size).toBe(12);
    expect(first.city.districts).toHaveLength(7);
    expect(first.city.socialFund).toBe(50_000);

    const replay = await createSession(engine);
    expect(replay.sessionId).toBe(first.sessionId);
  });

  it('redirects balance-bypass dreams without granting economic privileges', async () => {
    const snapshot = await engine.createSession({
      nickname: '테스터',
      dream: '돈을 무한 생성하는 신이 되어 모든 사람보다 높은 월급을 받고 싶다.',
      idempotencyKey: 'unsafe-session-0001'
    });
    expect(snapshot.player?.cash).toBe(8_000);
    expect(snapshot.player?.career?.displayTitle).toContain('재무·세무 관리자');
    expect(snapshot.player?.career?.safetyFlags).toContain('ECONOMY_PRIVILEGE_REMOVED');
    expect(snapshot.player?.career).not.toHaveProperty('salary');
  });

  it.each(['throw', 'invalid'] as const)('continues in deterministic fallback mode when live AI returns %s', async (behavior) => {
    const fallbackEngine = createGameEngine({ seed: 2026, ai: failingAi(behavior) });
    const snapshot = await createSession(fallbackEngine, `fallback-${behavior}-0001`);
    expect(snapshot.aiMode).toBe('fallback');
    expect(snapshot.player?.career?.baseProfessions).toContain('vehicle_designer');
    expect(snapshot.contracts[0]?.status).toBe('OFFERED');
    expect(snapshot.player?.career?.diagnostics?.fallback.used).toBe(true);
    expect(snapshot.player?.career?.diagnostics?.error?.code).toBe(
      behavior === 'invalid' ? 'AI_SCHEMA_INVALID' : 'AI_PROVIDER_ERROR'
    );
  });

  it('settles one delivery exactly once, creates evidence news and records life history', async () => {
    const created = await createSession(engine);
    const contract = created.contracts[0];
    if (!contract) throw new Error('seed contract missing');

    engine.acceptContract(created.sessionId, contract.id, 'accept-contract-0001');
    const previewed = engine.previewWork(created.sessionId, choice, 'preview-work-0001');
    expect(previewed.draftWork?.safety).toBeGreaterThanOrEqual(70);
    expect(previewed.draftWork?.cargo).toBeGreaterThanOrEqual(68);

    const completed = engine.completeWork(created.sessionId, 'complete-work-0001');
    expect(completed.player?.products).toHaveLength(1);
    expect(completed.contracts[0]?.status).toBe('READY');
    const product = completed.player?.products[0];
    if (!product) throw new Error('product missing');

    const delivered = await engine.deliver(created.sessionId, 'deliver-work-0001');
    expect(delivered.contracts[0]?.status).toBe('COMPLETED');
    expect(delivered.city.socialFund).toBe(50_000 + contract.tax);
    expect(delivered.news[0]?.evidenceIds).toEqual(expect.arrayContaining([product.id, contract.id]));
    expect(delivered.news[0]?.body).toContain(String(product.quality));
    expect(delivered.news[0]?.body).toContain('준서가 제작한');
    expect(delivered.player?.lifeEvents.some(({ title }) => title.startsWith('첫 납품'))).toBe(true);
    expect(delivered.npcs[0]?.relationships[0]?.trust).toBeGreaterThan(50);
    assertBalanced(delivered);

    const replay = await engine.deliver(created.sessionId, 'deliver-work-0001');
    expect(replay.ledger).toHaveLength(delivered.ledger.length);
    expect(replay.news).toHaveLength(1);
  });

  it('creates a company through a balanced server-side capitalization transaction', async () => {
    const created = await createSession(engine);
    const contract = created.contracts[0];
    if (!contract) throw new Error('seed contract missing');
    engine.acceptContract(created.sessionId, contract.id, 'accept-company-flow');
    engine.previewWork(created.sessionId, choice, 'preview-company-flow');
    engine.completeWork(created.sessionId, 'complete-company-flow');
    const delivered = await engine.deliver(created.sessionId, 'deliver-company-flow');
    const fundBefore = delivered.city.socialFund;

    const founded = engine.createCompany(created.sessionId, { name: '준서 모빌리티' }, 'company-flow-0001');
    expect(founded.player?.company?.name).toBe('준서 모빌리티');
    expect(founded.player?.company?.cash).toBe(2_700);
    expect(founded.city.socialFund).toBe(fundBefore + 300);
    expect(founded.player?.lifeEvents.some(({ title }) => title === '첫 창업: 준서 모빌리티')).toBe(true);
    assertBalanced(founded);
  });
});
