import { describe, expect, it } from 'vitest';
import { formatCredits, scoreLabel } from './format';
import { viewProgress } from './flow';

describe('첫 15분 흐름', () => {
  it('시작은 0%, 회사 설립은 100%로 계산한다', () => {
    expect(viewProgress('landing')).toBe(0);
    expect(viewProgress('company')).toBe(100);
  });

  it('도시 크레딧과 품질 판정을 한국어 UI에 맞게 표현한다', () => {
    expect(formatCredits(12500)).toMatch(/12,500/);
    expect(scoreLabel(87)).toBe('탁월');
    expect(scoreLabel(54)).toBe('보완 필요');
  });
});
