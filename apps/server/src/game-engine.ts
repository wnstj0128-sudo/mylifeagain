import { createAiSuite, type AiSuite } from '@second-life/ai-core';
import { ECONOMY_RULES, INITIAL_CITY, PRODUCT_TYPES, PROFESSIONS } from '@second-life/game-data';
import {
  companySchema,
  onboardingSchema,
  workChoiceSchema,
  type CityState,
  type Contract,
  type GameSnapshot,
  type GeneratedCareer,
  type LedgerEntry,
  type LifeEvent,
  type NewsItem,
  type NpcAgentState,
  type PlayerState,
  type ProductInstance,
  type ProfessionDefinition,
  type WorkChoice,
  type WorkPreview
} from '@second-life/shared';

const DEMO_EPOCH = Date.UTC(2026, 8, 4, 9, 0, 0);
const deliveryVehicleType = PRODUCT_TYPES.find(({ id }) => id === 'electric_delivery_vehicle');

const clamp = (value: number, min = 0, max = 100): number => Math.max(min, Math.min(max, Math.round(value)));
const clone = <T>(value: T): T => structuredClone(value);
const fingerprint = (value: unknown): string => JSON.stringify(value);

export class GameRuleError extends Error {
  constructor(
    readonly code: string,
    message: string,
    readonly statusCode = 400
  ) {
    super(message);
    this.name = 'GameRuleError';
  }
}

interface IdempotencyResult {
  operation: string;
  fingerprint: string;
  snapshot: GameSnapshot;
}

interface SessionRecord {
  snapshot: GameSnapshot;
  idempotency: Map<string, IdempotencyResult>;
  inFlight: Map<string, Promise<GameSnapshot>>;
  draftChoice?: WorkChoice;
  pendingProductId?: string;
  deliveryPending: boolean;
}

export interface EngineOptions {
  seed?: number;
  ai?: AiSuite;
}

const npcBlueprints: Array<{
  name: string;
  professionId: string;
  money: number;
  risk: number;
  traits: string[];
  currentGoal: string;
  longTermGoal: string;
  memory: string;
}> = [
  {
    name: '윤슬', professionId: 'transporter', money: 38_000, risk: 0.46,
    traits: ['실용적', '약속 중시'], currentGoal: '도심 배송 시간을 줄일 안전한 적재 차량 확보',
    longTermGoal: '서부 공업지구와 상업지구를 잇는 친환경 물류망 구축', memory: '낮은 유지비와 정확한 납기를 특히 중요하게 여긴다.'
  },
  {
    name: '민준', professionId: 'vehicle_manufacturer', money: 31_500, risk: 0.62,
    traits: ['도전적', '품질 집착'], currentGoal: '소량 생산 가능한 전기차 플랫폼 확보',
    longTermGoal: '리버스 시티의 대표 차량 제조사 성장', memory: '검증되지 않은 설계를 급히 생산했다가 반품을 겪은 적이 있다.'
  },
  {
    name: '서아', professionId: 'carpenter', money: 18_400, risk: 0.35,
    traits: ['꼼꼼함', '협동적'], currentGoal: '디지털 지구용 전문 작업대 주문 수주',
    longTermGoal: '수습생을 교육하는 가구 공방 운영', memory: '인테리어 디자이너와의 공동 납품에서 높은 평가를 받았다.'
  },
  {
    name: '도윤', professionId: 'electrician', money: 20_200, risk: 0.31,
    traits: ['신중함', '원칙적'], currentGoal: '노후 상가의 전력 안전 점검 완료',
    longTermGoal: '도시 전력 사고를 절반으로 줄이는 서비스 구축', memory: '안전 기준을 무시한 계약을 한 차례 거절했다.'
  },
  {
    name: '지우', professionId: 'ai_engineer', money: 27_600, risk: 0.58,
    traits: ['호기심', '설명 중시'], currentGoal: '상점 재고 부족을 예측하는 자동화 검증',
    longTermGoal: '사람이 통제할 수 있는 도시 AI 연구소 설립', memory: '보안 검토를 거친 자동화만 실제 업무에 배치한다.'
  },
  {
    name: '하린', professionId: 'data_analyst', money: 22_900, risk: 0.28,
    traits: ['분석적', '정직함'], currentGoal: '상업지구 유동인구 변화 원인 분석',
    longTermGoal: '모든 도시 정책에 검증 가능한 근거 제공', memory: '수치 출처가 없는 보고서를 공개적으로 정정한 경험이 있다.'
  },
  {
    name: '현우', professionId: 'realtor', money: 29_300, risk: 0.51,
    traits: ['사교적', '현실적'], currentGoal: '빈 작업실과 신규 창업가 연결',
    longTermGoal: '미래 개척지의 공실을 건강한 상권으로 전환', memory: '계약 조건을 투명하게 공개했을 때 반복 고객이 늘었다.'
  },
  {
    name: '나래', professionId: 'chef', money: 17_800, risk: 0.44,
    traits: ['창의적', '따뜻함'], currentGoal: '지역 농산물로 점심 대표 메뉴 개발',
    longTermGoal: '농부와 수익을 나누는 로컬 식당 운영', memory: '재료 품질이 떨어진 날 메뉴를 줄여 신뢰를 지켰다.'
  },
  {
    name: '시온', professionId: 'accountant', money: 25_100, risk: 0.19,
    traits: ['계획적', '냉정함'], currentGoal: '초기 기업 세 곳의 현금흐름 점검',
    longTermGoal: '파산 위기 기업의 회생을 돕는 회계사무소 설립', memory: '과도한 대출을 경고해 한 공방의 폐업을 막았다.'
  },
  {
    name: '유진', professionId: 'journalist', money: 16_900, risk: 0.55,
    traits: ['집요함', '공정함'], currentGoal: '물류 수요 급증의 실제 근거 취재',
    longTermGoal: '시민 기록만으로 신뢰받는 도시 뉴스룸 운영', memory: '확인되지 않은 소문을 보도하지 않는다는 원칙을 지킨다.'
  },
  {
    name: '태오', professionId: 'mechanic', money: 19_700, risk: 0.39,
    traits: ['실용적', '책임감'], currentGoal: '배송 차량 정비 시간을 줄이는 표준 절차 제작',
    longTermGoal: '차량 수명을 늘리는 순환 정비소 운영', memory: '납품 뒤에도 제작자와 수리 정보를 공유한 제품을 선호한다.'
  },
  {
    name: '가은', professionId: 'teacher', money: 18_600, risk: 0.33,
    traits: ['인내심', '격려형'], currentGoal: '직업 전환 시민을 위한 설계 기초 수업 준비',
    longTermGoal: '실패 후 재도전을 돕는 시민 학습센터 설립', memory: '정답보다 개선 과정을 설명한 수업의 만족도가 높았다.'
  }
];

