import type { GameSnapshot } from '@second-life/shared';
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { AppView } from '../lib/flow';
import { phaseLabel, viewProgress, VIEW_ORDER } from '../lib/flow';
import { formatCredits } from '../lib/format';
import { Icon, type IconName } from './Ui';
import type { WorldEvent } from './CityMap';

const CityMap = lazy(() => import('./CityMap').then((module) => ({ default: module.CityMap })));

interface GameShellProps {
  snapshot: GameSnapshot;
  view: AppView;
  maxView: AppView;
  children: ReactNode;
  onNavigate: (view: AppView) => void;
}

const NAV_ITEMS: Array<{ view: AppView; label: string; icon: IconName }> = [
  { view: 'city', label: '도시', icon: 'city' },
  { view: 'work', label: '작업', icon: 'briefcase' },
  { view: 'news', label: '뉴스·기록', icon: 'news' },
  { view: 'company', label: '회사', icon: 'building' }
];

export function LegacyGameShell({ snapshot, view, maxView, children, onNavigate }: GameShellProps) {
  const player = snapshot.player;
  if (!player) return null;
  const maxIndex = VIEW_ORDER.indexOf(maxView);
  const currentGoal = player.currentGoal || player.career?.shortTermGoal || '도시에서 첫 기회를 찾아보세요.';

  return (
    <div className="game-shell">
      <header className="game-header">
        <button className="brand game-brand" type="button" onClick={() => onNavigate('city')} aria-label="도시 홈으로">
          <span className="brand-seal"><Icon name="spark" size={17} /></span>
          <span><b>인생 2회차</b><small>REVERSE CITY · {snapshot.city.tick.toString().padStart(4, '0')}</small></span>
        </button>
        <nav className="main-nav" aria-label="주요 화면">
          {NAV_ITEMS.map((item) => {
            const itemIndex = VIEW_ORDER.indexOf(item.view);
            const unlocked = itemIndex <= maxIndex || item.view === 'city';
            const active = item.view === view || (item.view === 'work' && ['preview'].includes(view));
            return (
              <button
                key={item.view}
                className={active ? 'is-active' : ''}
                type="button"
                disabled={!unlocked}
                onClick={() => onNavigate(item.view)}
                aria-current={active ? 'page' : undefined}
              >
                <Icon name={item.icon} size={18} />{item.label}
                {!unlocked ? <small>잠김</small> : null}
              </button>
            );
          })}
        </nav>
        <div className="player-chip">
          <span>{player.nickname.slice(0, 1)}</span>
          <div><b>{player.nickname}</b><small>{player.career?.displayTitle ?? '새 시민'}</small></div>
          <i className={`ai-signal is-${snapshot.aiMode}`} title={`AI 모드: ${snapshot.aiMode}`} />
        </div>
      </header>

      <section className="status-hud" aria-label="플레이어 상태">
        <div className="hud-identity"><span>현재 직업</span><b><Icon name="briefcase" size={17} />{player.career?.displayTitle ?? '분석 중'}</b></div>
        <div className="hud-stat"><Icon name="coin" /><span>보유 크레딧<small><b>{formatCredits(player.cash)}</b> CC</small></span></div>
        <div className="hud-stat"><Icon name="energy" /><span>에너지<small><b>{player.energy}</b> / 100</small></span></div>
        <div className="hud-stat"><Icon name="star" /><span>평판<small><b>{player.reputation}</b> / 100</small></span></div>
        <div className="hud-goal"><Icon name="target" /><span>현재 목표<small>{currentGoal}</small></span></div>
        <div className="hud-alert"><span className="live-dot" /> 새 사건 <b>{snapshot.contracts.filter((contract) => contract.status === 'OFFERED').length + 1}</b></div>
      </section>

      <div className="journey-strip">
        <div><span>{phaseLabel[view]}</span><small>첫 인생 루프 진행률 {viewProgress(view)}%</small></div>
        <div className="journey-track" aria-label={`온보딩 진행률 ${viewProgress(view)}%`}><i style={{ width: `${viewProgress(view)}%` }} /></div>
      </div>

      <main id="main-content" className="game-main">{children}</main>

      <footer className="game-footer">
        <span>REVERSE CITY ADMINISTRATION SYSTEM</span>
        <span><i className="live-dot" /> 도시 시뮬레이션 정상 · AI {snapshot.aiMode.toUpperCase()}</span>
      </footer>
    </div>
  );
}

