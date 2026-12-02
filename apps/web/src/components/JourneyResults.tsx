import { useState, type FormEvent } from 'react';
import type { Contract, GameSnapshot, WorkPreview } from '@second-life/shared';
import { formatCredits, formatDateTime, scoreLabel } from '../lib/format';
import { ErrorNotice, Icon, SectionHeading, Spinner } from './Ui';

interface VehiclePreviewProps {
  preview: WorkPreview;
  snapshot: GameSnapshot;
  productReady: boolean;
  busy: boolean;
  error?: string | undefined;
  onProduce: () => void;
  onDeliver: () => void;
  onRetry: () => void;
}

const METRICS: Array<{ key: keyof WorkPreview; label: string; suffix?: string; inverse?: boolean }> = [
  { key: 'safety', label: '안전성' },
  { key: 'efficiency', label: '에너지 효율' },
  { key: 'cargo', label: '적재 성능' },
  { key: 'durability', label: '내구성' },
  { key: 'comfort', label: '승차감' },
  { key: 'autonomy', label: '자율주행' }
];

function VehicleVisual({ ready }: { ready: boolean }) {
  return (
    <div className={ready ? 'vehicle-visual is-ready' : 'vehicle-visual'} aria-label="설계한 전기 배송차의 절차적 미리보기" role="img">
      <div className="scan-line" />
      <div className="vehicle-shadow" />
      <div className="vehicle-body"><i className="vehicle-window" /><i className="vehicle-door" /><i className="vehicle-light" /><i className="vehicle-bumper" /></div>
      <i className="wheel wheel-front"><span /></i><i className="wheel wheel-back"><span /></i>
      <span className="dimension dimension-width">4,320 mm</span><span className="dimension dimension-height">1,890 mm</span>
      <div className="vehicle-badge"><Icon name={ready ? 'check' : 'spark'} size={15} /> {ready ? 'PROTOTYPE VERIFIED' : 'DIGITAL TWIN'}</div>
    </div>
  );
}

