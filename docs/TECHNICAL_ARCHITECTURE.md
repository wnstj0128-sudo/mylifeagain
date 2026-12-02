# 기술 아키텍처

## 목표와 원칙

브라우저 한 번의 실행으로 데모가 가능하고, 별도 Unity Windows EXE가 같은 세계를 더 게임다운 픽셀 월드로 표현하며, 서버가 모든 권한형 상태를 소유하는 구조를 목표로 합니다. AI 장애는 어느 클라이언트에도 게임 장애로 전파되지 않아야 합니다. 클라이언트 요청은 의도만 전달하고 돈·품질·재고·성공 여부를 결정하지 않습니다.

```text
┌─ Web HTTP 체험판: React/Vite + Phaser ─┐
│    REST 명령/조회 + Socket.IO 기반     │
└──────────────────┬─────────────────────┘
                   │
┌─ Unity Windows x64 Player ────────────┐
│ build·EditMode·capture·smoke PASS   │
│ `/api/unity/v1` REST, Socket은 TODO    │
└──────────────────┬─────────────────────┘
                   ▼
Fastify API ── Game Session / Rule Engine ── Socket Gateway
        │               │                  │
        │               ├─ ai-core Provider/Agents
        │               └─ game-data + shared Zod schemas
        ▼
In-memory demo store (current runtime)
        └─ Prisma schema + migration + SQLite seed (persistence foundation)
```

## 모노레포

- `apps/web`: React, TypeScript, Vite, Phaser 3. 온보딩·도시·계약·제작·결과·뉴스·기록 UI.
- `apps/server`: Fastify REST, Socket.IO, 권한형 세션, 규칙 엔진, Unity 호환 API adapter, Prisma 기반 파일과 헬스체크.
- `apps/unity`: Unity `6000.5.6f1` C# Windows x64 클라이언트. 최신 onboarding fix clean Player 빌드, EditMode 49/49, 3개 기준 해상도 캡처와 headless runtime smoke를 통과했습니다.
- `packages/shared`: 네트워크 DTO, Zod 스키마, 도메인 타입. 서버·웹의 단일 계약.
- `packages/game-data`: 11개 산업, 29개 직업, 10개 작업 모듈, 도시·산업 사슬과 초기값.
- `packages/ai-core`: 공급자 중립 인터페이스, Mock Provider, 에이전트별 구조화 호출·캐시·폴백.
- `scripts`: 데모 데이터 초기화와 제출 빌드 보조.

npm workspaces가 웹·서버·TypeScript 패키지의 의존성·빌드 순서를 관리합니다. Unity 프로젝트는 npm workspace가 아니며 `scripts/build-unity.ps1`과 `SecondLife.UnityClient.Editor.BuildTools.BuildWindows`로 별도 빌드합니다. clean build 로그와 `apps/unity/Builds/Windows` Player 폴더가 생성됐습니다.

## 두 클라이언트의 책임

| 기능 | 웹 HTTP 체험판 | Unity Windows EXE | 서버 |
|---|---|---|---|
| 온보딩·직업 결과 | 구현·Playwright 검증 | Player 포함, EditMode/캡처 검증 | 입력 검증, Career Interpreter |
| 도시 표현 | Phaser 절차적 월드 | 절차적 픽셀 Player 캡처 검증 | 도시 snapshot과 NPC 상태 |
| 이동·E 상호작용 | 로컬 월드 입력 구현 | `WorldRuntime.cs`, runtime smoke 통과 | 경제 행동과 계약 상태 검증 |
| 계약·제작·납품 | 구현·자동 검증 | UI/API 구현, 서버 전체 상태 전이 검증 | 유일한 온라인 상태 전이·수치 권한 |
| 뉴스·인생 기록·회사 | 구현·자동 검증 | 온라인/오프라인 화면과 smoke 검증 | evidence 뉴스, 원장, 기록 |
| 장애 폴백 | Mock AI 및 오류 UI | 격리된 `OFFLINE MOCK` 데모 루프 | Safe AI Gateway와 Mock |

Unity 온라인 모드는 TypeScript 서버 규칙 엔진을 포팅하지 않고 서버 JSON 계약을 소비하며 서버 권한 금액·상품 성능·거래 성공을 로컬에서 확정하지 않습니다. `OFFLINE MOCK`은 canonical seed와 핵심 공식을 C#으로 복제한 별도 메모리 데모 경제입니다. 로컬 돈·상품·뉴스를 재현하지만 서버 세션·원장·사회기금에는 아무 영향이 없고 영속 정산되지 않습니다. 이 복제 규칙의 핵심 수치 parity는 EditMode에서 검증하며, 변경 시 서버 통합 테스트·웹 Playwright·Unity EditMode/수동 계약 검증을 함께 갱신합니다.

