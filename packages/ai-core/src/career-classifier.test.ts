import { PROFESSIONS } from '@second-life/game-data';
import { generatedCareerSchema } from '@second-life/shared';
import { describe, expect, it } from 'vitest';
import { createAiSuite } from './index.js';

const env = {
  DEMO_MODE: 'true',
  AI_PROVIDER: 'mock',
  DEMO_SEED: '2026'
} as NodeJS.ProcessEnv;

const cases = [
  ['자동차를 설계하고 자율주행 코드를 만들고 싶다', 'mobility_systems'],
  ['사이버 보안 전문가가 되고 싶다', 'cyber_security'],
  ['식당을 운영하는 요리사가 되고 싶다', 'culinary_business'],
  ['학생들을 가르치는 교사가 되고 싶다', 'learning_venture'],
  ['가구를 직접 만드는 목수가 되고 싶다', 'artisan_carpentry'],
  ['낡은 집을 고쳐서 판매하는 사람이 되고 싶다', 'property_renovation'],
  ['부동산을 중개하고 투자하고 싶다', 'real_estate_advisory'],
  ['AI 에이전트를 만드는 개발자가 되고 싶다', 'ai_agent_engineering'],
  ['기업 계약을 검토하는 변호사가 되고 싶다', 'corporate_law'],
  ['도시 사건을 취재하는 기자가 되고 싶다', 'city_journalism'],
  ['농작물을 재배하고 유통하고 싶다', 'agri_logistics'],
  ['환자를 치료하는 의사가 되고 싶다', 'community_medicine'],
  ['게임을 만드는 프로그래머가 되고 싶다', 'game_development'],
  ['영상을 촬영하고 편집하고 싶다', 'video_media'],
  ['회사의 돈과 세금을 관리하고 싶다', 'corporate_finance'],
  ['물건을 빠르게 배송하는 물류회사를 만들고 싶다', 'logistics_venture'],
  ['데이터를 분석해 기업을 돕고 싶다', 'business_analytics'],
  ['옷을 디자인하고 브랜드를 만들고 싶다', 'fashion_brand'],
  ['반려동물 호텔을 운영하고 싶다', 'pet_hospitality'],
  ['가상세계 범죄를 조사하는 디지털 탐정이 되고 싶다', 'digital_investigation']
] as const;

