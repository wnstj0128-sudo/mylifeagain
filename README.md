# 인생 2회차

**Second Life: Another World** — 원하는 두 번째 인생을 문장으로 쓰면 AI가 직업과 목표를 해석하고, 그 선택이 계약·상품·거래·뉴스·인생 기록으로 이어지는 리버스 시티 사회 시뮬레이션입니다.

NAN 2026 출품용 **웹 HTTP 수직 슬라이스**와 별도 **Unity Windows x64 Player 빌드**가 함께 준비되어 있습니다. 웹은 API 키 없이 결정론적 Mock AI로 전체 P0 루프를 완주하며, Unity는 clean Windows x64 빌드·EditMode 49/49·3개 기준 해상도 캡처·headless runtime smoke를 통과했습니다. 서버 API에서도 직업 생성부터 계약·제작·납품·뉴스·인생 기록·창업까지 실제 상태 전이를 검증했습니다. 게임 재화는 현실 화폐와 교환되지 않습니다.

## 클라이언트 상태

| 클라이언트 | 역할 | 현재 상태 |
|---|---|---|
| 웹 HTTP 체험판 | 설치 없이 브라우저에서 전체 P0 루프와 Mock AI 시연 | 구현·자동 검증 완료, 계속 유지 |
| Unity Windows x64 | 절차적 픽셀 월드에서 이동·NPC 상호작용을 강조한 별도 EXE | Player 빌드·EditMode 49/49·1280/1366/1920 캡처·runtime smoke 통과 |
| Fastify 서버 | 양쪽 클라이언트가 공유하는 세션·AI·계약·경제 권위 상태 | 웹 REST/Socket.IO 유지 + Unity 호환 REST `/api/unity/v1` |

Unity 클라이언트는 웹을 포장한 WebView가 아니며 별도 실행 파일입니다. 반대로 서버 규칙을 C#에서 복제하지 않고 같은 Fastify GameEngine을 호출하는 버전형 호환 REST(`/api/unity/v1`)를 사용합니다. 이 어댑터는 Unity가 읽기 쉬운 DTO만 제공하며 별도 경제 엔진이 아닙니다. Unity 작업이 지연되거나 현장 PC에서 실행되지 않아도 검증된 웹 체험판은 독립 시연 경로로 남습니다.

## 빠른 시작

### 요구 환경

- Node.js 20.19 이상
- npm 10 이상
- 데스크톱 Chrome/Edge 최신 버전 권장

아래 명령은 현재 검증된 웹 체험판 실행 절차입니다.

```powershell
git clone <repository-url>
cd AIgameHack_mylifeagain
Copy-Item .env.example .env
npm install
npm run db:generate
npm run db:migrate
npm run db:seed
npm run dev
```

브라우저에서 `http://localhost:5174`를 엽니다. API 서버 기본 주소는 `http://localhost:4100`, 상태 확인은 `GET /api/health`입니다. 최초 검증만 필요하면 데이터베이스 명령 전에 `npm install`을 먼저 완료하세요.

### Unity Windows 클라이언트

목표 환경과 경로는 다음으로 고정합니다.

- Unity Editor: `6000.5.6f1`
- 프로젝트: `apps/unity`
- 대상: Windows x64 Standalone
- 배치 빌드 진입점: `SecondLife.UnityClient.Editor.BuildTools.BuildWindows`
- 최신 산출물: `apps/unity/Builds/Windows/SecondLifeAnotherWorld.exe`

Unity Hub에서 정확한 Editor 버전과 Windows Build Support 모듈을 설치한 뒤 프로젝트 루트에서 다음 스크립트를 실행합니다.

```powershell
powershell -ExecutionPolicy Bypass -File scripts/build-unity.ps1
```

직접 호출할 경우의 검증된 배치 명령은 다음과 같습니다.

```powershell
$unityEditor = 'C:\Program Files\Unity\Hub\Editor\6000.5.6f1\Editor\Unity.exe'
& $unityEditor -batchmode -nographics -quit `
  -projectPath "$PWD\apps\unity" `
  -executeMethod SecondLife.UnityClient.Editor.BuildTools.BuildWindows `
  -logFile "$PWD\apps\unity\artifacts\unity-build.log"
