import { useMemo, useState } from 'react';
import type { Contract, WorkChoice } from '@second-life/shared';
import { formatCredits } from '../lib/format';
import { ErrorNotice, Icon, SectionHeading, Spinner } from './Ui';

type DesignMode = 'beginner' | 'expert';

interface WorkStudioProps {
  contract?: Contract | undefined;
  busy: boolean;
  error?: string | undefined;
  cash: number;
  onPreview: (choice: WorkChoice) => void;
  onRetry: () => void;
}

const FRAME_OPTIONS: Array<{ value: WorkChoice['frame']; label: string; sub: string; pros: string; cons: string }> = [
  { value: 'lightweight', label: '경량 프레임', sub: '알루미늄 복합재', pros: '효율 +12 · 가속 +8', cons: '내구 −10 · 적재 −8' },
  { value: 'balanced', label: '균형 프레임', sub: '고장력 강판', pros: '안전 +8 · 비용 안정', cons: '특화 성능 없음' },
  { value: 'reinforced', label: '강화 프레임', sub: '강철 보강 구조', pros: '내구 +16 · 적재 +12', cons: '효율 −10 · 비용 +15%' }
];

const POWER_OPTIONS: Array<{ value: WorkChoice['powertrain']; label: string; sub: string; pros: string; cons: string }> = [
  { value: 'efficient', label: '에코 전기 구동계', sub: '도심 배송 최적화', pros: '주행거리 +18 · 유지비↓', cons: '최고속도 −12' },
  { value: 'standard', label: '표준 전기 구동계', sub: '검증된 범용 구성', pros: '안정성과 비용 균형', cons: '장거리 특화 없음' },
  { value: 'performance', label: '듀얼 모터 구동계', sub: '고출력 사륜 제어', pros: '가속 +18 · 등판 +12', cons: '전비 −15 · 수리비↑' }
];

const SOFTWARE_OPTIONS: Array<{ value: WorkChoice['software']; label: string; sub: string; pros: string; cons: string }> = [
  { value: 'safe', label: '세이프 가드', sub: '보수적 위험 회피', pros: '안전 +18 · 신뢰 +10', cons: '배송 속도 −6' },
  { value: 'adaptive', label: '어댑티브 루트', sub: '상황별 경로 최적화', pros: '효율 +12 · 시간 단축', cons: '검증 난도 +8' },
  { value: 'aggressive', label: '패스트 트랙', sub: '속도 우선 제어', pros: '배송 속도 +18', cons: '안전 −16 · 위험↑' }
];

const DEFAULT_INSTRUCTION = '보행자와 자전거를 가장 먼저 보호한다. 빗길에는 제한 속도의 80%로 주행하고, 배터리가 20% 아래면 가장 가까운 충전소를 경유한다.';
const EXPERT_DSL = 'WHEN obstacle.distance < 12 THEN brake SAFE\nWHEN weather = RAIN THEN speed LIMIT 0.8\nWHEN battery < 20 THEN route NEAREST_CHARGER';

