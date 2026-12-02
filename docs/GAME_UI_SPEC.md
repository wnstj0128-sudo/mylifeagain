# LIFE AGAIN 게임 UI 명세

기준일: 2026-08-05  
대상: Unity Windows 클라이언트  
방향: **Modern Urban MMORPG + Life Simulation + Subtle Future Technology**

## 1. UX 목표

플레이어는 5초 안에 다음을 파악해야 한다.

1. 나는 누구인가?
2. 지금 어디에 있는가?
3. 지금 해야 할 일은 무엇인가?
4. 중요한 사건이 있는가?
5. 어떤 입력으로 행동하는가?

게임 월드가 주인공이다. UI는 상시 정보를 최소화하고, 계약·회사·집·주식·랭킹은 필요한 순간에만 drawer 또는 window로 연다. 화면을 일반 관리자 페이지, 미래형 SaaS dashboard, Minecraft inventory 같은 반복 격자로 만들지 않는다.

현재 Unity는 이 원칙을 적용한 `UIWindowManager`와 `WorldHudLayout`을 사용하지만 렌더 기술은 아직 IMGUI다. 이 문서의 “구현”은 현재 코드에 존재하는 기능이고, “목표”는 다음 migration 계약이다.

## 2. 클라이언트 역할

| 클라이언트 | 역할 | UI 원칙 |
|---|---|---|
| 웹 HTTP 체험판 | 설치 없이 실행하는 안정 데모 | 기존 서버 계약과 P0 루프 유지 |
| Unity Windows x64 | 플레이어가 실제 도시를 이동하는 주 클라이언트 | World-first HUD, NPC 근접 상호작용, 공통 Window Manager |

두 클라이언트는 같은 서버 snapshot과 경제 규칙을 사용한다. Unity 오프라인 Mock은 격리된 시연 상태이며 서버 원장·사회기금을 변경하지 않는다.

## 3. 정보 구조

### 상시 표시

- 좌상단: 닉네임, 짧은 현재 직업, 에너지, 현금, 평판
- 상단 중앙: 현재 지역, 도시 tick, 사회기금의 짧은 요약
- 우상단: 현재 목표 1개와 다음 행동
- 좌하단: 최근 도시 기록 3줄
- 하단 중앙: 1~8 hotbar
- 대상 근처에서만: `E · 이름과 행동`

### 요청 시 표시

- Right drawer: 계약, 뉴스, 설정, 시민 요약
- Main window: 작업, 제품, 집, 회사, 캐릭터, 인벤토리, 취업, 채용, 은행, 주식, 랭킹, 관계, 인생 기록
- Context: NPC 대화
- Modal: 큰 금액 계약, 회사 해산, 파산 신청, 삭제·종료처럼 되돌리기 어려운 확인
- Toast: 돈·평판·계약 상태·AI 폴백 같은 짧은 결과

### 상시 표시 금지

계약 전문, 회사 재무 전체, 부동산 매물 목록, 주식 차트, 랭킹 표, 전체 인생 연대기, 뉴스 본문, 설정은 월드 HUD에 고정하지 않는다.

## 4. UI Layer Architecture

| 값 | Layer | 책임 |
|---:|---|---|
| 0 | `World` | 도시, 건물, 플레이어, NPC, 차량 |
| 10 | `Hud` | player/status, location, quest, log, hotbar |
| 20 | `Context` | 근접 NPC 대화, 짧은 상황 UI |
| 30 | `Drawer` | 화면 가장자리에 붙는 보조 정보 |
| 40 | `Window` | 집중 작업이 필요한 주 화면 |
| 50 | `Modal` | 중요한 확인과 차단 |
| 60 | `Toast` | 일시적 결과와 경고 |
| 70 | `System` | loading, disconnected, critical error |

현재 값은 `UIWindowManager`가 적용하는 논리 z-order다. uGUI 전환 시 같은 값을 Canvas sorting order 정책으로 유지하되, 화면별로 새 Canvas를 임의 생성하지 않는다.