export const createSeedNpcs = (seed = 2026): NpcAgentState[] => npcBlueprints.map((npc, index) => ({
  id: `npc-${seed}-${String(index + 1).padStart(2, '0')}`,
  name: npc.name,
  ageGroup: index % 3 === 0 ? '30대' : index % 3 === 1 ? '40대' : '20대',
  professionId: npc.professionId,
  skills: { primary: 54 + index * 2, negotiation: 38 + (index % 5) * 6 },
  money: npc.money,
  debt: index % 4 === 0 ? 2_400 : 0,
  energy: 72 + (index % 4) * 5,
  reputation: 42 + index * 3,
  riskTolerance: npc.risk,
  personalityTraits: [...npc.traits],
  currentGoal: npc.currentGoal,
  longTermGoal: npc.longTermGoal,
  relationships: [],
  memorySummary: npc.memory,
  recentEvents: [{
    type: 'CITY_ROUTINE',
    actorId: `npc-${seed}-${String(index + 1).padStart(2, '0')}`,
    impact: 1,
    summary: `도시력 시작 시점에 목표를 갱신함: ${npc.currentGoal}`,
    tick: 1
  }]
}));

const createFirstContract = (sessionId: string, client: NpcAgentState): Contract => ({
  id: `contract-${sessionId}-first-delivery-van`,
  title: '도심 배송용 전기 밴 설계',
  clientId: client.id,
  clientName: client.name,
  clientRole: '물류 회사 운영자',
  summary: '상업지구의 재고 부족을 줄일 안전하고 효율적인 소형 배송 차량이 필요합니다.',
  whyItMatters: '완성된 차량은 윤슬의 실제 배송 업무에 배치되어 상점의 재고 보충 시간을 줄입니다.',
  professionIds: ['vehicle_designer', 'vehicle_software_developer', 'vehicle_manufacturer'],
  workModules: ['knowledge_diagnosis', 'design', 'coding_automation', 'research_experiment'],
  reward: 9_000,
  tax: Math.round(9_000 * ECONOMY_RULES.transactionTaxRate),
  deadlineTicks: 5,
  status: 'OFFERED',
  requirements: [
    { id: 'safety', label: '안전성', target: 70, unit: '점' },
    { id: 'cargo', label: '적재 능력', target: 68, unit: '점' },
    { id: 'efficiency', label: '운송 효율', target: 60, unit: '점' }
  ]
});

