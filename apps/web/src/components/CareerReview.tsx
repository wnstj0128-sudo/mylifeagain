import type { GeneratedCareer } from '@second-life/shared';
import { Icon, SectionHeading, type IconName } from './Ui';

const INDUSTRY_LABELS: Record<string, string> = {
  construction_real_estate: '건설·부동산',
  automotive_transport: '자동차·교통',
  manufacturing_logistics: '제조·물류',
  it_ai: 'IT·AI',
  finance_insurance: '금융·보험',
  education_research: '교육·연구',
  food_agriculture: '식품·농업',
  medical_life: '의료·생활',
  culture_media: '문화·미디어',
  public_legal: '공공·법률',
  service_commerce: '서비스·상업'
};

const MODULE_LABELS: Record<string, string> = {
  knowledge_diagnosis: '지식·진단',
  design: '설계',
  craft_assembly: '제작·조립',
  coding_automation: '코딩·자동화',
  operations: '운영·순서 관리',
  logistics_routing: '물류·경로 관리',
  negotiation_trade: '협상·거래',
  creative_prompting: '창작·프롬프트',
  research_experiment: '연구·실험',
  management_decision: '경영·의사결정'
};

const PROFESSION_LABELS: Record<string, string> = {
  architect: '건축가', contractor: '시공업자', carpenter: '목수', electrician: '전기 기술자',
  interior_designer: '인테리어 디자이너', realtor: '부동산 중개인', appraiser: '감정평가사',
  vehicle_designer: '자동차 설계자', vehicle_software_developer: '차량 소프트웨어 개발자',
  vehicle_manufacturer: '자동차 제조업자', car_salesperson: '자동차 판매원', mechanic: '정비사',
  transporter: '운송업자', insurance_planner: '보험 설계사', software_developer: '소프트웨어 개발자',
  ai_engineer: 'AI 엔지니어', data_analyst: '데이터 분석가', security_expert: '보안 전문가',
  farmer: '농부', chef: '요리사', teacher: '교사', accountant: '회계사', marketer: '마케터',
  journalist: '기자', lawyer: '변호사', doctor: '의사', video_creator: '영상 제작자',
  fashion_designer: '패션 디자이너', pet_care_specialist: '반려동물 돌봄 전문가'
};

const PRODUCT_LABELS: Record<string, string> = {
  electric_delivery_vehicle: '전기 배송 차량', vehicle_blueprint: '차량 설계도',
  vehicle_control_system: '차량 제어 시스템', professional_desk: '전문 작업 책상',
  workbench: '기능형 작업대', interior_plan: '공간 개선 설계안', ai_automation: 'AI 자동화',
  business_software: '기업용 소프트웨어', signature_meal: '대표 메뉴', learning_template: '학습 템플릿',
  city_content: '도시 콘텐츠'
};

const humanize = (id: string): string =>
  PROFESSION_LABELS[id] ?? PRODUCT_LABELS[id] ?? id.replaceAll('_', ' ');

const careerIcon = (industry: string): IconName => {
  if (industry === 'automotive_transport' || industry === 'manufacturing_logistics') return 'car';
  if (industry === 'construction_real_estate') return 'building';
  if (industry === 'it_ai') return 'ai';
  if (industry === 'education_research') return 'book';
  if (industry === 'culture_media') return 'news';
  return 'briefcase';
};

interface CareerReviewProps {
  career: GeneratedCareer;
  nickname: string;
  dream: string;
  aiMode: 'mock' | 'live' | 'fallback';
  onConfirm: () => void;
  onRestart: () => void;
}

