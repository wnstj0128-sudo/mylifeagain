import { createHash } from 'node:crypto';
import {
  companySchema,
  onboardingSchema,
  workChoiceSchema,
  type GameSnapshot,
  type GeneratedCareer,
  type LifeEvent,
  type NewsItem,
  type NpcAgentState,
  type PlayerState,
  type ProductInstance,
  type WorkPreview
} from '@second-life/shared';
import type { FastifyInstance, FastifyRequest } from 'fastify';
import { z } from 'zod';
import type { GameEngine } from './game-engine.js';

export const UNITY_API_VERSION = 'unity-1';

const idempotencyKeySchema = z.string().trim().min(8).max(160).optional();
const careerBodySchema = z.object({ dream: onboardingSchema.shape.dream });
const startBodySchema = onboardingSchema.extend({ idempotencyKey: idempotencyKeySchema });
const mutationBodySchema = z.object({ idempotencyKey: idempotencyKeySchema }).passthrough();
const previewBodySchema = workChoiceSchema.extend({ idempotencyKey: idempotencyKeySchema });
const companyBodySchema = companySchema.extend({ idempotencyKey: idempotencyKeySchema });
const sessionParamsSchema = z.object({ id: z.string().min(1).max(100) });
const contractParamsSchema = z.object({
  id: z.string().min(1).max(100),
  contractId: z.string().min(1).max(180)
});

export interface UnitySkillDto {
  id: string;
  level: number;
}

export type UnityProductDto = Omit<ProductInstance, 'companyId'> & { companyId: string | null };

export type UnityPlayerDto = Omit<PlayerState, 'career' | 'company' | 'products'> & {
  career: GeneratedCareer | null;
  company: PlayerState['company'] | null;
  products: UnityProductDto[];
};

export type UnityCitizenDto = Omit<NpcAgentState, 'skills' | 'employerId' | 'businessId' | 'propertyId'> & {
  skills: UnitySkillDto[];
  employerId: string | null;
  businessId: string | null;
  propertyId: string | null;
};

export type UnityGameStateDto = Omit<GameSnapshot, 'player' | 'npcs' | 'activeContractId' | 'draftWork'> & {
  stateVersion: 1;
  authority: 'server';
  player: UnityPlayerDto | null;
  citizens: UnityCitizenDto[];
  activeContractId: string | null;
  draftWork: WorkPreview | null;
  latestNews: NewsItem | null;
  history: LifeEvent[];
};

export interface UnitySuccessEnvelope<T> {
  ok: true;
  data: T;
  meta: {
    apiVersion: typeof UNITY_API_VERSION;
    requestId: string;
  };
}

export interface UnityApiRegistration {
  engine: GameEngine;
  broadcastSnapshot: (snapshot: GameSnapshot) => void;
}

const stableKey = (operation: string, input: unknown): string =>
  `${operation}-${createHash('sha256').update(JSON.stringify(input)).digest('hex').slice(0, 24)}`;

const requestKey = (
  request: FastifyRequest,
  bodyKey: string | undefined,
  operation: string,
  input: unknown
): string => {
  const header = request.headers['idempotency-key'] ?? request.headers['x-idempotency-key'];
  const headerValue = Array.isArray(header) ? header[0] : header;
  return bodyKey ?? headerValue ?? stableKey(operation, input);
};

const unityOk = <T>(request: FastifyRequest, data: T): UnitySuccessEnvelope<T> => ({
  ok: true,
  data,
  meta: { apiVersion: UNITY_API_VERSION, requestId: request.id }
});

const toUnityPlayer = (player: PlayerState): UnityPlayerDto => ({
  ...player,
  career: player.career ?? null,
  company: player.company ?? null,
  products: player.products.map((product) => ({ ...product, companyId: product.companyId ?? null }))
});

const toUnityCitizen = (citizen: NpcAgentState): UnityCitizenDto => ({
  ...citizen,
  skills: Object.entries(citizen.skills)
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([id, level]) => ({ id, level })),
  employerId: citizen.employerId ?? null,
  businessId: citizen.businessId ?? null,
  propertyId: citizen.propertyId ?? null
});

export const toUnityStateDto = (snapshot: GameSnapshot): UnityGameStateDto => {
  const { player, npcs, activeContractId, draftWork, ...state } = snapshot;
  return {
    ...state,
    stateVersion: 1,
    authority: 'server',
    player: player ? toUnityPlayer(player) : null,
    citizens: npcs.map(toUnityCitizen),
    activeContractId: activeContractId ?? null,
    draftWork: draftWork ?? null,
    latestNews: snapshot.news[0] ?? null,
    history: player?.lifeEvents ?? []
  };
};

