import { createAiSuite } from '@second-life/ai-core';
import type { WorkChoice } from '@second-life/shared';
import type { FastifyInstance } from 'fastify';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { buildApp } from '../src/app.js';
import { createGameEngine } from '../src/game-engine.js';
import type { UnityGameStateDto, UnitySuccessEnvelope } from '../src/unity-api.js';

interface UnityErrorEnvelope {
  ok: false;
  error: {
    code: string;
    message: string;
    retryable: boolean;
    requestId: string;
    details: Array<{ field: string; issue: string }>;
  };
  meta: { apiVersion: string; requestId: string };
}

const choice: WorkChoice = {
  frame: 'reinforced',
  powertrain: 'efficient',
  software: 'safe',
  instruction: '배송 적재량을 확인하고 충돌 위험에는 즉시 안전 정지하며 배터리 효율을 점검한다.'
};

const json = <T>(response: { json(): unknown }): T => response.json() as T;

describe.sequential('Unity REST compatibility API', () => {
  let app: FastifyInstance;

  beforeEach(async () => {
    vi.stubEnv('UNITY_ORIGIN', 'http://localhost:7777');
    const ai = createAiSuite({ DEMO_MODE: 'true', AI_PROVIDER: 'mock', DEMO_SEED: '2026' } as NodeJS.ProcessEnv, 2026);
    app = await buildApp({ engine: createGameEngine({ seed: 2026, ai }), staticDir: false });
    await app.ready();
  });

  afterEach(async () => {
    await app.close();
    vi.unstubAllEnvs();
  });

  it('exposes health, versioned bootstrap metadata and Unity WebGL CORS', async () => {
    const health = await app.inject({ method: 'GET', url: '/api/unity/health' });
    expect(health.statusCode).toBe(200);
    expect(health.headers['content-type']).toContain('application/json');
    expect(json<UnitySuccessEnvelope<{ status: string }>>(health).data.status).toBe('ok');

    const bootstrap = await app.inject({ method: 'GET', url: '/api/unity/v1/bootstrap' });
    const bootstrapData = json<UnitySuccessEnvelope<{
      serverAuthority: boolean;
      professions: unknown[];
      endpoints: { career: string; companyTemplate: string; socketStateEvent: string };
    }>>(bootstrap).data;
    expect(bootstrapData.serverAuthority).toBe(true);
    expect(bootstrapData.professions.length).toBeGreaterThanOrEqual(24);
    expect(bootstrapData.endpoints.career).toBe('/api/unity/v1/career');
    expect(bootstrapData.endpoints.companyTemplate).toBe('/api/unity/v1/sessions/{sessionId}/company');
    expect(bootstrapData.endpoints.socketStateEvent).toBe('unity:state');

    const preflight = await app.inject({
      method: 'OPTIONS',
      url: '/api/unity/start',
      headers: {
        origin: 'http://localhost:7777',
        'access-control-request-method': 'POST',
        'access-control-request-headers': 'content-type,idempotency-key'
      }
    });
    expect(preflight.statusCode).toBe(204);
    expect(preflight.headers['access-control-allow-origin']).toBe('http://localhost:7777');
  });

  it('analyzes a career without creating mutable game state', async () => {
    const career = await app.inject({
      method: 'POST',
      url: '/api/unity/career',
      payload: { dream: '반려동물 호텔을 운영하면서 안전한 돌봄 서비스를 만들고 싶다.' }
    });
    const result = json<UnitySuccessEnvelope<{
      career: { baseProfessions: string[] };
      diagnostics: { mapping: { selectedArchetypeId: string } };
    }>>(career);
    expect(result.data.career.baseProfessions).toContain('pet_care_specialist');
    expect(result.data.diagnostics.mapping.selectedArchetypeId).toBe('pet_hospitality');

    const health = await app.inject({ method: 'GET', url: '/api/unity/health' });
    expect(json<UnitySuccessEnvelope<{ sessions: number }>>(health).data.sessions).toBe(0);
  });

  it('runs the authoritative contract loop with dictionary-free Unity state DTOs', async () => {
    const start = await app.inject({
      method: 'POST',
      url: '/api/unity/start',
      payload: {
        nickname: '유니티',
        dream: '자동차를 설계하고 자율주행 코드를 만들며 모빌리티 회사를 운영하고 싶다.',
        idempotencyKey: 'unity-start-test-0001'
      }
    });
    const started = json<UnitySuccessEnvelope<UnityGameStateDto>>(start).data;
    expect(started.authority).toBe('server');
    expect(started.stateVersion).toBe(1);
    expect(started.player?.company).toBeNull();
    expect(started.activeContractId).toBeNull();
    expect(started.draftWork).toBeNull();
    expect(started.citizens).toHaveLength(12);
    expect(Array.isArray(started.citizens[0]?.skills)).toBe(true);
    expect('npcs' in started).toBe(false);
    const contract = started.contracts[0];
    if (!contract) throw new Error('Unity seed contract missing');

    const stateAlias = await app.inject({ method: 'GET', url: `/api/unity/state/${started.sessionId}` });
    expect(json<UnitySuccessEnvelope<UnityGameStateDto>>(stateAlias).data.sessionId).toBe(started.sessionId);

    const accepted = await app.inject({
      method: 'POST',
      url: `/api/unity/sessions/${started.sessionId}/contracts/${contract.id}/accept`,
      payload: { idempotencyKey: 'unity-accept-test-0001' }
    });
    expect(json<UnitySuccessEnvelope<UnityGameStateDto>>(accepted).data.activeContractId).toBe(contract.id);

    const previewed = await app.inject({
      method: 'POST',
      url: `/api/unity/sessions/${started.sessionId}/work/preview`,
      payload: { ...choice, idempotencyKey: 'unity-preview-test-0001' }
    });
    expect(json<UnitySuccessEnvelope<UnityGameStateDto>>(previewed).data.draftWork?.safety).toBeGreaterThanOrEqual(70);

    const completed = await app.inject({
      method: 'POST',
      url: `/api/unity/sessions/${started.sessionId}/work/complete`,
      payload: { idempotencyKey: 'unity-complete-test-0001' }
    });
    const completedState = json<UnitySuccessEnvelope<UnityGameStateDto>>(completed).data;
    expect(completedState.player?.products).toHaveLength(1);
    expect(completedState.player?.products[0]?.companyId).toBeNull();

    const delivered = await app.inject({
      method: 'POST',
      url: `/api/unity/sessions/${started.sessionId}/deliver`,
      payload: { idempotencyKey: 'unity-deliver-test-0001' }
    });
    const deliveredState = json<UnitySuccessEnvelope<UnityGameStateDto>>(delivered).data;
    expect(deliveredState.contracts[0]?.status).toBe('COMPLETED');
    expect(deliveredState.latestNews).not.toBeNull();

    const companyPayload = { name: ' Unity Motors ', idempotencyKey: 'unity-company-test-0001' };
    const company = await app.inject({
      method: 'POST',
      url: `/api/unity/v1/sessions/${started.sessionId}/company`,
      payload: companyPayload
    });
    expect(company.statusCode).toBe(200);
    const companyState = json<UnitySuccessEnvelope<UnityGameStateDto>>(company).data;
    expect(companyState.player?.company?.name).toBe('Unity Motors');
    expect(companyState.ledger).toHaveLength(deliveredState.ledger.length + 3);
    expect(companyState.city.socialFund).toBe(deliveredState.city.socialFund + 300);
    expect(companyState.history).toHaveLength(deliveredState.history.length + 1);

    const companyRetry = await app.inject({
      method: 'POST',
      url: `/api/unity/v1/sessions/${started.sessionId}/company`,
      payload: companyPayload
    });
    expect(companyRetry.statusCode).toBe(200);
    const replayedCompanyState = json<UnitySuccessEnvelope<UnityGameStateDto>>(companyRetry).data;
    expect(replayedCompanyState.player?.company?.id).toBe(companyState.player?.company?.id);
    expect(replayedCompanyState.player?.cash).toBe(companyState.player?.cash);
    expect(replayedCompanyState.city.socialFund).toBe(companyState.city.socialFund);
    expect(replayedCompanyState.ledger).toHaveLength(companyState.ledger.length);
    expect(replayedCompanyState.history).toHaveLength(companyState.history.length);
    expect(deliveredState.history.some(({ title }) => title.startsWith('첫 납품'))).toBe(true);

    const news = await app.inject({ method: 'GET', url: `/api/unity/sessions/${started.sessionId}/news` });
    expect(json<UnitySuccessEnvelope<{ items: unknown[] }>>(news).data.items).toHaveLength(1);

    const history = await app.inject({ method: 'GET', url: `/api/unity/sessions/${started.sessionId}/history` });
    expect(json<UnitySuccessEnvelope<{ items: unknown[] }>>(history).data.items.length).toBeGreaterThanOrEqual(3);
  });

  it('returns stable structured errors for validation and missing state', async () => {
    const invalid = await app.inject({
      method: 'POST',
      url: '/api/unity/career',
      payload: { dream: '짧음' }
    });
    expect(invalid.statusCode).toBe(400);
    const validationError = json<UnityErrorEnvelope>(invalid);
    expect(validationError.error.code).toBe('VALIDATION_ERROR');
    expect(validationError.error.retryable).toBe(false);
    expect(validationError.error.requestId).toBe(validationError.meta.requestId);
    expect(validationError.error.details[0]?.field).toBe('dream');

    const invalidCompany = await app.inject({
      method: 'POST',
      url: '/api/unity/sessions/missing/company',
      payload: { name: 'x', idempotencyKey: 'unity-company-invalid-0001' }
    });
    expect(invalidCompany.statusCode).toBe(400);
    const companyValidationError = json<UnityErrorEnvelope>(invalidCompany);
    expect(companyValidationError.error.code).toBe('VALIDATION_ERROR');
    expect(companyValidationError.error.details[0]?.field).toBe('name');

    const missing = await app.inject({ method: 'GET', url: '/api/unity/sessions/missing/state' });
    expect(missing.statusCode).toBe(404);
    const missingError = json<UnityErrorEnvelope>(missing);
    expect(missingError.error.code).toBe('SESSION_NOT_FOUND');
    expect(missingError.error.details).toEqual([]);
  });
});