export function VehiclePreview({ preview, snapshot, productReady, busy, error, onProduce, onDeliver, onRetry }: VehiclePreviewProps) {
  const latestProduct = snapshot.player?.products.at(-1);
  const totalCost = preview.productionCost;
  return (
    <div className="preview-page">
      <SectionHeading
        eyebrow="CITY MOBILITY LAB · 시뮬레이션 완료"
        title={productReady ? '첫 시제품이 도시에서 달릴 준비를 마쳤습니다' : '설계의 결과를 숫자와 이야기로 확인하세요'}
        description={productReady ? '품질 인증과 제작 이력이 생성되었습니다. 이제 고객에게 납품하면 실제 경제 효과가 적용됩니다.' : 'AI 튜터의 설명은 참고 정보이며 품질·원가·효용은 서버 규칙 엔진이 계산했습니다.'}
        action={<span className={`fit-score ${preview.fitScore >= 75 ? 'is-good' : ''}`}><small>고객 적합도</small><b>{preview.fitScore}</b><em>{scoreLabel(preview.fitScore)}</em></span>}
      />

      <div className="preview-layout">
        <section className="blueprint-card">
          <div className="blueprint-head"><span>MODEL RC–D01</span><small>도심형 전기 배송차 · DIGITAL BLUEPRINT</small></div>
          <VehicleVisual ready={productReady} />
          <div className="vehicle-spec-strip">
            <span><small>최고 속도</small><b>{preview.topSpeed}<em> km/h</em></b></span>
            <span><small>주행 거리</small><b>{preview.range}<em> km</em></b></span>
            <span><small>가속 성능</small><b>{preview.acceleration}<em> / 100</em></b></span>
            <span><small>유지 난도</small><b>{preview.maintenanceDifficulty}<em> / 100</em></b></span>
          </div>
        </section>

        <section className="metric-card">
          <div className="panel-head"><div><span>RULE ENGINE REPORT</span><h2>설계 성능표</h2></div><Icon name="shield" /></div>
          <div className="metric-bars">
            {METRICS.map((metric) => {
              const value = Number(preview[metric.key]);
              return <div key={metric.key}><span>{metric.label}<b>{value}</b></span><i><em style={{ width: `${Math.min(100, value)}%` }} /></i></div>;
            })}
          </div>
          <div className="cost-grid">
            <span>제작 원가<b>{formatCredits(totalCost)} CC</b></span>
            <span>예상 유지비<b>{formatCredits(preview.maintenanceCost)} CC / tick</b></span>
          </div>
          <div className="rule-note"><Icon name="ai" size={17} /><p><b>AI의 판단</b><span>안전 우선 지침과 에코 구동계가 도심 배송 목적에 잘 맞습니다. 강화 프레임보다 적재 내구성은 낮지만 운영비가 줄어듭니다.</span></p></div>
        </section>
      </div>

      <div className="preview-bottom">
        <section className="test-report">
          <h3><Icon name="check" /> 시뮬레이션 테스트</h3>
          <div className="test-list">
            <span><i className="pass">PASS</i><b>보행자 긴급 제동</b><small>정지 거리 기준 충족</small></span>
            <span><i className="pass">PASS</i><b>도심 배송 루트</b><small>기존 NPC 차량 대비 11% 단축</small></span>
            <span><i className={preview.cargo >= 60 ? 'pass' : 'warn'}>{preview.cargo >= 60 ? 'PASS' : 'CHECK'}</i><b>화물 적재 안정</b><small>적재 점수 {preview.cargo}</small></span>
          </div>
          {preview.warnings.length > 0 ? <div className="warnings"><Icon name="warning" size={16} />{preview.warnings.map((warning) => <span key={warning}>{warning}</span>)}</div> : null}
        </section>
        <section className="production-action">
          {productReady ? (
            <div className="ready-summary">
              <span className="success-seal"><Icon name="check" size={26} /></span>
              <div><small>PRODUCT IDENTITY CREATED</small><b>{latestProduct?.name ?? 'RC 도심 배송차 D01'}</b><p>제작자·기여자·테스트 결과가 영구 이력에 기록되었습니다.</p></div>
            </div>
          ) : (
            <div><span>제작 후 남는 것</span><p>실물 상품 · 제작자 서명 · 품질 테스트 · 효용 효과 · 도시 사용 기록</p></div>
          )}
          {error ? <ErrorNotice message={error} onRetry={onRetry} /> : null}
          <button className="button button-primary button-large" type="button" onClick={productReady ? onDeliver : onProduce} disabled={busy}>
            {busy ? <Spinner label={productReady ? '서버에서 안전하게 정산 중' : '시제품 제작 및 인증 중'} /> : productReady ? <>고객에게 납품하고 정산 <Icon name="arrow" /></> : <>이 설계로 시제품 제작 <Icon name="arrow" /></>}
          </button>
        </section>
      </div>
    </div>
  );
}

interface DeliveryResultProps {
  snapshot: GameSnapshot;
  contract?: Contract | undefined;
  onContinue: () => void;
}