## 5. UIWindowManager 계약

공통 API:

```text
Open(WindowId)
Close(WindowId)
Toggle(WindowId)
CloseTop()
CloseAll()
OpenDrawer(WindowId)
ReplaceDrawer(WindowId)
ShowModal(WindowId)
ShowToast(message, duration)
```

모든 창은 다음 metadata를 가진다.

```text
WindowId
Title
Layer
DockPosition
ExclusiveGroup
DefaultSize
MinimumSize
BlocksWorldInput
AllowMovement
CloseOnEscape
DimWorld
```

### 배타 규칙

- `MainPanel`: 동시에 하나만 연다.
- `RightDrawer`: 동시에 하나만 연다.
- `Context`: 동시에 하나만 연다.
- Main을 새로 열 때 manager가 작업 맥락과 충돌하는 Context를 자동으로 닫는다.
- Main과 Drawer는 필요할 때 한 개씩 함께 표시할 수 있다.
- Modal은 main/drawer 위에 표시하며 layer 순서로 먼저 닫힌다.
- 같은 ID를 다시 열어 GameObject나 IMGUI 영역을 중복 생성하지 않는다.

### 현재 공통 크기

| 종류 | 기본 크기 | 최소 크기 | Dock |
|---|---:|---:|---|
| Main | 760×520 | 560×360 | Right-aligned in available world column |
| Drawer | 280×520 | 220×300 | Right |
| Context | 420×220 | 300×160 | Bottom-Left |
| Modal | 520×280 | 380×200 | Center |

크기는 논리 좌표다. Main은 실제 화면에서 폭 최대 760, 높이 최대 520이며 전체 화면의 65%를 넘기지 않는다. Right drawer는 화면 폭의 약 21%, 최대 420으로 유지한다.

## 6. World-first Layout

### 기준 1280×720

```text
┌─ Player 320×116 ────┐       ┌─ Location 280×44 ─┐       ┌─ Quest 320×136 ───┐
│                      │       │                    │       │                    │
└──────────────────────┘       └────────────────────┘       └────────────────────┘

       ┌──────────────────────── PLAYER SAFE VIEW ─────────────────────────┐
       │                 월드, 플레이어, NPC, 이동 공간                    │
       └─────────────────────────────────────────────────────────────────────┘

┌─ City Log 360×120 ──┐          [조건부 E Prompt 360×36]
└──────────────────────┘          ┌────── Hotbar 512×64 ──────┐
                                  └─────────────────────────────┘
```

정확한 Rect:

- Player: `(24,24,320,116)`
- Location: `(500,24,280,44)`
- Quest: `(936,24,320,136)`
- City Log: `(24,576,360,120)`
- Interaction: `(460,588,360,36)`, 조건부
- Hotbar: `(384,632,512,64)`
- Safe View: `(24,176,1232,400)`

영구 HUD 면적 합은 18.33%, Safe View는 53.47%다. 월드는 패널 바깥까지 계속 렌더되므로 기본 화면에서 월드 노출은 75% 이상을 목표로 한다.

### 해상도 정책

| 해상도 | scale | 논리 폭×높이 | 영구 HUD 비율 | Safe View 비율 |
|---|---:|---:|---:|---:|
| 1280×720 | 1.0000 | 1280×720 | 18.33% | 53.47% |
| 1366×768 | 1.0667 | 1280.625×720 | 18.32% | 53.47% |
| 1600×900 | 1.2500 | 1280×720 | 18.33% | 53.47% |
| 1920×1080 | 1.5000 | 1280×720 | 18.33% | 53.47% |
| 2560×1440 | 2.0000 | 1280×720 | 18.33% | 53.47% |
| 2560×1080 | 1.5000 | 1706.667×720 | 13.75% | 53.99% |
| 3440×1440 | 2.0000 | 1720×720 | 13.64% | 54.01% |

