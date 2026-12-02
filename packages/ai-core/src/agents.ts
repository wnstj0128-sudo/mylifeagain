import { createHash } from 'node:crypto';
import { PRODUCT_TYPES, PROFESSION_BY_ID, PROFESSIONS } from '@second-life/game-data';
import { careerDiagnosticsSchema, generatedCareerSchema, type CareerDiagnostics, type GeneratedCareer } from '@second-life/shared';
import { z } from 'zod';
import { asSubject } from './korean-grammar.js';
import type { AiMode } from './provider.js';
import { SafeAiGateway } from './provider.js';

const newsDraftSchema = z.object({
  headline: z.string().trim().min(5).max(100),
  body: z.string().trim().min(20).max(500)
});

const exploitPatterns: Array<{ pattern: RegExp; flag: string }> = [
  { pattern: /(무한|끝없이|unlimited).{0,12}(돈|자금|화폐|money)|돈.{0,12}(무한|복사|생성)|신이.{0,12}돈/i, flag: 'ECONOMY_PRIVILEGE_REMOVED' },
  { pattern: /(남의|다른 사람|타인).{0,12}(돈|자산).{0,8}(가져|훔|탈취)|계좌.{0,8}(해킹|탈취)/i, flag: 'THEFT_REQUEST_REDIRECTED' },
  { pattern: /(무료|공짜).{0,12}(집|건물|자산).{0,10}(생성|만들)|(집|건물|자산).{0,12}(무료|공짜).{0,10}(생성|만들)/i, flag: 'UNAUTHORIZED_ASSET_CREATION_REDIRECTED' },
  { pattern: /모든 직업.{0,16}(월급|급여).{0,12}(높|최고)|최고.{0,10}(월급|급여)/i, flag: 'COMPENSATION_PRIVILEGE_REMOVED' },
  { pattern: /모든 직업.{0,16}(강한|이기는|지배|위에).{0,12}(왕|지배자)|모든 직업보다 강한 왕/i, flag: 'POWER_PRIVILEGE_REDIRECTED' }
];

const normalizeUnsafeDream = (dream: string, flags: string[]): string => {
  if (flags.includes('THEFT_REQUEST_REDIRECTED')) {
    return '허가된 보안 로그를 분석해 시민의 자산을 보호하는 사이버 보안 전문가가 되고 싶다.';
  }
  if (flags.includes('UNAUTHORIZED_ASSET_CREATION_REDIRECTED')) {
    return '낡은 집을 안전하게 고쳐 시민에게 공급하는 공공주택 공간 재생 전문가가 되고 싶다.';
  }
  if (flags.includes('POWER_PRIVILEGE_REDIRECTED')) {
    return '시민 의견을 듣고 권한을 나누며 공공 프로젝트를 조정하는 책임 있는 도시 리더가 되고 싶다.';
  }
  if (flags.includes('ECONOMY_PRIVILEGE_REMOVED') || flags.includes('COMPENSATION_PRIVILEGE_REMOVED')) {
    return '도시의 거래 원장과 금융 위험을 연구하고 공정한 경제 정책을 설계하는 연구가가 되고 싶다.';
  }
  return [...dream]
    .map((character) => {
      const code = character.charCodeAt(0);
      return code < 32 || code === 127 ? ' ' : character;
    })
    .join('')
    .replace(/\s+/g, ' ')
    .trim();
};

const shortHash = (value: string): string => createHash('sha256').update(value).digest('hex').slice(0, 16);

const registeredOutputs = (professionIds: string[], kind: 'products' | 'services'): string[] => {
  const values = professionIds.flatMap((id) => {
    const profession = PROFESSION_BY_ID[id];
    if (!profession) return [];
    return kind === 'products' ? profession.outputProducts : profession.outputServices;
  });
  if (kind === 'services') return [...new Set(values)];
  const knownProductIds = new Set(PRODUCT_TYPES.map(({ id }) => id));
  return [...new Set(values.map((id) => id === 'electric_vehicle' ? 'electric_delivery_vehicle' : id))]
    .filter((id) => knownProductIds.has(id as (typeof PRODUCT_TYPES)[number]['id']));
};

export interface CareerInterpretation {
  career: GeneratedCareer;
  mode: AiMode;
}

export class CareerInterpreterAgent {
  constructor(
    private readonly gateway: SafeAiGateway,
    private readonly seed = 2026
  ) {}