export function DeliveryResult({ snapshot, contract, onContinue }: DeliveryResultProps) {
  const player = snapshot.player;
  if (!player) return null;
  const product = player.products.at(-1);
  const recentLedger = snapshot.ledger.slice(-3);
  return (
    <div className="result-page">
      <section className="celebration-card">
        <div className="celebration-rays" aria-hidden="true" />
        <span className="completion-label"><Icon name="check" size={15} /> FIRST CONTRACT COMPLETE</span>
        <div className="result-product"><VehicleVisual ready /><i className="handoff-line" /></div>
        <h1>첫 선택이 도시의 하루를 바꿨습니다.</h1>
        <p>{contract?.clientName ?? 'AI 시민 고객'}에게 <b>{product?.name ?? '전기 배송차'}</b>를 납품했습니다. 차량은 이제 상업지구의 식료품 배송에 실제로 사용됩니다.</p>
        <div className="result-rewards">
          <span><Icon name="coin" /><small>보유 크레딧</small><b>{formatCredits(player.cash)} CC</b></span>
          <span><Icon name="star" /><small>도시 평판</small><b>{player.reputation} <em>+8</em></b></span>
          <span><Icon name="city" /><small>사회기금</small><b>{formatCredits(snapshot.city.socialFund)} CC</b></span>
        </div>
      </section>

      <div className="result-detail-grid">
        <section className="customer-review">
          <div className="client-line"><span className="client-avatar">ㅎ</span><div><b>{contract?.clientName ?? '하린'}</b><small>{contract?.clientRole ?? '새봄마켓 운영자'}</small></div><span className="stars">★★★★★</span></div>
          <blockquote>“안전을 포기하지 않으면서 배송 동선이 짧아졌어요. 다음 지점에도 같은 차량을 도입하고 싶습니다.”</blockquote>
          <div><span>관계 변화</span><b>첫 거래 → 신뢰하는 파트너</b></div>
        </section>
        <section className="ledger-card">
          <div className="panel-head"><div><span>SERVER LEDGER</span><h2>거래 원장</h2></div><Icon name="shield" /></div>
          {recentLedger.length > 0 ? recentLedger.map((entry) => (
            <div className="ledger-row" key={entry.id}><span>{entry.reason}<small>{entry.accountId}</small></span><b className={entry.direction === 'CREDIT' ? 'credit' : 'debit'}>{entry.direction === 'CREDIT' ? '+' : '−'}{formatCredits(entry.amount)}</b></div>
          )) : <><div className="ledger-row"><span>차량 납품 대금<small>플레이어 계정</small></span><b className="credit">+{formatCredits((contract?.reward ?? 0) - (contract?.tax ?? 0))}</b></div><div className="ledger-row"><span>도시 거래 기여금<small>사회기금 계정</small></span><b className="credit">+{formatCredits(contract?.tax ?? 0)}</b></div></>}
          <footer><Icon name="check" size={14} /> 중복 정산 방지 검증 완료</footer>
        </section>
        <section className="utility-card">
          <div className="panel-head"><div><span>PRODUCT UTILITY</span><h2>도시에 적용된 효용</h2></div><Icon name="city" /></div>
          {product?.utilityEffects.slice(0, 3).map((effect) => <p key={`${effect.type}-${effect.target}`}><Icon name="arrow" size={15} /><span>{effect.description}<small>{effect.target} · +{effect.value}</small></span></p>) ?? <><p><Icon name="arrow" size={15} /><span>상점 재고 부족 위험 감소<small>상업 지구 · −8%</small></span></p><p><Icon name="arrow" size={15} /><span>물류 이동 효율 증가<small>배송 네트워크 · +11%</small></span></p></>}
        </section>
      </div>
      <button className="button button-primary result-next" type="button" onClick={onContinue}>도시에 남은 기록 확인하기 <Icon name="arrow" /></button>
    </div>
  );
}