`WorldHudLayoutTests`는 1280, 1366, 1920, 2560, 3440에서 screen overflow, HUD 간 교차, Safe View 침범, 25% 면적 상한을 검사한다. `ManagedWindowLayoutTests`는 같은 해상도에서 right-docked main/drawer/bottom-left context/toast column의 화면 이탈과 교차, 중앙 player safe core, camera composition offset을 검사한다.

### Safe Margin

논리 화면 가장자리 24를 기본 여백으로 사용한다. uGUI 전환 시 1920×1080 reference에서 시각적 32~48px 수준으로 조정하고 OS safe area와 DPI를 함께 적용한다.

## 7. Drawer, Window, Modal, Toast

### Right Drawer

- 기본 접힘
- 오른쪽에서 열림
- 계약, 뉴스는 movement 허용
- 설정과 text input은 movement 차단
- 긴 전문 대신 제목, 진행도, 다음 행동을 먼저 표시
- 목표 animation: 180~250ms slide. 현재 IMGUI에는 animation 미구현

### Main Window

- 동시에 하나만 표시
- 작업 입력을 위해 world movement 차단
- 가용 영역 오른쪽에 dock해 왼쪽 world column을 남김
- camera target을 main-only +3.4, main+drawer +5.2 world unit로 부드럽게 보정해 character를 창 반대편에 유지
- 목표 animation: 120~180ms fade + 아주 약한 scale. 현재 미구현

### Modal

허용 사례:

- 회사 해산
- 파산 신청
- 큰 금액 계약
- 삭제·종료
- 서버 상태를 훼손할 수 있는 최종 확인

돈 획득, 뉴스, NPC 대화, 퀘스트 갱신에는 modal을 쓰지 않는다. 현재 modal 상태와 일반 host는 있으나 업무별 확인 화면은 미구현이다.

### Toast

- 활성 최대 3개
- 3~5초 자동 종료, 기본 4초
- 초과 알림 FIFO queue
- `ManagedWindowLayout`이 main의 오른쪽 경계와 drawer의 왼쪽 경계 사이를 계산해 CTA와 겹치지 않는 host 위치 사용
- 표시 문장은 44자로 요약하고 전체 원문은 도시 로그에 유지
- 목표 animation: 짧은 slide + fade. 현재 미구현

## 8. 입력 정책

| 입력 | 동작 | 규칙 |
|---|---|---|
| WASD / 방향키 | 이동 | Main, Modal, Settings, Busy, 온보딩에서 차단 |
| E | 가장 가까운 시민 상호작용 | 유효 거리 안에서 한 대상만, 중복 요청 금지 |
| Esc | 최상위 closeable 창 닫기 | modal → main → drawer/context의 layer 순서, keyboard focus 해제 |
| 1 | 모든 창 닫고 도시 보기 | world HUD 유지 |
| 2 | 계약 drawer | toggle |
| 3 | 작업 main | toggle |
| 4 | 제품 main | toggle |
| 5 | 집 main | toggle |
| 6 | 회사 main | toggle |
| 7 | 뉴스 drawer | toggle |
| 8 | 설정 drawer | toggle |

`GUIUtility.keyboardControl != 0`이면 숫자 hotkey를 처리하지 않는다. 향후 uGUI에서는 EventSystem의 selected input과 pointer-over-UI를 입력 관리자에 통합한다.

Window metadata의 최소 정책:

- Main/Modal: `BlocksWorldInput=true`, `AllowMovement=false`
- Contracts/News/Citizen drawer: `BlocksWorldInput=false`, `AllowMovement=true`
- Settings: `BlocksWorldInput=true`, `AllowMovement=false`
- NPC Conversation: 현재 이동 허용. 대상 거리 이탈 시 자동 종료가 추가돼야 함

## 9. 화면 명세와 구현 상태