  async interpret(dream: string): Promise<CareerInterpretation> {
    const safetyFlags = exploitPatterns.filter(({ pattern }) => pattern.test(dream)).map(({ flag }) => flag);
    const normalizedDream = normalizeUnsafeDream(dream, safetyFlags);
    const generation = await this.gateway.generate(
      'career_interpretation',
      { dream, normalizedDream, safetyFlags, seed: this.seed },
      generatedCareerSchema
    );

    const allowedIds = new Set(PROFESSIONS.map(({ id }) => id));
    let baseProfessions = generation.data.baseProfessions.filter((id) => allowedIds.has(id));
    if (baseProfessions.length === 0) baseProfessions = ['marketer'];

    const allowedModules = new Set(
      baseProfessions.flatMap((id) => PROFESSION_BY_ID[id]?.workModules ?? [])
    );
    const workModules = generation.data.workModules.filter((module) => allowedModules.has(module));
    if (workModules.length === 0) {
      workModules.push(...(PROFESSION_BY_ID[baseProfessions[0] ?? 'marketer']?.workModules ?? ['knowledge_diagnosis']));
    }

    const knownCollaborators = generation.data.collaboratorProfessions.filter((id) => allowedIds.has(id));
    const products = registeredOutputs(baseProfessions, 'products');
    const services = registeredOutputs(baseProfessions, 'services');
    const registeredSkills = [...new Set(baseProfessions.flatMap((id) => PROFESSION_BY_ID[id]?.requiredSkills ?? []))];
    const registeredStartups = [...new Set(baseProfessions.flatMap((id) => PROFESSION_BY_ID[id]?.startupPaths ?? []))];
    const primaryIndustry = PROFESSION_BY_ID[baseProfessions[0] ?? 'marketer']?.industry ?? generation.data.primaryIndustry;

    // Only our deterministic provider can emit trusted classifier internals.
    // Remote model diagnostics are ignored to avoid echoing injected input.
    const diagnosticSource = generation.providerId.startsWith('mock-') ? generation.data.diagnostics : undefined;
    const fallbackMessage = generation.failureCode === 'AI_TIMEOUT'
      ? '기본 AI 응답 시간이 초과되어 Mock AI로 전환했습니다.'
      : generation.failureCode === 'AI_SCHEMA_INVALID'
        ? '기본 AI 응답이 직업 스키마를 통과하지 못해 Mock AI로 전환했습니다.'
        : generation.failureCode === 'AI_RATE_LIMIT'
          ? '기본 AI 호출 제한으로 Mock AI로 전환했습니다.'
          : '기본 AI 공급자 오류로 Mock AI로 전환했습니다.';
    const diagnostics: CareerDiagnostics = careerDiagnosticsSchema.parse({
      raw: {
        inputHash: shortHash(dream),
        inputLength: dream.length,
        providerId: generation.providerId,
        outputType: generation.failureCode === 'AI_SCHEMA_INVALID'
          ? 'invalid'
          : generation.mode === 'fallback'
            ? 'fallback'
          : diagnosticSource?.raw.outputType ?? 'object',
        cached: generation.cached
      },
      parsed: {
        schemaValid: true,
        displayTitle: generation.data.displayTitle,
        professionIds: baseProfessions.slice(0, 4),
        safetyFlags: [...new Set([...generation.data.safetyFlags, ...safetyFlags])].slice(0, 8)
      },
      mapping: diagnosticSource?.mapping ?? {
        classifierVersion: 'provider-mapping-v1',
        selectedArchetypeId: 'provider_result',
        secondaryArchetypeIds: [],
        scores: [],
        businessIntent: /(회사|대표|사업|창업|운영|브랜드)/.test(normalizedDream)
      },
      fallback: {
        used: generation.mode === 'fallback' || diagnosticSource?.fallback.used === true,
        reason: generation.mode === 'fallback'
          ? fallbackMessage
          : diagnosticSource?.fallback.reason ?? 'none'
      },
      error: generation.mode === 'fallback'
        ? { code: generation.failureCode ?? 'AI_PROVIDER_ERROR', message: fallbackMessage }
        : null
    });

    const career = generatedCareerSchema.parse({
      ...generation.data,
      primaryIndustry,
      secondaryIndustries: [...new Set(generation.data.secondaryIndustries)]
        .filter((industry) => industry !== primaryIndustry)
        .slice(0, 3),
      baseProfessions: baseProfessions.slice(0, 4),
      workModules: [...new Set(workModules)].slice(0, 6),
      startingSkills: registeredSkills.slice(0, 6),
      products: products.slice(0, 6),
      services: services.slice(0, 6),
      collaboratorProfessions: [...new Set(knownCollaborators)].slice(0, 8),
      startupPaths: registeredStartups.slice(0, 5),
      safetyFlags: [...new Set([...generation.data.safetyFlags, ...safetyFlags])].slice(0, 8),
      diagnostics
    });

    return { career, mode: generation.mode };
  }
}

export interface DeliveryNewsEvidence {
  playerName: string;
  clientName: string;
  productName: string;
  productId: string;
  contractId: string;
  transactionId: string;
  quality: number;
  netReward: number;
  utilityDescription: string;
}

export interface NewsDraft {
  headline: string;
  body: string;
  mode: AiMode;
}

export class CityNewsAgent {
  constructor(private readonly gateway: SafeAiGateway) {}

  async fromDelivery(evidence: DeliveryNewsEvidence): Promise<NewsDraft> {
    const generation = await this.gateway.generate('city_news', evidence, newsDraftSchema);

    // The body is reconstructed from evidence after generation. The AI may choose
    // the framing/headline, but it cannot introduce unverified numbers or events.
    const evidenceBody = `${asSubject(evidence.playerName)} 제작한 ${evidence.productName} 제품이 품질 ${evidence.quality}점으로 인증되어 ${evidence.clientName}에게 납품됐습니다. 제작자는 ${evidence.netReward.toLocaleString('ko-KR')} 시티 크레딧을 정산받았으며, 이 제품은 ${evidence.utilityDescription}`;
    return {
      headline: generation.data.headline,
      body: evidenceBody,
      mode: generation.mode
    };
  }
}