## 서버 경계와 흐름

REST는 생성·수락·작업·납품처럼 재시도 가능한 명령과 스냅샷 조회에 사용합니다. Socket.IO는 도시 룸 입장, 위치, 플레이어 요약, 계약·뉴스·도시 틱 갱신을 전파합니다. 멀티플레이 연결이 끊겨도 REST 기반 싱글플레이 세션은 계속됩니다.

웹의 기존 REST 엔드포인트는 그대로 유지합니다. Unity는 같은 `GameEngine` 명령을 호출하되 C# `JsonUtility`를 위해 배열·null을 정규화한 버전형 호환 계층 `/api/unity/v1`을 사용합니다. 이 계층은 별도 상태 저장소나 경제 규칙을 갖지 않습니다. P0 경로는 health/bootstrap/career/start, session state, 계약 수락, 작업 preview/complete, deliver, company, news, history입니다. 모든 mutation은 idempotency key와 기존 서버 검증을 통과합니다. Unity Socket.IO 도입은 제3자 패키지 라이선스와 재연결 안정성을 검토한 뒤 결정하는 TODO입니다.

핵심 명령 흐름은 다음과 같습니다.

1. 요청 본문과 길이를 Zod로 검증합니다.
2. 세션과 리소스 소유권을 확인합니다.
3. idempotency key의 기존 결과를 조회합니다.
4. AI가 필요하면 타임아웃 안에서 구조화된 제안을 얻고 검증합니다.
5. 규칙 엔진이 등록 데이터, 상한·하한, 잔액과 상태 전이를 계산합니다.
6. 메모리 상태 전이 안에서 균형 원장·idempotency 결과·이벤트를 함께 확정합니다.
7. 확정 후 Socket.IO 이벤트를 발행합니다. DB 트랜잭션 영속화는 후속 통합 범위입니다.

AI 텍스트는 이 흐름의 4단계 제안이며 5~6단계를 우회할 수 없습니다.

## 데이터 모델 개요

Prisma 스키마는 플레이어/커리어, NPC/관계/기억 사건, 도시, 계약, 상품/이력, 원장, 회사, 뉴스/근거, 인생 사건, idempotency record를 정의합니다. 로컬 migration과 SQLite seed는 검증했지만 현재 GameEngine 명령은 아직 이 모델에 CRUD하지 않고 메모리 스냅샷을 사용합니다. 금액은 정수 CITY_CREDIT로 계산합니다.

`demo:reset`은 메모리 세션을 지우고 고정 시드의 초기 도시·NPC·계약을 재생성합니다. 서버 재시작 복원을 위한 Prisma repository 연결과 PostgreSQL 전환은 후속 작업입니다.

## 상태 권한

| 값 | 생성·변경 권한 |
|---|---|
| 커리어 제목·설명·목표 후보 | AI 제안 → 스키마/등록 ID 검증 |
| 급여·보상·세금·가격·잔액 | 서버 경제 규칙 |
| 상품 성능·품질·비용 | 서버 제작 공식 |
| 뉴스 문장 | AI 제안 → evidence 검증 |
| 계약 상태·소유권·재고 | 서버 상태 머신(현재 메모리 권위 상태) |
| 화면 표시·선택 의도 | 클라이언트 |

계약 상태는 `OFFERED → ACCEPTED → IN_PROGRESS → READY → COMPLETED`의 허용 전이만 갖습니다. 납품 정산에는 필수 idempotency key를 요구하고 같은 키는 최초 응답을 반환합니다.

## AI 신뢰성

Provider Adapter는 공급자 이름·모델을 환경변수로 선택합니다. 모든 결과는 Zod JSON 스키마를 통과해야 하며 timeout, 제한된 재시도, 분당 호출 한도, 입력 해시 캐시를 적용합니다. 키 누락, 네트워크 실패, 비정상 JSON, 스키마 위반은 기록 가능한 오류 코드로 바꾸고 Mock Provider로 폴백합니다. 로그에는 공급자·모델·지연·캐시 여부·스키마 결과만 남기고 프롬프트의 민감 정보나 키는 남기지 않습니다.

## 클라이언트

