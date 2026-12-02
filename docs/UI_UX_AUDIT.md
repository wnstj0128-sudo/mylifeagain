# Unity UI/UX 전수조사

작성일: 2026-08-05  
대상: `apps/unity` Windows 클라이언트  
기준: `UIWindowManager`, `WorldHudLayout`, `GameHud`, `SecondLifeGame` 런타임 연결 이후 소스 감사

## 1. 현재 판정

창 상태 구조는 이전의 단일 `OverlayPage` 분기에서 **런타임 `UIWindowManager` 중심 구조로 전환됐다.** `SecondLifeGame`이 관리자를 소유하고, `GameHud`는 `ActiveMainPanel`, `ActiveRightDrawer`, `ActiveContext`, `TopWindow`, `Toasts`를 직접 읽어 렌더링한다. 기존 `LifeState.Overlay`는 호환을 위한 투영값이며 창 상태의 원본이 아니다.

상시 HUD도 `WorldHudLayout`으로 분리됐다. 1280×720 기준 영구 HUD 면적 합은 18.33%, 중앙 Safe View는 53.47%이며, 영구 HUD끼리 겹치지 않도록 Editor 테스트가 작성돼 있다. 예전의 좌측 로그와 하단 상호작용 안내 `93×44` 겹침은 현재 배치에서 제거됐고, 상호작용 안내도 근처 시민이 있을 때만 표시된다.

다만 **UI 아키텍처 안정화가 곧 전체 화면 구현 완료를 뜻하지는 않는다.** 현재 렌더러는 uGUI/UI Toolkit이 아니라 `GameHud.OnGUI()` 기반 IMGUI다. `Character`, `Inventory`, `Recruitment`, `Bank`, `StockMarket`, `Ranking` 등은 공통 관리자에 ID와 메타데이터만 등록됐고, 열면 “사회 시스템 연결 단계에서 활성화” 안내가 나오는 자리표시자다. 또한 현재 월드 아트와 이름표 밀도는 Modern Urban MMORPG 목표에 아직 미달한다.

## 2. 조사 근거

### 소스

- 창 ID, layer, 배타 그룹, 입력 정책, toast: `apps/unity/Assets/Scripts/UI/UIWindowManager.cs`
- 상시 HUD 안전 배치: `apps/unity/Assets/Scripts/UI/WorldHudLayout.cs`
- drawer/main/context/modal/toast 안전 배치: `apps/unity/Assets/Scripts/UI/ManagedWindowLayout.cs`
- 실제 IMGUI 렌더링과 단축키: `apps/unity/Assets/Scripts/UI/GameHud.cs`
- 창 관리자 수명주기, 게임 단계, 서버/Mock 동작: `apps/unity/Assets/Scripts/Core/SecondLifeGame.cs`
- 월드, NPC, 카메라, Collider, 이름표: `apps/unity/Assets/Scripts/World/WorldRuntime.cs`
- 절차 생성 월드 아트: `apps/unity/Assets/Scripts/Art/ProceduralPixelArt.cs`
- 창 관리자 회귀 테스트: `apps/unity/Assets/Tests/Editor/UIWindowManagerTests.cs`
- HUD 배치 회귀 테스트: `apps/unity/Assets/Tests/Editor/WorldHudLayoutTests.cs`
- 관리 창·toast 배치 회귀 테스트: `apps/unity/Assets/Tests/Editor/ManagedWindowLayoutTests.cs`

### 빌드·테스트 증거

- `apps/unity/artifacts/ui-safe-view-results.xml`: 2026-08-05, manager·HUD·managed window·camera composition 포함 140/140 passed
- `apps/unity/artifacts/ui-worldfirst-compile-v2.log`: `UNITY_PREPARE_OK`, 종료 코드 0
- `apps/unity/artifacts/ui-worldfirst-build-v2.log`: Windows Player 빌드 성공, 종료 코드 0
- `apps/unity/artifacts/ui-worldfirst-runtime-smoke.log`: world, 12 citizens, colliders, HUD, 한글 glyph 확인

### 현재 시각 증거

