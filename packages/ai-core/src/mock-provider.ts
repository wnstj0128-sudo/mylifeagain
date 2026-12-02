import { createHash } from 'node:crypto';
import { CAREER_ARCHETYPES, PROFESSION_BY_ID } from '@second-life/game-data';
import type {
  CareerArchetypeDefinition,
  CareerDiagnostics,
  GeneratedCareer,
  IndustryId,
  WorkModuleId
} from '@second-life/shared';
import type { AiProvider, AiTask } from './provider.js';
import { asSubject } from './korean-grammar.js';

export interface CareerInput {
  dream: string;
  normalizedDream: string;
  safetyFlags: string[];
  seed: number;
}

export interface ArchetypeScore {
  archetypeId: string;
  score: number;
  matchedTerms: string[];
  priority: number;
}

export interface CareerClassification {
  primary: CareerArchetypeDefinition;
  secondary: CareerArchetypeDefinition[];
  scores: ArchetypeScore[];
  businessIntent: boolean;
  fallbackUsed: boolean;
  fallbackReason: string;
}

export const CAREER_CLASSIFIER_VERSION = 'mock-score-v2';

const BUSINESS_TERMS = ['회사', '대표', '사업', '창업', '운영', '브랜드', '가게', '식당', '호텔', '스튜디오', '사무소'];

const normalize = (value: string): string => value
  .normalize('NFKC')
  .toLowerCase()
  .replace(/[^0-9a-z가-힣\s]/g, ' ')
  .replace(/\s+/g, ' ')
  .trim();

const containsTerm = (text: string, term: string): boolean => text.includes(normalize(term));

const scoreArchetype = (text: string, definition: CareerArchetypeDefinition): ArchetypeScore => {
  const matched = definition.keywords.filter(({ term }) => containsTerm(text, term));
  const negativeMatches = definition.negativeKeywords.filter((term) => containsTerm(text, term));
  const phraseBonus = matched.filter(({ term }) => normalize(term).length >= 5).length;
  return {
    archetypeId: definition.id,
    score: Math.max(0, Math.min(100, matched.reduce((sum, { weight }) => sum + weight, 0) + phraseBonus - negativeMatches.length * 6)),
    matchedTerms: matched.map(({ term }) => term).slice(0, 12),
    priority: definition.priority
  };
};

const compareScores = (left: ArchetypeScore, right: ArchetypeScore): number =>
  right.score - left.score ||
  right.priority - left.priority ||
  (left.archetypeId < right.archetypeId ? -1 : left.archetypeId > right.archetypeId ? 1 : 0);

export const classifyCareer = (dream: string): CareerClassification => {
  const text = normalize(dream);
  const scores = CAREER_ARCHETYPES.map((definition) => scoreArchetype(text, definition)).sort(compareScores);
  const general = CAREER_ARCHETYPES.find(({ id }) => id === 'general_creator');
  if (!general) throw new Error('general career archetype is not registered');

  const bestScore = scores[0];
  const fallbackUsed = !bestScore || bestScore.score < 3;
  const primary = fallbackUsed
    ? general
    : CAREER_ARCHETYPES.find(({ id }) => id === bestScore.archetypeId) ?? general;
  const topScore = fallbackUsed ? 0 : bestScore?.score ?? 0;
  const secondary = fallbackUsed
    ? []
    : scores
        .filter(({ archetypeId, score }) =>
          archetypeId !== primary.id &&
          archetypeId !== 'general_creator' &&
          score >= 4 &&
          score >= topScore * 0.45
        )
        .slice(0, 2)
        .map(({ archetypeId }) => CAREER_ARCHETYPES.find(({ id }) => id === archetypeId))
        .filter((definition): definition is CareerArchetypeDefinition => Boolean(definition));

  return {
    primary,
    secondary,
    scores: scores.filter(({ score }) => score > 0).slice(0, 12),
    businessIntent: BUSINESS_TERMS.some((term) => containsTerm(text, term)),
    fallbackUsed,
    fallbackReason: fallbackUsed ? '등록 아키타입 점수가 임계값보다 낮아 일반 문제 해결 직업으로 매핑됨' : 'none'
  };
};

const unique = <T>(values: T[]): T[] => [...new Set(values)];

const shortHash = (value: string): string => createHash('sha256').update(value).digest('hex').slice(0, 16);

const mappedProductId = (id: string): string => id === 'electric_vehicle' ? 'electric_delivery_vehicle' : id;

const confidenceFor = (classification: CareerClassification): number => {
  if (classification.fallbackUsed) return 0.52;
  const top = classification.scores[0]?.score ?? 0;
  const second = classification.scores[1]?.score ?? 0;
  return Math.min(0.98, Number((0.62 + Math.min(top, 18) * 0.012 + Math.min(top - second, 8) * 0.012).toFixed(2)));
};

