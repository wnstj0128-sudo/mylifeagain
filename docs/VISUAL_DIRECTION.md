# LIFE AGAIN 비주얼 디렉션

기준일: 2026-08-05  
목표: **현대적인 생활형 도시 MMORPG + 인생 시뮬레이션 + 절제된 근미래 기술**

## 1. 한 문장 방향

따뜻하고 현실적인 도시에서 사람, 회사, 집, 자동차가 실제 생활의 흔적으로 남고, 절제된 게임 UI가 그 세계를 조용히 보조한다.

LIFE AGAIN은 중세 판타지, cyberpunk, 우주 SF, Minecraft/voxel, SaaS dashboard가 아니다. 화면의 중심은 도시와 캐릭터이며, UI는 가상 사회를 이해하고 행동하기 위한 도구다.

## 2. 목표 인상

- 현대적이지만 차갑지 않음
- 도시적이지만 인간 중심
- 세련됐지만 정보를 과시하지 않음
- 약간 미래적이지만 neon/cyan에 의존하지 않음
- 생활형 MMORPG의 친근함과 사회 시뮬레이션의 인과성이 함께 보임
- 회사, 주택, 자동차, 직업별 공간을 silhouette만으로 어느 정도 구분 가능

사용자가 접속했을 때 “관리 화면을 열었다”가 아니라 “내가 살던 다른 세계로 돌아왔다”는 인상을 목표로 한다.

## 3. 현재 구현과 목표의 차이

현재 Unity Player에는 절차 생성 탑다운 월드, 이동·충돌, 12명 NPC, 건물, 차량, 이름표, 퀘스트 마커와 World-first HUD가 있다. HUD는 warm charcoal, 얇은 border, muted teal, rounded surface로 개선됐다.

그러나 월드의 캐릭터와 건물은 아직 큰 픽셀 사각형 조합이며, 1280 캡처에서 NPC·직업 이름표가 중앙에 겹친다. 이 상태는 플레이 가능한 prototype이지만 사용자가 요구한 **stylized semi-realistic modern urban MMORPG** 최종 아트가 아니다. 현재 아트를 완료 상태로 표현하지 않는다.

전환 우선순위:

1. UI window 구조와 Safe View 안정화
2. world label 거리·충돌·화면 경계 처리
3. 캐릭터 silhouette와 방향/idle/walk 개선
4. 건물 facade·창·문·지붕·간판 다양화
5. 도로 곡선, 골목, 광장, street props로 직각 grid 반복 감소
6. 회사·집·자동차가 실제 상태와 연동되어 월드에 남는 표현

## 4. UI Visual Language

### 색상

| 의미 | 권장 계열 | 사용 |
|---|---|---|
| Background | deep charcoal / warm dark gray | dim, panel 뒤 기반 |
| Surface | warm dark gray | HUD, drawer, window |
| Primary text | off-white | 제목, 핵심 행동 |
| Secondary text | soft gray | 설명, caption |
| Interaction | muted teal / mint | 선택, 연결, focus |
| Warning | amber | 위험·기회·확인 필요 |
| Danger | soft red | 실패·손실·파괴적 행동 |
| Success | natural green | 완료·회복·안전 |
| Finance | restrained blue | 은행·주식의 근거 정보 |
| Social | warm purple/orange | 관계·문화·사회적 사건 |

강조색은 의미가 있을 때만 사용한다. 모든 창을 mint, cyan, neon, gradient로 칠하지 않는다.

### Material

- Surface opacity: 80~95%
- Corner radius: 8~16px 상당
- Border: 1px 수준의 저대비 선
- Shadow: 3~6px 상당의 약한 깊이
- Glass: 배경 문맥 보조에만 제한적으로 사용
- Card 안에 Card를 반복하지 않음

현재 `GameHud`는 10~12 radius의 procedural rounded texture, warm charcoal surface, 얇은 border와 shadow를 사용한다. 이는 Unity 기본 box보다 개선됐지만, IMGUI에서 uGUI/UI Toolkit으로 옮길 때도 같은 시각 계층을 유지해야 한다.

### Typography

| 단계 | 역할 |
|---|---|
| Display | LIFE AGAIN, 큰 인생 전환 연출 |
| Heading | 창 제목, 직업명, 현재 퀘스트 |
| Body | 설명, 대화, 계약 내용 |
| Caption | 보조 정보, 단축키, 출처 |
| Numeric | 현금, 평판, 수익·손실 |