export const registerUnityApi = (
  app: FastifyInstance,
  { engine, broadcastSnapshot }: UnityApiRegistration
): void => {
  const registerPrefix = (prefix: '/api/unity' | '/api/unity/v1'): void => {
    app.get(`${prefix}/health`, async (request) => unityOk(request, {
      status: 'ok',
      apiVersion: UNITY_API_VERSION,
      aiMode: engine.aiConfiguredMode,
      demoMode: (process.env.DEMO_MODE ?? 'true').toLowerCase() === 'true',
      seed: engine.seed,
      sessions: engine.sessionCount
    }));

    app.get(`${prefix}/bootstrap`, async (request) => unityOk(request, {
      apiVersion: UNITY_API_VERSION,
      minimumClientVersion: '0.1.0',
      serverAuthority: true,
      demoMode: (process.env.DEMO_MODE ?? 'true').toLowerCase() === 'true',
      aiMode: engine.aiConfiguredMode,
      seed: engine.seed,
      professions: engine.listProfessions(),
      workChoices: {
        frames: ['lightweight', 'balanced', 'reinforced'],
        powertrains: ['efficient', 'standard', 'performance'],
        softwareModes: ['safe', 'adaptive', 'aggressive']
      },
      endpoints: {
        career: `${prefix}/career`,
        start: `${prefix}/start`,
        stateTemplate: `${prefix}/sessions/{sessionId}/state`,
        contractTemplate: `${prefix}/sessions/{sessionId}/contracts/{contractId}/accept`,
        workPreviewTemplate: `${prefix}/sessions/{sessionId}/work/preview`,
        workCompleteTemplate: `${prefix}/sessions/{sessionId}/work/complete`,
        deliverTemplate: `${prefix}/sessions/{sessionId}/deliver`,
        companyTemplate: `${prefix}/sessions/{sessionId}/company`,
        newsTemplate: `${prefix}/sessions/{sessionId}/news`,
        historyTemplate: `${prefix}/sessions/{sessionId}/history`,
        socketPath: '/socket.io',
        socketStateEvent: 'unity:state'
      }
    }));

    app.post(`${prefix}/career`, async (request) => {
      const body = careerBodySchema.parse(request.body);
      const result = await engine.analyzeCareer(body.dream);
      return unityOk(request, {
        career: result.career,
        aiMode: result.aiMode,
        diagnostics: result.career.diagnostics ?? null
      });
    });

    app.post(`${prefix}/start`, async (request) => {
      const body = startBodySchema.parse(request.body);
      const key = requestKey(request, body.idempotencyKey, 'unity-start', {
        nickname: body.nickname,
        dream: body.dream
      });
      const snapshot = await engine.createSession({
        nickname: body.nickname,
        dream: body.dream,
        idempotencyKey: key
      });
      broadcastSnapshot(snapshot);
      return unityOk(request, toUnityStateDto(snapshot));
    });

    app.get(`${prefix}/sessions/:id/state`, async (request) => {
      const { id } = sessionParamsSchema.parse(request.params);
      return unityOk(request, toUnityStateDto(engine.getSnapshot(id)));
    });

    app.get(`${prefix}/state/:id`, async (request) => {
      const { id } = sessionParamsSchema.parse(request.params);
      return unityOk(request, toUnityStateDto(engine.getSnapshot(id)));
    });

    app.post(`${prefix}/sessions/:id/contracts/:contractId/accept`, async (request) => {
      const { id, contractId } = contractParamsSchema.parse(request.params);
      const body = mutationBodySchema.parse(request.body ?? {});
      const key = requestKey(request, body.idempotencyKey as string | undefined, 'unity-accept-contract', { id, contractId });
      const snapshot = engine.acceptContract(id, contractId, key);
      broadcastSnapshot(snapshot);
      return unityOk(request, toUnityStateDto(snapshot));
    });

    app.post(`${prefix}/sessions/:id/work/preview`, async (request) => {
      const { id } = sessionParamsSchema.parse(request.params);
      const body = previewBodySchema.parse(request.body);
      const choice = workChoiceSchema.parse(body);
      const key = requestKey(request, body.idempotencyKey, 'unity-preview-work', { id, choice });
      const snapshot = engine.previewWork(id, choice, key);
      broadcastSnapshot(snapshot);
      return unityOk(request, toUnityStateDto(snapshot));
    });

    app.post(`${prefix}/sessions/:id/work/complete`, async (request) => {
      const { id } = sessionParamsSchema.parse(request.params);
      const body = mutationBodySchema.parse(request.body ?? {});
      const key = requestKey(request, body.idempotencyKey as string | undefined, 'unity-complete-work', { id });
      const snapshot = engine.completeWork(id, key);
      broadcastSnapshot(snapshot);
      return unityOk(request, toUnityStateDto(snapshot));
    });

    app.post(`${prefix}/sessions/:id/deliver`, async (request) => {
      const { id } = sessionParamsSchema.parse(request.params);
      const body = mutationBodySchema.parse(request.body ?? {});
      const key = requestKey(request, body.idempotencyKey as string | undefined, 'unity-deliver', { id });
      const snapshot = await engine.deliver(id, key);
      broadcastSnapshot(snapshot);
      return unityOk(request, toUnityStateDto(snapshot));
    });

    app.post(`${prefix}/sessions/:id/company`, async (request) => {
      const { id } = sessionParamsSchema.parse(request.params);
      const body = companyBodySchema.parse(request.body);
      const company = companySchema.parse(body);
      const key = requestKey(request, body.idempotencyKey, 'unity-create-company', { id, name: company.name });
      const snapshot = engine.createCompany(id, company, key);
      broadcastSnapshot(snapshot);
      return unityOk(request, toUnityStateDto(snapshot));
    });

    app.get(`${prefix}/sessions/:id/news`, async (request) => {
      const { id } = sessionParamsSchema.parse(request.params);
      const snapshot = engine.getSnapshot(id);
      return unityOk(request, {
        sessionId: id,
        cityTick: snapshot.city.tick,
        latest: snapshot.news[0] ?? null,
        items: snapshot.news,
        hasMore: false
      });
    });

    app.get(`${prefix}/sessions/:id/history`, async (request) => {
      const { id } = sessionParamsSchema.parse(request.params);
      const snapshot = engine.getSnapshot(id);
      return unityOk(request, {
        sessionId: id,
        playerId: snapshot.player?.id ?? null,
        items: snapshot.player?.lifeEvents ?? [],
        hasMore: false
      });
    });
  };

  registerPrefix('/api/unity');
  registerPrefix('/api/unity/v1');
};
