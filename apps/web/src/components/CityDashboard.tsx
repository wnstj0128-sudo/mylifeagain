import type { Contract, GameSnapshot } from '@second-life/shared';
import { formatCredits, formatPercent } from '../lib/format';
import { ErrorNotice, Icon, Spinner, type IconName } from './Ui';

interface CityDashboardProps {
  snapshot: GameSnapshot;
  busy: boolean;
  error?: string | undefined;
  onAcceptContract: (contractId: string) => void;
  onRetry: () => void;
}

const requirementIcon = (id: string): IconName =>
  id.includes('cargo') ? 'car' : id.includes('safe') ? 'shield' : 'target';

function ContractCard({ contract, busy, onAccept }: { contract: Contract; busy: boolean; onAccept: () => void }) {
  return (
    <article className="contract-card">
      <div className="contract-ribbon"><span>FIRST OPPORTUNITY</span><b>D–{contract.deadlineTicks}</b></div>
      <div className="client-line">
        <span className="client-avatar">ㅎ</span>
        <div><b>{contract.clientName}</b><small>{contract.clientRole}</small></div>
        <span className="trust-chip">신뢰 가능</span>
      </div>
      <h3>{contract.title}</h3>
      <p>{contract.summary}</p>
      <blockquote>“{contract.whyItMatters}”</blockquote>
      <div className="requirements">
        {contract.requirements.map((requirement) => (
          <div key={requirement.id}>
            <Icon name={requirementIcon(requirement.id)} size={18} />
            <span>{requirement.label}<small>목표 {requirement.target}{requirement.unit}</small></span>
          </div>
        ))}
      </div>
      <div className="contract-payout">
        <span>계약 보상<b>{formatCredits(contract.reward)} CC</b></span>
        <span>도시 기여금<b>{formatCredits(contract.tax)} CC</b></span>
        <span>예상 평판<b>+8</b></span>
      </div>
      <button className="button button-primary button-wide" type="button" onClick={onAccept} disabled={busy}>
        {busy ? <Spinner label="계약 검증 중" /> : <>첫 의뢰 수락하기 <Icon name="arrow" /></>}
      </button>
      <small className="server-rule"><Icon name="shield" size={13} /> 보상과 정산은 서버의 도시 규칙으로 확정됩니다.</small>
    </article>
  );
}

export function CityDashboard({ snapshot, busy, error, onAcceptContract, onRetry }: CityDashboardProps) {
  const offeredContract = snapshot.contracts.find((contract) => contract.status === 'OFFERED');

  return (
    <div className="dashboard-page world-city-dashboard">
      <h1 className="visually-hidden">리버스 시티와 첫 계약</h1>
      <aside className="world-contract-overlay" aria-label="도시 사건과 첫 계약">
        <div className="overlay-titlebar">
          <div><span>QUEST BOARD · 도시력 {snapshot.city.tick}일</span><h2>새로운 기회</h2></div>
          <span className="city-weather"><b>17:42</b><small>맑음 · 22°</small></span>
        </div>
        <article className="event-card">
          <div><span className="event-icon"><Icon name="news" /></span><p><small>CITY DIRECTOR · 도시 브리핑</small><b>{snapshot.city.activeEvent.headline}</b></p></div>
          <footer><span>남은 기간 {snapshot.city.activeEvent.remainingTicks} ticks</span><i /></footer>
        </article>
        <section className="world-city-metrics" aria-label="도시 경제 지표">
          <span><small>사회기금</small><b>{formatCredits(snapshot.city.socialFund)} CC</b></span>
          <span><small>고용률</small><b>{formatPercent(1 - snapshot.city.unemploymentRate)}</b></span>
          <span><small>평균 임대료</small><b>{formatCredits(snapshot.city.averageRent)} CC</b></span>
        </section>
        {error ? <ErrorNotice message={error} onRetry={onRetry} /> : null}
        {offeredContract ? (
          <ContractCard contract={offeredContract} busy={busy} onAccept={() => onAcceptContract(offeredContract.id)} />
        ) : (
          <article className="empty-card"><Icon name="check" /><h3>현재 계약이 진행 중입니다</h3><p>하단 작업 단축바에서 설계 화면을 다시 열 수 있습니다.</p><button type="button" className="button button-quiet" onClick={onRetry}>상태 동기화</button></article>
        )}
      </aside>
      <section className="world-citizen-pulse" aria-label="AI 시민 활동">
        <span><Icon name="ai" size={15} /> LIVE CITIZENS</span>
        {snapshot.npcs.slice(0, 2).map((npc, index) => (
          <p key={npc.id}><b>{npc.name}</b> {index === 0 ? '배송 사업 확장을 검토 중' : '새 일자리에 지원함'}</p>
        ))}
      </section>
    </div>
  );
}
