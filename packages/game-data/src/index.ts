import type { CareerArchetypeDefinition, CityState, ProfessionDefinition, WorkModuleId } from '@second-life/shared';

const p = (
  id: string,
  name: string,
  industry: ProfessionDefinition['industry'],
  description: string,
  workModules: WorkModuleId[],
  outputs: string[],
  collaborators: string[],
  startup: string
): ProfessionDefinition => ({
  id,
  name,
  industry,
  description,
  workModules,
  requiredSkills: workModules.map((module) => `skill_${module}`),
  inputResources: industry === 'it_ai' ? ['compute_credit', 'data_set'] : ['material_credit', 'work_time'],
  outputProducts: outputs.filter((output) => !output.endsWith('_service')),
  outputServices: outputs.filter((output) => output.endsWith('_service')),
  demandTriggers: [`${industry}_demand`, 'new_business', 'population_growth'],
  collaboratorProfessions: collaborators,
  startupPaths: [startup],
  npcAllowed: true
});

export const PROFESSIONS: ProfessionDefinition[] = [
  p('architect', '건축가', 'construction_real_estate', '도시의 건물과 공간 흐름을 설계합니다.', ['knowledge_diagnosis', 'design'], ['building_plan'], ['contractor', 'interior_designer'], 'architecture_studio'),
  p('contractor', '시공업자', 'construction_real_estate', '설계를 실제 건물로 완성하고 공정을 관리합니다.', ['craft_assembly', 'operations'], ['constructed_space'], ['architect', 'electrician'], 'construction_company'),
  p('carpenter', '목수', 'construction_real_estate', '생활과 사업에 효용을 주는 가구를 제작합니다.', ['design', 'craft_assembly'], ['professional_desk', 'workbench'], ['interior_designer', 'contractor'], 'furniture_workshop'),
  p('electrician', '전기 기술자', 'construction_real_estate', '안전한 전력과 고급 설비를 구축합니다.', ['knowledge_diagnosis', 'craft_assembly'], ['power_system_service'], ['contractor', 'ai_engineer'], 'electrical_service'),
  p('interior_designer', '인테리어 디자이너', 'construction_real_estate', '공간의 기능성과 고객 경험을 개선합니다.', ['design', 'creative_prompting'], ['interior_plan', 'interior_service'], ['carpenter', 'realtor'], 'interior_studio'),
  p('realtor', '부동산 중개인', 'construction_real_estate', '시민과 기업에 맞는 공간을 연결하고 협상합니다.', ['knowledge_diagnosis', 'negotiation_trade'], ['brokerage_service'], ['appraiser', 'interior_designer'], 'real_estate_office'),
  p('appraiser', '감정평가사', 'construction_real_estate', '공간의 효용과 시장 데이터를 바탕으로 가치를 평가합니다.', ['knowledge_diagnosis', 'research_experiment'], ['valuation_service'], ['realtor', 'data_analyst'], 'valuation_firm'),
  p('vehicle_designer', '자동차 설계자', 'automotive_transport', '목적에 맞는 차량 구조와 성능 균형을 설계합니다.', ['knowledge_diagnosis', 'design', 'research_experiment'], ['vehicle_blueprint', 'electric_vehicle'], ['vehicle_software_developer', 'vehicle_manufacturer'], 'mobility_studio'),
  p('vehicle_software_developer', '차량 소프트웨어 개발자', 'automotive_transport', '검증된 규칙으로 차량 제어와 자율주행을 설계합니다.', ['coding_automation', 'research_experiment'], ['vehicle_control_system'], ['vehicle_designer', 'security_expert'], 'mobility_software_company'),
  p('vehicle_manufacturer', '자동차 제조업자', 'automotive_transport', '설계와 부품을 실제 차량으로 생산합니다.', ['craft_assembly', 'operations'], ['electric_vehicle'], ['vehicle_designer', 'transporter'], 'vehicle_factory'),
  p('car_salesperson', '자동차 판매원', 'service_commerce', '고객의 목적과 예산에 적합한 차량을 제안합니다.', ['knowledge_diagnosis', 'negotiation_trade'], ['vehicle_sales_service'], ['insurance_planner', 'mechanic'], 'mobility_showroom'),
  p('mechanic', '정비사', 'automotive_transport', '차량의 신뢰성과 수명을 회복합니다.', ['knowledge_diagnosis', 'craft_assembly'], ['vehicle_maintenance_service'], ['vehicle_manufacturer', 'car_salesperson'], 'repair_shop'),
  p('transporter', '운송업자', 'manufacturing_logistics', '도시의 상품을 필요한 곳에 안전하게 운송합니다.', ['logistics_routing', 'operations'], ['logistics_service'], ['vehicle_manufacturer', 'marketer'], 'logistics_company'),
  p('insurance_planner', '보험 설계사', 'finance_insurance', '위험 데이터를 분석해 시민과 기업을 보호합니다.', ['knowledge_diagnosis', 'negotiation_trade'], ['insurance_service'], ['data_analyst', 'car_salesperson'], 'insurance_agency'),
  p('software_developer', '소프트웨어 개발자', 'it_ai', '기업 문제를 안정적인 소프트웨어로 해결합니다.', ['knowledge_diagnosis', 'coding_automation'], ['business_software'], ['ai_engineer', 'security_expert'], 'software_studio'),
  p('ai_engineer', 'AI 엔지니어', 'it_ai', '검증 가능한 AI 자동화로 시민과 기업의 생산성을 높입니다.', ['coding_automation', 'creative_prompting', 'research_experiment'], ['ai_automation'], ['data_analyst', 'security_expert'], 'ai_startup'),
  p('data_analyst', '데이터 분석가', 'it_ai', '도시와 기업의 기록에서 의사결정 근거를 찾습니다.', ['knowledge_diagnosis', 'research_experiment'], ['analytics_service'], ['accountant', 'ai_engineer'], 'analytics_lab'),
  p('security_expert', '보안 전문가', 'it_ai', '기업의 디지털 자산과 제품 위험을 검증합니다.', ['knowledge_diagnosis', 'coding_automation'], ['security_audit_service'], ['software_developer', 'ai_engineer'], 'security_firm'),
  p('farmer', '농부', 'food_agriculture', '도시에 안정적인 식재료를 생산합니다.', ['operations', 'research_experiment'], ['fresh_ingredients'], ['chef', 'transporter'], 'smart_farm'),
  p('chef', '요리사', 'food_agriculture', '식재료를 회복과 경험을 주는 음식으로 만듭니다.', ['craft_assembly', 'creative_prompting'], ['signature_meal'], ['farmer', 'marketer'], 'restaurant'),
  p('teacher', '교사', 'education_research', '시민의 기술을 성장시키고 새로운 작업을 해금합니다.', ['knowledge_diagnosis', 'creative_prompting'], ['education_service'], ['data_analyst', 'marketer'], 'learning_studio'),
  p('accountant', '회계사', 'finance_insurance', '원장과 현금 흐름을 검증해 기업 위험을 낮춥니다.', ['knowledge_diagnosis', 'management_decision'], ['accounting_service'], ['data_analyst', 'insurance_planner'], 'accounting_office'),
  p('marketer', '마케터', 'culture_media', '좋은 제품이 알맞은 고객에게 도달하도록 돕습니다.', ['creative_prompting', 'negotiation_trade'], ['campaign_service'], ['journalist', 'data_analyst'], 'brand_agency'),
  p('journalist', '기자', 'culture_media', '검증된 도시 기록을 시민이 이해할 수 있는 뉴스로 전합니다.', ['knowledge_diagnosis', 'creative_prompting'], ['city_news'], ['data_analyst', 'marketer'], 'newsroom'),
  p('lawyer', '변호사', 'public_legal', '계약과 분쟁 기록을 검토해 시민과 기업의 권리를 보호합니다.', ['knowledge_diagnosis', 'negotiation_trade'], ['legal_review_service'], ['accountant', 'journalist'], 'legal_office'),
  p('doctor', '의사', 'medical_life', '시민의 건강 문제를 진단하고 검증된 치료와 회복 계획을 제공합니다.', ['knowledge_diagnosis', 'operations'], ['medical_service'], ['insurance_planner', 'data_analyst'], 'community_clinic'),
  p('video_creator', '영상 제작자', 'culture_media', '도시의 인물과 사건을 촬영·편집해 신뢰할 수 있는 영상 콘텐츠로 만듭니다.', ['creative_prompting', 'operations'], ['video_content'], ['journalist', 'marketer'], 'media_studio'),
  p('fashion_designer', '패션 디자이너', 'culture_media', '의복의 기능과 정체성을 설계해 시민과 브랜드를 표현하는 제품을 만듭니다.', ['design', 'creative_prompting'], ['fashion_collection'], ['marketer', 'carpenter'], 'fashion_brand'),
  p('pet_care_specialist', '반려동물 돌봄 전문가', 'medical_life', '반려동물의 안전과 회복을 관리하고 신뢰받는 숙박·돌봄 서비스를 운영합니다.', ['knowledge_diagnosis', 'operations'], ['pet_hotel_service'], ['doctor', 'marketer'], 'pet_hotel')
];

