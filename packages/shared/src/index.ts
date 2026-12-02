import { z } from 'zod';

export const INDUSTRIES = [
  'construction_real_estate',
  'automotive_transport',
  'manufacturing_logistics',
  'it_ai',
  'finance_insurance',
  'education_research',
  'food_agriculture',
  'medical_life',
  'culture_media',
  'public_legal',
  'service_commerce'
] as const;

export const WORK_MODULES = [
  'knowledge_diagnosis',
  'design',
  'craft_assembly',
  'coding_automation',
  'operations',
  'logistics_routing',
  'negotiation_trade',
  'creative_prompting',
  'research_experiment',
  'management_decision'
] as const;

export type IndustryId = (typeof INDUSTRIES)[number];
export type WorkModuleId = (typeof WORK_MODULES)[number];
export type ProfessionId = string;
export type SkillId = string;
export type ProductTypeId = string;
export type ServiceTypeId = string;
export type ActorTypeId = 'citizen' | 'company' | 'public_office' | 'player';
export type BusinessTypeId = string;

export const careerDiagnosticsSchema = z.object({
  raw: z.object({
    inputHash: z.string().regex(/^[a-f0-9]{16}$/),
    inputLength: z.number().int().min(0).max(600),
    providerId: z.string().min(1).max(80),
    outputType: z.enum(['object', 'invalid', 'fallback']),
    cached: z.boolean()
  }),
  parsed: z.object({
    schemaValid: z.boolean(),
    displayTitle: z.string().min(2).max(48),
    professionIds: z.array(z.string()).min(1).max(4),
    safetyFlags: z.array(z.string()).max(8)
  }),
  mapping: z.object({
    classifierVersion: z.string().min(1).max(40),
    selectedArchetypeId: z.string().min(1).max(80),
    secondaryArchetypeIds: z.array(z.string()).max(3),
    scores: z.array(z.object({
      archetypeId: z.string().min(1).max(80),
      score: z.number().min(0).max(100),
      matchedTerms: z.array(z.string().min(1).max(30)).max(12)
    })).max(24),
    businessIntent: z.boolean()
  }),
  fallback: z.object({
    used: z.boolean(),
    reason: z.string().max(160)
  }),
  error: z.object({
    code: z.string().min(1).max(60),
    message: z.string().min(1).max(180)
  }).nullable()
});

export type CareerDiagnostics = z.infer<typeof careerDiagnosticsSchema>;

export const generatedCareerSchema = z.object({
  displayTitle: z.string().min(2).max(48),
  description: z.string().min(10).max(400),
  primaryIndustry: z.enum(INDUSTRIES),
  secondaryIndustries: z.array(z.enum(INDUSTRIES)).max(3),
  baseProfessions: z.array(z.string().min(1).max(80)).min(1).max(4),
  workModules: z.array(z.enum(WORK_MODULES)).min(1).max(6),
  startingSkills: z.array(z.string().min(1).max(80)).min(1).max(6),
  products: z.array(z.string().min(1).max(80)).max(6),
  services: z.array(z.string().min(1).max(80)).max(6),
  customerTypes: z.array(z.enum(['citizen', 'company', 'public_office', 'player'])),
  collaboratorProfessions: z.array(z.string().min(1).max(80)).max(8),
  startupPaths: z.array(z.string().min(1).max(80)).max(5),
  shortTermGoal: z.string().min(5).max(180),
  longTermGoal: z.string().min(5).max(220),
  confidence: z.number().min(0).max(1),
  safetyFlags: z.array(z.string().min(1).max(80)).max(8),
  diagnostics: careerDiagnosticsSchema.optional()
});

export type GeneratedCareer = z.infer<typeof generatedCareerSchema>;

export interface CareerArchetypeDefinition {
  id: string;
  title: string;
  description: string;
  primaryIndustry: IndustryId;
  secondaryIndustries: IndustryId[];
  professionIds: ProfessionId[];
  keywords: Array<{ term: string; weight: number }>;
  negativeKeywords: string[];
  customerTypes: ActorTypeId[];
  collaboratorProfessions: ProfessionId[];
  shortTermGoal: string;
  longTermGoal: string;
  priority: number;
}

export interface ProfessionDefinition {
  id: ProfessionId;
  name: string;
  industry: IndustryId;
  description: string;
  workModules: WorkModuleId[];
  requiredSkills: SkillId[];
  inputResources: string[];
  outputProducts: ProductTypeId[];
  outputServices: ServiceTypeId[];
  demandTriggers: string[];
  collaboratorProfessions: ProfessionId[];
  startupPaths: BusinessTypeId[];
  npcAllowed: boolean;
}

export interface UtilityEffect {
  type: 'time_saving' | 'income_boost' | 'maintenance_reduction' | 'risk_reduction' | 'quality_boost' | 'unlock' | 'capacity' | 'mobility' | 'automation' | 'reputation';
  target: string;
  value: number;
  description: string;
}