function ChoiceGroup<T extends string>({
  legend,
  step,
  options,
  value,
  onChange
}: {
  legend: string;
  step: string;
  options: Array<{ value: T; label: string; sub: string; pros: string; cons: string }>;
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <fieldset className="choice-section">
      <legend><span>{step}</span><div><b>{legend}</b><small>하나를 선택하세요</small></div></legend>
      <div className="choice-grid">
        {options.map((option) => (
          <label key={option.value} className={value === option.value ? 'choice-card is-selected' : 'choice-card'}>
            <input type="radio" value={option.value} checked={value === option.value} onChange={() => onChange(option.value)} />
            <span className="radio-mark"><i /></span>
            <div className="choice-visual" aria-hidden="true"><i /><i /><i /></div>
            <b>{option.label}</b><small>{option.sub}</small>
            <p className="pro">{option.pros}</p><p className="con">{option.cons}</p>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function WorkStudio({ contract, busy, error, cash, onPreview, onRetry }: WorkStudioProps) {
  const [frame, setFrame] = useState<WorkChoice['frame']>('balanced');
  const [powertrain, setPowertrain] = useState<WorkChoice['powertrain']>('efficient');
  const [software, setSoftware] = useState<WorkChoice['software']>('safe');
  const [instruction, setInstruction] = useState(DEFAULT_INSTRUCTION);
  const [mode, setMode] = useState<DesignMode>('beginner');
  const [validation, setValidation] = useState<string>();
  const estimatedCost = useMemo(() => 2100 + (frame === 'reinforced' ? 350 : frame === 'lightweight' ? 180 : 0) + (powertrain === 'performance' ? 520 : powertrain === 'efficient' ? 260 : 0), [frame, powertrain]);

  const submit = () => {
    const finalInstruction = instruction.trim();
    if (finalInstruction.length < 10) {
      setValidation('운행 지침을 열 글자 이상 작성해 주세요. 시민의 안전과 운영 원칙이 필요합니다.');
      return;
    }
    setValidation(undefined);
    onPreview({ frame, powertrain, software, instruction: finalInstruction });
  };

  return (
    <div className="work-page">
      <SectionHeading
        eyebrow="모빌리티 제작소 · 작업 01"
        title="도심 배송차의 균형을 설계하세요"
        description="모든 수치를 최고로 만들 수는 없습니다. 고객의 실제 목적에 맞는 세 가지 트레이드오프를 선택하세요."
        action={<span className="contract-mini"><Icon name="briefcase" size={16} /> {contract?.clientName ?? '도시 물류 고객'} · {formatCredits(contract?.reward ?? 0)} CC</span>}
      />

      <div className="work-layout">
        <section className="workbench-card">
          <div className="workbench-progress"><span className="is-done"><i><Icon name="check" size={13} /></i>요구 분석</span><span className="is-current"><i>2</i>설계 선택</span><span><i>3</i>시뮬레이션</span><span><i>4</i>제작·납품</span></div>
          <ChoiceGroup legend="차체의 기준을 정하세요" step="01" options={FRAME_OPTIONS} value={frame} onChange={setFrame} />
          <ChoiceGroup legend="동력계의 성격을 정하세요" step="02" options={POWER_OPTIONS} value={powertrain} onChange={setPowertrain} />
          <ChoiceGroup legend="제어 소프트웨어를 선택하세요" step="03" options={SOFTWARE_OPTIONS} value={software} onChange={setSoftware} />

          <fieldset className="instruction-section">
            <legend><span>04</span><div><b>AI 운행 원칙을 가르쳐 주세요</b><small>AI는 행동을 제안하고 서버가 허용된 명령만 실행합니다.</small></div></legend>
            <div className="mode-tabs" role="tablist" aria-label="운행 지침 입력 방식">
              <button type="button" role="tab" aria-selected={mode === 'beginner'} className={mode === 'beginner' ? 'is-active' : ''} onClick={() => { setMode('beginner'); setInstruction(DEFAULT_INSTRUCTION); }}>초보 모드 · 자연어</button>
              <button type="button" role="tab" aria-selected={mode === 'expert'} className={mode === 'expert' ? 'is-active' : ''} onClick={() => { setMode('expert'); setInstruction(EXPERT_DSL); }}>전문가 모드 · 안전 DSL</button>
            </div>
            <textarea value={instruction} onChange={(event) => setInstruction(event.target.value)} rows={mode === 'expert' ? 5 : 4} maxLength={500} spellCheck={mode === 'beginner'} aria-label="AI 차량 운행 지침" />
            <footer><span><Icon name="shield" size={14} /> 임의 코드는 실행되지 않습니다.</span><b>{instruction.length} / 500</b></footer>
          </fieldset>

          {validation ? <p className="validation-message" role="alert">{validation}</p> : null}
          {error ? <ErrorNotice message={error} onRetry={onRetry} /> : null}
          <div className="work-submit-row">
            <div><span>예상 제작 원가</span><b>{formatCredits(estimatedCost)} CC</b><small>보유 {formatCredits(cash)} CC · 실제 원가는 서버 계산</small></div>
            <button className="button button-primary button-large" type="button" onClick={submit} disabled={busy || cash < estimatedCost}>
              {busy ? <Spinner label="도시 시뮬레이터 계산 중" /> : <>설계 시뮬레이션 시작 <Icon name="arrow" /></>}
            </button>
          </div>
        </section>

        <aside className="tutor-panel">
          <div className="tutor-avatar"><span><Icon name="ai" size={27} /></span><i className="live-dot" /></div>
          <small>AI TUTOR · RINA</small><h3>고객의 목적부터 읽어볼까요?</h3>
          <p>이번 고객은 <b>도심 식료품 배송</b>에 쓸 차를 찾고 있어요. 속도보다 아래 세 조건을 먼저 충족해야 합니다.</p>
          <ul>
            {contract?.requirements.map((requirement) => <li key={requirement.id}><Icon name="check" size={15} /><span>{requirement.label}<small>{requirement.target}{requirement.unit} 이상 권장</small></span></li>) ?? (
              <><li><Icon name="check" size={15} /><span>안전성<small>75 이상 권장</small></span></li><li><Icon name="check" size={15} /><span>적재 효율<small>60 이상 권장</small></span></li></>
            )}
          </ul>
          <blockquote>“좋은 설계는 가장 높은 숫자가 아니라, 사용자의 하루를 가장 많이 바꾸는 선택이에요.”</blockquote>
          <div className="impact-preview"><span>도시 예상 효과</span><p><Icon name="car" size={16} /> 상점 재고 부족 감소</p><p><Icon name="city" size={16} /> 물류 이동 시간 단축</p></div>
        </aside>
      </div>
    </div>
  );
}
