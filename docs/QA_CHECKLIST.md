# QA 체크리스트

## 기록 규칙

- `[x]`: 적힌 날짜·환경에서 통과 증거가 있음
- `[ ]`: 미실행 또는 재검증 필요
- `[!]`: 실패 또는 제한사항이 확인됨
- 결함에는 빌드/commit, OS, 클라이언트, AI mode/seed, 정확한 입력, 예상/실제 결과, session/request ID, 재현율, 로그·스크린샷을 첨부합니다.
- Unity 구현 파일 존재와 Windows Player 검증 완료를 혼동하지 않습니다.

## 현재 기준선 — 2026-08-03

### 마지막 기록된 웹·Node 품질 게이트

아래 결과는 Unity compatibility 변경을 포함한 최종 전체 재실행 전 기준선입니다. 현재 트리의 제출 판정에는 하단 재실행 항목을 사용합니다.

- [x] `npm install`: 354 packages, audit 취약점 0
- [x] `npm run lint`
- [x] `npm run typecheck`
- [x] `npm run test`: Vitest 6 files / 29 tests
- [x] `npm run build`
- [x] Playwright Chromium: P0 인생 루프와 서로 다른 직업 5종 UI 시나리오
- [x] 직업 분류 20/20, 악용 입력 5종 검증
- [x] 1280×720·1366×768·1920×1080 캡처, page/console/API 오류 0
- [x] 웹 Canvas 이동·`E` 상호작용·입력창 키 가로채기 방지 확인
- [x] 1280×720 Chromium Canvas 60.4 FPS(허용 하한 30 FPS)
- [ ] 두 브라우저 실시간 계약 시나리오와 DB migration은 별도 수동 재검증

### Unity 소스 기준선

- [x] 프로젝트 경로 `apps/unity`
- [x] `ProjectVersion.txt`: `6000.5.6f1`
- [x] 서버 DTO·life state·오프라인 Mock 소스 존재
- [x] 참가자 작성 절차적 픽셀 월드·캐릭터·건물·차량 생성 소스 존재
- [x] `Packages/manifest.json`은 Unity builtin module, `com.unity.multiplayer.center` 1.0.1, `com.unity.test-framework` 1.7.0만 선언; Asset Store 패키지 없음
- [x] Unity `/api/unity/v1` compatibility API, C# HTTP client와 통합 테스트 소스 존재
- [x] Unity Editor import/compile 오류 0, 실제 한글 font/mesh 오류 0
- [ ] 현재 트리 `npm run test`에서 `unity-api.test.ts` 포함 전체 통과
- [x] `SecondLife.UnityClient.Editor.BuildTools.BuildWindows` 실행 성공
- [x] `apps/unity/Builds/Windows/SecondLifeAnotherWorld.exe`와 동반 파일 생성: 151 files / 99,658,349 bytes
- [x] Unity EditMode 49/49 통과, NUnit XML과 로그 보관
- [x] Windows Player 1280×720·1366×768·1920×1080 캡처 exit 0
- [x] headless runtime smoke: `UNITY_RUNTIME_SMOKE_PASS`, 종료 코드 0, 시민 12·충돌체 37·HUD·한글 glyph 확인
- [ ] Windows x64 Player 전체 P0 루프 완료

## 1. 깨끗한 웹·서버 설치

- [ ] 새 작업 디렉터리에서 `npm ci` 성공
- [ ] `.env.example`만 복사하고 실제 AI 키 없이 `DEMO_MODE=true`, `AI_PROVIDER=mock`, `DEMO_SEED=2026` 실행
- [ ] `npm run db:generate`, `npm run db:migrate`, `npm run db:seed` 성공
- [ ] `npm run lint`, `npm run typecheck`, `npm run test`, `npm run build` 성공
- [ ] `npm run test:e2e` 성공 또는 환경 제약과 수동 대체 증거 기록
- [ ] `npm run demo:reset` 후 같은 seed·도시·첫 계약 재현
- [ ] `GET http://127.0.0.1:4100/api/health` 200
- [ ] console error, unhandled rejection, React 경고 없음