const workData = (classification: CareerClassification): {
  professions: string[];
  modules: WorkModuleId[];
  skills: string[];
  products: string[];
  services: string[];
  startups: string[];
  collaborators: string[];
  secondaryIndustries: IndustryId[];
} => {
  const definitions = [classification.primary, ...classification.secondary];
  const professions = unique(definitions.flatMap(({ professionIds }) => professionIds)).slice(0, 4);
  const professionData = professions.map((id) => PROFESSION_BY_ID[id]).filter(Boolean);
  return {
    professions,
    modules: unique(professionData.flatMap((profession) => profession?.workModules ?? [])).slice(0, 6),
    skills: unique(professionData.flatMap((profession) => profession?.requiredSkills ?? [])).slice(0, 6),
    products: unique(professionData.flatMap((profession) => profession?.outputProducts.map(mappedProductId) ?? [])).slice(0, 6),
    services: unique(professionData.flatMap((profession) => profession?.outputServices ?? [])).slice(0, 6),
    startups: unique(professionData.flatMap((profession) => profession?.startupPaths ?? [])).slice(0, 5),
    collaborators: unique([
      ...definitions.flatMap(({ collaboratorProfessions }) => collaboratorProfessions),
      ...professionData.flatMap((profession) => profession?.collaboratorProfessions ?? [])
    ]).filter((id) => !professions.includes(id)).slice(0, 8),
    secondaryIndustries: unique([
      ...classification.primary.secondaryIndustries,
      ...classification.secondary.map(({ primaryIndustry }) => primaryIndustry)
    ]).filter((industry) => industry !== classification.primary.primaryIndustry).slice(0, 3)
  };
};

const diagnosticMapping = (classification: CareerClassification): CareerDiagnostics['mapping'] => ({
  classifierVersion: CAREER_CLASSIFIER_VERSION,
  selectedArchetypeId: classification.primary.id,
  secondaryArchetypeIds: classification.secondary.map(({ id }) => id),
  scores: classification.scores.map(({ archetypeId, score, matchedTerms }) => ({ archetypeId, score, matchedTerms })),
  businessIntent: classification.businessIntent
});

export class MockAiProvider implements AiProvider {
  readonly id: string;
  readonly mode = 'mock' as const;

  constructor(private readonly seed = 2026) {
    this.id = `mock-${seed}`;
  }

  async invoke(task: AiTask, input: unknown): Promise<unknown> {
    await Promise.resolve();
    if (task === 'career_interpretation') return this.createCareer(input as CareerInput);
    return this.createNews(input as Record<string, unknown>);
  }

  private createCareer(input: CareerInput): GeneratedCareer {
    const classification = classifyCareer(input.normalizedDream);
    const mapped = workData(classification);
    const title = classification.businessIntent
      ? `${classification.primary.title} · 예비 창업가`
      : classification.primary.title;
    const safetyFlags = unique(input.safetyFlags).slice(0, 8);
    const diagnostics: CareerDiagnostics = {
      raw: {
        inputHash: shortHash(input.dream),
        inputLength: input.dream.length,
        providerId: this.id,
        outputType: classification.fallbackUsed ? 'fallback' : 'object',
        cached: false
      },
      parsed: {
        schemaValid: true,
        displayTitle: title,
        professionIds: mapped.professions,
        safetyFlags
      },
      mapping: diagnosticMapping(classification),
      fallback: {
        used: classification.fallbackUsed,
        reason: classification.fallbackReason
      },
      error: null
    };

    return {
      displayTitle: title,
      description: classification.primary.description,
      primaryIndustry: classification.primary.primaryIndustry,
      secondaryIndustries: mapped.secondaryIndustries,
      baseProfessions: mapped.professions,
      workModules: mapped.modules,
      startingSkills: mapped.skills,
      products: mapped.products,
      services: mapped.services,
      customerTypes: unique([classification.primary, ...classification.secondary].flatMap(({ customerTypes }) => customerTypes)),
      collaboratorProfessions: mapped.collaborators,
      startupPaths: mapped.startups,
      shortTermGoal: classification.primary.shortTermGoal,
      longTermGoal: classification.primary.longTermGoal,
      confidence: confidenceFor(classification),
      safetyFlags,
      diagnostics
    };
  }

  private createNews(input: Record<string, unknown>): { headline: string; body: string } {
    const productName = String(input.productName ?? '새 제품');
    const playerName = String(input.playerName ?? '한 시민');
    const clientName = String(input.clientName ?? '고객');
    const utility = String(input.utilityDescription ?? '도시 생활 효율을 높입니다');
    const quality = Number(input.quality ?? 0);
    const netReward = Number(input.netReward ?? 0);
    return {
      headline: `${playerName}, ${productName} 첫 납품 성공`,
      body: `${asSubject(playerName)} 제작한 ${productName} 제품이 품질 ${quality}점으로 인증되어 ${clientName}에게 납품됐습니다. 제작자는 ${netReward.toLocaleString('ko-KR')} 시티 크레딧을 정산받았으며, 제품은 ${utility}`
    };
  }
}