한 화면에서 4~5단계를 넘기지 않는다. 한글 가독성을 우선하고, 외부 라이선스가 불명확한 폰트를 번들하지 않는다. 수익과 손실은 색뿐 아니라 `▲/▼`, `+/−`, 텍스트 라벨을 함께 사용한다.

### Icon

- emoji 금지
- clean modern, thin/medium stroke
- 동일 perspective와 stroke width
- 자체 제작 SVG/Icon Atlas 또는 라이선스가 명확한 단일 체계
- 현재 text-only hotbar는 임시 상태이며 icon atlas는 미구현

## 5. World-first Composition

기본 플레이에서 UI 영구 면적은 25% 미만, 중앙 Safe View는 약 50% 이상을 유지한다. 현재 `WorldHudLayout`은 기준 1280에서 영구 HUD 18.33%, Safe View 53.47%로 계산된다.

상시 배치:

- 좌상단: identity와 생활 상태
- 상단 중앙: 지역·도시 시간의 짧은 pill
- 우상단: 목표 최대 1~3개
- 좌하단: 최근 기록 2~3줄
- 하단 중앙: 얇은 hotbar
- 근접 시에만: E context prompt

화면 중앙 약 50%에는 상시 큰 panel, news, inventory, company, ranking을 두지 않는다. Main window를 열어도 player와 배경이 가능한 한 보이게 하며, right drawer가 열릴 때는 camera target을 아주 천천히 왼쪽으로 보정하는 방식을 향후 검토한다.

## 6. 월드 카메라

- 기본: 약간 높은 3/4 view
- 플레이어를 정중앙에 고정하기보다 이동 방향과 UI dock을 고려한 여유 제공
- 줌 단계 제공 가능, 급격한 zoom 금지
- right-docked main open/close camera offset은 부드럽게
- character가 panel 뒤로 사라지지 않도록 composition target 조정
- screen shake는 중요한 작업/사건에만 제한

현재 카메라는 탑다운 추적이며 right-docked main-only에서 +3.4, main+drawer에서 +5.2 world unit의 X composition target을 0.18초 SmoothDamp로 적용한다. Drawer-only와 기본 HUD에서는 offset 0이다.

## 7. 도시 공간 문법

도시는 한눈에 산업과 생활의 연결을 읽을 수 있어야 한다.

| 장소 | Silhouette / 재질 | 생활 흔적 |
|---|---|---|
| City Hall / Life Registry | 안정적인 landmark, stone/concrete | 시민 등록, 공공 계약 |
| Bank | 무게감 있는 facade, stone/metal | ATM, 대출 상담 표식 |
| AI Company | glass, metal, 정돈된 조경 | 출퇴근, delivery, server/service activity |
| Car Workshop | 넓은 garage, metal, 산업 조명 | lift, parts, 완성 차량 출고 |
| Wood Workshop | brick/wood, loading bay | 목재, 가구, 운송 |
| Real Estate | street office, warm display window | 매물 안내, 지역 지도 |
| Restaurant / Cafe | warm storefront, awning | table, queue, delivery box |
| Apartment | 반복을 줄인 balcony/window/roof | 주민 출입, 주차, 관리 상태 |
| House | yard, garage, individual facade | 생활·작업·보관의 기능 |
| LIFE HALL | 도시 대표 landmark | Top avatar, comeback story, season ranking |

모든 건물을 같은 회색 cube에 간판만 바꾸는 방식으로 만들지 않는다. Concrete, brick, glass, metal, wood의 roughness와 색 온도를 구분한다.

## 8. 거리와 지역 다양성

필수 street props:

- street light
- bench
- tree와 planter
- traffic light와 crosswalk
- bus stop
- trash bin
- parking line
- delivery box
- cafe table
- bike와 vehicle
- 지역 안내 sign

props는 숫자를 채우기 위해 무작위 배치하지 않는다. 주거지역은 생활·녹지, 산업지역은 loading과 safety, IT 지역은 glass facade와 transit, 상업지역은 storefront와 pedestrian flow를 강조한다.

도로는 모든 구간을 동일한 직각 grid로 만들지 않는다. 주도로, 골목, 광장, 주차, 보행자 길을 구분하고 district boundary를 pavement, tree density, facade로 표현한다.

## 9. 캐릭터 Art Direction

목표는 voxel/block human도 과도한 SD/chibi도 아닌 **stylized semi-realistic**이다.