export class GameEngine {
  readonly seed: number;
  private readonly ai: AiSuite;
  private readonly sessions = new Map<string, SessionRecord>();
  private readonly globalIdempotency = new Map<string, { fingerprint: string; sessionId: string }>();
  private readonly counters = new Map<string, number>();
  private clockSequence = 0;

  constructor(options: EngineOptions = {}) {
    this.seed = options.seed ?? Number(process.env.DEMO_SEED ?? 2026);
    this.ai = options.ai ?? createAiSuite(process.env, this.seed);
  }

  get sessionCount(): number {
    return this.sessions.size;
  }

  get aiConfiguredMode(): 'mock' | 'live' {
    return this.ai.gateway.configuredMode;
  }

  listProfessions(): ProfessionDefinition[] {
    return clone(PROFESSIONS);
  }

  async analyzeCareer(dreamInput: string): Promise<{ career: GeneratedCareer; aiMode: GameSnapshot['aiMode'] }> {
    const dream = onboardingSchema.shape.dream.parse(dreamInput);
    const result = await this.ai.careerInterpreter.interpret(dream);
    return clone({ career: result.career, aiMode: result.mode });
  }

  reset(): { seed: number; sessionsCleared: number } {
    const sessionsCleared = this.sessions.size;
    this.sessions.clear();
    this.globalIdempotency.clear();
    this.counters.clear();
    this.clockSequence = 0;
    this.ai.gateway.clearCache();
    return { seed: this.seed, sessionsCleared };
  }

  async createSession(input: { nickname: string; dream: string; idempotencyKey: string }): Promise<GameSnapshot> {
    const parsed = onboardingSchema.parse(input);
    const requestFingerprint = fingerprint(parsed);
    const replay = this.globalIdempotency.get(input.idempotencyKey);
    if (replay) {
      if (replay.fingerprint !== requestFingerprint) {
        throw new GameRuleError('IDEMPOTENCY_CONFLICT', '같은 요청 키가 다른 인생 생성 요청에 사용됐습니다.', 409);
      }
      return this.getSnapshot(replay.sessionId);
    }

    const result = await this.ai.careerInterpreter.interpret(parsed.dream);
    const sessionId = this.nextId('session');
    const playerId = this.nextId('player');
    const npcs = createSeedNpcs(this.seed);
    const client = npcs[0];
    if (!client) throw new GameRuleError('SEED_ERROR', '데모 시민을 생성하지 못했습니다.', 500);

    const firstLifeEvent: LifeEvent = {
      id: this.nextId('life'),
      year: 1,
      title: `첫 직업: ${result.career.displayTitle}`,
      description: `${parsed.nickname}님이 리버스 시티에서 두 번째 인생을 시작했습니다.`,
      icon: 'spark',
      createdAt: this.now()
    };
    const player: PlayerState = {
      id: playerId,
      nickname: parsed.nickname,
      dream: parsed.dream,
      career: result.career,
      cash: ECONOMY_RULES.startingCash,
      energy: ECONOMY_RULES.startingEnergy,
      reputation: 10,
      currentGoal: result.career.shortTermGoal,
      products: [],
      lifeEvents: [firstLifeEvent]
    };
    const snapshot: GameSnapshot = {
      sessionId,
      phase: 'CAREER_READY',
      player,
      city: this.initialCity(),
      npcs,
      contracts: [createFirstContract(sessionId, client)],
      ledger: [],
      news: [],
      tutorialStep: 1,
      aiMode: result.mode
    };

    this.sessions.set(sessionId, {
      snapshot,
      idempotency: new Map(),
      inFlight: new Map(),
      deliveryPending: false
    });
    this.globalIdempotency.set(input.idempotencyKey, { fingerprint: requestFingerprint, sessionId });
    return clone(snapshot);
  }

  getSnapshot(sessionId: string): GameSnapshot {
    return clone(this.requireSession(sessionId).snapshot);
  }

