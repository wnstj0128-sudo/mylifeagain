import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { GameSnapshot, WorkChoice } from '@second-life/shared';
import { api, ApiError, createIdempotencyKey } from './api/client';
import { CareerReview } from './components/CareerReview';
import { CityDashboard } from './components/CityDashboard';
import { GameShell } from './components/GameShell';
import { CompanyLaunch, DeliveryResult, NewsAndLife, VehiclePreview } from './components/JourneyResults';
import { Onboarding } from './components/Onboarding';
import { WorkStudio } from './components/WorkStudio';
import type { AppView } from './lib/flow';
import { VIEW_ORDER } from './lib/flow';

type ConnectionState = 'checking' | 'online' | 'offline';

const readableError = (error: unknown): string =>
  error instanceof ApiError
    ? error.message
    : '예상하지 못한 문제가 발생했습니다. 진행 내용은 그대로 보존되어 있으니 다시 시도해 주세요.';

const reportDevError = (context: string, error: unknown): void => {
  if (!import.meta.env.DEV) return;
  const detail = error instanceof ApiError
    ? { name: error.name, code: error.code, status: error.status, message: error.message }
    : { name: error instanceof Error ? error.name : 'UnknownError', message: readableError(error) };
  console.error('[second-life-error]', { context, ...detail });
};