```

빌드 후에는 먼저 서버를 실행하고 EXE를 시작합니다.

```powershell
npm run dev:server
& '.\apps\unity\Builds\Windows\SecondLifeAnotherWorld.exe'
```

바로 전달하거나 다른 PC에서 실행할 때는 전체 런타임이 들어 있는 `apps/unity/Builds/SecondLifeAnotherWorld-Windows-x64-OnboardingFix.zip`을 사용합니다. 파일 크기와 SHA-256은 `artifacts/RELEASE_MANIFEST.md`에 기록되어 있습니다.

Unity API base URL 기본값은 `http://127.0.0.1:4100/api/unity/v1`입니다. 검증된 최신 clean build 폴더는 151개 파일, 총 99,658,349 bytes이며 EXE뿐 아니라 `SecondLifeAnotherWorld_Data`, `UnityPlayer.dll`, `MonoBleedingEdge`, D3D12와 나머지 런타임 파일 전체를 함께 배포해야 합니다. 서버가 없으면 `OFFLINE MOCK`이 서버 canonical seed·규칙을 복제한 격리 로컬 데모 루프를 실행합니다. 이 상태의 돈·원장·상품은 서버 권한 상태를 변경하거나 영속 정산하지 않으며, 핵심 경제 수치 parity는 EditMode 회귀 테스트로 검증합니다.

### 데모 모드

`.env`의 기본값은 다음과 같습니다.

```env
DEMO_MODE=true
DEMO_SEED=2026
AI_PROVIDER=mock
AI_MODEL=mock-life-director-v1
AI_API_KEY=
```

데모 초기 상태 복원:

```powershell
npm run demo:reset
```

Mock AI는 같은 입력과 시드에 같은 핵심 흐름을 내므로 네트워크가 없어도 시연할 수 있습니다. 라이브 공급자를 연결할 때만 공급자 어댑터가 지원하는 값과 키를 설정하며, 키를 커밋하거나 화면·로그에 노출하지 마세요.

## 15분 핵심 플레이

1. 닉네임과 “이번 생에서 하고 싶은 일”을 자유롭게 입력합니다.
2. AI가 등록된 29개 직업·22개 아키타입·공통 작업 모듈에 맞춰 커리어를 생성합니다.
3. Phaser 도시 월드에 입장해 WASD/방향키로 이동하고 E 키로 NPC와 상호작용해 첫 계약을 수락합니다.
4. 차량 프레임·동력·제어 방식을 선택하고 운행 지침을 작성합니다.
5. 서버가 비용과 성능, 안전성, 적합도를 계산해 상품을 만듭니다.
6. 납품하면 원장에 의뢰인·플레이어·사회기금 항목이 기록됩니다.
7. 상품이 도시에 효용을 제공하고, 근거 로그 기반 뉴스와 인생 기록이 생성됩니다.
8. 다음 목표와 회사 창업 진입점을 확인합니다.

## 주요 명령

| 명령 | 설명 |
|---|---|
| `npm run dev` | 패키지 빌드 후 웹·서버 동시 실행 |
| `npm run dev:web` / `npm run dev:server` | 한 앱만 개발 실행 |
| `npm run lint` | 전체 ESLint 검사 |
| `npm run typecheck` | 패키지·앱 TypeScript 검사 |
| `npm run test` | Vitest 단위·통합 테스트 |
| `npm run test:e2e` | Playwright 핵심 시나리오 |
| `npm run build` | 패키지, 서버, 웹 프로덕션 빌드 |
| `npm run start` | 빌드된 서버 실행 |
| `npm run db:generate` | Prisma Client 생성 |
| `npm run db:migrate` | 로컬 SQLite 마이그레이션 |
| `npm run db:seed` | 데모 데이터 시드 |
| `npm run demo:reset` | 시드 2026 데모 상태 초기화 |

Unity 빌드는 npm 품질 게이트와 별개입니다. 최신 onboarding fix clean Windows x64 빌드와 EditMode 49/49, 1280×720·1366×768·1920×1080 캡처, headless runtime smoke를 통과했습니다. 제출 직전에는 별도 clean Windows PC에서 전체 Player 폴더와 키보드 중심 15분 루프를 한 번 더 수동 확인합니다.

