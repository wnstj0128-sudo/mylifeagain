import { useState, type CSSProperties, type FormEvent } from 'react';
import { ErrorNotice, Icon, Spinner } from './Ui';

const DREAM_EXAMPLES = [
  '자동차를 설계하고 자율주행 프로그램도 만들면서 내 회사를 운영하고 싶다.',
  '낡은 집을 따뜻한 공간으로 바꾸고 지역의 가치를 높이는 공간 사업가가 되고 싶다.',
  '도시 기업을 AI와 보안 기술로 지키는 디지털 문제 해결사가 되고 싶다.'
];

const ANALYSIS_KEYWORDS = [
  '산업 연결', '직업 조합', '작업 모듈', '첫 계약', '협력 시민', '창업 경로'
];

interface OnboardingProps {
  busy: boolean;
  error?: string | undefined;
  connection: 'checking' | 'online' | 'offline';
  onSubmit: (nickname: string, dream: string) => void;
  onRetryConnection: () => void;
}

export function Onboarding({ busy, error, connection, onSubmit, onRetryConnection }: OnboardingProps) {
  const [nickname, setNickname] = useState('');
  const [dream, setDream] = useState('');
  const [validation, setValidation] = useState<string>();

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const cleanNickname = nickname.trim();
    const cleanDream = dream.trim();
    if (cleanNickname.length < 2) {
      setValidation('닉네임을 두 글자 이상 입력해 주세요.');
      return;
    }
    if (cleanDream.length < 10) {
      setValidation('원하는 삶을 조금 더 자세히 들려주세요. 열 글자 이상이면 충분해요.');
      return;
    }
    setValidation(undefined);
    onSubmit(cleanNickname, cleanDream);
  };

  return (
    <main id="main-content" className="landing-screen">
      <header className="landing-nav">
        <a href="#main-content" className="brand" aria-label="인생 2회차 홈">
          <span className="brand-seal"><Icon name="spark" size={18} /></span>
          <span><b>인생 2회차</b><small>SECOND LIFE</small></span>
        </a>
        <div
          className={`connection-pill is-${connection}`}
          aria-live="polite"
          title={connection === 'offline' ? '서버 연결을 다시 확인해 주세요' : undefined}
        >
          <span />
          {connection === 'checking' ? '도시 연결 확인 중' : connection === 'online' ? 'DEMO CITY · ONLINE' : '연결 확인 필요'}
        </div>
      </header>

      <div className="landing-layout">
        <section className="hero-copy" aria-labelledby="hero-title">
          <span className="hero-kicker"><Icon name="spark" size={16} /> 첫 번째 인생은 끝났습니다 · RE:VERSE 2026</span>
          <h1 id="hero-title">
            이번 생은,<br />
            <em>당신이 설계하세요.</em>
          </h1>
          <p className="hero-description">
            정해진 직업을 고르는 대신 원하는 삶을 말해 주세요. AI가 직업과 첫 기회를 설계하고,
            당신의 선택은 리버스 시티의 경제와 역사에 남습니다.
          </p>
          <div className="hero-principles">
            <article><span>01</span><div><b>직업을 직접 정의</b><small>자유로운 문장을 실제 게임 직업으로</small></div></article>
            <article><span>02</span><div><b>도시와 연결된 결과</b><small>만든 상품이 시민의 생활과 경제를 변화</small></div></article>
            <article><span>03</span><div><b>기억되는 인생</b><small>성공과 실패, 관계를 하나의 연대기로</small></div></article>
          </div>
          <div className="procedural-skyline" aria-hidden="true">
            <i /><i /><i /><i /><i /><i /><i />
            <span className="skyline-road" />
          </div>
        </section>

        <section className="dream-card" aria-labelledby="dream-title">
          <div className="form-step"><span>SECOND LIFE APPLICATION</span><b>01 / 03</b></div>
          <div className="form-heading">
            <span className="form-icon"><Icon name="ai" size={24} /></span>
            <div><h2 id="dream-title">AI 안내자 · 로아</h2><p>당신의 문장을 도시의 직업과 기회로 번역할게요.</p></div>
          </div>
          <form onSubmit={submit} noValidate>
            <label className="field-label" htmlFor="nickname">이 도시에서 불릴 이름</label>
            <input
              id="nickname"
              className="text-input"
              value={nickname}
              maxLength={16}
              autoComplete="nickname"
              placeholder="닉네임을 입력하세요"
              onChange={(event) => setNickname(event.target.value)}
              disabled={busy}
            />

            <div className="field-row">
              <label className="field-label" htmlFor="dream">이번 생에서는 어떤 사람이 되고 싶나요?</label>
              <span>{dream.length} / 600</span>
            </div>
            <textarea
              id="dream"
              className="dream-input"
              value={dream}
              maxLength={600}
              rows={7}
              placeholder={'하고 싶은 일, 만들고 싶은 것,\n운영하고 싶은 사업을 자유롭게 적어보세요.'}
              onChange={(event) => setDream(event.target.value)}
              disabled={busy}
              aria-describedby="dream-help"
            />
            <p id="dream-help" className="field-help"><Icon name="ai" size={15} /> AI는 게임에 등록된 기술과 산업 안에서 안전하게 해석합니다.</p>

            <div className="example-list" aria-label="인생 입력 예시">
              <span>이런 삶은 어때요?</span>
              {DREAM_EXAMPLES.map((example, index) => (
                <button key={example} type="button" onClick={() => setDream(example)} disabled={busy}>
                  <b>{String(index + 1).padStart(2, '0')}</b>{example}
                </button>
              ))}
            </div>

            {validation ? <p className="validation-message" role="alert">{validation}</p> : null}
            {error ? <ErrorNotice message={error} onRetry={connection === 'offline' ? onRetryConnection : undefined} /> : null}

            <button className="button button-primary button-large submit-life" type="submit" disabled={busy}>
              {busy ? <Spinner label="AI가 삶의 가능성을 분석하는 중" /> : <><span>내 두 번째 인생 설계하기</span><Icon name="arrow" /></>}
            </button>
          </form>
          <footer className="privacy-note"><Icon name="shield" size={14} /> 입력은 게임 속 직업 생성에만 사용되며 경제 수치를 직접 바꾸지 않습니다.</footer>
          {busy ? (
            <div className="career-scan-overlay" role="status" aria-live="polite">
              <span className="career-scan-core"><Icon name="ai" size={30} /></span>
              <b>당신의 두 번째 인생을 분석하고 있습니다</b>
              <p>표현을 등록된 산업·직업·기술과 안전하게 연결하는 중</p>
              <div>{ANALYSIS_KEYWORDS.map((keyword, index) => <i key={keyword} style={{ '--scan-delay': `${index * 80}ms` } as CSSProperties}>{keyword}</i>)}</div>
            </div>
          ) : null}
        </section>
      </div>
    </main>
  );
}
