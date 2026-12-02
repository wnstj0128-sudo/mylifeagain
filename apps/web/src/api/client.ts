import type {
  ApiEnvelope,
  GameSnapshot,
  ProfessionDefinition,
  WorkChoice,
  WorkPreview
} from '@second-life/shared';

const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, '') ?? '';
const REQUEST_TIMEOUT_MS = 12_000;

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(message: string, status = 0, code = 'NETWORK_ERROR') {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

const isEnvelope = <T>(value: unknown): value is ApiEnvelope<T> =>
  typeof value === 'object' && value !== null && 'ok' in value;

const request = async <T>(path: string, init?: RequestInit): Promise<T> => {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(`${API_BASE}${path}`, {
      ...init,
      headers: {
        Accept: 'application/json',
        ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
        ...init?.headers
      },
      signal: controller.signal
    });

    const contentType = response.headers.get('content-type') ?? '';
    const payload: unknown = contentType.includes('application/json')
      ? await response.json()
      : await response.text();

    if (!response.ok) {
      const apiMessage =
        isEnvelope<T>(payload) && payload.error?.message
          ? payload.error.message
          : `요청을 처리하지 못했습니다. (HTTP ${response.status})`;
      const apiCode = isEnvelope<T>(payload) ? payload.error?.code : undefined;
      throw new ApiError(apiMessage, response.status, apiCode ?? 'HTTP_ERROR');
    }

    if (isEnvelope<T>(payload)) {
      if (!payload.ok || payload.data === undefined) {
        throw new ApiError(
          payload.error?.message ?? '서버 응답을 확인할 수 없습니다.',
          response.status,
          payload.error?.code ?? 'INVALID_RESPONSE'
        );
      }
      return payload.data;
    }

    return payload as T;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new ApiError('도시 AI의 응답이 늦어지고 있습니다. 잠시 후 다시 시도해 주세요.', 0, 'TIMEOUT');
    }
    throw new ApiError(
      '리버스 시티 서버에 연결할 수 없습니다. 서버 실행 상태를 확인한 뒤 다시 시도해 주세요.',
      0,
      'NETWORK_ERROR'
    );
  } finally {
    window.clearTimeout(timeout);
  }
};

type SnapshotResponse = GameSnapshot | { snapshot: GameSnapshot };
type PreviewResponse =
  | GameSnapshot
  | WorkPreview
  | { snapshot: GameSnapshot; preview?: WorkPreview }
  | { workPreview: WorkPreview; snapshot?: GameSnapshot };

export const unpackSnapshot = (response: SnapshotResponse): GameSnapshot =>
  'snapshot' in response ? response.snapshot : response;

const isWorkPreview = (value: unknown): value is WorkPreview =>
  typeof value === 'object' && value !== null &&
  'topSpeed' in value && 'fitScore' in value && 'productionCost' in value;

export const unpackPreview = (
  response: PreviewResponse,
  currentSnapshot: GameSnapshot
): { snapshot: GameSnapshot; preview: WorkPreview } => {
  if ('sessionId' in response) {
    if (!response.draftWork) throw new ApiError('차량 테스트 결과가 비어 있습니다.', 200, 'MISSING_PREVIEW');
    return { snapshot: response, preview: response.draftWork };
  }

  if ('snapshot' in response && response.snapshot) {
    const preview =
      ('preview' in response ? response.preview : undefined) ?? response.snapshot.draftWork;
    if (!preview) throw new ApiError('차량 테스트 결과가 비어 있습니다.', 200, 'MISSING_PREVIEW');
    return { snapshot: response.snapshot, preview };
  }

  if ('workPreview' in response) {
    return {
      snapshot: response.snapshot ?? { ...currentSnapshot, draftWork: response.workPreview },
      preview: response.workPreview
    };
  }

  if (isWorkPreview(response)) {
    return { snapshot: { ...currentSnapshot, draftWork: response }, preview: response };
  }

  throw new ApiError('차량 테스트 결과의 형식을 확인할 수 없습니다.', 200, 'INVALID_PREVIEW');
};

export const createIdempotencyKey = (action: string): string => {
  const randomPart = globalThis.crypto?.randomUUID?.()
    ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
  return `${action}-${randomPart}`;
};

const post = <T>(path: string, body: Record<string, unknown>): Promise<T> =>
  request<T>(path, { method: 'POST', body: JSON.stringify(body) });

export const api = {
  health: () => request<{ status: string; aiMode?: string }>('/api/health'),
  professions: () => request<ProfessionDefinition[]>('/api/professions'),
  createSession: (nickname: string, dream: string, idempotencyKey = createIdempotencyKey('session')) =>
    post<SnapshotResponse>('/api/sessions', {
      nickname,
      dream,
      idempotencyKey
    }).then(unpackSnapshot),
  getSession: (sessionId: string) =>
    request<SnapshotResponse>(`/api/sessions/${encodeURIComponent(sessionId)}`).then(unpackSnapshot),
  acceptContract: (sessionId: string, contractId: string, idempotencyKey = createIdempotencyKey('accept-contract')) =>
    post<SnapshotResponse>(
      `/api/sessions/${encodeURIComponent(sessionId)}/contracts/${encodeURIComponent(contractId)}/accept`,
      { idempotencyKey }
    ).then(unpackSnapshot),
  previewWork: (sessionId: string, choice: WorkChoice, currentSnapshot: GameSnapshot, idempotencyKey = createIdempotencyKey('preview-work')) =>
    post<PreviewResponse>(`/api/sessions/${encodeURIComponent(sessionId)}/work/preview`, {
      ...choice,
      idempotencyKey
    }).then((response) => unpackPreview(response, currentSnapshot)),
  completeWork: (sessionId: string, choice: WorkChoice, idempotencyKey = createIdempotencyKey('complete-work')) =>
    post<SnapshotResponse>(`/api/sessions/${encodeURIComponent(sessionId)}/work/complete`, {
      ...choice,
      idempotencyKey
    }).then(unpackSnapshot),
  deliver: (sessionId: string, idempotencyKey = createIdempotencyKey('deliver')) =>
    post<SnapshotResponse>(`/api/sessions/${encodeURIComponent(sessionId)}/deliver`, {
      idempotencyKey
    }).then(unpackSnapshot),
  createCompany: (sessionId: string, name: string, idempotencyKey = createIdempotencyKey('company')) =>
    post<SnapshotResponse>(`/api/sessions/${encodeURIComponent(sessionId)}/company`, {
      name,
      idempotencyKey
    }).then(unpackSnapshot)
};
