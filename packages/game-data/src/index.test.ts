import { describe, expect, it } from 'vitest';
import { CAREER_ARCHETYPES, INDUSTRY_CHAINS, PROFESSIONS } from './index.js';

describe('game data', () => {
  it('registers at least the 24 launch professions plus requested career domains', () => {
    expect(PROFESSIONS.length).toBeGreaterThanOrEqual(24);
    expect(new Set(PROFESSIONS.map((profession) => profession.id)).size).toBe(PROFESSIONS.length);
    expect(PROFESSIONS.every((profession) => profession.npcAllowed)).toBe(true);
    expect(PROFESSIONS.every((profession) => profession.workModules.length > 0)).toBe(true);
    expect(PROFESSIONS.map(({ id }) => id)).toEqual(expect.arrayContaining([
      'lawyer', 'doctor', 'video_creator', 'fashion_designer', 'pet_care_specialist'
    ]));
  });

  it('keeps score-based career archetypes tied to registered professions', () => {
    const professionIds = new Set(PROFESSIONS.map(({ id }) => id));
    expect(CAREER_ARCHETYPES.length).toBeGreaterThanOrEqual(20);
    expect(new Set(CAREER_ARCHETYPES.map(({ id }) => id)).size).toBe(CAREER_ARCHETYPES.length);
    expect(CAREER_ARCHETYPES.map(({ id }) => id)).toEqual(expect.arrayContaining(['software', 'investment']));
    expect(CAREER_ARCHETYPES.every(({ professionIds: ids }) => ids.length > 0 && ids.every((id) => professionIds.has(id)))).toBe(true);
    expect(CAREER_ARCHETYPES.every(({ keywords }) => keywords.length > 0 && keywords.every(({ weight }) => weight > 0))).toBe(true);
  });

  it('contains the three connected industry chains', () => {
    expect(Object.keys(INDUSTRY_CHAINS)).toEqual(['housing', 'automotive', 'digital']);
    expect(INDUSTRY_CHAINS.automotive).toContain('vehicle_control_software');
  });
});
