import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import cors from '@fastify/cors';
import fastifyStatic from '@fastify/static';
import { companySchema, onboardingSchema, workChoiceSchema, type ApiEnvelope, type GameSnapshot } from '@second-life/shared';
import Fastify, { type FastifyInstance, type FastifyRequest } from 'fastify';
import { Server as SocketServer } from 'socket.io';
import { z, ZodError } from 'zod';
import { createGameEngine, GameEngine, GameRuleError } from './game-engine.js';
import { registerSocietyApi } from './society-api.js';
import {
  createPrismaSocietyPersistence,
  createSocietyRuntime,
  shouldEnableSocietyPersistence,
  type ResilientSocietyPersistence,
  type SocietyRuntime
} from './society/index.js';
import { registerUnityApi, toUnityStateDto } from './unity-api.js';

const idempotencyKeySchema = z.string().trim().min(8).max(160).optional();
const sessionBodySchema = onboardingSchema.extend({ idempotencyKey: idempotencyKeySchema });
const mutationBodySchema = z.object({ idempotencyKey: idempotencyKeySchema }).passthrough();
const previewBodySchema = workChoiceSchema.extend({ idempotencyKey: idempotencyKeySchema });
const companyBodySchema = companySchema.extend({ idempotencyKey: idempotencyKeySchema });
const sessionParamsSchema = z.object({ id: z.string().min(1).max(100) });
const contractParamsSchema = z.object({
  id: z.string().min(1).max(100),
  contractId: z.string().min(1).max(180)
});
const moveSchema = z.object({
  sessionId: z.string().min(1).max(100),
  x: z.number().finite().min(0).max(4_096),
  y: z.number().finite().min(0).max(4_096)
});

export interface BuildAppOptions {
  engine?: GameEngine;
  societyRuntime?: SocietyRuntime;
  societyPersistence?: ResilientSocietyPersistence | false;
  societyTickSeconds?: number;
  allowManualSocietyTick?: boolean;
  logger?: boolean;
  staticDir?: string | false;
}

interface PresenceState {
  sessionId: string;
  nickname: string;
  x: number;
  y: number;
}

const ok = <T>(data: T): ApiEnvelope<T> => ({ ok: true, data });

const errorPayload = (
  request: FastifyRequest,
  code: string,
  message: string,
  retryable: boolean,
  details: Array<{ field: string; issue: string }> = []
): object => {
  const error = { code, message };
  if (!request.url.startsWith('/api/unity')) return { ok: false, error };
  return {
    ok: false,
    error: { ...error, retryable, requestId: request.id, details },
    meta: { apiVersion: 'unity-1', requestId: request.id }
  };
};

const defaultKey = (operation: string, value: unknown): string =>
  `${operation}-${createHash('sha256').update(JSON.stringify(value)).digest('hex').slice(0, 24)}`;

const idempotencyKey = (
  request: FastifyRequest,
  bodyKey: string | undefined,
  operation: string,
  input: unknown
): string => {
  const header = request.headers['idempotency-key'] ?? request.headers['x-idempotency-key'];
  const headerValue = Array.isArray(header) ? header[0] : header;
  return bodyKey ?? headerValue ?? defaultKey(operation, input);
};

const findStaticDir = (explicit: string | false | undefined): string | undefined => {
  if (explicit === false) return undefined;
  if (typeof explicit === 'string') return resolve(explicit);
  if (process.env.STATIC_DIR) return resolve(process.env.STATIC_DIR);

  const moduleDir = dirname(fileURLToPath(import.meta.url));
  const candidates = [
    resolve(process.cwd(), 'apps/web/dist'),
    resolve(process.cwd(), '../web/dist'),
    resolve(moduleDir, '../../web/dist')
  ];
  return candidates.find((candidate) => existsSync(resolve(candidate, 'index.html')));
};

