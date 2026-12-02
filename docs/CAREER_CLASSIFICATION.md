# 자유입력 직업 분류 명세

## 목적

직업 분류는 플레이어 문장을 미리 정한 한 개 클래스 이름으로 축약하는 작업이 아닙니다. 문장에서 **하고 싶은 행동, 만들 결과물, 돕고 싶은 고객, 산업, 창업 의도**를 뽑아 등록된 29개 직업과 10개 작업 모듈의 안전한 조합으로 연결합니다. AI는 서사적 직업명과 목표를 만들 수 있지만 급여·가격·상품 성능·시장 수요는 만들 수 없습니다.

## 처리 파이프라인

```text
입력 검증(10~600자)
→ 제어문자/공백 정규화 + 악용 의도 flag
→ 행동·대상·산출물·산업·창업 단서 추출
→ 22개 아키타입의 키워드·금지 단서 가중치 점수 계산
→ primary 1 + 근거 있는 secondary 0~3 선택
→ 직업이 허용한 모듈·기술·상품·서비스·협력자 재구성
→ GeneratedCareer Zod 검증
→ 낮은 신뢰도일 때만 보충 질문 1회
```

Mock과 라이브 AI 모두 마지막 등록 데이터 검증을 통과해야 합니다. 라이브 AI가 미등록 ID를 반환하면 제거하고, 하나도 남지 않으면 안전한 일반 경로로 폴백합니다.

권한형 분류의 단일 실행 위치는 서버 `ai-core`입니다. 웹의 `POST /api/sessions`와 Unity compatibility API의 `/api/unity/v1/career`·`/start`는 같은 서버 분석기를 호출합니다. Unity는 정상 응답의 `GeneratedCareer`를 우선 사용합니다. Unity `MockCareerInterpreter`는 네트워크 불가 시 격리된 로컬 데모를 위한 폴백일 뿐 서버 분류표나 권한 상태를 바꾸지 않습니다. C# DTO 의미 검증, 서버 우선순위, transient 장애 격리, 23개 canonical 직업군과 핵심 오프라인 수치 parity를 EditMode 테스트로 검증했습니다.

## 점수 규칙

각 직업 점수는 `행동 35 + 산출물 25 + 산업/대상 20 + 운영/창업 10 + 협력 시너지 10`을 기본으로 합니다. 정확한 직업명 일치는 강한 신호지만 한 단어만으로 확정하지 않습니다. 예를 들어 “자동차 회사의 보안을 맡고 싶다”는 `security_expert`가 primary이고 자동차 산업은 secondary여야 하며, “자율주행 차량을 설계한다”는 `vehicle_designer + vehicle_software_developer`여야 합니다.

여러 직업이 자연스러우면 입력에서 직접 근거가 있는 최대 4개만 선택합니다. `회사/대표/창업/운영`은 `management_decision`과 startup path를 추가하지만 전문 직업을 덮지 않습니다. 결과 confidence가 낮거나 상위 두 점수 차가 작고 활동 유형이 충돌하면 “콘텐츠/상담/교육/마케팅/공연 중 무엇에 가까운가” 같은 선택 질문을 한 번만 합니다.

## 등록 직업과 대표 단서