  acceptContract(sessionId: string, contractId: string, idempotencyKey: string): GameSnapshot {
    const record = this.requireSession(sessionId);
    const input = { contractId };
    const replay = this.replay(record, idempotencyKey, 'accept_contract', input);
    if (replay) return replay;
    const contract = this.requireContract(record, contractId);
    if (contract.status !== 'OFFERED') {
      throw new GameRuleError('CONTRACT_NOT_AVAILABLE', '이미 수락했거나 완료된 계약입니다.', 409);
    }

    contract.status = 'ACCEPTED';
    record.snapshot.activeContractId = contract.id;
    record.snapshot.phase = 'WORK';
    record.snapshot.tutorialStep = Math.max(record.snapshot.tutorialStep, 2);
    const player = this.requirePlayer(record);
    player.currentGoal = '차체·동력·제어 방식을 선택해 배송 차량의 균형을 설계하세요.';
    this.advanceCity(record.snapshot.city);
    return this.remember(record, idempotencyKey, 'accept_contract', input);
  }

  previewWork(sessionId: string, choiceInput: unknown, idempotencyKey: string): GameSnapshot {
    const choice = workChoiceSchema.parse(choiceInput);
    const record = this.requireSession(sessionId);
    const replay = this.replay(record, idempotencyKey, 'preview_work', choice);
    if (replay) return replay;
    const contract = this.requireActiveContract(record);
    if (contract.status !== 'ACCEPTED' && contract.status !== 'IN_PROGRESS') {
      throw new GameRuleError('WORK_NOT_AVAILABLE', '수락한 계약만 설계할 수 있습니다.', 409);
    }

    const preview = this.calculateVehicle(choice);
    record.draftChoice = choice;
    record.snapshot.draftWork = preview;
    contract.status = 'IN_PROGRESS';
    record.snapshot.phase = 'WORK';
    record.snapshot.tutorialStep = Math.max(record.snapshot.tutorialStep, 3);
    this.requirePlayer(record).currentGoal = '성능 경고와 고객 요구를 비교한 뒤 시제품 제작을 확정하세요.';
    return this.remember(record, idempotencyKey, 'preview_work', choice);
  }

  completeWork(sessionId: string, idempotencyKey: string): GameSnapshot {
    const record = this.requireSession(sessionId);
    const input = { activeContractId: record.snapshot.activeContractId };
    const replay = this.replay(record, idempotencyKey, 'complete_work', input);
    if (replay) return replay;
    const contract = this.requireActiveContract(record);
    if (contract.status !== 'IN_PROGRESS' || !record.snapshot.draftWork || !record.draftChoice) {
      throw new GameRuleError('WORK_PREVIEW_REQUIRED', '부품과 제어 방식을 먼저 선택해 시뮬레이션하세요.', 409);
    }

    const player = this.requirePlayer(record);
    const preview = record.snapshot.draftWork;
    if (player.cash < preview.productionCost) {
      throw new GameRuleError('INSUFFICIENT_FUNDS', '시제품 제작비가 부족합니다.', 409);
    }

    const transactionId = this.nextId('tx-production');
    player.cash -= preview.productionCost;
    record.snapshot.ledger.push(
      this.ledger(transactionId, player.id, 'DEBIT', preview.productionCost, '배송 차량 시제품 재료비'),
      this.ledger(transactionId, 'account-material-market', 'CREDIT', preview.productionCost, '부품·재료 시장 판매 대금')
    );

    const productId = this.nextId('product');
    const product: ProductInstance = {
      id: productId,
      productTypeId: deliveryVehicleType?.id ?? 'electric_delivery_vehicle',
      name: `${player.nickname} Cargo One`,
      creatorId: player.id,
      ...(player.company ? { companyId: player.company.id } : {}),
      contributors: [{ actorId: player.id, name: player.nickname, role: '차량 설계·제어 책임자' }],
      quality: preview.fitScore,
      reliability: clamp((preview.safety + preview.durability + (100 - preview.maintenanceDifficulty)) / 3),
      efficiency: preview.efficiency,
      durability: preview.durability,
      prestige: clamp(30 + preview.fitScore * 0.45),
      utilityEffects: [
        { type: 'mobility', target: 'urban_delivery', value: clamp(preview.efficiency * 0.18, 5, 18), description: '도심 배송 시간이 감소합니다.' },
        { type: 'capacity', target: 'shop_restock', value: clamp(preview.cargo * 0.16, 5, 16), description: '상점 1회 재고 보충량이 증가합니다.' },
        { type: 'risk_reduction', target: 'delivery_accident', value: clamp(preview.safety * 0.12, 4, 12), description: '배송 중 사고 위험이 감소합니다.' }
      ],
      materials: [
        { resourceId: `frame_${record.draftChoice.frame}`, name: '재활용 합금 차체', amount: 1 },
        { resourceId: `powertrain_${record.draftChoice.powertrain}`, name: '전기 동력 모듈', amount: 1 },
        { resourceId: 'compute_credit', name: '차량 제어 컴퓨팅 크레딧', amount: 2 }
      ],
      testResults: [
        { test: '제동·충돌 안전 시험', score: preview.safety, passed: preview.safety >= 70, note: preview.safety >= 70 ? '도시 인증 기준 통과' : '안전 보강 권고' },
        { test: '도심 적재 배송 시험', score: preview.cargo, passed: preview.cargo >= 68, note: preview.cargo >= 68 ? '고객 적재 요구 충족' : '적재 구조 개선 권고' },
        { test: '제어 소프트웨어 검증', score: clamp((preview.autonomy + preview.safety) / 2), passed: preview.safety >= 65, note: '사용자 코드는 실행하지 않고 허용된 규칙 DSL로 검증됨' }
      ],
      ownershipHistory: [{ ownerId: player.id, ownerName: player.nickname, acquiredAt: this.now(), reason: '시제품 제작 완료' }],
      maintenanceHistory: [],
      createdAt: this.now()
    };

    player.products.push(product);
    player.energy = clamp(player.energy - 18);
    player.currentGoal = '완성 차량을 윤슬에게 납품해 도시 물류에 배치하세요.';
    player.lifeEvents.push({
      id: this.nextId('life'),
      year: 1,
      title: `첫 제품: ${product.name}`,
      description: `품질 ${product.quality}점의 배송 차량 시제품을 완성했습니다.`,
      icon: 'vehicle',
      createdAt: this.now()
    });
    record.pendingProductId = product.id;
    contract.status = 'READY';
    record.snapshot.phase = 'RESULT';
    record.snapshot.tutorialStep = Math.max(record.snapshot.tutorialStep, 5);
    this.advanceCity(record.snapshot.city);
    return this.remember(record, idempotencyKey, 'complete_work', input);
  }