interface WorldLogEntry {
  id: string;
  message: string;
  kind: WorldEvent['type'];
  timestamp: string;
}

const HOTBAR_ITEMS: Array<{ key: number; label: string; icon: IconName; view?: AppView | undefined }> = [
  { key: 1, label: '도시', icon: 'city', view: 'city' },
  { key: 2, label: '계약', icon: 'briefcase', view: 'work' },
  { key: 3, label: '가방', icon: 'car' },
  { key: 4, label: '뉴스', icon: 'news', view: 'news' },
  { key: 5, label: '기록', icon: 'book', view: 'news' },
  { key: 6, label: '회사', icon: 'building', view: 'company' },
  { key: 7, label: 'AI', icon: 'ai' },
  { key: 8, label: '효과음', icon: 'shield' }
];

const worldClock = (): string => new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' });

const clampPercent = (value: number, maximum: number): number =>
  Math.max(4, Math.min(96, (value / maximum) * 100));

const emitUiTone = (): void => {
  try {
    const context = new AudioContext();
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(520, context.currentTime);
    gain.gain.setValueAtTime(0.035, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 0.09);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start();
    oscillator.stop(context.currentTime + 0.1);
    oscillator.addEventListener('ended', () => void context.close(), { once: true });
  } catch (error) {
    // Audio is optional; visual feedback remains available when a browser blocks it.
    if (import.meta.env.DEV) console.warn('[second-life-audio]', { message: error instanceof Error ? error.message : 'AudioContext unavailable' });
  }
};