전체 품질 확인:

```powershell
npm run lint
npm run typecheck
npm run test
npm run build
```

제출용 화면은 `E2E_CAPTURE_ARTIFACTS=true` 환경에서 `tests/e2e/visual-capture.spec.ts`를 실행하면 `artifacts/screenshots/`에 7장 생성됩니다.

## 구조

```text
apps/
  web/          React + TypeScript + Vite + Phaser 3 UI
  server/       Fastify REST + Socket.IO + Prisma 권한형 서버
  unity/        Unity 6000.5.6f1 Windows x64 클라이언트와 검증 산출물
packages/
  shared/       Zod 스키마와 공유 타입
  game-data/    직업·산업·도시·작업 모듈 데이터
  ai-core/      Provider 어댑터, Mock AI, 에이전트 경계
docs/           설계·AI·대회·제출 문서
scripts/        데모 초기화 및 운영 보조
```

웹과 Unity는 같은 서버 명령과 GameEngine 상태를 사용합니다. 웹 REST 계약은 유지되고 Unity는 C# 직렬화를 위한 `/api/unity/v1` 호환 DTO를 사용합니다. Socket.IO는 웹의 룸·위치·상태 이벤트 기반을 담당하며 Unity의 실시간 소켓 통합 여부는 TODO입니다. P0는 HTTP snapshot 동기화를 우선합니다. 돈·재고·상품 수치는 서버 규칙 엔진만 변경하며 AI 출력은 Zod 검증 후 제안으로만 사용합니다. 현재 데모 세션은 서버 메모리에서 동작하고 Prisma는 스키마·migration·seed 기반까지 준비되어 있습니다. 상세 범위는 [기술 아키텍처](docs/TECHNICAL_ARCHITECTURE.md), [AI 아키텍처](docs/AI_ARCHITECTURE.md), [알려진 제한사항](docs/KNOWN_LIMITATIONS.md)을 참고하세요.

## 데이터와 보안

- 로컬 DB: Prisma + SQLite (`DATABASE_URL=file:./dev.db`)
- 배포 목표: PostgreSQL 호환 Prisma 모델
- API 키·토큰·비밀번호는 저장소와 구조화 로그에서 제외
- 거래는 idempotency key와 최소 복식 원장으로 서버에서 처리
- 자유입력 및 AI 출력은 길이·금지 의도·열거형·스키마 검증
- 사용자 규칙 코드는 임의 실행하지 않고 허용된 DSL/선택지로 해석

## 제출 문서

게임 설계, 에이전트 명세, 디렉팅 경계, AI 도구 공개, 라이선스, 대회 준수, 영상 스토리보드와 제출 체크리스트가 `docs/`에 있습니다. 대회 일정과 규정은 사용자가 제공한 현재 확인 정보를 바탕으로 작성했으며, **제출 직전 NAN 2026 공식 홈페이지 원문을 반드시 다시 확인해야 합니다.**

## 라이선스

프로젝트 자체 라이선스는 출품 전 권리자 결정 후 루트 `LICENSE`에 확정합니다. 제3자 패키지는 각 원 라이선스를 따르며 목록과 배포 점검 절차는 [OPEN_SOURCE_LICENSES.md](docs/OPEN_SOURCE_LICENSES.md)에 기록합니다. Unity는 오픈소스가 아니므로 설치·빌드·배포 시 Unity Editor Software Terms와 사용 자격을 별도로 확인합니다. Unity 월드·캐릭터·건물·차량 픽셀 그래픽은 참가자가 작성한 C# 절차 생성 코드로 만들고, 타이틀 도시 콘셉트 한 장은 2026-07-29 OpenAI ImageGen에서 참조 이미지 없이 생성해 [AI 사용 공개서](docs/AI_USAGE_DISCLOSURE.md)에 기록했습니다. **Stardew Valley(스타듀 밸리)의 스프라이트·맵·UI·음악·문구·고유 디자인을 복제하거나 추출하지 않습니다.**
