import { createAiSuite } from '@second-life/ai-core';
import type { ApiEnvelope, GameSnapshot, WorkChoice } from '@second-life/shared';
import type { FastifyInstance } from 'fastify';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { buildApp } from '../src/app.js';
import { createGameEngine } from '../src/game-engine.js';

const choice: WorkChoice = {
  frame: 'reinforced',
  powertrain: 'efficient',
  software: 'safe',
  instruction: '안전 정지와 배송 적재량, 배터리 유지비를 순서대로 확인한다.'
};

const body = <T>(response: { json(): unknown }): ApiEnvelope<T> => response.json() as ApiEnvelope<T>;

describe('Fastify API', () => {
  let app: FastifyInstance;

  beforeEach(async () => {
    const ai = createAiSuite({ DEMO_MODE: 'true', AI_PROVIDER: 'mock', DEMO_SEED: '2026' } as NodeJS.ProcessEnv, 2026);
    app = await buildApp({ engine: createGameEngine({ seed: 2026, ai }), staticDir: false });
    await app.ready();
  });

  afterEach(async () => {
    await app.close();
  });

  it('exposes health and all registered professions', async () => {
    const health = await app.inject({ method: 'GET', url: '/api/health' });
    expect(health.statusCode).toBe(200);
    expect(body<{ status: string }>(health).data?.status).toBe('ok');

    const professions = await app.inject({ method: 'GET', url: '/api/professions' });
    expect(professions.statusCode).toBe(200);
    expect(body<unknown[]>(professions).data?.length).toBeGreaterThanOrEqual(24);
  });

  it('runs the browser vertical slice with snapshots as envelope data', async () => {
    const sessionResponse = await app.inject({
      method: 'POST',
      url: '/api/sessions',
      payload: {
        nickname: '준서',
        dream: '자동차를 직접 설계하고 자율주행 프로그램을 만들며 회사를 운영하고 싶다.',
        idempotencyKey: 'api-session-0001'
      }
    });
    expect(sessionResponse.statusCode).toBe(200);
    const created = body<GameSnapshot>(sessionResponse).data;
    if (!created) throw new Error('snapshot missing');
    const contract = created.contracts[0];
    if (!contract) throw new Error('contract missing');

    const acceptResponse = await app.inject({
      method: 'POST',
      url: `/api/sessions/${created.sessionId}/contracts/${contract.id}/accept`,
      payload: { idempotencyKey: 'api-accept-0001' }
    });
    expect(body<GameSnapshot>(acceptResponse).data?.sessionId).toBe(created.sessionId);

    const previewResponse = await app.inject({
      method: 'POST',
      url: `/api/sessions/${created.sessionId}/work/preview`,
      payload: { ...choice, idempotencyKey: 'api-preview-0001' }
    });
    expect(body<GameSnapshot>(previewResponse).data?.draftWork?.fitScore).toBeGreaterThan(60);

    const completeResponse = await app.inject({
      method: 'POST',
      url: `/api/sessions/${created.sessionId}/work/complete`,
      payload: { ...choice, idempotencyKey: 'api-complete-0001' }
    });
    expect(body<GameSnapshot>(completeResponse).data?.player?.products).toHaveLength(1);

    const deliverResponse = await app.inject({
      method: 'POST',
      url: `/api/sessions/${created.sessionId}/deliver`,
      payload: { idempotencyKey: 'api-deliver-0001' }
    });
    const delivered = body<GameSnapshot>(deliverResponse).data;
    expect(delivered?.news).toHaveLength(1);
    expect(delivered?.contracts[0]?.status).toBe('COMPLETED');

    const companyResponse = await app.inject({
      method: 'POST',
      url: `/api/sessions/${created.sessionId}/company`,
      payload: { name: '준서 모빌리티', idempotencyKey: 'api-company-0001' }
    });
    expect(body<GameSnapshot>(companyResponse).data?.player?.company?.name).toBe('준서 모빌리티');
  });

  it('returns a Korean validation envelope instead of crashing', async () => {
    const response = await app.inject({ method: 'POST', url: '/api/sessions', payload: { nickname: 'x', dream: '짧음' } });
    expect(response.statusCode).toBe(400);
    expect(body<never>(response).ok).toBe(false);
    expect(body<never>(response).error?.code).toBe('VALIDATION_ERROR');
  });

  it('returns non-sensitive career mapping diagnostics through the session API', async () => {
    const dream = '반려동물 호텔을 운영하면서 안전한 돌봄 서비스를 만들고 싶다.';
    const response = await app.inject({
      method: 'POST',
      url: '/api/sessions',
      payload: { nickname: '하늘', dream, idempotencyKey: 'diagnostic-session-0001' }
    });
    const career = body<GameSnapshot>(response).data?.player?.career;
    expect(career?.diagnostics?.mapping.selectedArchetypeId).toBe('pet_hospitality');
    expect(career?.baseProfessions).toContain('pet_care_specialist');
    expect(career?.diagnostics?.raw.inputHash).toMatch(/^[a-f0-9]{16}$/);
    expect(JSON.stringify(career?.diagnostics)).not.toContain(dream);
  });

  it('serves a production web build and falls back to the SPA shell', async () => {
    const staticDir = await mkdtemp(join(tmpdir(), 'second-life-static-'));
    await writeFile(join(staticDir, 'index.html'), '<!doctype html><title>Second Life</title><main>리버스 시티</main>', 'utf8');
    const staticApp = await buildApp({ staticDir });
    try {
      await staticApp.ready();
      const root = await staticApp.inject({ method: 'GET', url: '/', headers: { accept: 'text/html' } });
      expect(root.statusCode, root.body).toBe(200);
      expect(root.body).toContain('리버스 시티');

      const spaRoute = await staticApp.inject({ method: 'GET', url: '/life-record', headers: { accept: 'text/html' } });
      expect(spaRoute.statusCode).toBe(200);
      expect(spaRoute.body).toContain('Second Life');
    } finally {
      await staticApp.close();
      await rm(staticDir, { recursive: true, force: true });
    }
  });
});