export interface ProductInstance {
  id: string;
  productTypeId: string;
  name: string;
  creatorId: string;
  companyId?: string;
  contributors: Array<{ actorId: string; name: string; role: string }>;
  quality: number;
  reliability: number;
  efficiency: number;
  durability: number;
  prestige: number;
  utilityEffects: UtilityEffect[];
  materials: Array<{ resourceId: string; name: string; amount: number }>;
  testResults: Array<{ test: string; score: number; passed: boolean; note: string }>;
  ownershipHistory: Array<{ ownerId: string; ownerName: string; acquiredAt: string; reason: string }>;
  maintenanceHistory: Array<{ servicedAt: string; note: string; cost: number }>;
  createdAt: string;
}

export interface LedgerEntry {
  id: string;
  transactionId: string;
  accountId: string;
  direction: 'DEBIT' | 'CREDIT';
  amount: number;
  currency: 'CITY_CREDIT';
  reason: string;
  createdAt: string;
}

export type ContractStatus = 'OFFERED' | 'ACCEPTED' | 'IN_PROGRESS' | 'READY' | 'COMPLETED';

export interface Contract {
  id: string;
  title: string;
  clientId: string;
  clientName: string;
  clientRole: string;
  summary: string;
  whyItMatters: string;
  professionIds: string[];
  workModules: WorkModuleId[];
  reward: number;
  tax: number;
  deadlineTicks: number;
  status: ContractStatus;
  requirements: Array<{ id: string; label: string; target: number; unit: string }>;
}

export interface WorkChoice {
  frame: 'lightweight' | 'balanced' | 'reinforced';
  powertrain: 'efficient' | 'standard' | 'performance';
  software: 'safe' | 'adaptive' | 'aggressive';
  instruction: string;
}

export interface WorkPreview {
  topSpeed: number;
  acceleration: number;
  efficiency: number;
  range: number;
  safety: number;
  durability: number;
  cargo: number;
  comfort: number;
  maintenanceDifficulty: number;
  autonomy: number;
  productionCost: number;
  maintenanceCost: number;
  fitScore: number;
  warnings: string[];
}

export interface NewsItem {
  id: string;
  headline: string;
  body: string;
  category: 'PLAYER' | 'ECONOMY' | 'CITY' | 'RELATIONSHIP';
  evidenceIds: string[];
  createdAt: string;
}

export interface LifeEvent {
  id: string;
  year: number;
  title: string;
  description: string;
  icon: string;
  createdAt: string;
}

export interface PlayerState {
  id: string;
  nickname: string;
  dream: string;
  career?: GeneratedCareer;
  cash: number;
  energy: number;
  reputation: number;
  currentGoal: string;
  company?: { id: string; name: string; cash: number; brandReputation: number };
  products: ProductInstance[];
  lifeEvents: LifeEvent[];
}

export interface NpcAgentState {
  id: string;
  name: string;
  ageGroup: string;
  professionId: string;
  skills: Record<string, number>;
  money: number;
  debt: number;
  energy: number;
  reputation: number;
  riskTolerance: number;
  personalityTraits: string[];
  currentGoal: string;
  longTermGoal: string;
  relationships: Array<{ actorId: string; affinity: number; trust: number; note: string }>;
  memorySummary: string;
  recentEvents: Array<{ type: string; actorId: string; impact: number; summary: string; tick: number }>;
  employerId?: string;
  businessId?: string;
  propertyId?: string;
}

export interface CityState {
  name: string;
  tick: number;
  socialFund: number;
  unemploymentRate: number;
  averageRent: number;
  vacancyRate: number;
  districts: Array<{
    id: string;
    name: string;
    specialty: string;
    prosperity: number;
    footTraffic: number;
    color: string;
  }>;
  activeEvent: { type: string; headline: string; remainingTicks: number };
}

export interface GameSnapshot {
  sessionId: string;
  phase: 'ONBOARDING' | 'CAREER_READY' | 'CITY' | 'WORK' | 'RESULT';
  player?: PlayerState;
  city: CityState;
  npcs: NpcAgentState[];
  contracts: Contract[];
  activeContractId?: string;
  draftWork?: WorkPreview;
  ledger: LedgerEntry[];
  news: NewsItem[];
  tutorialStep: number;
  aiMode: 'mock' | 'live' | 'fallback';
}

export const onboardingSchema = z.object({
  nickname: z.string().trim().min(2).max(16),
  dream: z.string().trim().min(10).max(600)
});

export const workChoiceSchema = z.object({
  frame: z.enum(['lightweight', 'balanced', 'reinforced']),
  powertrain: z.enum(['efficient', 'standard', 'performance']),
  software: z.enum(['safe', 'adaptive', 'aggressive']),
  instruction: z.string().trim().min(10).max(500)
});

export const companySchema = z.object({
  name: z.string().trim().min(2).max(24)
});

export interface ApiEnvelope<T> {
  ok: boolean;
  data?: T;
  error?: { code: string; message: string };
}