- [1280×720 직업 입력](../artifacts/screenshots/unity-ui-redesign/01-title-career-input-1280x720.png)
- [1280×720 직업 결과](../artifacts/screenshots/unity-ui-redesign/03-career-generation-1280x720.png)
- [1280×720 메인 월드 final](../artifacts/screenshots/unity-ui-redesign/04-main-world-clean-1280x720-final.png)
- [1280×720 NPC 대화 변경 전](../artifacts/screenshots/unity-ui-redesign/05-npc-dialogue-1280x720.png)
- [1280×720 계약 drawer final](../artifacts/screenshots/unity-ui-redesign/06-contract-drawer-1280x720-final.png)
- [1280×720 회사 창 변경 전](../artifacts/screenshots/unity-ui-redesign/07-company-1280x720.png)
- `artifacts/screenshots/unity-ui-redesign/04-main-world-clean-1280x720.png`은 검은 프레임이므로 시각 합격 근거로 사용하지 않는다.

위 여섯 장은 사람이 열어 정적 검토했다. 메인 월드 final과 계약 drawer final은 최신 구조 직전의 유효한 비교 근거지만, NPC 대화와 회사는 감사 결과 각각 bottom-left context와 right-docked main/camera composition으로 수정되기 전 화면이라 폐기 대상이다. 직업 입력·결과도 최종 빌드 시각 회귀를 위해 다시 캡처해야 한다. 주택, 주식, 랭킹과 1920/2560 캡처 세트도 아직 완결되지 않았다. 파일이 실제 생성되고 사람이 검토되기 전에는 해당 화면을 시각 QA 통과로 판정하지 않는다.

## 3. 구현 후 UI 아키텍처

### 3.1 Layer 계약

| 값 | Layer | 용도 | 현재 런타임 상태 |
|---:|---|---|---|
| 0 | `World` | 도시, 플레이어, NPC, 건물 | Unity SpriteRenderer 월드 |
| 10 | `Hud` | 플레이어 상태, 목표, 로그, hotbar | `GameHud.DrawWorldHud()` |
| 20 | `Context` | NPC 대화 같은 상황 UI | `NpcConversation` 구현 |
| 30 | `Drawer` | 계약, 뉴스, 설정, 시민 요약 | 계약·뉴스·설정 구현 |
| 40 | `Window` | 작업, 제품, 집, 회사와 주요 창 | 네 화면 구현, 나머지는 자리표시자 |
| 50 | `Modal` | 중요한 확인·시스템 알림 | 상태·일반 렌더 경로만 있음. 실제 업무별 modal UX는 미구현 |
| 60 | `Toast` | 결과·돈·평판·오류 알림 | 최대 3개 + FIFO 대기열 구현 |
| 70 | `System` | 로딩·연결 끊김·치명 오류 | enum과 `SystemModal` ID만 존재. 전용 시스템 호스트 미구현 |

이 값은 현재 **순수 C# z-order 정책**이다. IMGUI는 Unity Canvas sorting order를 사용하지 않으므로, 0/10…70을 실제 Canvas 계층이 이미 구현된 것으로 해석하면 안 된다.

### 3.2 배타 그룹

| 그룹 | 규칙 | 등록 화면 |
|---|---|---|
| `MainPanel` | 동시에 하나만 유지. 새 main을 열면 이전 main을 닫음 | Workshop, Product, Home, Company 및 향후 Character/Inventory/Job/Recruitment/Housing/RealEstate/Bank/StockMarket/Ranking/LifeHall/Relationship/LifeHistory/MiniGame |
| `RightDrawer` | 동시에 하나만 유지. 새 drawer가 이전 drawer를 교체 | Contracts, News, Settings, CitizenProfile |
| `Context` | 동시에 하나만 유지 | NpcConversation |
| `None` | layer 순서로 top을 결정하며 필요하면 main/drawer 위에 표시 | ConfirmationModal, SystemModal |

RightDrawer와 Context는 함께 열 수 있어 NPC 대화 옆에 계약 요약을 보여줄 수 있다. MainPanel을 열면 manager가 열려 있던 Context를 중앙 규칙으로 자동 종료해 작업 창과 대화 창의 겹침을 막는다. MainPanel과 RightDrawer는 한 개씩 함께 열 수 있다. `CloseTop()`은 layer가 높은 창을 먼저 닫고, 같은 layer에서는 마지막에 연 창을 먼저 닫는다. `CloseOnEscape=false` 창은 ESC 대상에서 제외된다.