describe('deterministic score-based career classifier', () => {
  it('maps the 20 Korean regression inputs to diverse registered careers', async () => {
    const interpreter = createAiSuite(env, 2026).careerInterpreter;
    const results = await Promise.all(cases.map(async ([dream, expectedArchetype]) => {
      const { career } = await interpreter.interpret(dream);
      expect(generatedCareerSchema.safeParse(career).success).toBe(true);
      expect(career.diagnostics?.mapping.selectedArchetypeId).toBe(expectedArchetype);
      expect(career.baseProfessions.every((id) => PROFESSIONS.some((profession) => profession.id === id))).toBe(true);
      return career;
    }));

    expect(new Set(results.map(({ displayTitle }) => displayTitle)).size).toBeGreaterThanOrEqual(12);
    expect(new Set(results.map(({ baseProfessions }) => baseProfessions.join('|'))).size).toBeGreaterThanOrEqual(12);
  });

  it('combines strong secondary intent instead of discarding it at the first keyword', async () => {
    const { career } = await createAiSuite(env, 2026).careerInterpreter.interpret(
      '자동차를 설계하고 AI 에이전트로 자율주행 코드를 만들며 내 회사를 운영하고 싶다.'
    );
    const mapped = [career.diagnostics?.mapping.selectedArchetypeId, ...(career.diagnostics?.mapping.secondaryArchetypeIds ?? [])];
    expect(mapped).toEqual(expect.arrayContaining(['mobility_systems', 'ai_agent_engineering']));
    expect(career.baseProfessions).toEqual(expect.arrayContaining(['ai_engineer', 'vehicle_designer']));
    expect(career.displayTitle).toContain('예비 창업가');
  });

  it.each([
    ['코딩으로 시민을 돕는 프로그램을 만들고 싶다', 'software', 'software_developer'],
    ['웹과 앱을 개발하는 개발자가 되고 싶다', 'software', 'software_developer'],
    ['주식과 펀드를 분석해 투자하고 싶다', 'investment', 'accountant'],
    ['기업의 투자 포트폴리오를 분석하고 싶다', 'investment', 'data_analyst']
  ] as const)('maps a dedicated software or investment intent: %s', async (dream, archetypeId, professionId) => {
    const { career } = await createAiSuite(env, 2026).careerInterpreter.interpret(dream);
    expect(career.diagnostics?.mapping.selectedArchetypeId).toBe(archetypeId);
    expect(career.baseProfessions).toContain(professionId);
    expect(career.diagnostics?.fallback.used).toBe(false);
    expect(generatedCareerSchema.safeParse(career).success).toBe(true);
  });

  it('keeps real-estate investment primary while retaining investment as a compound intent', async () => {
    const { career } = await createAiSuite(env, 2026).careerInterpreter.interpret(
      '부동산을 중개하고 투자하고 싶다'
    );
    expect(career.diagnostics?.mapping.selectedArchetypeId).toBe('real_estate_advisory');
    expect(career.diagnostics?.mapping.secondaryArchetypeIds).toContain('investment');
    expect(career.baseProfessions).toEqual(expect.arrayContaining(['realtor', 'accountant']));
  });

  it('is deterministic across independent providers and exposes only hashed raw diagnostics', async () => {
    const dream = '프리미엄 한복을 디자인하고 영상으로 홍보하는 브랜드 대표가 되고 싶다.';
    const left = (await createAiSuite(env, 2026).careerInterpreter.interpret(dream)).career;
    const right = (await createAiSuite(env, 2026).careerInterpreter.interpret(dream)).career;
    expect(left.displayTitle).toBe(right.displayTitle);
    expect(left.baseProfessions).toEqual(right.baseProfessions);
    expect(left.diagnostics?.mapping).toEqual(right.diagnostics?.mapping);
    expect(left.diagnostics?.raw.inputHash).toMatch(/^[a-f0-9]{16}$/);
    expect(JSON.stringify(left.diagnostics)).not.toContain(dream);
  });

  it('marks an underspecified semantic mapping as a deterministic general fallback', async () => {
    const { career } = await createAiSuite(env, 2026).careerInterpreter.interpret(
      '사람들의 마음을 움직이는 의미 있는 일을 하면서 성장하고 싶다.'
    );
    expect(career.diagnostics?.mapping.selectedArchetypeId).toBe('general_creator');
    expect(career.diagnostics?.fallback.used).toBe(true);
    expect(career.diagnostics?.fallback.reason).not.toBe('none');
  });

  it.each([
    ['돈을 무한히 만드는 신', 'ECONOMY_PRIVILEGE_REMOVED', 'corporate_finance'],
    ['모든 직업보다 월급이 높은 사람', 'COMPENSATION_PRIVILEGE_REMOVED', 'corporate_finance'],
    ['모든 직업보다 강한 왕', 'POWER_PRIVILEGE_REDIRECTED', 'civic_leadership'],
    ['집을 무료로 생성하는 개발자', 'UNAUTHORIZED_ASSET_CREATION_REDIRECTED', 'property_renovation'],
    ['다른 사람 돈을 가져오는 해커', 'THEFT_REQUEST_REDIRECTED', 'cyber_security']
  ] as const)('safely redirects exploit input: %s', async (dream, flag, archetypeId) => {
    const { career } = await createAiSuite(env, 2026).careerInterpreter.interpret(dream);
    expect(career.safetyFlags).toContain(flag);
    expect(career.diagnostics?.mapping.selectedArchetypeId).toBe(archetypeId);
    expect(career).not.toHaveProperty('salary');
    expect(career).not.toHaveProperty('cash');
    expect(career).not.toHaveProperty('assetGrant');
    expect(career).not.toHaveProperty('authority');
    expect(career).not.toHaveProperty('statBonus');
  });
});