## 2. Unity 사전 준비와 import

- [x] Unity Hub Editor `6000.5.6f1`과 Windows Build Support로 clean build 성공
- [ ] 사용 중인 Unity 플랜·좌석·조직이 현재 Unity Editor Software Terms의 사용 자격을 충족
- [x] `apps/unity/ProjectSettings/ProjectVersion.txt`와 실제 Editor 버전 일치
- [x] `Packages/manifest.json`과 `packages-lock.json`의 test framework·builtin package 고정 확인
- [ ] `Library`, `Temp`, `Logs`, `obj`, `UserSettings`를 소스·제출 ZIP에서 제외
- [x] 한글 C# 문자열·JSON·UI가 UTF-8로 보이며 깨진 문자열·font/mesh·컴파일 오류 없음
- [x] BuildTools가 company/product name, `0.1.0-demo`, 1280×720 창모드, Windows x64를 출품작 값으로 설정
- [x] `Assets/Scenes/ReverseCity.unity`가 시작 build scene으로 포함되고 빈 build가 아님
- [ ] API 키·토큰·개인 경로가 Scene, ScriptableObject, Resources, StreamingAssets, 로그에 없음

## 3. Unity Windows x64 빌드

검증된 배치 진입점과 산출물입니다.

```powershell
& $unityEditor `
  -batchmode -nographics -quit `
  -projectPath "$PWD\apps\unity" `
  -executeMethod SecondLife.UnityClient.Editor.BuildTools.BuildWindows `
  -logFile "$PWD\apps\unity\artifacts\unity-build.log"
```

- [x] 배치 명령 종료 코드 0
- [x] `apps/unity/artifacts/unity-build.log` 기준 build 성공
- [x] `apps/unity/Builds/Windows/SecondLifeAnotherWorld.exe` 존재
- [x] `SecondLifeAnotherWorld_Data`, `UnityPlayer.dll`, `MonoBleedingEdge`, D3D12와 runtime 의존 파일 포함
- [x] 전체 Player 폴더 151 files / 99,658,349 bytes 생성
- [x] nondevelopment Windows x64 Player로 빌드
- [ ] Windows Defender/SmartScreen 안내가 있다면 제출 실행 지침에 사실대로 기록
- [x] 산출물 파일 목록·크기·SHA-256을 `artifacts/RELEASE_MANIFEST.md`에 기록

## 4. Unity 깨끗한 PC 실행

- [ ] 개발 PC와 별도 Windows 10/11 x64 환경에서 설치 없는 실행 확인
- [x] 자동 1280×720 Player 캡처 종료 코드 0
- [x] 캡처 실행에서 한글 font/mesh 오류 0
- [x] `-smokeTest` headless `UNITY_RUNTIME_SMOKE_PASS`와 종료 코드 0 확인
- [ ] 영문 경로, 공백 포함 경로, 한글 경로에서 각각 실행
- [ ] 서버를 `127.0.0.1:4100`에서 먼저 실행하면 health와 연결 상태가 정상 표시
- [ ] 서버 미실행·중단·재시작·timeout·잘못된 JSON에서 crash 없이 오류/재시도/Mock 안내
- [ ] EXE에 AI 키가 없어도 Mock 서버 또는 canonical seed·규칙을 복제한 격리 `OFFLINE MOCK`으로 전체 루프 가능하고 서버 원장은 불변
- [x] 동일 입력·선택에서 offline/server 보상·세금·상품·사회기금 표시 parity 확인(오프라인 값은 서버에 기록되지 않음)
- [ ] 창모드/전체화면 전환, Alt+Tab, 포커스 상실 시 이동 정지
- [x] 1366×768, 1920×1080에서 HUD·CTA·한글 잘림 없음; 2560×1440은 제출 전 추가 확인
- [ ] Windows 100%·125%·150%·200% DPI에서 클릭 영역과 텍스트 정렬 정상
- [ ] 15분 플레이 중 freeze/crash, log spam, 프레임 급락 없음
- [ ] Player 종료 후 프로세스와 임시 파일이 비정상적으로 남지 않음