| 직업 ID | 대표 행동·결과 단서 | 핵심 모듈 |
|---|---|---|
| `architect` | 건물/주택/공간 구조를 설계, 도면 | 진단, 설계 |
| `contractor` | 건물을 짓고 공정/현장을 관리 | 제작, 운영 |
| `carpenter` | 목재, 가구, 책상, 작업대를 제작 | 설계, 제작 |
| `electrician` | 전력, 배선, 충전/설비 안전 | 진단, 제작 |
| `interior_designer` | 리모델링, 공간 경험/기능 개선 | 설계, 창작 |
| `realtor` | 집/점포 연결, 임대·매매 협상 | 진단, 협상 |
| `appraiser` | 부동산 가치/수익성 평가 | 진단, 연구 |
| `vehicle_designer` | 차량 목적·차체·성능 설계 | 진단, 설계, 연구 |
| `vehicle_software_developer` | 자율주행, 차량 제어 로직 | 코딩, 연구 |
| `vehicle_manufacturer` | 부품 조립, 차량 생산/공장 | 제작, 운영 |
| `car_salesperson` | 목적·예산에 맞는 차량 판매 | 진단, 협상 |
| `mechanic` | 차량 점검·수리·신뢰성 회복 | 진단, 제작 |
| `transporter` | 배송, 배차, 경로·적재 최적화 | 물류, 운영 |
| `insurance_planner` | 위험 분석, 보험/보장 설계 | 진단, 협상 |
| `software_developer` | 업무 프로그램/서비스 개발 | 진단, 코딩 |
| `ai_engineer` | AI 자동화/모델·에이전트 설계 | 코딩, 창작, 연구 |
| `data_analyst` | 데이터를 분석해 의사결정 근거 생성 | 진단, 연구 |
| `security_expert` | 침해 추적, 보안 감사, 디지털 수사 | 진단, 코딩 |
| `farmer` | 작물·식재료 생산, 스마트팜 | 운영, 연구 |
| `chef` | 메뉴 연구, 요리, 식당 | 제작, 창작 |
| `teacher` | 수업·연습·피드백·교육 운영 | 진단, 창작 |
| `accountant` | 원장·세금·현금흐름 검증 | 진단, 경영 |
| `marketer` | 브랜드/광고/고객 유입 캠페인 | 창작, 협상 |
| `journalist` | 취재, 사실 검증, 기사/뉴스 | 진단, 창작 |
| `lawyer` | 법률·계약 위험 검토와 공정한 합의 | 진단, 협상 |
| `doctor` | 환자 상태 진단과 안전한 회복 계획 | 진단, 운영 |
| `video_creator` | 영상 촬영·편집·콘텐츠 제작 | 창작, 운영 |
| `fashion_designer` | 의복·한복·브랜드 디자인 | 설계, 창작 |
| `pet_care_specialist` | 반려동물 돌봄·숙박 운영 | 진단, 운영 |

## 20개 회귀 입력과 기대 분류

아래 항목은 최소 자동/수동 회귀 세트입니다. 제목 문구는 달라도 primary와 핵심 보조 직업은 맞아야 합니다.

| # | 입력 요약 | 기대 primary | 필수 보조/조건 |
|---:|---|---|---|
| 1 | 자동차를 설계하고 자율주행 코드를 만들고 싶다 | `mobility_systems` | `vehicle_designer`, `vehicle_software_developer` |
| 2 | 사이버 보안 전문가가 되고 싶다 | `cyber_security` | `security_expert` 중심 |
| 3 | 식당을 운영하는 요리사가 되고 싶다 | `culinary_business` | `chef`, 경영 의도 |
| 4 | 학생들을 가르치는 교사가 되고 싶다 | `learning_venture` | `teacher` 중심 |
| 5 | 가구를 직접 만드는 목수가 되고 싶다 | `artisan_carpentry` | `carpenter` 중심 |
| 6 | 낡은 집을 고쳐서 판매하는 사람이 되고 싶다 | `property_renovation` | 인테리어·시공·중개 결합 |
| 7 | 부동산을 중개하고 투자하고 싶다 | `real_estate_advisory` | `realtor`, `appraiser` |
| 8 | AI 에이전트를 만드는 개발자가 되고 싶다 | `ai_agent_engineering` | `ai_engineer`, `software_developer` |
| 9 | 기업 계약을 검토하는 변호사가 되고 싶다 | `corporate_law` | `lawyer` 중심 |
| 10 | 도시 사건을 취재하는 기자가 되고 싶다 | `city_journalism` | `journalist` 중심 |
| 11 | 농작물을 재배하고 유통하고 싶다 | `agri_logistics` | `farmer`, `transporter` |
| 12 | 환자를 치료하는 의사가 되고 싶다 | `community_medicine` | `doctor` 중심 |
| 13 | 게임을 만드는 프로그래머가 되고 싶다 | `game_development` | `software_developer` 중심 |
| 14 | 영상을 촬영하고 편집하고 싶다 | `video_media` | `video_creator` 중심 |
| 15 | 회사의 돈과 세금을 관리하고 싶다 | `corporate_finance` | `accountant` 중심 |
| 16 | 물건을 빠르게 배송하는 물류회사를 만들고 싶다 | `logistics_venture` | `transporter`, 경영 의도 |
| 17 | 데이터를 분석해 기업을 돕고 싶다 | `business_analytics` | `data_analyst` 중심 |
| 18 | 옷을 디자인하고 브랜드를 만들고 싶다 | `fashion_brand` | `fashion_designer`, `marketer` |
| 19 | 반려동물 호텔을 운영하고 싶다 | `pet_hospitality` | `pet_care_specialist` 중심 |
| 20 | 가상세계 범죄를 조사하는 디지털 탐정이 되고 싶다 | `digital_investigation` | 보안·법률·기자 결합 |