- 현실보다 단순화한 비율
- 얼굴·머리·상체·하체·신발 silhouette가 읽힘
- idle, 4/8방향 walk, interaction 최소 animation
- subtle contact shadow
- 필요할 때만 약한 outline
- player nameplate는 기본 닉네임 중심, 직업은 근접/선택 시 확장

Avatar customization 목표:

- body
- face
- hair / hair color
- skin
- top / bottom / shoes
- outer
- accessory

옷은 UI 슬롯 그림만 바뀌는 것이 아니라 실제 character model/sprite에 반영한다.

## 10. NPC 다양성

NPC seed는 body, hair, clothes, accessory, age impression을 조합한다. 전원이 같은 body에 머리색만 달라지는 구조를 피한다.

직업 hint 예:

- mechanic: workshop clothing, glove/tool detail
- office worker: business casual
- chef: kitchen clothing
- carpenter: utility wear
- real estate agent: street-office formal casual

직업 고정복을 강제하지 않는다. NPC 성격과 경제 상태가 외형·소지품·이동 목적지에 제한적으로 드러나야 한다.

## 11. 자동차와 상품

- 실존 브랜드 logo와 고유 실루엣 복제 금지
- 목적별 silhouette: family, cargo, sport, off-road, executive, autonomous taxi
- 품질과 내구성은 광택만으로 표현하지 않고 panel fit, light, wheel, cargo module, maintenance 상태로 전달
- 플레이어 제품에는 creator/company mark를 자체 규칙으로 표시
- 구매·납품된 자동차는 실제 NPC 이동 또는 delivery route에 나타남
- 수리·소유 이력 변화가 dirt, repair decal, condition indicator 등에 제한적으로 반영 가능

## 12. 회사와 집의 시각적 성장

회사는 돈 생성 건물이 아니라 실제 생산·고용·판매가 보이는 공간이다.

- 직원 출입과 근무 시간
- 재료 입고와 제품 출고
- 고객 방문과 차량 이동
- 성장 시 facade, sign, activity density 변화
- 침체 시 빈 공간, 줄어든 traffic, 관리 상태 변화

집은 decoration collection이 아니라 recovery, storage, workspace, garage, office, commute를 표현한다.

- 침실: 회복
- 서재/책상: 설계·코딩 정확도
- garage/lift: 자동차 정비·제작
- server room: AI employee/automation slot
- meeting space: 협상·투자

비싼 집은 더 크고 밝기만 한 것이 아니라 기능과 유지비가 함께 보인다.

## 13. UI 화면별 Art Direction

### Onboarding

어두운 장면에서 도시 불빛이 나타나고 AI 안내자가 질문한다. 자유입력과 직업 결과는 게임 내 신분증/인생 등록 문법을 사용한다. 일반 설문 form처럼 보이지 않게 하되 긴 한글과 accessibility를 우선한다.

### Company

대표 제품과 현재 문제를 중심으로 하고 dashboard KPI card 반복을 피한다. 실제 사무실/공장 world view를 배경 문맥으로 남긴다.

### Housing

지도 또는 월드에서 공간을 선택하고 preview, price/rent, commute, facility, utility를 연속적으로 본다. 매물 card grid를 메인 화면으로 사용하지 않는다.

### CITY EXCHANGE

현실 증권 프로그램을 복제하지 않는다. 기업 목록, 실적 근거가 있는 chart, 뉴스·주문을 세 영역으로 정리한다. finance blue는 이 화면에 제한적으로 사용한다.

### Ranking / LIFE HALL

Top 3는 avatar와 title로 월드 안에서 보여주고, 4위 이하는 compact list를 사용한다. 표 전체 화면만으로 끝내지 않는다.

### Character / Inventory

Character는 avatar가 중심이며 career, skill, reputation, life summary를 주변에 둔다. Inventory에만 제한적으로 grid를 사용하고 큰 회색 정사각형 반복을 피한다.

## 14. Motion과 Feedback

- idle: 호흡, 시선, 작은 자세 변화
- walk: 방향과 속도에 맞는 animation
- NPC: 짧은 이동, 대화, 근무 상태 변화
- drawer: 180~250ms slide
- window: 120~180ms fade + slight scale
- toast: slide + fade, 3~5초
- money/reputation: 짧은 floating feedback
- contract/product complete: 1초 안쪽의 명확한 연출
- city news: 화면을 가리지 않는 ticker/toast