React는 앱 셸과 패널·폼·상태 전이를 담당하고 Phaser는 자체 도형으로 만든 도시 지도와 위치 표현에 한정합니다. 서버 스냅샷이 원본이며 낙관적 UI는 되돌릴 수 있는 위치·선택에만 사용합니다. 모든 비동기 화면은 로딩, 빈 상태, 재시도, Mock 전환 안내를 갖습니다. 한국어가 기본이며 키보드 탐색, 충분한 대비, 큰 핵심 수치, `prefers-reduced-motion`을 고려합니다.

Unity에는 `UnityWebRequest` 기반 `SecondLifeApiClient.cs`와 직렬화 가능한 DTO 소스가 있으며 기본 base URL은 `http://127.0.0.1:4100`, API root는 `/api/unity/v1`입니다. timeout, request ID/idempotency, UTF-8 한국어, 오류 매핑과 메인 스레드 UI 반영은 실제 Player에서 검증해야 합니다. 비밀 AI 키는 EXE에 넣지 않고 서버만 보유합니다. 이동·카메라·픽셀 렌더링은 로컬 표현이지만 계약·제작·납품은 서버 응답 전 확정 UI를 보여주지 않습니다.

## 보안

- `.env`는 Git 제외, `.env.example`만 제공하고 비밀값을 로그·오류 응답에 포함하지 않음
- CORS origin 제한, 입력 크기 제한, 속도 제한, 표준 오류 envelope 사용
- 사용자 입력과 AI 출력의 허용 ID·길이·형식·금지 의도 검증
- 사용자 TypeScript를 실행하지 않고 제한 DSL/AST allowlist 사용
- 소유권 검사, idempotency, 상태 전이와 원장 합계 불변식으로 거래 보호
- 뉴스는 제공된 event/product/transaction ID 밖의 수치를 인용할 수 없음

## 운영과 관측성

서버는 Fastify JSON 로그를 사용하고 민감 헤더·키 필드를 마스킹합니다. `GET /api/health`는 프로세스·AI 모드·데모 시드·세션 수를 반환합니다. Dockerfile과 compose는 웹·서버와 SQLite 볼륨 구성을 재현하며 프로세스는 환경변수로 설정합니다. 오류 화면에는 사용자 행동과 재시도 가능 여부를 한국어로 안내합니다.

## 검증 게이트

```text
npm run lint
npm run typecheck
npm run test
npm run test:e2e
npm run build
```

단위·통합 테스트는 커리어 ID 제한, 제작 트레이드오프, 원장 균형, 사회기금, idempotency, 정적 SPA 서빙을 검증합니다. `apps/server/test/unity-api.test.ts`에는 Unity compatibility API의 health/bootstrap, career, 권한형 계약 루프, idempotency, 오류 envelope 검증이 추가됐으며 최종 전체 테스트 실행으로 완료 상태를 갱신합니다. Playwright는 웹 핵심 경로와 브라우저 런타임 오류 부재를 검증합니다. 두 창 협업 E2E는 후속 범위입니다.

Unity Windows 게이트는 별도입니다.

1. Unity `6000.5.6f1` + Windows Build Support 설치와 라이선스 활성 상태 확인.
2. `scripts/build-unity.ps1` 또는 `SecondLife.UnityClient.Editor.BuildTools.BuildWindows` 실행.
3. 종료 코드 0, 최신 `apps/unity/Builds/Windows/SecondLifeAnotherWorld.exe`, 동반 데이터 폴더, `apps/unity/artifacts/unity-onboarding-build.log` 확인.
4. 별도 서버를 실행하고 EXE에서 health→직업→계약→제작→납품→뉴스→인생 기록 흐름 확인.
5. 서버 미실행/timeout/잘못된 JSON에서 비밀이나 stack 없이 재시도·웹 대안 안내 확인.
6. 깨끗한 Windows x64 PC에서 압축 해제 후 실행 및 SmartScreen/백신/경로 한글·공백 영향 기록.

2026-08-03 최신 onboarding fix clean build는 151개 파일, 총 99,658,349 bytes를 생성했고 EditMode 49/49, 1280×720·1366×768·1920×1080 캡처, 한글 font/mesh 오류 0, headless runtime smoke가 통과했습니다. Windows 빌드는 EXE 외 동반 파일을 생성하므로 전체 폴더를 제출합니다: <https://docs.unity.cn/6000.1/Documentation/Manual/EditorCommandLineArguments.html>, <https://docs.unity.cn/6000.0/Documentation/Manual/WindowsStandaloneBinaries.html>.