### 3.3 창 메타데이터

| 종류 | 기본 / 최소 | Dock | world input | 이동 | dim |
|---|---|---|---|---|---|
| Main | `760×520 / 560×360` | metadata는 Center, 실제 layout은 우측 정렬 | 차단 | 불가 | 사용 |
| Drawer | `280×520 / 220×300` | Right | Contracts/News/CitizenProfile은 비차단, Settings는 차단 | 화면별 | 미사용 |
| Context | `420×220 / 300×160` | Bottom-Left | 비차단 | 가능 | 미사용 |
| Modal | `520×280 / 380×200` | Center | 차단 | 불가 | 사용 |

`SecondLifeGame.WorldInputEnabled`는 온보딩과 `Busy`를 검사한 뒤 `WindowManager.BlocksWorldInput`과 `AllowMovement`를 함께 검사한다. 따라서 계약·뉴스 drawer에서는 이동할 수 있고, 작업·제품·집·회사 main과 설정 drawer에서는 이동할 수 없다.

### 3.4 Toast

- 활성 toast 최대 3개
- 초과 toast는 버리지 않고 FIFO 대기열에 저장
- 기본 수명 4초, `Tick(Time.unscaledDeltaTime)`으로 자동 만료
- 활성 toast가 만료되면 대기열 첫 항목을 승격
- 창 전체 닫기는 toast를 지우지 않음
- 빈 notice는 기존 toast 전체를 지우지 않음

돈 획득, 평판 변화, 계약 완료, AI 폴백 같은 일반 결과는 modal이 아니라 이 경로를 사용한다.

### 3.5 레거시 호환

`OpenOverlay(OverlayPage)`는 기존 1~8 hotbar 호출을 `WindowId`로 변환해 manager를 toggle한다. `WindowsChanged` 이벤트가 발생하면 manager의 현재 open list에서 호환 가능한 최상위 창만 `LifeState.Overlay`로 투영한다. 즉 신규 기능은 `State.Overlay`를 직접 변경하지 않아야 한다.

## 4. World-first HUD 배치

### 4.1 1280×720 논리 좌표

| 요소 | Rect | 역할 |
|---|---|---|
| Player HUD | `(24, 24, 320, 116)` | 닉네임, 직업, 에너지, 평판, 현금 |
| Location pill | `(500, 24, 280, 44)` | LIFE AGAIN, 지역, tick, 사회기금 |
| Quest tracker | `(936, 24, 320, 136)` | 제목, 진행 내용, 상세 단축키 |
| City log | `(24, 576, 360, 120)` | 최근 3개 기록 |
| Interaction prompt | `(460, 588, 360, 36)` | 근처 대상이 있고 world interaction 가능할 때만 |
| Hotbar | `(384, 632, 512, 64)` | 1~8 메뉴 |
| Safe View | `(24, 176, 1232, 400)` | 상시 HUD가 침범하지 않는 중앙 월드 영역 |

Interaction prompt는 영구 HUD 면적에 포함되지 않는다. prompt와 City log는 세로 범위가 일부 겹치지만 가로로 분리되어 교차 면적은 0이다.

### 4.2 지원 해상도 수치

`scale = max(0.72, min(width/1280, height/720))`이며 배치는 `width/scale × height/scale` 논리 좌표에서 계산된다.

| 실제 해상도 | scale | 논리 영역 | Safe View 논리 Rect | Safe View 비율 | 영구 HUD 면적 합 |
|---|---:|---:|---:|---:|---:|
| 1280×720 | 1.0000 | 1280×720 | `(24,176,1232,400)` | 53.47% | 18.33% |
| 1366×768 | 1.0667 | 1280.625×720 | `(24,176,1232.625,400)` | 53.47% | 18.32% |
| 1600×900 | 1.2500 | 1280×720 | `(24,176,1232,400)` | 53.47% | 18.33% |
| 1920×1080 | 1.5000 | 1280×720 | `(24,176,1232,400)` | 53.47% | 18.33% |
| 2560×1440 | 2.0000 | 1280×720 | `(24,176,1232,400)` | 53.47% | 18.33% |
| 2560×1080 | 1.5000 | 1706.667×720 | `(24,176,1658.667,400)` | 53.99% | 13.75% |
| 3440×1440 | 2.0000 | 1720×720 | `(24,176,1672,400)` | 54.01% | 13.64% |