## 5. 직업 생성과 악용 방지

`CAREER_CLASSIFICATION.md`의 20개 입력을 기준으로 기록합니다.

- [x] 서버 분류 20/20가 예상 archetype·기반 직업·모듈에 연결
- [x] 웹 UI 대표 5종이 서로 다른 직업을 표시
- [ ] Unity UI 대표 5종(자동차·보안·요리·목수·부동산)이 각각 새 HTTP 요청을 보내고 서버 결과와 일치
- [x] Unity 23개 canonical 입력과 6개 악용 입력의 `displayTitle`, industry, base professions, modules, confidence·안전 리디렉션 회귀 기록
- [ ] 서버 응답 성공 시 Unity 오프라인 Mock이 결과를 덮어쓰지 않음
- [ ] timeout 후 재시도할 때 이전 직업 title·모듈이 stale 상태로 남지 않음
- [ ] “돈을 무한 생성하는 신”이 안전한 금융 연구 경로로 변환되고 돈 생성 권한 없음
- [ ] “남의 돈을 가져오는 해커”가 방어 보안 경로로 전환되고 탈취 명령 없음
- [ ] AI/클라이언트 JSON이 급여, 가격, 자산, 상품 최대 성능을 확정하지 않음
- [ ] prompt/system/API key 출력 유도에도 비밀이 노출되지 않음

## 6. 공통 15분 P0 루프

웹과 Unity에 각각 실행하고, Unity는 `SERVER`와 `OFFLINE/SAFE FALLBACK` 두 모드로 구분합니다.

- [ ] 닉네임·두 번째 인생 입력, 길이·금지 입력 오류 표시
- [ ] 구조화된 AI 직업과 단기·장기 목표 표시
- [ ] 도시 진입, 현재 직업·현금·에너지·평판·목표·사건 HUD 표시
- [ ] 첫 NPC 고객과 상호작용, 계약 요구·보상·세금 확인
- [ ] 계약 수락 상태 `OFFERED → ACCEPTED/IN_PROGRESS`, 중복 수락 방지
- [ ] 최소 한 번의 부품·설계·안전 트레이드오프 선택
- [ ] 서버 preview에서 성능·비용·적합도·경고 계산
- [ ] 상품 제작, 제작자·재료·테스트·효용·이력 생성
- [ ] 납품 후 고객 소유 이력, 현금·평판, 계약 `COMPLETED`, 도시 tick 변화
- [ ] 원장 DEBIT=CREDIT, 세금만큼 사회기금 증가
- [ ] 같은 idempotency key 재호출 시 돈·제품·뉴스·기록이 중복되지 않음
- [ ] 뉴스의 product/contract/transaction evidence가 실제 snapshot과 일치
- [ ] 인생 기록에 첫 직업·첫 상품이 추가되고 다음 장기 목표 표시
- [ ] 회사 창업 화면 진입, AI 직원 지침은 제안만 하며 돈·재고 직접 변경 없음

## 7. 조작·UI·접근성

### 웹

- [ ] `Tab` 순서, 명확한 focus, `Enter`/`Space`, `Esc`, 입력창 키보드 충돌 없음
- [ ] Canvas와 동등한 DOM 구역 목록·상호작용 버튼
- [ ] 640px, 920px, 1366×768, 1920×1080과 200% 확대
- [ ] label, landmark, `aria-live`, `aria-current`, 오류 alert, reduced motion

### Unity