  async deliver(sessionId: string, idempotencyKey: string): Promise<GameSnapshot> {
    const record = this.requireSession(sessionId);
    // The request fingerprint must stay stable after delivery removes the active
    // draft fields, otherwise a network retry would look like a conflicting call.
    const input = { sessionId };
    const replay = this.replay(record, idempotencyKey, 'deliver', input);
    if (replay) return replay;
    const pending = record.inFlight.get(idempotencyKey);
    if (pending) return clone(await pending);
    if (record.deliveryPending) {
      throw new GameRuleError('DELIVERY_IN_PROGRESS', '동일 계약의 납품 정산이 진행 중입니다.', 409);
    }

    record.deliveryPending = true;
    const operation = this.performDelivery(record, idempotencyKey, input);
    record.inFlight.set(idempotencyKey, operation);
    try {
      return clone(await operation);
    } finally {
      record.inFlight.delete(idempotencyKey);
      record.deliveryPending = false;
    }
  }

  createCompany(sessionId: string, companyInput: unknown, idempotencyKey: string): GameSnapshot {
    const company = companySchema.parse(companyInput);
    const record = this.requireSession(sessionId);
    const replay = this.replay(record, idempotencyKey, 'create_company', company);
    if (replay) return replay;
    const player = this.requirePlayer(record);
    if (player.company) throw new GameRuleError('COMPANY_EXISTS', '이미 회사를 운영하고 있습니다.', 409);

    const capitalization = 3_000;
    const registrationFee = 300;
    const companyCash = capitalization - registrationFee;
    if (player.cash < capitalization) {
      throw new GameRuleError('INSUFFICIENT_FUNDS', `회사 설립에는 ${capitalization.toLocaleString('ko-KR')} 크레딧이 필요합니다.`, 409);
    }

    const companyId = this.nextId('company');
    const transactionId = this.nextId('tx-company');
    player.cash -= capitalization;
    player.company = { id: companyId, name: company.name, cash: companyCash, brandReputation: 10 };
    record.snapshot.city.socialFund += registrationFee;
    record.snapshot.ledger.push(
      this.ledger(transactionId, player.id, 'DEBIT', capitalization, '회사 설립 자본금 및 등록비'),
      this.ledger(transactionId, companyId, 'CREDIT', companyCash, '회사 초기 자본금'),
      this.ledger(transactionId, 'account-social-fund', 'CREDIT', registrationFee, '사업자 등록비')
    );
    player.reputation = clamp(player.reputation + 5);
    player.currentGoal = 'AI 직원 지침을 설계하고 두 번째 고객 계약을 준비하세요.';
    player.lifeEvents.push({
      id: this.nextId('life'),
      year: 1,
      title: `첫 창업: ${company.name}`,
      description: `${companyCash.toLocaleString('ko-KR')} 크레딧의 초기 자본으로 회사를 설립했습니다.`,
      icon: 'company',
      createdAt: this.now()
    });
    return this.remember(record, idempotencyKey, 'create_company', company);
  }