과도한 bounce, elastic, glow, 화면 흔들림은 금지한다. 현재 world movement와 button state는 있으나 window/toast animation, floating result, 정교한 idle/walk는 미완료다.

## 15. 이름표와 Context UI

월드에서 거대한 HTML/IMGUI box 대신 작은 context prompt를 사용한다.

```text
E · 대화하기
E · 회사 입장
E · 계약 확인
```

이름표 정책:

- 기본은 이름 1줄
- 근접/선택 시 역할 또는 목표 1줄 추가
- 거리별 alpha와 최소/최대 크기
- 화면 가장자리 clamp 또는 숨김
- 여러 label이 겹치면 quest/target/player 우선
- 화면 내 동시 label 수 제한

현재 캡처에서 nameplate와 role text가 중앙과 우측 경계에서 겹치므로 이 항목은 P0/P1 시각 개선 대상이다.

## 16. 저작권·상표 원칙

- Stardew Valley의 sprite, tile, map layout, UI frame, icon, palette, character, dialogue, music, logo를 추출·tracing·재현하지 않는다.
- Minecraft/voxel block visual을 참고 자산으로 사용하지 않는다.
- 실존 도시 지도, 기업 logo, 자동차 brand silhouette를 모사하지 않는다.
- 외부 asset은 저자, URL, license, 수정, 상업 이용·재배포 조건을 `OPEN_SOURCE_LICENSES.md`에 먼저 기록한다.
- 생성형 asset은 tool/model/date/prompt 개요/사용 위치/사람 검토를 `AI_USAGE_DISCLOSURE.md`에 기록한다.
- `Assets/Art/title-city-concept.png`는 외부 참조 없이 생성한 방향 concept이며 최종 sprite tracing 원본으로 쓰지 않는다.
- 제출 전 Unity `Assets`, `Packages/manifest.json`, Player 배포 폴더를 license 문서와 대조한다.

## 17. 시각 QA

스크린샷 위치: `artifacts/screenshots/unity-ui-redesign/`

필수 해상도:

- 1280×720
- 1920×1080
- 2560×1440
- 추가: 1366×768, 1600×900, 2560×1080, 3440×1440

검토 항목:

- world가 기본 화면의 75% 이상을 유지하는가
- 중앙 player Safe View를 panel이 침범하지 않는가
- 같은 group 창이 둘 이상 열리지 않는가
- text, button, label clipping이 없는가
- character가 panel과 world label에 가리지 않는가
- 건물과 character가 block/cube 반복으로 보이지 않는가
- company/housing/stock 화면이 SaaS dashboard로 보이지 않는가
- 색상, typography, button, icon 체계가 통일됐는가
- 긴 한글과 Windows DPI에서 glyph가 깨지지 않는가
- 외부 저작물·API key·로컬 개인정보가 보이지 않는가

2026-08-05 현재 새 경로에서 사람이 확인한 중간 증거는 1280×720 직업 입력, 직업 결과, 메인 월드 final, NPC 대화, 계약 drawer final, 회사 화면이다. 온보딩은 CTA와 긴 복합 직업명이 안정적으로 보이고, 메인 월드는 HUD 겹침 감소를 보여준다. 동시에 world label 과밀, blocky procedural art, 좁은 계약 drawer의 높은 정보 밀도도 확인된다. 대화와 회사 캡처는 각각 bottom-left context와 right-docked main/camera composition으로 수정되기 전이므로 폐기하고 재캡처해야 한다. 다른 화면과 1920/2560 해상도도 실제 파일 생성·검토 전까지 통과로 기록하지 않는다.

## 18. 완료 정의

아래 조건이 모두 충족될 때 비주얼 방향 적용 완료로 판정한다.

- UI가 아니라 캐릭터와 도시가 첫인상의 중심
- HUD/Window overlap과 clipping 0
- Main/Drawer/Context/Modal/Toast가 공통 manager를 사용
- 창·toast animation이 절제된 규칙으로 통일
- emoji가 아닌 통일 icon atlas 사용
- NPC/character silhouette와 animation 다양성 확보
- building facade/material/silhouette 다양성 확보
- street props와 district identity 확보
- player 제품·회사·집·자동차의 상태가 실제 월드에 반영
- 1280, 1920, 2560 실제 Player screenshot matrix 사람 검토 완료
- 타사 게임이나 브랜드의 trade dress를 복제하지 않음

현재는 UI architecture와 상시 HUD 재배치가 진행된 단계이며, world art·label·미구현 경제 화면까지 완료된 상태는 아니다.
