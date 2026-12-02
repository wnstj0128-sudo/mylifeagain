export type AppView =
  | 'landing'
  | 'career'
  | 'city'
  | 'work'
  | 'preview'
  | 'result'
  | 'news'
  | 'company';

export const VIEW_ORDER: AppView[] = [
  'landing',
  'career',
  'city',
  'work',
  'preview',
  'result',
  'news',
  'company'
];

export const viewProgress = (view: AppView): number => {
  const index = VIEW_ORDER.indexOf(view);
  return index < 0 ? 0 : Math.round((index / (VIEW_ORDER.length - 1)) * 100);
};

export const phaseLabel: Record<AppView, string> = {
  landing: '새 삶 설계',
  career: 'AI 직업 해석',
  city: '도시와 첫 의뢰',
  work: '차량 설계',
  preview: '시뮬레이션',
  result: '납품과 정산',
  news: '도시에 남은 기록',
  company: '첫 창업'
};