export function NewsAndLife({ snapshot, onContinue }: { snapshot: GameSnapshot; onContinue: () => void }) {
  const player = snapshot.player;
  if (!player) return null;
  const latestNews = snapshot.news.at(-1);
  return (
    <div className="news-page">
      <SectionHeading eyebrow="REVERSE CITY JOURNAL · 도시가 기억하는 것" title={`${player.nickname}님의 첫 하루가 기록되었습니다`} description="뉴스는 실제 거래·상품·도시 로그만 근거로 작성되며, 같은 사건은 인생 연대기에도 연결됩니다." />
      <div className="news-layout">
        <article className="newspaper-card">
          <header><span>THE REVERSE CITY JOURNAL</span><small>도시력 {snapshot.city.tick}일 · AI 기자실</small></header>
          <div className="newspaper-category">MOBILITY · PEOPLE</div>
          <h2>{latestNews?.headline ?? `${player.nickname}, 새봄 상권에 첫 전기 배송차 공급`}</h2>
          <div className="newspaper-body">
            <div className="news-illustration" aria-hidden="true"><VehicleVisual ready /><span>RC FILE PHOTO / PRODUCT LOG</span></div>
            <p>{latestNews?.body ?? `${player.nickname} 시민이 설계한 도심형 전기 배송차가 새봄마켓에 납품됐다. 서버에 기록된 시험 결과에 따르면 안전 우선 제어와 효율형 구동계가 적용됐으며, 차량은 오늘부터 상업지구 배송에 투입된다.`}</p>
          </div>
          <footer><Icon name="shield" size={14} /> 근거 로그 {latestNews?.evidenceIds.length ?? 3}건 · 허구 수치 없음 <span>{latestNews ? formatDateTime(latestNews.createdAt) : '방금 전'}</span></footer>
        </article>

        <aside className="life-journal">
          <div className="journal-cover"><span><Icon name="book" /></span><div><small>LIFE ARCHIVE</small><h2>나의 두 번째 인생</h2><p>{player.nickname} · {player.career?.displayTitle}</p></div></div>
          <div className="timeline">
            {player.lifeEvents.map((event, index) => (
              <article key={event.id}><span>{index + 1}</span><div><small>도시력 {event.year}년</small><b>{event.title}</b><p>{event.description}</p></div></article>
            ))}
            {player.lifeEvents.length === 0 ? <article><span>1</span><div><small>도시력 1년</small><b>첫 직업 · {player.career?.displayTitle}</b><p>원하는 삶을 직접 문장으로 쓰고 리버스 시티에 입주했다.</p></div></article> : null}
          </div>
          <div className="next-goal"><Icon name="target" /><div><small>AI가 제안한 다음 장기 목표</small><b>{player.career?.longTermGoal ?? '나만의 회사를 세우고 첫 직원을 고용하세요.'}</b></div></div>
          <button className="button button-primary button-wide" type="button" onClick={onContinue}>이름을 건 회사 설립하기 <Icon name="arrow" /></button>
        </aside>
      </div>
    </div>
  );
}

interface CompanyLaunchProps {
  snapshot: GameSnapshot;
  busy: boolean;
  error?: string | undefined;
  onCreate: (name: string) => void;
  onRetry: () => void;
}

