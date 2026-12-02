import type { ReactNode } from 'react';

export type IconName =
  | 'spark'
  | 'city'
  | 'briefcase'
  | 'coin'
  | 'energy'
  | 'star'
  | 'target'
  | 'arrow'
  | 'check'
  | 'news'
  | 'book'
  | 'building'
  | 'car'
  | 'ai'
  | 'shield'
  | 'refresh'
  | 'warning';

const paths: Record<IconName, ReactNode> = {
  spark: <path d="M12 2l1.7 5.1L19 9l-5.3 1.9L12 16l-1.7-5.1L5 9l5.3-1.9L12 2Zm6.5 12 .8 2.3 2.2.7-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.7.8-2.3Z" />,
  city: <path d="M3 21V8l6-3v16M9 10l6-3v14m0-9 6-3v12M6 11v2m0 3v2m6-5v2m0 3v1m6-5v2m0 3v1M2 21h20" />,
  briefcase: <path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2m-12 4h18M5 7h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2Zm5 4v2h4v-2" />,
  coin: <><circle cx="12" cy="12" r="9" /><path d="M15 8.5c-.8-.6-1.8-.9-3-.9-1.7 0-3 .8-3 2s1.1 1.8 3.2 2.2c1.9.4 2.8 1 2.8 2.3 0 1.4-1.3 2.3-3.1 2.3-1.3 0-2.5-.4-3.4-1.2M12 5.5v13" /></>,
  energy: <path d="m13 2-8 12h7l-1 8 8-12h-7l1-8Z" />,
  star: <path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1-5.4-2.8-5.4 2.8 1-6.1-4.4-4.3 6.1-.9L12 3Z" />,
  target: <><circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="3" /><path d="M15 9l6-6m-4 0h4v4" /></>,
  arrow: <path d="M5 12h14m-5-5 5 5-5 5" />,
  check: <path d="m5 12 4 4L19 6" />,
  news: <path d="M5 4h14v16H5zM8 8h8m-8 4h8m-8 4h5M3 7v11a2 2 0 0 0 2 2" />,
  book: <path d="M4 4.5A3.5 3.5 0 0 1 7.5 8H12v12H7.5A3.5 3.5 0 0 0 4 23V4.5ZM20 4.5A3.5 3.5 0 0 0 16.5 8H12v12h4.5A3.5 3.5 0 0 1 20 23V4.5Z" />,
  building: <path d="M4 21V5h11v16M8 9h3m-3 4h3m-3 4h3m4-7h5v11m-3-7h1m-1 3h1M2 21h20" />,
  car: <path d="m5 11 2-5h10l2 5m-14 0h14a2 2 0 0 1 2 2v5H3v-5a2 2 0 0 1 2-2Zm1 7v2m12-2v2M7 14h.01M17 14h.01" />,
  ai: <><rect x="4" y="5" width="16" height="14" rx="3" /><path d="M9 10v4m6-4v4M9 17h6M12 2v3M2 11h2m16 0h2" /></>,
  shield: <path d="M12 3 20 6v5c0 5-3.4 8.6-8 10-4.6-1.4-8-5-8-10V6l8-3Zm-3 9 2 2 4-4" />,
  refresh: <path d="M20 7v5h-5M4 17v-5h5m10.2 0A7.5 7.5 0 0 0 6.4 6.7L4 9m16 6-2.4 2.3A7.5 7.5 0 0 1 4.8 12" />,
  warning: <><path d="M12 3 2.8 20h18.4L12 3Z" /><path d="M12 9v5m0 3h.01" /></>
};

export function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  return (
    <svg
      className="icon"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  );
}

export function Spinner({ label = '처리 중' }: { label?: string }) {
  return (
    <span className="spinner-label" role="status">
      <span className="spinner" aria-hidden="true" />
      {label}
    </span>
  );
}

export function ErrorNotice({ message, onRetry }: { message: string; onRetry?: (() => void) | undefined }) {
  return (
    <div className="error-notice" role="alert">
      <Icon name="warning" />
      <div>
        <strong>잠시 연결이 끊겼어요</strong>
        <p>{message}</p>
      </div>
      {onRetry ? (
        <button className="button button-quiet button-small" type="button" onClick={onRetry}>
          <Icon name="refresh" size={16} /> 다시 시도
        </button>
      ) : null}
    </div>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  action
}: {
  eyebrow: string;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <header className="section-heading">
      <div>
        <span className="eyebrow">{eyebrow}</span>
        <h2>{title}</h2>
        {description ? <p>{description}</p> : null}
      </div>
      {action}
    </header>
  );
}