export const buildApp = async (options: BuildAppOptions = {}): Promise<FastifyInstance> => {
  const allowedOrigins = [process.env.CORS_ORIGIN, process.env.WEB_ORIGIN, process.env.UNITY_ORIGIN]
    .filter((value): value is string => Boolean(value?.trim()))
    .flatMap((value) => value.split(','))
    .map((origin) => origin.trim())
    .filter((origin, index, values) => origin.length > 0 && values.indexOf(origin) === index);
  const corsOrigin = allowedOrigins.length > 0 ? allowedOrigins : true;
  const app = Fastify({
    logger: options.logger
      ? {
          level: process.env.LOG_LEVEL ?? 'info',
          redact: ['req.headers.authorization', 'req.headers.cookie', 'body.apiKey', 'body.token', 'body.password']
        }
      : false,
    bodyLimit: 64 * 1024
  });
  const engine = options.engine ?? createGameEngine();
  const io = new SocketServer(app.server, {
    cors: { origin: corsOrigin },
    transports: ['websocket', 'polling'],
    maxHttpBufferSize: 32 * 1024
  });
  const societySeed = Number(process.env.DEMO_SEED ?? engine.seed);
  const societyPersistence = options.societyPersistence === false
    ? undefined
    : options.societyPersistence
      ?? (!options.societyRuntime && shouldEnableSocietyPersistence()
        ? createPrismaSocietyPersistence(({ operation, error }) => {
            app.log.warn({ err: error, operation }, 'society persistence unavailable; continuing in-memory');
          })
        : undefined);
  const restoredSocietyState = options.societyRuntime
    ? undefined
    : await societyPersistence?.restore(societySeed);
  const societyRuntime = options.societyRuntime ?? createSocietyRuntime({
    seed: societySeed,
    ...(restoredSocietyState ? { initialState: restoredSocietyState } : {}),
    ...(options.societyTickSeconds !== undefined ? { tickSeconds: options.societyTickSeconds } : {})
  });
  const unsubscribeSocietyTick = societyRuntime.subscribe(({ state, report }) => {
    societyPersistence?.enqueue({ state, report });
    io.to('reverse-city').emit('society:tick', {
      tick: state.tick,
      metrics: report.metrics,
      latestNews: state.news[0],
      ranking: state.rankings.slice(0, 5)
    });
  });
  const presence = new Map<string, PresenceState>();

  await app.register(cors, {
    origin: corsOrigin,
    methods: ['GET', 'POST', 'OPTIONS']
  });

  const broadcastSnapshot = (snapshot: GameSnapshot): void => {
    io.to(`session:${snapshot.sessionId}`).emit('game:snapshot', snapshot);
    io.to(`session:${snapshot.sessionId}`).emit('unity:state', toUnityStateDto(snapshot));
    io.to('reverse-city').emit('city:activity', {
      sessionId: snapshot.sessionId,
      tick: snapshot.city.tick,
      socialFund: snapshot.city.socialFund,
      latestNews: snapshot.news[0]
    });
  };

  io.on('connection', (socket) => {
    socket.emit('server:ready', { city: 'reverse-city', seed: engine.seed, aiMode: engine.aiConfiguredMode });

    socket.on('city:join', (payload: unknown, acknowledge?: (response: unknown) => void) => {
      try {
        const { id: sessionId } = sessionParamsSchema.parse({ id: (payload as { sessionId?: unknown })?.sessionId });
        const snapshot = engine.getSnapshot(sessionId);
        const player = snapshot.player;
        if (!player) throw new GameRuleError('PLAYER_NOT_FOUND', '플레이어 상태를 찾을 수 없습니다.', 404);
        socket.join('reverse-city');
        socket.join(`session:${sessionId}`);
        socket.data.sessionId = sessionId;
        presence.set(socket.id, { sessionId, nickname: player.nickname, x: 340, y: 260 });
        socket.emit('game:snapshot', snapshot);
        io.to('reverse-city').emit('presence:update', [...presence.values()]);
        acknowledge?.({ ok: true, sessionId });
      } catch (error) {
        const message = error instanceof Error ? error.message : '도시 입장에 실패했습니다.';
        acknowledge?.({ ok: false, error: { code: 'JOIN_FAILED', message } });
      }
    });

    socket.on('player:move', (payload: unknown) => {
      const parsed = moveSchema.safeParse(payload);
      if (!parsed.success || socket.data.sessionId !== parsed.data.sessionId) return;
      const current = presence.get(socket.id);
      if (!current) return;
      current.x = parsed.data.x;
      current.y = parsed.data.y;
      socket.to('reverse-city').emit('player:moved', clonePresence(current));
    });

    socket.on('disconnect', () => {
      presence.delete(socket.id);
      io.to('reverse-city').emit('presence:update', [...presence.values()]);
    });
  });

  registerUnityApi(app, { engine, broadcastSnapshot });
  const demoMode = (process.env.DEMO_MODE ?? 'true').toLowerCase() === 'true';
  const manualSocietyTickAllowed = options.allowManualSocietyTick
    ?? (demoMode || process.env.NODE_ENV !== 'production');
  registerSocietyApi(app, {
    runtime: societyRuntime,
    manualTickAllowed: manualSocietyTickAllowed
  });

  app.get('/api/health', async () => ok({
    status: 'ok',
    aiMode: engine.aiConfiguredMode,
    demoMode,
    seed: engine.seed,
    sessions: engine.sessionCount,
    societyTick: societyRuntime.tick,
    societyTimerActive: societyRuntime.timerActive,
    societyPersistence: societyPersistence?.status ?? 'disabled',
    societyRestored: Boolean(restoredSocietyState)
  }));

  app.get('/api/professions', async () => ok(engine.listProfessions()));

  app.post('/api/sessions', async (request) => {
    const body = sessionBodySchema.parse(request.body);
    const key = idempotencyKey(request, body.idempotencyKey, 'create-session', { nickname: body.nickname, dream: body.dream });
    const snapshot = await engine.createSession({ nickname: body.nickname, dream: body.dream, idempotencyKey: key });
    broadcastSnapshot(snapshot);
    return ok(snapshot);
  });

  app.get('/api/sessions/:id', async (request) => {
    const { id } = sessionParamsSchema.parse(request.params);
    return ok(engine.getSnapshot(id));
  });

  app.post('/api/sessions/:id/contracts/:contractId/accept', async (request) => {
    const { id, contractId } = contractParamsSchema.parse(request.params);
    const body = mutationBodySchema.parse(request.body ?? {});
    const key = idempotencyKey(request, body.idempotencyKey as string | undefined, 'accept-contract', { id, contractId });
    const snapshot = engine.acceptContract(id, contractId, key);
    broadcastSnapshot(snapshot);
    return ok(snapshot);
  });

  app.post('/api/sessions/:id/work/preview', async (request) => {
    const { id } = sessionParamsSchema.parse(request.params);
    const body = previewBodySchema.parse(request.body);
    const key = idempotencyKey(request, body.idempotencyKey, 'preview-work', { id, ...body, idempotencyKey: undefined });
    const snapshot = engine.previewWork(id, body, key);
    broadcastSnapshot(snapshot);
    return ok(snapshot);
  });

  app.post('/api/sessions/:id/work/complete', async (request) => {
    const { id } = sessionParamsSchema.parse(request.params);
    const body = mutationBodySchema.parse(request.body ?? {});
    const key = idempotencyKey(request, body.idempotencyKey as string | undefined, 'complete-work', { id });
    const snapshot = engine.completeWork(id, key);
    broadcastSnapshot(snapshot);
    return ok(snapshot);
  });

  app.post('/api/sessions/:id/deliver', async (request) => {
    const { id } = sessionParamsSchema.parse(request.params);
    const body = mutationBodySchema.parse(request.body ?? {});
    const key = idempotencyKey(request, body.idempotencyKey as string | undefined, 'deliver', { id });
    const snapshot = await engine.deliver(id, key);
    broadcastSnapshot(snapshot);
    return ok(snapshot);
  });

  app.post('/api/sessions/:id/company', async (request) => {
    const { id } = sessionParamsSchema.parse(request.params);
    const body = companyBodySchema.parse(request.body);
    const key = idempotencyKey(request, body.idempotencyKey, 'create-company', { id, name: body.name });
    const snapshot = engine.createCompany(id, body, key);
    broadcastSnapshot(snapshot);
    return ok(snapshot);
  });

  app.post('/api/demo/reset', async () => {
    const result = engine.reset();
    io.to('reverse-city').emit('demo:reset', result);
    return ok(result);
  });

  const staticDir = findStaticDir(options.staticDir);
  if (staticDir && existsSync(resolve(staticDir, 'index.html'))) {
    await app.register(fastifyStatic, { root: staticDir, prefix: '/' });
    const indexHtml = readFileSync(resolve(staticDir, 'index.html'), 'utf8');
    app.setNotFoundHandler((request, reply) => {
      if (request.method === 'GET' && !request.url.startsWith('/api/') && request.headers.accept?.includes('text/html')) {
        return reply.type('text/html; charset=utf-8').send(indexHtml);
      }
      return reply.status(404).send(errorPayload(request, 'NOT_FOUND', '요청한 경로를 찾을 수 없습니다.', false));
    });
  } else {
    app.setNotFoundHandler((request, reply) =>
      reply.status(404).send(errorPayload(request, 'NOT_FOUND', '요청한 경로를 찾을 수 없습니다.', false))
    );
  }

  app.setErrorHandler((error, request, reply) => {
    if (error instanceof ZodError) {
      const details = error.issues.map((issue) => ({
        field: issue.path.join('.') || 'request',
        issue: issue.message
      }));
      return reply.status(400).send({
        ...errorPayload(
          request,
          'VALIDATION_ERROR',
          error.issues[0]?.message ?? '입력 형식을 확인해 주세요.',
          false,
          details
        )
      });
    }
    if (error instanceof GameRuleError) {
      const retryable = error.statusCode >= 500 || error.code === 'DELIVERY_IN_PROGRESS';
      return reply.status(error.statusCode).send(errorPayload(request, error.code, error.message, retryable));
    }
    request.log.error({ err: error }, 'request failed');
    return reply.status(500).send(
      errorPayload(request, 'INTERNAL_ERROR', '도시 서버가 요청을 처리하지 못했습니다. 다시 시도해 주세요.', true)
    );
  });

  app.addHook('onClose', async () => {
    societyRuntime.stop();
    unsubscribeSocietyTick();
    await new Promise<void>((resolveClose) => io.close(() => resolveClose()));
    await societyPersistence?.close();
  });
  return app;
};

const clonePresence = (value: PresenceState): PresenceState => ({ ...value });