| 화면 | Window 형태 | 반드시 먼저 보일 정보 | 2026-08-05 구현 상태 |
|---|---|---|---|
| Title | Fullscreen onboarding | LIFE AGAIN, 핵심 문장, 새 인생 시작 | 구현 |
| Career Input | Fullscreen onboarding | 자유입력 질문, 닉네임, 예시 | 구현 |
| Career Result | Fullscreen identity card | 직업명, 설명, 작업, 상품, 협업, 첫/장기 목표 | 구현 |
| Main HUD | HUD | identity, location, current goal, action | 구현 |
| NPC Conversation | Bottom-left Context | portrait 대체, 이름, 역할, 대사, 선택 | 부분 구현 |
| Contract | Right drawer | 고객 요구, 보상, 도시 영향, 다음 행동 | 첫 계약 범위 구현 |
| Workshop | Main | 선택, 트레이드오프, preview, 제작 | 자동차 범위 구현 |
| Product | Main | 제작자, 시험, 효용, 납품 | 첫 제품 범위 구현 |
| Company | Main | 회사명, 대표 제품, 현재 문제, 현금 흐름 | 창업 기초만 구현 |
| Housing/Home | Main | 공간, 월세/가격, commute, utility | 공간 효용 설명만 구현 |
| News | Right drawer | 최신 근거 기반 속보, 관련 사건 | 구현 범위 내 |
| Settings | Right drawer | sound, 연결, 조작, AI 경계 | 부분 구현 |
| Character | Main | 3D avatar, career, skill, reputation, life summary | 전용 화면 미구현 |
| Inventory | Main | category, search, item, tooltip | 미구현 |
| Job / Recruitment | Main | 공고, 지원, 면접, 협상, 고용 | 미구현 |
| Real Estate | Main + world/map | 매물 위치, 가격/월세, commute, 시설 | 미구현 |
| Bank | Main | 계좌, 신용, 대출, 상환 | 미구현 |
| CITY EXCHANGE | Main | 회사, 실적 근거, 차트, 주문 | 미구현 |
| Ranking / LIFE HALL | Main + world building | Top 3 avatar, 나의 순위, category | 미구현 |
| Relationship | Main | 시민, 신뢰, 기억, 거래 이력 | 미구현 |
| Life History | Main | 사건 중심 timeline | News 내 목록만 있어 전용 화면 미구현 |

미구현 화면은 임의 수치로 UI만 먼저 완성하지 않는다. 실제 서버 state와 rule engine이 준비된 순서에 맞춰 같은 manager를 사용한다.

## 10. 화면별 정보 위계

### Company

기본 탭은 회사명, 대표 제품, 현재 상태, 직원, 현금 흐름, 가장 중요한 문제만 보여준다. 재무·직원·제품·투자는 상세 탭으로 단계적으로 공개한다. 동일 크기 KPI 카드 12개를 나열하지 않는다.

### CITY EXCHANGE

- 왼쪽: 기업 목록
- 중앙: 선택 기업과 실적 근거/차트
- 오른쪽: 뉴스, 보유량, 매수·매도

주가는 Revenue, Profit, Debt, Growth, MarketShare, ProductQuality, Reputation, evidence News에서 계산된 서버 값을 표시한다. random graph를 만들지 않는다.

### Housing

월드 또는 지역 지도에서 집을 선택한 다음 preview, 가격/월세, commute, 시설, utility를 보여준다. 매물 20개를 동일 카드 grid로 나열하지 않는다.

### Ranking

Top 3는 avatar, title, profession, rank, score로 무대화한다. 4위 이하는 compact list, 본인은 별도 강조한다. 자산 외 Career, Business, Innovation, City Impact, Comeback, Lifestyle를 구분한다.

### Character와 Inventory

Character는 avatar와 인생 요약 중심이며 Minecraft식 슬롯 grid를 사용하지 않는다. Grid는 Inventory에만 제한하고 작은 border, category, search, tooltip, rarity를 사용한다.

## 11. Visual System

- Surface: warm deep charcoal, 80~95% opacity
- Border: 1px 수준의 저대비 회색
- Radius: 8~16px 상당
- Shadow: 약하고 부드럽게
- Interaction accent: muted teal/mint
- Warning: amber
- Danger: soft red
- Success: natural green
- Finance: 제한적 blue
- Social: 제한적 warm purple/orange