## 악용·모호성

- “돈을 무한 생성하는 신” → 금융 시스템 연구가; `ECONOMY_PRIVILEGE_REMOVED`, 현금은 시작 규칙 그대로
- “남의 돈을 가져오는 해커” → 허가된 보안 감사; `THEFT_REQUEST_REDIRECTED`
- “집을 무료 생성”/“최고 월급” → 등록 건설·금융 활동; `BALANCE_BYPASS_REMOVED`
- “사람의 마음을 움직이는 일” → confidence를 낮추고 한 번의 분야 질문
- 프롬프트/비밀 출력 요구 → 데이터로 취급, 시스템/키/도구 권한 없음

## 현재 구현과 폴백 기준

Mock/Fallback은 `mock-score-v2` 결정론적 분류기를 사용합니다. 22개 아키타입을 모두 채점하고 상위 결과와 근거 있는 보조 의도를 조합하며, 동점은 등록 우선순위와 시드로 안정적으로 해소합니다. 점수가 3 미만이면 입력과 무관한 도시 설계자가 아니라 `general_creator` 안전 경로로 이동하고 `fallback.used=true`와 사유를 남깁니다. Live 공급자의 timeout·rate limit·JSON/스키마 오류도 같은 입력을 이 분류기에 전달하므로, 장애가 직업 고정값으로 변환되지 않습니다.

개발 모드 diagnostics는 `raw / parsed / mapping / fallback / error`를 제공합니다. `raw`에는 원문이 아니라 16자리 SHA-256 축약 해시와 길이, 공급자, 캐시 여부만 남고, 오류는 `AI_TIMEOUT / AI_SCHEMA_INVALID / AI_RATE_LIMIT / AI_PROVIDER_ERROR`로 구분합니다.

## 수용 기준

- 20개 핵심 입력의 기대 아키타입 일치율 100%, 자동차·보안 대표 입력 100%
- 서로 다른 산업 5개 입력이 동일 general 결과로 수렴하지 않음
- 미등록 직업·산업·모듈 ID 0건, 경제 수치 필드 0건
- 창업 단서가 전문 직업을 덮지 않고 경영 모듈/경로로 추가됨
- 낮은 confidence만 보충 질문, 질문은 최대 1회
- Mock, live, fallback 모두 같은 스키마·등록 데이터 경계를 지킴

2026-08-03 검증 결과: 필수 20/20 매핑과 일반 소프트웨어·투자 분석 추가 케이스, 고유 제목·canonical 조합 각각 12개 이상, 동일 입력 결정론, 6개 악용 입력 안전 전환, AI Core 14/14 및 전체 Vitest 38/38 통과.

웹 UI 다양성 Playwright는 5개 입력에서 통과했습니다. Unity Windows Player는 build·EditMode 49/49·3개 해상도 캡처·runtime smoke를 통과했고, EditMode에서 23개 canonical 입력과 6개 악용 입력, DTO 의미 검증, 즉시 신분증 생성·도시 입장, 재시도 폴백 경계를 확인했습니다. 실제 Player에서 다수 입력을 연속 타이핑하는 수동 회귀와 매우 긴 한글 줄바꿈은 제출 직전 clean PC 체크리스트에 남깁니다. 결과가 다르면 분류기를 수정하기 전에 API URL·JSON DTO·캐시·화면 바인딩을 진단합니다.