`WorldHudLayoutTests`와 `ManagedWindowLayoutTests`는 1280×720, 1366×768, 1920×1080, 2560×1440, 3440×1440에서 다음을 검사한다.

- 영구 HUD가 screen 안에 있음
- 영구 HUD가 Safe View를 침범하지 않음
- 영구 HUD 면적 합이 화면의 25% 미만
- 영구 HUD끼리 교차 면적 0
- 조건부 prompt가 차단 중 숨겨지고 Safe View를 침범하지 않음
- 논리 Rect를 실제 화면으로 변환해도 화면 밖으로 나가지 않음
- right-docked main과 drawer가 서로 겹치지 않고 screen 안에 있음
- main+drawer 상태의 toast column이 두 창과 화면 경계를 피함
- drawer-only toast가 location pill과 drawer를 피함
- bottom-left conversation과 drawer가 hotbar·중앙 player safe core를 포함한 주요 영역과 겹치지 않음
- main 상태에 따라 camera composition offset이 0 → 3.4 → 5.2로 결정됨

이는 **배치 함수의 정적 수용 기준**이다. 실제 폰트 줄바꿈, ScrollView, OS DPI, Unity Player 캡처를 대신하지 않는다.

### 4.3 Drawer와 Window 배치

- Right drawer 폭: 논리 화면의 21%, 최소 220, 최대 420. 오른쪽 24 여백.
- Right drawer 높이: `max(300, logicalHeight-112)`. 기준 화면에서는 608 높이.
- Main window: drawer가 없으면 화면 가용 폭의 58%, 있으면 drawer 왼쪽 가용 폭의 58%. 최소 560, 최대 760. 가용 영역의 오른쪽에 붙여 좌측 world column을 남긴다.
- Main 높이: 화면 높이의 64%, 최소 360, 최대 520. 기준 화면에서는 약 461.
- Context: 좌측 24 여백, 화면 하단 hotbar 위, 최대 `420×220`. 열려 있는 동안 같은 위치의 City Log와 interaction prompt를 대체한다.
- Modal: 중앙, 최대 `520×280`, dim 사용.

Main을 열면 quest/log/interaction이 숨고 player/location/hotbar는 유지된다. 카메라는 main-only에서 +3.4 world unit, main+drawer에서 +5.2 world unit의 X composition target을 0.18초 SmoothDamp로 적용해 player를 창 반대편으로 옮긴다. Drawer만 열면 quest를 숨기되 log와 hotbar는 유지한다.

## 5. 화면별 구현 감사

판정은 실제 `DrawWindowPanel()` 분기와 게임 상태/API 동작을 기준으로 한다. Window ID 등록만으로 구현 판정을 하지 않는다.