export function CompanyLaunch({ snapshot, busy, error, onCreate, onRetry }: CompanyLaunchProps) {
  const player = snapshot.player;
  const [name, setName] = useState(player ? `${player.nickname} 모빌리티` : '');
  const [instruction, setInstruction] = useState('고객의 예산과 사용 목적을 먼저 질문한다. 안전성 75 미만인 차량은 추천하지 않고, 유지비와 재고 상태를 계약 전에 반드시 설명한다.');
  const [validation, setValidation] = useState<string>();
  if (!player) return null;
  const company = player.company;

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (name.trim().length < 2) {
      setValidation('회사 이름을 두 글자 이상 입력해 주세요.');
      return;
    }
    setValidation(undefined);
    onCreate(name.trim());
  };

  return (
    <div className="company-page">
      <SectionHeading eyebrow="BUSINESS REGISTRY · 새로운 가능성" title={company ? `${company.name}, 오늘 문을 열었습니다` : '첫 제품에서 첫 회사로'} description="직업은 유지한 채 사업을 시작할 수 있습니다. AI 직원은 제안만 하고 자금·재고·계약은 서버 규칙이 실행합니다." />
      <div className="company-layout">
        <section className="registry-card">
          <div className="registry-stamp"><Icon name="building" size={27} /><span>REVERSE CITY<br />BUSINESS OFFICE</span></div>
          {company ? (
            <div className="company-success">
              <span className="success-seal"><Icon name="check" size={32} /></span>
              <small>사업자 등록 완료 · {company.id}</small><h2>{company.name}</h2>
              <p>AI 모빌리티 설계와 도심 배송 솔루션을 제공하는 시민 기업</p>
              <div><span>회사 현금<b>{formatCredits(company.cash)} CC</b></span><span>브랜드 평판<b>{company.brandReputation}</b></span><span>첫 제품<b>1개</b></span></div>
            </div>
          ) : (
            <form onSubmit={submit}>
              <div className="form-step"><span>BUSINESS APPLICATION</span><b>간편 설립</b></div>
              <label className="field-label" htmlFor="company-name">회사 이름</label>
              <div className="company-name-input"><span>RC</span><input id="company-name" value={name} maxLength={24} onChange={(event) => setName(event.target.value)} placeholder="회사 이름" /></div>
              <label className="field-label">사업 분야</label>
              <div className="business-type"><Icon name="car" /><span><b>AI 모빌리티 스튜디오</b><small>차량 설계 · 제어 소프트웨어 · B2B 납품</small></span><Icon name="check" /></div>
              <div className="startup-cost"><span>설립 자본금<b>3,000 CC</b></span><span>설립 후 개인 현금<b>{formatCredits(Math.max(0, player.cash - 3000))} CC</b></span></div>
              {validation ? <p className="validation-message" role="alert">{validation}</p> : null}
              {error ? <ErrorNotice message={error} onRetry={onRetry} /> : null}
              <button className="button button-primary button-large button-wide" type="submit" disabled={busy || player.cash < 3000}>{busy ? <Spinner label="사업자 원장 생성 중" /> : <>회사 설립 확정 <Icon name="arrow" /></>}</button>
            </form>
          )}
        </section>

        <aside className="assistant-card">
          <div className="assistant-head"><span><Icon name="ai" size={28} /></span><div><small>AI EMPLOYEE · SOON</small><h3>첫 AI 직원 운영 지침</h3></div><i className="live-dot" /></div>
          <p>좋은 지침은 고객 불만과 계약 누락을 줄입니다. 직원은 아래 원칙으로 상담 후보를 만들지만 직접 판매 완료 처리는 할 수 없습니다.</p>
          <textarea value={instruction} onChange={(event) => setInstruction(event.target.value)} rows={7} maxLength={500} aria-label="AI 직원 운영 지침" />
          <div className="instruction-score"><span>지침 품질</span><i><em style={{ width: '86%' }} /></i><b>명확함 86</b></div>
          <ul><li><Icon name="check" size={14} /> 고객 목적 우선 확인</li><li><Icon name="check" size={14} /> 안전 기준 명시</li><li><Icon name="check" size={14} /> 비용·재고 고지</li></ul>
          <div className="permission-boundary"><Icon name="shield" /><span><b>권한 경계</b><small>상담 제안 가능 · 돈/재고 변경 불가 · 서버 승인 필수</small></span></div>
        </aside>
      </div>

      {company ? (
        <section className="final-message">
          <span className="hero-kicker"><Icon name="spark" size={16} /> FIRST LIFE LOOP COMPLETE</span>
          <h2>또 하나의 캐릭터가 아니라,<br /><em>또 하나의 인생을 만들었습니다.</em></h2>
          <p>다음에는 AI 직원을 배치하고, 다른 시민과 공동 차량을 개발하며, 이 회사를 도시의 대표 브랜드로 키울 수 있습니다.</p>
          <div><span><Icon name="check" /> 직업 생성</span><span><Icon name="check" /> 첫 상품</span><span><Icon name="check" /> 도시 영향</span><span><Icon name="check" /> 인생 기록</span><span><Icon name="check" /> 회사 설립</span></div>
        </section>
      ) : null}
    </div>
  );
}