export default function App() {
  const [view, setView] = useState<AppView>('landing');
  const [maxView, setMaxView] = useState<AppView>('landing');
  const [snapshot, setSnapshot] = useState<GameSnapshot>();
  const [lastChoice, setLastChoice] = useState<WorkChoice>();
  const [productReady, setProductReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const [connection, setConnection] = useState<ConnectionState>('checking');
  const [retryAction, setRetryAction] = useState<() => void>(() => () => undefined);
  const busyRef = useRef(false);

  const unlock = useCallback((nextView: AppView) => {
    setMaxView((current) =>
      VIEW_ORDER.indexOf(nextView) > VIEW_ORDER.indexOf(current) ? nextView : current
    );
  }, []);

  const checkConnection = useCallback(async () => {
    setConnection('checking');
    try {
      await api.health();
      setConnection('online');
      setError(undefined);
    } catch (connectionError) {
      reportDevError('health-check', connectionError);
      setConnection('offline');
      setError(readableError(connectionError));
    }
  }, []);

  useEffect(() => {
    void checkConnection();
  }, [checkConnection]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [view]);

  const execute = useCallback(async <T,>(
    action: () => Promise<T>,
    onSuccess: (value: T) => void
  ) => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setError(undefined);
    setRetryAction(() => () => void execute(action, onSuccess));
    try {
      const result = await action();
      setConnection('online');
      onSuccess(result);
    } catch (actionError) {
      reportDevError('game-action', actionError);
      const parsed = readableError(actionError);
      setError(parsed);
      if (actionError instanceof ApiError && ['NETWORK_ERROR', 'TIMEOUT'].includes(actionError.code)) {
        setConnection('offline');
      }
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }, []);

  const createLife = (nickname: string, dream: string) => {
    const idempotencyKey = createIdempotencyKey('session');
    void execute(
      () => api.createSession(nickname, dream, idempotencyKey),
      (nextSnapshot) => {
        if (!nextSnapshot.player?.career) {
          setError('AI 직업 분석 결과가 비어 있습니다. 같은 입력으로 다시 분석해 주세요.');
          return;
        }
        setSnapshot(nextSnapshot);
        setView('career');
        unlock('career');
      }
    );
  };

  const acceptContract = (contractId: string) => {
    if (!snapshot) return;
    const idempotencyKey = createIdempotencyKey('accept-contract');
    void execute(
      () => api.acceptContract(snapshot.sessionId, contractId, idempotencyKey),
      (nextSnapshot) => {
        setSnapshot(nextSnapshot);
        setView('work');
        unlock('work');
      }
    );
  };

  const previewWork = (choice: WorkChoice) => {
    if (!snapshot) return;
    setLastChoice(choice);
    const idempotencyKey = createIdempotencyKey('preview-work');
    void execute(
      () => api.previewWork(snapshot.sessionId, choice, snapshot, idempotencyKey),
      ({ snapshot: nextSnapshot, preview }) => {
        setSnapshot({ ...nextSnapshot, draftWork: preview });
        setProductReady(false);
        setView('preview');
        unlock('preview');
      }
    );
  };

  const produce = () => {
    if (!snapshot || !lastChoice) return;
    const idempotencyKey = createIdempotencyKey('complete-work');
    void execute(
      () => api.completeWork(snapshot.sessionId, lastChoice, idempotencyKey),
      (nextSnapshot) => {
        setSnapshot(nextSnapshot);
        setProductReady(true);
      }
    );
  };

  const deliver = () => {
    if (!snapshot) return;
    const idempotencyKey = createIdempotencyKey('deliver');
    void execute(
      () => api.deliver(snapshot.sessionId, idempotencyKey),
      (nextSnapshot) => {
        setSnapshot(nextSnapshot);
        setView('result');
        unlock('result');
      }
    );
  };

  const createCompany = (name: string) => {
    if (!snapshot) return;
    const idempotencyKey = createIdempotencyKey('company');
    void execute(
      () => api.createCompany(snapshot.sessionId, name, idempotencyKey),
      (nextSnapshot) => {
        setSnapshot(nextSnapshot);
        requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: 'auto' }));
      }
    );
  };

  const navigate = (destination: AppView) => {
    if (VIEW_ORDER.indexOf(destination) <= VIEW_ORDER.indexOf(maxView) || destination === 'city') {
      setError(undefined);
      setView(destination);
    }
  };

  const activeContract = useMemo(() => {
    if (!snapshot) return undefined;
    return snapshot.contracts.find((contract) => contract.id === snapshot.activeContractId)
      ?? snapshot.contracts.find((contract) => contract.status !== 'OFFERED')
      ?? snapshot.contracts[0];
  }, [snapshot]);

  if (view === 'landing' || !snapshot?.player) {
    return (
      <Onboarding
        busy={busy}
        error={error}
        connection={connection}
        onSubmit={createLife}
        onRetryConnection={() => void checkConnection()}
      />
    );
  }

  if (view === 'career' && snapshot.player.career) {
    return (
      <CareerReview
        career={snapshot.player.career}
        nickname={snapshot.player.nickname}
        dream={snapshot.player.dream}
        aiMode={snapshot.aiMode}
        onConfirm={() => { setView('city'); unlock('city'); }}
        onRestart={() => {
          setSnapshot(undefined);
          setLastChoice(undefined);
          setProductReady(false);
          setView('landing');
          setMaxView('landing');
          setError(undefined);
          setRetryAction(() => () => undefined);
        }}
      />
    );
  }

  let content;
  switch (view) {
    case 'city':
      content = <CityDashboard snapshot={snapshot} busy={busy} error={error} onAcceptContract={acceptContract} onRetry={retryAction} />;
      break;
    case 'work':
      content = <WorkStudio contract={activeContract} cash={snapshot.player.cash} busy={busy} error={error} onPreview={previewWork} onRetry={retryAction} />;
      break;
    case 'preview':
      content = snapshot.draftWork ? (
        <VehiclePreview preview={snapshot.draftWork} snapshot={snapshot} productReady={productReady} busy={busy} error={error} onProduce={produce} onDeliver={deliver} onRetry={retryAction} />
      ) : (
        <WorkStudio contract={activeContract} cash={snapshot.player.cash} busy={busy} error="시뮬레이션 결과가 없어 설계 단계로 돌아왔습니다." onPreview={previewWork} onRetry={() => setView('work')} />
      );
      break;
    case 'result':
      content = <DeliveryResult snapshot={snapshot} contract={activeContract} onContinue={() => { setView('news'); unlock('news'); }} />;
      break;
    case 'news':
      content = <NewsAndLife snapshot={snapshot} onContinue={() => { setView('company'); unlock('company'); }} />;
      break;
    case 'company':
      content = <CompanyLaunch snapshot={snapshot} busy={busy} error={error} onCreate={createCompany} onRetry={retryAction} />;
      break;
    default:
      content = <CityDashboard snapshot={snapshot} busy={busy} error={error} onAcceptContract={acceptContract} onRetry={retryAction} />;
  }

  return <GameShell snapshot={snapshot} view={view} maxView={maxView} onNavigate={navigate}>{content}</GameShell>;
}