  private async performDelivery(record: SessionRecord, idempotencyKey: string, input: unknown): Promise<GameSnapshot> {
    const contract = this.requireActiveContract(record);
    if (contract.status !== 'READY' || !record.pendingProductId) {
      throw new GameRuleError('PRODUCT_NOT_READY', '납품 가능한 완성 제품이 없습니다.', 409);
    }
    const player = this.requirePlayer(record);
    const product = player.products.find(({ id }) => id === record.pendingProductId);
    if (!product) throw new GameRuleError('PRODUCT_NOT_FOUND', '완성 제품 기록을 찾을 수 없습니다.', 404);
    const client = record.snapshot.npcs.find(({ id }) => id === contract.clientId);
    if (!client) throw new GameRuleError('CLIENT_NOT_FOUND', '계약 고객을 찾을 수 없습니다.', 404);
    if (client.money < contract.reward) throw new GameRuleError('CLIENT_FUNDS_LOW', '고객의 계약 자금이 부족합니다.', 409);

    const netReward = contract.reward - contract.tax;
    const transactionId = this.nextId('tx-delivery');
    client.money -= contract.reward;
    player.cash += netReward;
    record.snapshot.city.socialFund += contract.tax;
    record.snapshot.ledger.push(
      this.ledger(transactionId, client.id, 'DEBIT', contract.reward, `${contract.title} 계약 대금`),
      this.ledger(transactionId, player.id, 'CREDIT', netReward, `${contract.title} 작업자 정산`),
      this.ledger(transactionId, 'account-social-fund', 'CREDIT', contract.tax, `${contract.title} 거래세`)
    );
    product.ownershipHistory.push({ ownerId: client.id, ownerName: client.name, acquiredAt: this.now(), reason: contract.title });
    client.currentGoal = `${product.name}을 실제 배송에 배치해 상업지구 재고 보충 시간을 단축`;
    client.memorySummary = `${client.memorySummary} ${player.nickname}의 ${product.name}은 품질 ${product.quality}점으로 납기를 지켰다.`;
    client.recentEvents.push({
      type: 'PRODUCT_DELIVERY', actorId: player.id, impact: 8,
      summary: `${product.name}을 계약 조건대로 납품받음`, tick: record.snapshot.city.tick
    });
    const relationship = client.relationships.find(({ actorId }) => actorId === player.id);
    if (relationship) {
      relationship.affinity = clamp(relationship.affinity + 8, -100, 100);
      relationship.trust = clamp(relationship.trust + 12, -100, 100);
      relationship.note = '첫 배송 차량 계약을 기한 내 완료함';
    } else {
      client.relationships.push({ actorId: player.id, affinity: 58, trust: 62, note: '첫 배송 차량 계약을 기한 내 완료함' });
    }

    const utilityDescription = product.utilityEffects[0]?.description ?? '도시 이동 효율을 높입니다.';
    const newsDraft = await this.ai.cityNews.fromDelivery({
      playerName: player.nickname,
      clientName: client.name,
      productName: product.name,
      productId: product.id,
      contractId: contract.id,
      transactionId,
      quality: product.quality,
      netReward,
      utilityDescription
    });
    const newsId = this.nextId('news');
    const news: NewsItem = {
      id: newsId,
      headline: newsDraft.headline,
      body: newsDraft.body,
      category: 'PLAYER',
      evidenceIds: [product.id, contract.id, transactionId],
      createdAt: this.now()
    };
    record.snapshot.news.unshift(news);
    record.snapshot.aiMode = newsDraft.mode;
    contract.status = 'COMPLETED';
    player.reputation = clamp(player.reputation + 12);
    player.currentGoal = '3,000 크레딧을 자본으로 회사를 설립하거나 다음 협업 계약을 찾아보세요.';
    player.lifeEvents.push({
      id: this.nextId('life'),
      year: 1,
      title: `첫 납품: ${client.name}의 배송 차량`,
      description: `${netReward.toLocaleString('ko-KR')} 크레딧을 정산받고 도시 뉴스 “${news.headline}”에 기록됐습니다.`,
      icon: 'news',
      createdAt: this.now()
    });
    record.snapshot.phase = 'RESULT';
    record.snapshot.tutorialStep = Math.max(record.snapshot.tutorialStep, 7);
    delete record.snapshot.draftWork;
    delete record.snapshot.activeContractId;
    delete record.draftChoice;
    delete record.pendingProductId;
    this.advanceCity(record.snapshot.city);
    return this.remember(record, idempotencyKey, 'deliver', input);
  }