export function CareerReview({ career, nickname, dream, aiMode, onConfirm, onRestart }: CareerReviewProps) {
  const confidence = Math.round(career.confidence * 100);
  return (
    <main id="main-content" className="focus-screen career-screen">
      <div className="focus-grid" aria-hidden="true" />
      <section className="career-document">
        <div className="document-corner">RC–LIFE / 2026</div>
        <SectionHeading
          eyebrow="AI 생애 설계국 · 분석 완료"
          title={`${nickname}님의 두 번째 삶을 찾았습니다`}
          description="입력한 꿈을 도시의 산업·직업·작업 모듈에 연결한 결과입니다. 급여와 성능은 도시 규칙이 별도로 계산합니다."
          action={<span className="ai-mode-badge"><Icon name="ai" size={16} /> {aiMode === 'live' ? 'LIVE AI' : aiMode === 'fallback' ? 'SAFE FALLBACK' : 'DEMO AI'}</span>}
        />

        {aiMode === 'fallback' ? (
          <div className="career-fallback-notice" role="status">
            <Icon name="warning" size={18} />
            <span><b>라이브 직업 분석 AI에 연결하지 못했습니다.</b> 입력에 맞춘 기본 분석 엔진으로 계속합니다.</span>
          </div>
        ) : null}

        <div className="career-hero-card">
          <div className="career-mark"><Icon name={careerIcon(career.primaryIndustry)} size={32} /><span><i /><i /><i /></span></div>
          <div className="career-title-block">
            <small>{INDUSTRY_LABELS[career.primaryIndustry] ?? career.primaryIndustry}</small>
            <h3 data-testid="career-title">{career.displayTitle}</h3>
            <p>{career.description}</p>
          </div>
          <div className="confidence-ring" style={{ '--confidence': `${confidence * 3.6}deg` } as React.CSSProperties}>
            <span><b>{confidence}</b>%</span><small>해석 신뢰도</small>
          </div>
        </div>

        <div className="career-analysis-grid">
          <article className="analysis-card">
            <span className="card-index">A</span>
            <h4><Icon name="briefcase" /> 기반 직업</h4>
            <div className="tag-list" data-testid="career-base-professions">
              {career.baseProfessions.map((profession) => <span key={profession}>{humanize(profession)}</span>)}
            </div>
            <p>도시의 실제 수요·계약·협업 관계에 연결됩니다.</p>
          </article>
          <article className="analysis-card">
            <span className="card-index">B</span>
            <h4><Icon name="spark" /> 주 업무 방식</h4>
            <div className="tag-list is-mint">
              {career.workModules.map((module) => <span key={module}>{MODULE_LABELS[module] ?? module}</span>)}
            </div>
            <p>여러 직업이 공유하는 작업 모듈로 실제 플레이합니다.</p>
          </article>
          <article className="analysis-card">
            <span className="card-index">C</span>
            <h4><Icon name="building" /> 창업 경로</h4>
            <div className="tag-list is-gold">
              {career.startupPaths.map((path) => <span key={path}>{path.replaceAll('_', ' ')}</span>)}
            </div>
            <p>첫 계약을 완료하면 사업자 설립을 시작할 수 있습니다.</p>
          </article>
          <article className="analysis-card">
            <span className="card-index">D</span>
            <h4><Icon name="car" /> 생산할 결과물</h4>
            <div className="tag-list is-mint">
              {(career.products.length > 0 ? career.products : career.services).slice(0, 5).map((product) => <span key={product}>{humanize(product)}</span>)}
            </div>
            <p>완성된 결과물은 시민의 생활과 도시 경제에 실제 효용을 제공합니다.</p>
          </article>
          <article className="analysis-card">
            <span className="card-index">E</span>
            <h4><Icon name="ai" /> 협력 시민</h4>
            <div className="tag-list">
              {career.collaboratorProfessions.slice(0, 5).map((profession) => <span key={profession}>{humanize(profession)}</span>)}
            </div>
            <p>전문가와 협력하면 더 높은 품질과 새로운 사업 경로가 열립니다.</p>
          </article>
        </div>

        <div className="goal-route">
          <div className="route-line" aria-hidden="true"><i /><i /><i /></div>
          <article><span>지금</span><div><small>첫 번째 목표</small><b>{career.shortTermGoal}</b></div></article>
          <article><span>다음</span><div><small>성장 경로</small><b>{career.startingSkills.slice(0, 3).join(' · ')}</b></div></article>
          <article><span>미래</span><div><small>장기 목표</small><b>{career.longTermGoal}</b></div></article>
        </div>

        <div className="career-footer">
          <div className="safety-copy"><Icon name="shield" /><p><b>게임 밸런스 검증 완료</b><span>AI는 직업의 의미를 해석했으며 돈·성능·가격은 변경하지 않았습니다.</span></p></div>
          <div className="button-row">
            <button type="button" className="button button-quiet" onClick={onRestart}>다시 작성</button>
            <button type="button" className="button button-primary" onClick={onConfirm}>이 삶으로 도시 입장 <Icon name="arrow" /></button>
          </div>
        </div>

        {import.meta.env.DEV && career.diagnostics ? (
          <details className="career-debug-panel" data-testid="career-debug-panel">
            <summary>개발용 직업 분석 진단</summary>
            <dl>
              <div><dt>실제 사용자 입력</dt><dd>{dream}</dd></div>
              <div><dt>입력 해시</dt><dd>{career.diagnostics.raw.inputHash} ({career.diagnostics.raw.inputLength}자)</dd></div>
              <div><dt>AI Provider</dt><dd>{career.diagnostics.raw.providerId} · {aiMode}</dd></div>
              <div><dt>Raw response</dt><dd>{career.diagnostics.raw.outputType} · cache {String(career.diagnostics.raw.cached)}</dd></div>
              <div><dt>Parsed response</dt><dd>{career.diagnostics.parsed.displayTitle} · schema {career.diagnostics.parsed.schemaValid ? 'valid' : 'invalid'}</dd></div>
              <div><dt>Profession mapping</dt><dd>{career.diagnostics.mapping.selectedArchetypeId} → {career.diagnostics.parsed.professionIds.join(', ')}</dd></div>
              <div><dt>Fallback</dt><dd>{career.diagnostics.fallback.used ? career.diagnostics.fallback.reason : '사용하지 않음'}</dd></div>
              <div><dt>Schema error</dt><dd>{career.diagnostics.error ? `${career.diagnostics.error.code}: ${career.diagnostics.error.message}` : '없음'}</dd></div>
            </dl>
            <pre>{JSON.stringify({ ...career, diagnostics: undefined }, null, 2)}</pre>
          </details>
        ) : null}
      </section>
    </main>
  );
}