| 화면 | 판정 | 실제 연결 | 현재 한계 |
|---|---|---|---|
| Title / Career Input / Career Result | 구현 | 자유입력, 즉시 결정론 결과, 서버 보강, 다시 작성, 도시 입장 | 온보딩 전용 전체 화면. 1280 미만 강제 모드는 별도 스트레스 범위 |
| Main HUD | 구현 | 직업, 현금, 에너지, 평판, 목표, tick, 사회기금, 로그 | 텍스트 fixed Rect라 긴 한국어가 잘릴 수 있음 |
| Contract | 부분 구현 | 첫 계약 정보, 수락, 실제 API/Mock 상태 | 한 건 중심. 목록·필터·상세 분리는 미구현 |
| Vehicle Workshop / Mini Game | 부분 구현 | 프레임·동력·소프트웨어·AI 지침·preview·제작 | 자동차 vertical slice만 있음 |
| Product | 부분 구현 | 제작 이력·품질·효용·시험·납품 | 범용 인벤토리/소유 이력 브라우저 없음 |
| Home / Housing | 부분 구현 | 침실·서재·차고 효용 설명 | 구매·임대·배치·월세 state와 전용 Housing ID 연결 미구현 |
| Company | 부분 구현 | 회사 설립, 현금·브랜드, AI 직원 지침 | 채용·매출 상세·재고·조직 탭 없음 |
| News | 구현 범위 내 | 실제 헤드라인·본문·life event | 기사 목록/근거 탐색·Life History 분리 부족 |
| Settings | 부분 구현 | sound toggle, API URL, 연결 재확인, 조작/AI 경계 | 볼륨·해상도·접근성·키 재지정 없음 |
| NPC Conversation | 부분 구현 | 근접 시민 정보·대사·계약 drawer 진입 | 선택지·기억 근거·대화 이력 부족 |
| Character | 부분 구현 | player HUD와 월드 avatar만 | 전용 창은 자리표시자 |
| Job | 부분 구현 | AI 직업 결과와 현재 직업 | 노동시장·취업·이직 전용 창은 자리표시자 |
| Life History | 부분 구현 | News에 LifeEvents 표시 | 전용 타임라인 창은 자리표시자 |
| Inventory | 미구현 | ID/metadata만 등록 | 실제 슬롯·아이템·장착 없음 |
| Recruitment | 미구현 | ID/metadata만 등록 | 지원·면접·협상·고용 없음 |
| Real Estate | 미구현 | ID/metadata만 등록 | 맵/매물/가격/계약 없음 |
| Bank | 미구현 | ID/metadata만 등록 | 계좌·신용·대출 UI 없음 |
| Stock Market | 미구현 | ID/metadata만 등록 | CITY EXCHANGE와 거래 없음 |
| Ranking / LIFE HALL | 미구현 | ID/metadata만 등록 | score·Top 3·아바타 전시 없음 |
| Relationship | 미구현 | ID/metadata만 등록 | 기억·신뢰·거래 이력 없음 |

## 6. 현재 캡처 정적 QA

1280×720 visible 캡처에서 확인한 결과는 다음과 같다.

### 개선 확인

- 상단 전체 폭 bar가 사라지고 player/location/quest가 분리됐다.
- player, quest, log, hotbar 사이의 실제 사각형 겹침은 보이지 않는다.
- 중앙 월드가 비어 있어 캐릭터와 이동 공간을 읽을 수 있다.
- 어두운 warm charcoal, 얇은 border, 약한 shadow, 10~12px 곡률이 적용돼 Unity 기본 Button/회색 box 느낌은 줄었다.
- hotbar는 `512×64`, log는 최근 3줄로 축소됐다.
- emoji 아이콘은 사용하지 않는다.
- 직업 입력은 좌측 도시/브랜드와 우측 질문·입력으로 명확히 분리되고, 1280에서 핵심 CTA가 잘리지 않는다.
- 긴 복합 직업명은 결과 신분증 안에서 줄바꿈되며, `다시 작성`과 `이 신분증으로 게임 입장하기`가 고정 action 영역에 모두 보인다.
- 계약 drawer가 우측 약 21%에 붙고 player/location/log/hotbar와 중앙 월드를 유지한다.

### 아직 남은 시각 문제

1. NPC·건물·직업 이름표가 중앙에 다수 겹친다. 우측 화면 밖으로 일부 텍스트가 잘리며, world label overlap resolver가 없다.
2. 플레이어 카드의 긴 직업명과 quest 설명은 고정 높이에서 아래쪽 glyph가 잘릴 위험이 있다. 실제 캡처에서도 여러 줄 텍스트가 경계에 매우 가깝다.
3. 캐릭터와 건물이 큰 사각 픽셀 덩어리로 보여 사용자가 금지한 Minecraft/개발 프로토타입 인상을 아직 강하게 준다. UI 구조 개선과 월드 아트 전환은 별도 과제다.
4. 모든 기능 아이콘이 텍스트 hotbar로만 표현된다. 통일된 자체 vector/icon atlas가 아직 없다.
5. drawer slide, window fade/scale, toast slide/fade animation은 소스상 구현되지 않았다. 창은 즉시 나타나고 사라진다. Main을 열 때 camera composition만 SmoothDamp로 이동한다.
6. 1920×1080, 2560×1440, ultrawide의 새 redesign 캡처는 아직 검토되지 않았다.
7. IMGUI 기본 세로 scrollbar의 두꺼운 검은 track/thumb가 온보딩과 계약 drawer에서 눈에 띈다. 나머지 rounded surface와 스타일이 달라 Unity prototype 인상을 남긴다.
8. 계약 drawer는 제목이 두 줄로 크게 감기고 긴 계약 설명·보상 문장이 좁은 폭에 밀집한다. 요약 drawer와 상세 계약 window를 분리할 필요가 있다.