  private calculateVehicle(choice: WorkChoice): WorkPreview {
    const value = {
      topSpeed: 132,
      acceleration: 56,
      efficiency: 60,
      range: 330,
      safety: 62,
      durability: 60,
      cargo: 60,
      comfort: 58,
      maintenanceDifficulty: 40,
      autonomy: 24,
      productionCost: deliveryVehicleType?.baseCost ?? 2_400,
      maintenanceCost: 340
    };

    const frameEffects = {
      lightweight: { topSpeed: 16, acceleration: 14, efficiency: 12, range: 12, safety: -8, durability: -10, cargo: -18, comfort: -5, maintenanceDifficulty: 8, productionCost: -400, maintenanceCost: 40 },
      balanced: { topSpeed: 0, acceleration: 0, efficiency: 0, range: 0, safety: 0, durability: 0, cargo: 0, comfort: 0, maintenanceDifficulty: 0, productionCost: 0, maintenanceCost: 0 },
      reinforced: { topSpeed: -10, acceleration: -12, efficiency: -8, range: -8, safety: 14, durability: 18, cargo: 17, comfort: 4, maintenanceDifficulty: 5, productionCost: 850, maintenanceCost: 70 }
    }[choice.frame];
    const powerEffects = {
      efficient: { topSpeed: -8, acceleration: -5, efficiency: 19, range: 28, safety: 2, productionCost: 150, maintenanceCost: -45 },
      standard: { topSpeed: 0, acceleration: 0, efficiency: 0, range: 0, safety: 0, productionCost: 0, maintenanceCost: 0 },
      performance: { topSpeed: 22, acceleration: 19, efficiency: -16, range: -22, safety: -8, productionCost: 1_450, maintenanceCost: 180 }
    }[choice.powertrain];
    const softwareEffects = {
      safe: { topSpeed: -4, acceleration: -3, efficiency: 2, safety: 18, autonomy: 10, maintenanceDifficulty: -4, productionCost: 550, maintenanceCost: 30 },
      adaptive: { topSpeed: 0, acceleration: 4, efficiency: 8, safety: 10, autonomy: 21, maintenanceDifficulty: 7, productionCost: 1_100, maintenanceCost: 90 },
      aggressive: { topSpeed: 9, acceleration: 12, efficiency: -5, safety: -12, autonomy: 25, maintenanceDifficulty: 17, productionCost: 1_600, maintenanceCost: 180 }
    }[choice.software];

    for (const effects of [frameEffects, powerEffects, softwareEffects]) {
      for (const [key, amount] of Object.entries(effects)) {
        const typedKey = key as keyof typeof value;
        value[typedKey] += amount;
      }
    }

    const instruction = choice.instruction.toLowerCase();
    if (/(안전|비상|정지|충돌|브레이크)/.test(instruction)) value.safety += 3;
    if (/(적재|배송|화물|재고)/.test(instruction)) value.cargo += 2;
    if (/(예산|유지비|효율|배터리)/.test(instruction)) value.efficiency += 2;

    const fitScore = clamp(value.safety * 0.38 + value.cargo * 0.32 + value.efficiency * 0.2 + value.durability * 0.1);
    const warnings: string[] = [];
    if (value.safety < 70) warnings.push('고객 안전 기준 70점에 미달합니다. 안전 제어 또는 차체 보강이 필요합니다.');
    if (value.cargo < 68) warnings.push('배송 계약의 적재 요구 68점에 미달합니다.');
    if (value.efficiency < 60) warnings.push('도심 배송 효율이 낮아 고객 유지비가 증가할 수 있습니다.');
    if (choice.software === 'aggressive') warnings.push('공격적 제어는 가속 성능을 높이지만 오류·사고 위험과 정비 난도를 높입니다.');
    if (warnings.length === 0) warnings.push('핵심 계약 기준을 모두 충족합니다. 제작비와 유지비를 최종 확인하세요.');

    return {
      topSpeed: clamp(value.topSpeed, 70, 220),
      acceleration: clamp(value.acceleration),
      efficiency: clamp(value.efficiency),
      range: clamp(value.range, 120, 520),
      safety: clamp(value.safety),
      durability: clamp(value.durability),
      cargo: clamp(value.cargo),
      comfort: clamp(value.comfort),
      maintenanceDifficulty: clamp(value.maintenanceDifficulty),
      autonomy: clamp(value.autonomy),
      productionCost: Math.max(1_500, Math.round(value.productionCost)),
      maintenanceCost: Math.max(120, Math.round(value.maintenanceCost)),
      fitScore,
      warnings
    };
  }

