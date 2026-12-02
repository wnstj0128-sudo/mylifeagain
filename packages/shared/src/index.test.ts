import { describe, expect, it } from 'vitest';
import { careerDiagnosticsSchema, generatedCareerSchema, onboardingSchema, workChoiceSchema } from './index.js';

describe('shared validation schemas', () => {
  it('rejects underspecified life input', () => {
    expect(onboardingSchema.safeParse({ nickname: '나', dream: '돈' }).success).toBe(false);
  });

  it('keeps economy numbers outside AI career output', () => {
    const keys = Object.keys(generatedCareerSchema.shape);
    expect(keys).not.toContain('salary');
    expect(keys).not.toContain('productionCost');
    expect(keys).not.toContain('marketDemand');
  });

  it('does not accept executable expert code as a work choice', () => {
    const result = workChoiceSchema.safeParse({
      frame: 'balanced',
      powertrain: 'standard',
      software: 'adaptive',
      instruction: '배송 중 보행자를 먼저 감지하고 안전 거리를 유지한다.'
    });
    expect(result.success).toBe(true);
    expect('code' in workChoiceSchema.shape).toBe(false);
  });

  it('allows diagnostics without retaining raw dream text or economic authority', () => {
    const keys = Object.keys(careerDiagnosticsSchema.shape.raw.shape);
    expect(keys).toEqual(['inputHash', 'inputLength', 'providerId', 'outputType', 'cached']);
    expect(keys).not.toContain('dream');
    expect(keys).not.toContain('rawText');
    expect(Object.keys(careerDiagnosticsSchema.shape.mapping.shape)).not.toContain('salary');
  });
});