export const PROFESSION_BY_ID = Object.fromEntries(PROFESSIONS.map((profession) => [profession.id, profession]));

export const INDUSTRY_LABELS: Record<ProfessionDefinition['industry'], string> = {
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

export const WORK_MODULE_LABELS: Record<WorkModuleId, string> = {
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

export const WORK_MODULE_DEFINITIONS: Array<{
  id: WorkModuleId;
  description: string;
  playerAction: string;
  deterministicOutput: string;
}> = [
  { id: 'knowledge_diagnosis', description: '증거를 읽고 문제의 원인을 좁힙니다.', playerAction: '요구사항과 위험 신호 선택', deterministicOutput: '진단 정확도' },
  { id: 'design', description: '목표 사이의 트레이드오프를 설계합니다.', playerAction: '구조와 우선순위 선택', deterministicOutput: '설계 적합도' },
  { id: 'craft_assembly', description: '재료와 공정을 조합해 제품을 만듭니다.', playerAction: '재료·순서 선택', deterministicOutput: '품질·내구도' },
  { id: 'coding_automation', description: '허용된 규칙 블록으로 자동화를 구성합니다.', playerAction: '조건·행동 블록 선택', deterministicOutput: '신뢰성·자동화 수준' },
  { id: 'operations', description: '제한된 시간과 자원을 배치합니다.', playerAction: '업무 순서 결정', deterministicOutput: '처리량·납기' },
  { id: 'logistics_routing', description: '경로와 적재를 최적화합니다.', playerAction: '경유지·우선 화물 선택', deterministicOutput: '배송 시간·손실률' },
  { id: 'negotiation_trade', description: '상대의 이해관계를 읽고 조건을 제안합니다.', playerAction: '가격·납기·보증 선택', deterministicOutput: '계약 확률·관계 변화' },
  { id: 'creative_prompting', description: '대상과 목적에 맞는 표현 지침을 만듭니다.', playerAction: '톤·핵심 메시지 선택', deterministicOutput: '적합도·차별성' },
  { id: 'research_experiment', description: '가설을 세우고 제한된 실험으로 검증합니다.', playerAction: '가설·시험 조건 선택', deterministicOutput: '검증 점수·발견' },
  { id: 'management_decision', description: '위험과 성장을 고려해 조직을 운영합니다.', playerAction: '예산·사람·목표 배분', deterministicOutput: '현금흐름·만족도' }
];

export const PRODUCT_TYPES = [
  { id: 'electric_delivery_vehicle', name: '소형 전기 배송차', industry: 'automotive_transport', effects: ['mobility', 'capacity'], baseCost: 2_400 },
  { id: 'vehicle_control_system', name: '안전 우선 차량 제어 시스템', industry: 'it_ai', effects: ['risk_reduction', 'automation'], baseCost: 950 },
  { id: 'professional_desk', name: '전문가용 집중 책상', industry: 'construction_real_estate', effects: ['quality_boost', 'time_saving'], baseCost: 420 },
  { id: 'workbench', name: '모듈형 제작 작업대', industry: 'construction_real_estate', effects: ['unlock', 'capacity'], baseCost: 680 },
  { id: 'ai_automation', name: '기업 업무 자동화', industry: 'it_ai', effects: ['automation', 'time_saving'], baseCost: 1_200 },
  { id: 'business_software', name: '운영 관리 소프트웨어', industry: 'it_ai', effects: ['income_boost', 'risk_reduction'], baseCost: 880 },
  { id: 'signature_meal', name: '회복 특선 식사', industry: 'food_agriculture', effects: ['quality_boost'], baseCost: 90 },
  { id: 'interior_plan', name: '기능형 공간 설계', industry: 'construction_real_estate', effects: ['capacity', 'reputation'], baseCost: 760 },
  { id: 'video_content', name: '도시 기록 영상', industry: 'culture_media', effects: ['reputation', 'customer_attraction'], baseCost: 540 },
  { id: 'fashion_collection', name: '기능형 패션 컬렉션', industry: 'culture_media', effects: ['reputation', 'customer_attraction'], baseCost: 620 }
] as const;

const archetype = (
  id: string,
  title: string,
  description: string,
  primaryIndustry: CareerArchetypeDefinition['primaryIndustry'],
  secondaryIndustries: CareerArchetypeDefinition['secondaryIndustries'],
  professionIds: string[],
  keywords: Array<[string, number]>,
  customerTypes: CareerArchetypeDefinition['customerTypes'],
  collaboratorProfessions: string[],
  shortTermGoal: string,
  longTermGoal: string,
  priority: number,
  negativeKeywords: string[] = []
): CareerArchetypeDefinition => ({
  id,
  title,
  description,
  primaryIndustry,
  secondaryIndustries,
  professionIds,
  keywords: keywords.map(([term, weight]) => ({ term, weight })),
  negativeKeywords,
  customerTypes,
  collaboratorProfessions,
  shortTermGoal,
  longTermGoal,
  priority
});

/**
 * Mock AI의 의미 매핑 원본 데이터입니다. 배열 순서는 분류 결과를 정하지
 * 않으며, 동점은 priority와 id로만 결정해 데모 시드와 무관하게 재현됩니다.
 */
export const CAREER_ARCHETYPES: CareerArchetypeDefinition[] = [
  archetype('mobility_systems', 'AI 모빌리티 시스템 설계자', '차량 구조와 안전한 제어 소프트웨어를 함께 설계해 도시 이동 문제를 해결합니다.', 'automotive_transport', ['it_ai', 'manufacturing_logistics'], ['vehicle_designer', 'vehicle_software_developer'], [['자동차', 7], ['차량', 5], ['자율주행', 9], ['모빌리티', 7], ['전기차', 6], ['차체', 4], ['주행 코드', 5]], ['citizen', 'company', 'public_office'], ['vehicle_manufacturer', 'security_expert', 'transporter'], '첫 고객의 용도에 맞는 차량 설계와 안전 제어 검증을 완료하세요.', '도시의 이동 효율을 높이는 신뢰받는 모빌리티 회사를 설립하세요.', 90),
  archetype('cyber_security', '사이버 보안 방어 전문가', '허가된 시스템과 로그를 진단해 기업의 디지털 자산과 시민 정보를 보호합니다.', 'it_ai', ['public_legal'], ['security_expert', 'software_developer'], [['사이버 보안', 12], ['보안 전문가', 10], ['보안', 7], ['해킹 방어', 8], ['취약점', 7], ['기업 보호', 5]], ['company', 'public_office'], ['ai_engineer', 'data_analyst', 'lawyer'], '첫 기업의 보안 위험을 찾아 안전한 개선안을 검증하세요.', '도시 기업이 신뢰하는 디지털 방어 회사를 운영하세요.', 88, ['탐정']),
  archetype('culinary_business', '로컬 푸드 연구 셰프', '고객과 지역 재료를 연구해 대표 메뉴를 만들고 지속 가능한 식당을 운영합니다.', 'food_agriculture', ['service_commerce'], ['chef', 'farmer'], [['식당', 9], ['요리사', 10], ['요리', 6], ['메뉴', 6], ['음식점', 9], ['음식', 4], ['셰프', 9]], ['citizen', 'company'], ['farmer', 'transporter', 'marketer'], '지역 식재료로 첫 대표 메뉴를 완성해 고객 평가를 받으세요.', '농부와 함께 성장하는 지속 가능한 음식 브랜드를 만드세요.', 80),
  archetype('learning_venture', '학습 경험 설계 교사', '학생의 어려움을 진단하고 실전 수업과 피드백을 설계해 배움의 성장을 돕습니다.', 'education_research', ['it_ai'], ['teacher', 'data_analyst'], [['교사', 11], ['학생', 6], ['가르치', 9], ['교육', 7], ['수업', 6], ['학습', 5]], ['citizen', 'company', 'public_office'], ['ai_engineer', 'marketer'], '첫 학생의 어려움을 진단해 실전형 수업을 완성하세요.', '시민의 직업 전환을 돕는 교육 회사를 운영하세요.', 82),
  archetype('artisan_carpentry', '기능형 가구 목수', '공간의 목적을 분석해 실제 작업과 생활 효율을 높이는 가구를 직접 제작합니다.', 'construction_real_estate', ['service_commerce'], ['carpenter', 'interior_designer'], [['목수', 11], ['가구', 9], ['목공', 9], ['작업대', 6], ['책상', 5], ['직접 만드는', 4]], ['citizen', 'company'], ['contractor', 'realtor'], '첫 작업 공간을 개선할 기능형 가구를 제작하세요.', '시민과 기업이 찾는 전문 가구 공방을 운영하세요.', 84),
  archetype('property_renovation', '공간 재생 사업가', '낡은 건물의 문제를 진단하고 시공·인테리어를 개선해 새로운 사용 가치를 만듭니다.', 'construction_real_estate', ['service_commerce'], ['interior_designer', 'contractor', 'realtor'], [['낡은 집', 12], ['고쳐서', 9], ['리모델링', 11], ['재건축', 8], ['공간 재생', 10], ['집을 고', 7], ['인테리어', 6]], ['citizen', 'company'], ['architect', 'carpenter', 'appraiser'], '첫 노후 공간의 문제를 찾아 가치 개선안을 완성하세요.', '쇠퇴한 지역을 되살리는 공간 재생 회사를 운영하세요.', 92),
  archetype('real_estate_advisory', '부동산 가치·중개 전문가', '입지와 수요 데이터를 평가해 시민과 기업에 맞는 공간을 연결하고 책임 있게 협상합니다.', 'construction_real_estate', ['finance_insurance'], ['realtor', 'appraiser', 'accountant'], [['부동산', 11], ['중개', 9], ['투자', 6], ['매물', 7], ['집값', 6], ['감정평가', 9]], ['citizen', 'company'], ['interior_designer', 'data_analyst'], '첫 고객의 목적과 예산에 맞는 공간 계약을 성사시키세요.', '도시 성장과 공실 회복을 돕는 부동산 회사를 운영하세요.', 78),
  archetype('software', '생활 소프트웨어 개발자', '시민과 기업의 문제를 진단해 안전하고 사용하기 쉬운 앱·웹·업무 프로그램을 개발합니다.', 'it_ai', ['service_commerce'], ['software_developer'], [['소프트웨어', 12], ['코딩', 10], ['앱', 10], ['웹', 10], ['프로그램', 9], ['개발자', 7], ['개발', 5]], ['citizen', 'company'], ['ai_engineer', 'security_expert', 'data_analyst'], '첫 고객의 문제를 해결하는 작동 가능한 소프트웨어를 개발하고 검증하세요.', '시민과 기업의 일상을 개선하는 소프트웨어 스튜디오를 운영하세요.', 79),
  archetype('ai_agent_engineering', '책임 있는 AI 에이전트 개발자', '기업 문제를 분석해 사람이 통제하고 검증할 수 있는 AI 에이전트와 자동화를 개발합니다.', 'it_ai', ['education_research'], ['ai_engineer', 'software_developer', 'data_analyst'], [['AI 에이전트', 14], ['에이전트', 9], ['인공지능', 8], ['AI', 6], ['자동화', 6], ['머신러닝', 6]], ['company', 'public_office'], ['security_expert', 'accountant'], '첫 기업 고객을 위한 검증 가능한 AI 에이전트 시제품을 만드세요.', '안전한 자동화 원칙을 지키는 AI 회사를 운영하세요.', 86),
  archetype('corporate_law', '기업 계약 법률 전문가', '기업 계약과 분쟁 기록을 검토해 위험을 설명하고 공정한 합의를 돕습니다.', 'public_legal', ['finance_insurance'], ['lawyer', 'accountant'], [['변호사', 13], ['계약 검토', 11], ['법률', 10], ['법무', 10], ['소송', 8], ['기업 계약', 7]], ['citizen', 'company', 'public_office'], ['journalist', 'realtor'], '첫 기업 계약의 위험 조항을 찾아 수정안을 제안하세요.', '시민과 기업이 신뢰하는 법률 사무소를 운영하세요.', 95),
  archetype('city_journalism', '도시 탐사 기자', '실제 사건 기록과 인터뷰를 교차 검증해 시민이 이해할 수 있는 뉴스로 전합니다.', 'culture_media', ['public_legal'], ['journalist', 'data_analyst'], [['기자', 12], ['취재', 10], ['뉴스', 8], ['보도', 8], ['도시 사건', 7], ['인터뷰', 5]], ['citizen', 'company', 'public_office'], ['marketer', 'lawyer'], '도시 사건의 근거를 확인해 첫 기사를 발행하세요.', '검증된 기록으로 신뢰받는 도시 뉴스룸을 만드세요.', 83),
  archetype('agri_logistics', '스마트 농업·유통 생산자', '농작물의 품질을 관리하고 효율적인 유통 경로를 설계해 도시 식량망을 안정시킵니다.', 'food_agriculture', ['manufacturing_logistics'], ['farmer', 'transporter'], [['농작물', 11], ['재배', 9], ['농부', 9], ['농업', 8], ['농장', 7], ['유통', 4], ['스마트팜', 8]], ['citizen', 'company'], ['chef', 'data_analyst'], '첫 농작물을 생산해 신선한 상태로 고객에게 유통하세요.', '도시의 식량 공급을 지키는 스마트 농장을 운영하세요.', 87),
  archetype('community_medicine', '시민 회복 의료 전문가', '환자의 상태를 진단하고 검증된 치료와 회복 계획으로 일상 복귀를 돕습니다.', 'medical_life', ['public_legal'], ['doctor', 'data_analyst'], [['환자', 11], ['치료', 10], ['의사', 11], ['의료', 9], ['진료', 9], ['병원', 8]], ['citizen', 'public_office'], ['insurance_planner', 'teacher'], '첫 환자의 상태를 진단해 안전한 회복 계획을 완료하세요.', '지역 접근성이 높은 시민 진료소를 운영하세요.', 96),
  archetype('game_development', '게임 경험 프로그래머', '규칙과 소프트웨어를 조합해 플레이어의 선택이 의미 있는 게임 경험을 개발합니다.', 'it_ai', ['culture_media'], ['software_developer', 'marketer'], [['게임', 13], ['프로그래머', 8], ['게임 개발', 12], ['게임을 만드는', 10], ['레벨 디자인', 7], ['플레이어', 4]], ['citizen', 'company'], ['ai_engineer', 'video_creator'], '플레이 가능한 첫 게임 시스템을 완성해 사용자 반응을 확인하세요.', '도시에서 사랑받는 창작 게임 스튜디오를 운영하세요.', 94),
  archetype('video_media', '영상 스토리 제작자', '도시의 인물과 사건을 촬영하고 편집해 목적이 분명한 영상 콘텐츠로 만듭니다.', 'culture_media', ['service_commerce'], ['video_creator', 'journalist', 'marketer'], [['영상', 11], ['촬영', 9], ['편집', 9], ['유튜브', 8], ['영화', 8], ['미디어', 6]], ['citizen', 'company'], ['fashion_designer', 'data_analyst'], '첫 의뢰의 촬영과 편집을 마쳐 검증된 도시 영상을 공개하세요.', '시민과 브랜드의 이야기를 기록하는 미디어 스튜디오를 운영하세요.', 91),
  archetype('corporate_finance', '기업 재무·세무 관리자', '회사의 거래 원장과 세금을 검증해 현금흐름 위험을 줄이고 책임 있는 성장을 돕습니다.', 'finance_insurance', ['it_ai'], ['accountant', 'data_analyst'], [['세금', 12], ['회계', 10], ['회사의 돈', 10], ['재무', 9], ['원장', 7], ['현금흐름', 8], ['금융', 6]], ['company', 'public_office'], ['lawyer', 'insurance_planner'], '첫 기업의 원장과 세금을 점검해 위험 보고서를 만드세요.', '파산 위기 기업의 회복을 돕는 회계 회사를 운영하세요.', 89),
  archetype('investment', '책임 투자 분석가', '도시 기업과 자산의 실제 데이터를 분석해 위험을 설명하고, 수익을 보장하지 않는 책임 있는 투자 판단을 돕습니다.', 'finance_insurance', ['it_ai'], ['accountant', 'data_analyst', 'insurance_planner'], [['주식', 14], ['펀드', 13], ['투자', 12], ['자산 운용', 11], ['포트폴리오', 10], ['증권', 10]], ['citizen', 'company'], ['lawyer', 'journalist'], '첫 기업의 재무 기록과 위험을 분석해 근거 있는 모의 투자 보고서를 만드세요.', '도시 경제의 위험을 투명하게 설명하는 책임 투자 연구소를 운영하세요.', 85),
  archetype('logistics_venture', '도시 물류 최적화 창업가', '차량과 배송 경로를 운영해 상품을 필요한 곳에 빠르고 안정적으로 전달합니다.', 'manufacturing_logistics', ['automotive_transport', 'service_commerce'], ['transporter', 'vehicle_manufacturer', 'accountant'], [['물류회사', 14], ['물류 회사', 14], ['물류', 10], ['배송', 9], ['운송', 8], ['택배', 8], ['배달', 6]], ['citizen', 'company'], ['vehicle_designer', 'data_analyst'], '첫 배송 계약의 경로와 차량을 최적화해 정시 납품하세요.', '도시의 재고 부족을 줄이는 물류 회사를 운영하세요.', 93),
  archetype('business_analytics', '기업 데이터 전략가', '실제 기업 데이터를 분석해 문제의 원인을 찾고 검증 가능한 의사결정 근거를 제공합니다.', 'it_ai', ['finance_insurance'], ['data_analyst', 'ai_engineer'], [['데이터', 11], ['분석', 9], ['통계', 7], ['기업을 돕', 6], ['대시보드', 6], ['예측', 5]], ['company', 'public_office'], ['accountant', 'software_developer'], '첫 기업 데이터에서 개선 가능한 문제를 찾아 보고하세요.', '도시 기업의 판단을 돕는 데이터 연구소를 운영하세요.', 81),
  archetype('fashion_brand', '패션 브랜드 디자이너', '의복의 기능과 정체성을 설계하고 고객에게 기억되는 책임 있는 브랜드를 만듭니다.', 'culture_media', ['service_commerce'], ['fashion_designer', 'marketer'], [['패션', 12], ['옷', 10], ['의상', 9], ['한복', 13], ['브랜드', 5], ['의류', 9]], ['citizen', 'company'], ['video_creator', 'accountant'], '첫 고객의 목적에 맞는 의상 컬렉션을 완성하세요.', '도시를 대표하는 지속 가능한 패션 브랜드를 운영하세요.', 97),
  archetype('pet_hospitality', '반려동물 호텔 운영 전문가', '반려동물의 건강과 성향을 살피며 안전한 숙박과 돌봄 경험을 운영합니다.', 'medical_life', ['service_commerce'], ['pet_care_specialist', 'doctor', 'marketer'], [['반려동물', 14], ['동물 호텔', 13], ['펫호텔', 13], ['애견', 9], ['반려견', 9], ['돌봄', 6], ['호텔', 4]], ['citizen'], ['insurance_planner', 'carpenter'], '첫 반려동물 고객의 안전한 돌봄 계획을 실행하세요.', '시민이 안심하고 맡기는 반려동물 호텔을 운영하세요.', 99),
  archetype('digital_investigation', '가상세계 디지털 탐정', '허가된 가상세계 기록과 디지털 증거를 분석해 범죄 사건의 원인을 조사합니다.', 'public_legal', ['it_ai', 'culture_media'], ['security_expert', 'lawyer', 'journalist'], [['디지털 탐정', 15], ['탐정', 12], ['가상세계', 9], ['가상 세계', 9], ['범죄', 10], ['수사', 8], ['조사', 5]], ['citizen', 'company', 'public_office'], ['data_analyst', 'software_developer'], '첫 디지털 사건의 증거를 검증해 조사 보고서를 완성하세요.', '도시가 신뢰하는 가상세계 수사 사무소를 운영하세요.', 100),
  archetype('civic_leadership', '시민 협력 공공 코디네이터', '시민 의견을 듣고 권한과 책임을 나누며 검증 가능한 공공 프로젝트를 조정합니다.', 'public_legal', ['education_research'], ['lawyer', 'journalist', 'teacher'], [['시민 의견', 12], ['공공 프로젝트', 11], ['도시 행정', 10], ['공공', 5], ['권한을 나누', 9], ['도시 리더', 7], ['봉사', 6]], ['citizen', 'public_office'], ['accountant', 'data_analyst'], '시민 의견과 예산 근거를 확인해 첫 공공 프로젝트 제안서를 만드세요.', '권력이 아닌 신뢰와 협력으로 도시 문제를 해결하는 조직을 운영하세요.', 98),
  archetype('architecture', '도시 건축 설계자', '건물의 목적과 이용 흐름을 분석해 안전하고 지속 가능한 공간을 설계합니다.', 'construction_real_estate', ['public_legal'], ['architect', 'contractor'], [['건축', 10], ['건물 설계', 10], ['건물', 5], ['시공', 7], ['도시 설계', 7]], ['citizen', 'company', 'public_office'], ['electrician', 'interior_designer'], '첫 건축 의뢰의 요구와 안전 조건을 설계안에 반영하세요.', '도시의 새로운 랜드마크를 만드는 건축 회사를 운영하세요.', 75),
  archetype('general_creator', '도시 문제 해결 크리에이터', '시민의 요구를 듣고 진단·설계·협상을 조합해 실제로 쓰이는 결과물을 만듭니다.', 'service_commerce', ['culture_media'], ['marketer', 'journalist'], [['사람들', 2], ['도움', 2], ['만들고 싶', 1]], ['citizen', 'company', 'public_office'], ['data_analyst', 'teacher'], '첫 시민 고객의 문제를 해결하는 결과물을 완성하세요.', '도시의 변화를 이끄는 신뢰받는 창작 회사를 운영하세요.', 1)
];

export const ECONOMY_RULES = {
  currency: 'CITY_CREDIT',
  startingCash: 8_000,
  startingEnergy: 100,
  transactionTaxRate: 0.1,
  socialFundFloor: 0,
  aiNumericAuthority: false,
  publicNpcMarkup: 1.15,
  npcDailySupplyLimit: 3,
  idempotencyRequired: true,
  vehicleStatMin: 10,
  vehicleStatMax: 100
} as const;

export const PROPERTY_SPACES = [
  { id: 'bedroom', name: '침실', effect: '회복 효율 +15%', upkeep: 35 },
  { id: 'study', name: '서재', effect: '지식 작업 실수 -8%', upkeep: 28 },
  { id: 'workshop', name: '작업실', effect: '대형 제작 작업 해금', upkeep: 65 },
  { id: 'office', name: '사무실', effect: '사업자 등록·직원 2명 수용', upkeep: 80 },
  { id: 'garage', name: '차고', effect: '차량 보관·시험 준비', upkeep: 55 },
  { id: 'server_room', name: '서버실', effect: 'AI 직원 자동화 슬롯 +1', upkeep: 120 }
] as const;

export const INITIAL_CITY: CityState = {
  name: '리버스 시티',
  tick: 1,
  socialFund: 50_000,
  unemploymentRate: 0.12,
  averageRent: 1_850,
  vacancyRate: 0.18,
  districts: [
    { id: 'residential', name: '새봄 주거구', specialty: '주거·회복', prosperity: 58, footTraffic: 64, color: '#76c7a2' },
    { id: 'commerce', name: '루프 상업가', specialty: '상점·거래', prosperity: 72, footTraffic: 86, color: '#f6bf62' },
    { id: 'industrial', name: '메이커 산업단지', specialty: '제조·물류', prosperity: 61, footTraffic: 55, color: '#ee806e' },
    { id: 'digital', name: '네온 디지털밸리', specialty: 'IT·AI', prosperity: 78, footTraffic: 73, color: '#7f9df5' },
    { id: 'civic', name: '시민광장', specialty: '공공·금융', prosperity: 69, footTraffic: 79, color: '#b495e8' },
    { id: 'education', name: '배움 언덕', specialty: '교육·연구', prosperity: 65, footTraffic: 62, color: '#62c9d8' },
    { id: 'frontier', name: '미래 개척지', specialty: '신규 개발', prosperity: 34, footTraffic: 28, color: '#9da6aa' }
  ],
  activeEvent: {
    type: 'LOGISTICS_GROWTH',
    headline: '동부 물류 수요 급증 — 친환경 배송 차량이 필요합니다',
    remainingTicks: 6
  }
};

export const INDUSTRY_CHAINS = {
  housing: ['banking', 'property_purchase', 'architecture', 'construction', 'electricity', 'furniture', 'interior', 'move_in', 'rent_or_sale'],
  automotive: ['research', 'parts', 'vehicle_design', 'vehicle_control_software', 'manufacturing', 'sales', 'insurance', 'transport', 'maintenance', 'used_trade'],
  digital: ['business_problem', 'software_contract', 'software_build', 'ai_automation', 'data_analysis', 'security_audit', 'productivity_gain']
} as const;