  private initialCity(): CityState {
    const city = clone(INITIAL_CITY);
    city.tick = 1;
    city.socialFund = 50_000;
    return city;
  }

  private advanceCity(city: CityState): void {
    city.tick += 1;
    city.activeEvent.remainingTicks = Math.max(0, city.activeEvent.remainingTicks - 1);
  }

  private requireSession(sessionId: string): SessionRecord {
    const record = this.sessions.get(sessionId);
    if (!record) throw new GameRuleError('SESSION_NOT_FOUND', '게임 세션을 찾을 수 없습니다.', 404);
    return record;
  }

  private requirePlayer(record: SessionRecord): PlayerState {
    if (!record.snapshot.player) throw new GameRuleError('PLAYER_NOT_FOUND', '플레이어 상태를 찾을 수 없습니다.', 404);
    return record.snapshot.player;
  }

  private requireContract(record: SessionRecord, contractId: string): Contract {
    const contract = record.snapshot.contracts.find(({ id }) => id === contractId);
    if (!contract) throw new GameRuleError('CONTRACT_NOT_FOUND', '계약을 찾을 수 없습니다.', 404);
    return contract;
  }

  private requireActiveContract(record: SessionRecord): Contract {
    if (!record.snapshot.activeContractId) throw new GameRuleError('NO_ACTIVE_CONTRACT', '먼저 계약을 수락하세요.', 409);
    return this.requireContract(record, record.snapshot.activeContractId);
  }

  private replay(record: SessionRecord, key: string, operation: string, input: unknown): GameSnapshot | undefined {
    if (!key.trim()) throw new GameRuleError('IDEMPOTENCY_KEY_REQUIRED', '요청 키가 필요합니다.', 400);
    const existing = record.idempotency.get(key);
    if (!existing) return undefined;
    if (existing.operation !== operation || existing.fingerprint !== fingerprint(input)) {
      throw new GameRuleError('IDEMPOTENCY_CONFLICT', '같은 요청 키가 다른 작업에 사용됐습니다.', 409);
    }
    return clone(existing.snapshot);
  }

  private remember(record: SessionRecord, key: string, operation: string, input: unknown): GameSnapshot {
    const snapshot = clone(record.snapshot);
    record.idempotency.set(key, { operation, fingerprint: fingerprint(input), snapshot });
    return clone(snapshot);
  }

  private ledger(
    transactionId: string,
    accountId: string,
    direction: LedgerEntry['direction'],
    amount: number,
    reason: string
  ): LedgerEntry {
    if (!Number.isInteger(amount) || amount <= 0) {
      throw new GameRuleError('INVALID_LEDGER_AMOUNT', '원장 금액은 양의 정수여야 합니다.', 500);
    }
    return {
      id: this.nextId('ledger'),
      transactionId,
      accountId,
      direction,
      amount,
      currency: 'CITY_CREDIT',
      reason,
      createdAt: this.now()
    };
  }

  private nextId(prefix: string): string {
    const next = (this.counters.get(prefix) ?? 0) + 1;
    this.counters.set(prefix, next);
    return `${prefix}-${this.seed}-${String(next).padStart(4, '0')}`;
  }

  private now(): string {
    const timestamp = new Date(DEMO_EPOCH + this.clockSequence * 1_000).toISOString();
    this.clockSequence += 1;
    return timestamp;
  }
}

export const createGameEngine = (options: EngineOptions = {}): GameEngine => new GameEngine(options);