## 7. 소스 기반 겹침·클리핑 위험

### 해결됨: Context와 Main 공존 및 중앙 player 가림

정적 감사에서 `NpcConversation` context가 계약 수락 뒤 Workshop main과 겹칠 수 있는 경로와, 기존 bottom-center context가 중앙 player를 가리는 문제를 발견했다. 현재 `UIWindowManager.Open()`은 MainPanel을 열 때 기존 Context 그룹을 자동 종료한다. Context 자체는 bottom-left로 옮겼고, 표시 중 City Log와 interaction prompt를 대체한다. 테스트는 대화+계약 공존, main 전환 시 context 제거, context와 중앙 player safe core·drawer·hotbar의 교차 면적 0을 확인한다.

### 해결됨: Toast와 Main

Toast layer 60은 유지하되 `DrawToastQueue()`가 main의 실제 오른쪽 경계, drawer의 왼쪽 경계, 12~24 간격을 계산해 그 사이에 폭 160~260의 toast host를 둔다. main이 없을 때는 drawer offset을 사용한다. 기준 지원 폭에서는 main/drawer와 수평으로 분리된다. 최소 해상도보다 작은 QA 강제 창에서는 가용 폭이 160 미만일 수 있으므로 별도 스트레스 검증은 남아 있다.

### P1: IMGUI 한계

- metadata의 layer는 상태 순서일 뿐 실제 Canvas sorting order가 아니다.
- pointer over UI, focus restore, gamepad navigation, safe-area notch 대응을 중앙 관리자에서 다루지 않는다.
- window open/close animation과 drawer transition 진행 상태가 없다.
- `Busy`가 world 이동은 막지만 hotbar window 전환 자체를 완전히 막지는 않는다.
- main/drawer/context 각각 ScrollView를 가지지만 창 재오픈 시 scroll position 보존 정책이 화면별로 구분되지 않는다.

### 해결됨: Settings 좁은 Drawer

1280 기준 drawer 내부 실사용 폭은 약 229다. 감사 중 발견한 사운드 설명+고정 145 버튼의 Horizontal 배치는 세로 흐름과 가변 폭 버튼으로 변경됐다. 계약의 긴 설명·보상과 뉴스 제목은 여전히 좁은 폭에서 여러 줄이므로 정보 밀도 개선과 실제 캡처 확인이 필요하다.

### 해결됨(시각 재검증 필요): Toast 긴 문장

Main과 Drawer 사이 toast host는 독립 `ManagedWindowLayout`이 두 창과 겹치지 않게 계산한다. 표시 문자열은 최대 44자로 요약되고 전체 메시지는 도시 로그에 남는다. 무제한 문자열 overflow 경로는 제거됐지만, 최소 폭 160~221과 고정 높이 50에서 44개 한글 glyph가 실제 폰트로 몇 줄을 차지하는지는 toast가 나타난 Player 캡처로 재검증해야 한다.

### P1: World label

NPC nameplate와 quest marker가 고정 높은 SpriteRenderer order를 사용하고 화면 밖 clamp, 거리 기반 축약, 우선순위 충돌 회피가 없다. HUD Rect가 안전해도 월드 텍스트는 서로 겹칠 수 있다.

## 8. 입력 감사

| 상황 | 현재 정책 | 판정 |
|---|---|---|
| 온보딩 | world input 없음 | 적합 |
| Main/Modal/Settings | `BlocksWorldInput=true`, `AllowMovement=false` | 적합 |
| Contract/News drawer | 이동 허용 | 목표와 일치. drawer 위 포인터가 향후 click-move로 통과하지 않게 추가 정책 필요 |
| NPC Conversation | 이동 허용 | 대상에게서 벗어날 때 자동 닫기/거리 검증 필요 |
| TextArea 포커스 | ESC 처리 후 `GUIUtility.keyboardControl != 0`이면 숫자 hotkey 억제 | 현재 IMGUI 범위에서 적합 |
| ESC | closeable top window 하나를 layer 순서로 닫고 keyboard focus 해제 | 적합 |
| 1 | 모든 창 닫기 | 문서/라벨에서 “도시”로 표시됨. 예측 가능한 규칙 유지 필요 |
| 2~8 | 기존 overlay 호환 경로로 toggle | 현재 구현 화면에 한해 적합 |

