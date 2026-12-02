export const formatCredits = (amount: number): string =>
  new Intl.NumberFormat('ko-KR').format(Math.max(0, Math.round(amount)));

export const formatPercent = (value: number): string =>
  `${Math.round(value <= 1 ? value * 100 : value)}%`;

export const formatDateTime = (value: string): string => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat('ko-KR', {
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }).format(date);
};

export const scoreLabel = (value: number): string => {
  if (value >= 85) return '탁월';
  if (value >= 70) return '우수';
  if (value >= 55) return '안정';
  return '보완 필요';
};