export function GameShell({ snapshot, view, maxView, children, onNavigate }: GameShellProps) {
  const player = snapshot.player;
  const [selectedDistrictId, setSelectedDistrictId] = useState<string | undefined>(snapshot.city.districts[4]?.id ?? snapshot.city.districts[0]?.id);
  const [position, setPosition] = useState({ x: 1_285, y: 590 });
  const [interaction, setInteraction] = useState('WASD 또는 방향키로 도시를 탐험하세요.');
  const [soundEnabled, setSoundEnabled] = useState(false);
  const overlayScrollRef = useRef<HTMLDivElement>(null);
  const logSequenceRef = useRef(0);
  const [logs, setLogs] = useState<WorldLogEntry[]>(() => {
    const timestamp = worldClock();
    return [
      { id: 'welcome', message: '리버스 시티에 접속했습니다.', kind: 'system', timestamp },
      { id: 'director', message: snapshot.city.activeEvent.headline, kind: 'system', timestamp }
    ];
  });
  const activeContract = useMemo(
    () => snapshot.contracts.find(({ id }) => id === snapshot.activeContractId)
      ?? snapshot.contracts.find(({ status }) => status === 'OFFERED')
      ?? snapshot.contracts[0],
    [snapshot.activeContractId, snapshot.contracts]
  );
  const maxIndex = VIEW_ORDER.indexOf(maxView);

  const addLog = useCallback((event: WorldEvent) => {
    if (!event.message) return;
    logSequenceRef.current += 1;
    setLogs((current) => [
      ...current.slice(-4),
      { id: `${event.type}-${logSequenceRef.current}`, message: event.message, kind: event.type, timestamp: worldClock() }
    ]);
  }, []);

  const handleWorldEvent = useCallback((event: WorldEvent) => {
    if (event.type === 'position' && event.x !== undefined && event.y !== undefined) {
      const nextX = event.x;
      const nextY = event.y;
      setPosition((current) => current.x === nextX && current.y === nextY ? current : { x: nextX, y: nextY });
      return;
    }
    if (event.type === 'proximity') {
      setInteraction(event.message || 'WASD 또는 방향키로 도시를 탐험하세요.');
      return;
    }
    if (event.type === 'district' && event.districtId && event.districtId !== 'transit') {
      setSelectedDistrictId(event.districtId);
    }
    if (event.type === 'interaction') {
      setInteraction(event.message);
      if (event.targetId && event.targetId === activeContract?.clientId) onNavigate('city');
    }
    addLog(event);
  }, [activeContract?.clientId, addLog, onNavigate]);

  const handleDistrictSelect = useCallback((districtId: string) => {
    setSelectedDistrictId(districtId);
    const name = snapshot.city.districts.find(({ id }) => id === districtId)?.name ?? districtId;
    addLog({ type: 'district', message: `${name} 정보를 확인했습니다.`, districtId });
  }, [addLog, snapshot.city.districts]);

  const handleHotbarItem = useCallback((item: (typeof HOTBAR_ITEMS)[number]) => {
    if (item.key === 8) {
      setSoundEnabled((current) => {
        const next = !current;
        if (next) emitUiTone();
        const message = `효과음을 ${next ? '켰습니다' : '껐습니다'}.`;
        setInteraction(message);
        addLog({ type: 'system', message });
        return next;
      });
      return;
    }
    if (soundEnabled) emitUiTone();
    if (item.view) {
      const unlocked = item.view === 'city' || VIEW_ORDER.indexOf(item.view) <= maxIndex;
      if (unlocked) onNavigate(item.view);
      return;
    }
    const message = `${item.label} 기능은 다음 도시 확장에서 열립니다.`;
    setInteraction(message);
    addLog({ type: 'system', message });
  }, [addLog, maxIndex, onNavigate, soundEnabled]);

  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      const element = event.target as HTMLElement | null;
      if (element?.matches('input, textarea, [contenteditable="true"]')) return;
      const item = HOTBAR_ITEMS.find(({ key }) => String(key) === event.key);
      if (!item) return;
      event.preventDefault();
      handleHotbarItem(item);
    };
    window.addEventListener('keydown', handleShortcut);
    return () => window.removeEventListener('keydown', handleShortcut);
  }, [handleHotbarItem]);

  useEffect(() => {
    overlayScrollRef.current?.scrollTo({ top: 0, behavior: 'auto' });
  }, [view]);

  if (!player) return null;
  const currentGoal = player.currentGoal || player.career?.shortTermGoal || '첫 의뢰인을 만나 도시에서 기회를 시작하세요.';
  const selectedDistrict = snapshot.city.districts.find(({ id }) => id === selectedDistrictId);

  return (
    <div className={`game-shell mmorpg-shell is-view-${view}`}>
      <section className="world-layer" aria-label="리버스 시티 플레이 월드">
        <Suspense fallback={<div className="world-loading"><span className="spinner" /> 도시 월드를 생성하는 중</div>}>
          <CityMap
            districts={snapshot.city.districts}
            npcs={snapshot.npcs}
            playerName={player.nickname}
            playerProfession={player.career?.displayTitle ?? '새 시민'}
            activeContract={activeContract}
            selectedDistrictId={selectedDistrictId}
            onSelectDistrict={handleDistrictSelect}
            onWorldEvent={handleWorldEvent}
          />
        </Suspense>
        <div className="world-vignette" aria-hidden="true" />
      </section>

      <header className="world-topbar">
        <button className="brand world-brand" type="button" onClick={() => onNavigate('city')} aria-label="도시 화면으로">
          <span className="brand-seal"><Icon name="spark" size={16} /></span>
          <span><b>인생 2회차</b><small>REVERSE CITY · {snapshot.city.tick.toString().padStart(4, '0')}</small></span>
        </button>
        <nav className="world-nav" aria-label="게임 메뉴">
          {NAV_ITEMS.map((item) => {
            const unlocked = VIEW_ORDER.indexOf(item.view) <= maxIndex || item.view === 'city';
            const active = item.view === view || (item.view === 'work' && view === 'preview');
            return (
              <button key={item.view} type="button" className={active ? 'is-active' : ''} disabled={!unlocked} onClick={() => onNavigate(item.view)} aria-current={active ? 'page' : undefined}>
                <Icon name={item.icon} size={16} /><span>{item.label}</span>{!unlocked ? <i>잠김</i> : null}
              </button>
            );
          })}
        </nav>
        <div className="world-server-state"><i className="live-dot" /><span>CH. 01</span><b>{snapshot.npcs.length + 1}명 접속</b></div>
      </header>

      <section className="world-player-hud" aria-label="내 상태">
        <div className="world-avatar"><span>{player.nickname.slice(0, 1)}</span><i className={`ai-signal is-${snapshot.aiMode}`} /></div>
        <div className="world-identity"><small>{player.career?.displayTitle ?? '새 시민'}</small><b>{player.nickname}</b><span>LV. 01 · 두 번째 삶</span></div>
        <div className="world-bars">
          <div><span>ENERGY</span><i><em style={{ width: `${Math.max(0, Math.min(100, player.energy))}%` }} /></i><b>{player.energy}</b></div>
          <div><span>REPUTATION</span><i><em style={{ width: `${Math.max(0, Math.min(100, player.reputation))}%` }} /></i><b>{player.reputation}</b></div>
        </div>
        <div className="world-wallet"><Icon name="coin" size={17} /><span><small>CITY CREDIT</small><b>{formatCredits(player.cash)} CC</b></span></div>
      </section>

      <aside className="world-objective-stack">
        <section className="world-objective">
          <header><span><Icon name="target" size={15} /> 현재 목표</span><small>{viewProgress(view)}%</small></header>
          <h2>{activeContract?.title ?? phaseLabel[view]}</h2>
          <p>{currentGoal}</p>
          <div><i style={{ width: `${viewProgress(view)}%` }} /></div>
          <footer><span className="quest-key">E</span>{interaction}</footer>
        </section>
        <section className="world-minimap" aria-label="미니맵">
          <header><span>{selectedDistrict?.name ?? '도시 순환도로'}</span><small>{Math.round(position.x)}, {Math.round(position.y)}</small></header>
          <div className="minimap-grid">
            {snapshot.city.districts.slice(0, 7).map((district, index) => (
              <i key={district.id} className={district.id === selectedDistrictId ? 'district-dot is-current' : 'district-dot'} style={{ left: `${12 + (index % 3) * 35}%`, top: `${14 + Math.floor(index / 3) * 34}%`, backgroundColor: district.color }} />
            ))}
            {snapshot.npcs.slice(0, 8).map((npc, index) => <i key={npc.id} className="npc-dot" style={{ left: `${18 + (index * 23) % 70}%`, top: `${22 + (index * 31) % 62}%` }} />)}
            <i className="player-dot" style={{ left: `${clampPercent(position.x, 2_600)}%`, top: `${clampPercent(position.y, 1_800)}%` }} />
          </div>
          <footer><span><i className="player-dot" /> 나</span><span><i className="npc-dot" /> 시민</span><span><i className="quest-mini" /> 의뢰</span></footer>
        </section>
      </aside>

      <aside className="world-log" aria-live="polite" aria-label="도시 활동 로그">
        <header><Icon name="news" size={14} /> CITY LOG <span>실시간</span></header>
        {logs.map((entry) => <p key={entry.id} className={`is-${entry.kind}`}><time>{entry.timestamp}</time>{entry.message}</p>)}
      </aside>

      <main id="main-content" className={`world-overlay-root world-overlay-${view}`}>
        <div ref={overlayScrollRef} className="world-overlay-scroll">{children}</div>
      </main>

      <nav className="world-hotbar" aria-label="단축 메뉴">
        {HOTBAR_ITEMS.map((item) => {
          const unlocked = !item.view || item.view === 'city' || VIEW_ORDER.indexOf(item.view) <= maxIndex;
          const active = item.view === view || (item.view === 'work' && view === 'preview');
          return (
            <button key={item.key} type="button" className={active ? 'is-active' : ''} disabled={!unlocked} onClick={() => handleHotbarItem(item)} aria-label={`${item.key}번 ${item.label}`} aria-pressed={item.key === 8 ? soundEnabled : undefined}>
              <kbd>{item.key}</kbd><Icon name={item.icon} size={20} /><span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="world-location"><Icon name="city" size={14} /><span>{selectedDistrict?.name ?? '도시 순환도로'}</span><small>{selectedDistrict?.specialty ?? '대중교통·이동'}</small></div>
      <div className="world-build"><i className="live-dot" /> AI {snapshot.aiMode.toUpperCase()} · SFX {soundEnabled ? 'ON' : 'OFF'} · 도시력 {snapshot.city.tick}일</div>
    </div>
  );
}