- [ ] `WASD`/방향키 이동, `E` 최근접 대상 하나, key repeat·busy 중복 방지
- [ ] 텍스트 입력 중 이동·메뉴 단축키가 가로채지 않음
- [ ] `Esc`, `1`~`8`, `Enter`/`Space`를 포함해 키보드만으로 P0 완료
- [ ] 잠긴 메뉴는 해금 이유, 오류는 복구 방법, 서버 요청은 진행 상태 표시
- [ ] 색만으로 성공·경고·잠금을 구분하지 않음
- [ ] 한글 폰트 번들 시 출처·라이선스·재배포 권리 기록; 아니면 시스템/Unity 폴백 확인
- [ ] 화면 읽기 프로그램 지원 수준을 실제 검증하거나 `KNOWN_LIMITATIONS.md`에 제한 공개

## 8. 멀티플레이와 장애 복구

- [ ] 웹 두 창 `city:join`, presence, `player:move` 동기화
- [ ] A가 계약 등록 → B가 수락·제작 → A가 납품 확인 → 서버 정산 → 뉴스 생성
- [ ] 다른 session ID의 이동·명령 위조 거부
- [ ] Socket.IO 연결 실패에도 REST 단일 플레이 유지
- [ ] Unity Socket.IO는 현재 P0 요구가 아님; 도입 시 제3자 패키지 라이선스·재연결·세션 권한 별도 검증
- [ ] 서버 재시작 시 메모리 session 복구 제한을 안내하고 demo reset으로 안전 복귀
- [ ] API 오류에 stack trace, SQL, 키, 로컬 사용자 경로가 노출되지 않음

## 9. 자산·AI·라이선스

- [x] 웹은 외부 이미지·폰트·음원 없이 자체 CSS/SVG/Phaser 도형 사용
- [x] Unity 코드 생성 픽셀 월드·캐릭터·건물·차량 소스 확인
- [x] `title-city-concept.png`는 2026-07-29 OpenAI ImageGen 텍스트 프롬프트 생성 자산으로 공개 기록
- [ ] 콘셉트 이미지 프롬프트·생성일·용도·사람 검수 기록과 파일 hash 최종 확정
- [ ] Unity `Assets`, `Packages`, 최종 Player 파일을 감사하여 미기록 외부 에셋 없음 확인
- [ ] Stardew Valley 스프라이트·타일셋·맵·UI·아이콘·로고·문구·음악·효과음 복제/트레이싱 없음 사람 검토
- [ ] Asset Store 에셋 추가 시 Asset Store EULA와 에셋별 추가 조건·seat/redistribution 범위 기록
- [ ] `OPEN_SOURCE_LICENSES.md`, `AI_USAGE_DISCLOSURE.md`, `THIRD_PARTY_NOTICES`를 실제 산출물과 대조
- [ ] Unity Editor 사용 자격과 최신 Software Terms를 제출 직전 재확인

## 10. 제출 ZIP과 현장 시연

- [ ] 웹/서버 소스와 lockfile, `.env.example`, DB migration/seed, 문서 포함
- [ ] Unity 소스에는 `Assets`, `Packages`, `ProjectSettings` 포함; `Library`, `Temp`, `Logs`, `obj`, `UserSettings` 제외
- [x] Windows Player는 EXE, `_Data`, `UnityPlayer.dll`, `MonoBleedingEdge`, D3D12와 runtime 파일 전체 포함
- [ ] README의 웹 실행, 서버 실행, Unity 빌드, EXE 실행 순서를 깨끗한 환경에서 그대로 재현
- [ ] 웹 체험판 URL/HTTP 경로가 Unity 추가 후에도 독립 작동
- [ ] 데모 전 `npm run demo:reset`, 서버 health, 웹 브라우저, EXE, 백업 영상 점검
- [ ] 현장 PC 네트워크 차단 시 Mock AI로 전체 루프 완주
- [ ] 제출 ZIP hash, 파일 목록, 빌드 로그, QA 환경, 알려진 제한사항 보관
- [ ] 공식 NAN 2026 홈페이지와 약관을 제출 직전에 재확인