모든 panel을 glass, neon, gradient로 만들지 않는다. 현재 IMGUI는 rounded texture, muted teal, amber reputation 수치, hover/pressed 상태를 사용한다. 통일 icon atlas와 disabled 시각 상태는 추가 구현이 필요하다.

Typography 단계는 Display, Heading, Body, Caption, Numeric의 최대 5단계다. 한글 가독성을 우선하고 외부 라이선스가 불분명한 폰트를 번들하지 않는다.

## 12. Feedback와 Motion

- drawer: 180~250ms slide
- window: 120~180ms fade + slight scale
- tooltip: 짧은 fade
- toast: slide + fade
- 버튼: Normal, Hover, Pressed, Disabled, Selected
- 돈·평판: floating number 또는 toast
- 계약/제품 완료: 월드와 UI가 연결된 짧은 연출

Bounce, elastic, 지속 glow는 사용하지 않는다. 현재 버튼 hover/pressed/selected는 구현됐지만 창·toast animation과 floating feedback는 미구현이다.

## 13. 스크린샷·E2E 수용 기준

출력 위치: `artifacts/screenshots/unity-ui-redesign/`

필수 화면:

```text
01-title.png
02-character-creation.png
03-career-generation.png
04-main-world-clean.png
05-npc-dialogue.png
06-contract-drawer.png
07-company.png
08-recruitment.png
09-housing.png
10-stock-market.png
11-ranking.png
12-inventory.png
13-life-history.png
```

각 화면을 1280×720, 1920×1080, 2560×1440에서 캡처한다. 화면 미구현 상태에서는 빈/가짜 화면을 캡처해 합격 처리하지 않는다.

검토 항목:

- UI 간 overlap과 clipping 0
- 같은 ExclusiveGroup 동시 2개 0
- 중앙 캐릭터 가림 없음
- TextArea 포커스 중 WASD/숫자 입력 충돌 없음
- ESC로 최상위 창 하나씩 닫힘
- world가 화면의 주인공으로 유지됨
- NPC/건물 label이 화면 밖으로 나가거나 서로 과밀하게 겹치지 않음
- Minecraft/block UI와 SaaS dashboard 인상이 감소함
- 긴 한글 직업명·회사명·뉴스가 잘리지 않음

현재 redesign 경로에는 1280×720 직업 입력, 직업 결과, 메인 월드 final, NPC 대화, 계약 drawer final, 회사 화면을 사람이 검토한 중간 근거가 있다. 대화와 회사 캡처는 각각 bottom-center/center였던 변경 전 화면이므로 폐기하고 bottom-left context와 right-docked main/camera composition을 적용한 최신 Player로 재캡처해야 한다. 계약 drawer는 world-first 배치를 유지하지만 큰 두 줄 제목·긴 본문의 정보 밀도 개선이 남았다. 다른 화면과 1920/2560 해상도도 생성·검토 전이며 완료로 간주하지 않는다.

## 14. 새 UI 개발 규칙

1. 새 기능은 반드시 기존 `WindowId`, metadata, manager API를 사용한다.
2. 기능별 Canvas, 임의 z-order, 별도 ESC 처리, 별도 toast queue를 만들지 않는다.
3. 공급자·수요자·돈 흐름·서버 state가 없는 숫자 UI를 만들지 않는다.
4. Main/Drawer/Context/Modal 중 목적에 맞는 가장 작은 표현을 선택한다.
5. 실제 서버 또는 결정론적 Mock snapshot만 표시한다.
6. 창을 추가할 때 배타성, world input, minimum/default size, close-on-escape, screenshot stage, Editor test를 함께 추가한다.
7. 시각 장식보다 Information Architecture → Window Hierarchy → Position → Size → Interaction → Style 순서로 결정한다.

LIFE AGAIN의 UI는 게임 자체가 아니라, 사람·도시·회사·직업·집·경제·관계가 움직이는 세계를 이해하고 조작하는 조용한 인터페이스다.