## 9. 해상도·스크린샷 QA 매트릭스

아래 이름을 `artifacts/screenshots/unity-ui-redesign/`에 사용한다. “필요”는 아직 합격 판정이 아니라 생성·검토해야 할 증거다.

| 화면 | 1280×720 | 1920×1080 | 2560×1440 |
|---|---|---|---|
| 01-title | 직업 입력과 함께 검토, 최신 빌드 재캡처 필요 | 필요 | 필요 |
| 02-character-creation | 별도 avatar 화면 미구현 | 별도 avatar 화면 미구현 | 별도 avatar 화면 미구현 |
| 03-career-generation | 검토, 최신 빌드 재캡처 필요 | 필요 | 필요 |
| 04-main-world-clean | final 비교 캡처 검토, 최신 safe-view 빌드 재캡처 필요 | 필요 | 필요 |
| 05-npc-dialogue | 이전 중앙 배치 캡처는 폐기, bottom-left 최신 재캡처 필요 | 필요 | 필요 |
| 06-contract-drawer | 검토, 정보 밀도 개선·최신 빌드 재캡처 필요 | 필요 | 필요 |
| 07-company | 이전 중앙 배치 캡처는 폐기, right-dock/camera 최신 재캡처 필요 | 필요 | 필요 |
| 08-recruitment | 화면 미구현 | 화면 미구현 | 화면 미구현 |
| 09-housing | 필요 | 필요 | 필요 |
| 10-stock-market | 화면 미구현 | 화면 미구현 | 화면 미구현 |
| 11-ranking | 화면 미구현 | 화면 미구현 | 화면 미구현 |
| 12-inventory | 화면 미구현 | 화면 미구현 | 화면 미구현 |
| 13-life-history | 전용 화면 미구현 | 전용 화면 미구현 | 전용 화면 미구현 |

각 캡처는 overlap, clipping, overflow, 중앙 캐릭터 가림, Minecraft식 blockiness, SaaS dashboard 인상, 한글 glyph, 외부 저작물 노출을 사람이 검토해야 한다.

## 10. 완료 기준 대비 상태

| 기준 | 상태 |
|---|---|
| 상시 HUD 면적 25% 미만 | 배치 테스트 구현, 1280 visible 확인 |
| 중앙 Safe View 확보 | 배치 테스트 구현, 53.47~54.01% |
| Main Window 동시 1개 | 구현·테스트됨 |
| Right Drawer 동시 1개 | 구현·테스트됨 |
| Toast 최대 3 + queue | 구현·테스트됨 |
| ESC top close | 구현·테스트됨 |
| 입력창 hotkey 억제 | 구현됨, Player 수동 QA 추가 필요 |
| 1280/1366/1920/2560/3440 Rect overlap 0 | 순수 배치 테스트됨 |
| 실제 Player 다중 해상도 시각 검증 | redesign 세트 미완료, 변경 후 dialogue/company 재캡처 필요 |
| Context/Main 겹침 없음 | manager 중앙 전환 규칙·Editor 테스트 구현 |
| Unity 기본 UI 느낌 감소 | 부분 충족 |
| Minecraft/Block world 인상 제거 | 미충족 |
| SaaS card dashboard 인상 제거 | HUD는 개선, 회사/향후 경제 창은 계속 검증 필요 |
| 통일 Icon Atlas | 미구현 |
| Drawer/Window/Toast animation | 미구현 |
| 모든 요구 화면 manager migration | manager 등록 완료, 실제 화면은 다수 미구현 |

UI 아키텍처의 기반과 Context/Main 전환 규칙은 런타임에 연결됐다. **새 캡처 매트릭스, 월드 label 정리, 실제 미구현 화면 개발**까지 마쳐야 최종 UI/UX 완료로 판정할 수 있다.
