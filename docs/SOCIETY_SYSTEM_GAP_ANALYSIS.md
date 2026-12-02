# LIFE AGAIN 사회 시스템 GAP 분석

> 감사 기준일: 2026-08-03  
> 범위: `apps/server`, `packages/shared`, `packages/game-data`, `packages/ai-core`, `apps/server/prisma`, `apps/unity/Assets/Scripts`  
> 목적: 마스터 설계와 **현재 실행 코드** 사이의 차이를 확인한다. 기획 문서에만 적힌 기능은 구현으로 계산하지 않는다.

## 1. 판정 기준

| 판정 | 기준 |
|---|---|
| 구현 | 권한형 서버 규칙, 상태 변경, 조회/API, 테스트가 하나의 실행 경로로 연결되어 있다. |
| 부분 구현 | 타입·상수·정적 화면·단일 데모 경로 중 일부만 있고, 반복 가능한 사회 시스템으로는 작동하지 않는다. |
| 미구현 | 해당 도메인의 권한형 엔티티·규칙·상태 전이가 없다. 관련 문자열이나 직업 이름만 있는 경우도 미구현이다. |

이 기준으로 보면 현재 저장소는 **AI 커리어 생성 → 첫 계약 → 차량 설계/제작 → 납품/원장 → 뉴스/관계 → 회사 등록**의 P0 수직 슬라이스다. 사회 전체가 시간에 따라 스스로 순환하는 시뮬레이션은 아직 아니다.

## 2. 핵심 결론

1. 서버의 실행 상태는 `GameEngine.sessions: Map`에만 있다. Prisma 클라이언트는 런타임 서버에서 사용되지 않고 시드 스크립트에서만 사용된다. 서버 재시작 시 세션과 경제 상태를 복구할 수 없다. 근거: `apps/server/src/game-engine.ts:178-188`, `apps/server/src/game-engine.ts:209-216`, `apps/server/prisma/seed.ts:1-3`, 저장소의 런타임 `PrismaClient` 검색 결과 없음.
2. 현재 City Tick은 스케줄러가 아니다. 계약 수락·제품 완성·납품 시 `tick += 1`과 이벤트 잔여 시간 감소만 수행한다. 생산, 소비, 급여, 월세, 대출, 구직, 주식, 랭킹 처리는 없다. 근거: `apps/server/src/game-engine.ts:300`, `:395`, `:539`, `:620-623`.
3. AI 실행 과제는 `career_interpretation`, `city_news` 두 종류뿐이다. NPC의 이직·창업·투자·주택 구매 판단이나 회사 자연어 정책 실행은 없다. 근거: `packages/ai-core/src/provider.ts:3-10`, `packages/ai-core/src/index.ts:9-13`.
4. 숫자 권한을 규칙 엔진에 두는 경계는 이미 잘 잡혀 있다. 커리어 AI 출력에는 급여·생산비·시장수요가 없고, 차량 성능과 금액은 결정론적으로 계산한다. 근거: `packages/shared/src/index.test.ts:9-13`, `apps/server/src/game-engine.ts:543-610`.
5. Unity는 플레이어 이동, 12명 NPC의 시각화, 첫 계약/제품/회사 화면을 제공한다. 그러나 NPC 이동은 고정 anchor 주변의 로컬 랜덤 순찰이며 직장·집·소비 장소를 오가는 시뮬레이션 결과가 아니다. 근거: `apps/unity/Assets/Scripts/World/WorldRuntime.cs:21-35`, `:294-317`, `:354-385`.
6. 현재 Prisma 스키마는 유용한 기반이지만 관계형 사회 스키마는 아니다. 11개 모델이 있으나 외래키 관계가 없고, 관계·기억·제품 이력·도시 상태의 많은 부분이 JSON 문자열이다. Job, Employment, Property, Lease, Bank, Loan, Stock, Portfolio, District, Government, Ranking 모델은 없다. 근거: `apps/server/prisma/schema.prisma:10-193`.
7. Unity에는 서버 장애 시 첫 수직 슬라이스를 계속 보여 주기 위한 로컬 경제 복제본이 있다. 차량 계산뿐 아니라 개인 현금, 사회기금, 제품, 납품 보상, 회사 설립을 로컬에서 변경한다. 데모 복구에는 유용하지만 서버 상태와 재합칠 수 없는 별도 authority fork이므로 MMORPG 운영 경로로 확장하면 안 된다. 근거: `apps/unity/Assets/Scripts/Core/GameModels.cs:524-619`, `:749-829`, `apps/unity/Assets/Scripts/Core/SecondLifeGame.cs:408-426`.

## 3. 현재 실제 연결 흐름

```mermaid
flowchart LR
    Dream[플레이어 삶의 문장] --> CareerAI[AI 커리어 해석]
    CareerAI --> CareerRules[등록 직업/모듈 allowlist]
    CareerRules --> Contract[고정 첫 계약]
    Contract --> VehicleRules[결정론적 차량 설계]
    VehicleRules --> MaterialDebit[개인 현금 → 재료시장 계정]
    VehicleRules --> Product[제품 인스턴스]
    Product --> Delivery[NPC 고객 납품]
    Delivery --> Payment[NPC 현금 → 플레이어 + 사회기금]
    Delivery --> Relation[NPC 목표/기억/신뢰]
    Delivery --> NewsAI[근거 기반 AI 뉴스]
    Payment --> Startup[개인 현금 → 회사 + 등록비]
```

실제로 연결된 인과는 다음과 같다.

- 설계 선택 → 차량 성능·생산비 → 개인 현금 차감 → 제품 생성
- NPC 계약 자금 → 플레이어 순보상 + 사회기금 거래세
- 제품 납품 → 소유 이력 + NPC 목표/기억/관계 + 근거 ID가 있는 뉴스 + Life Event
- 개인 자본금 → 회사 현금 + 사회기금 등록비 + 창업 Life Event

아직 연결되지 않은 핵심 고리는 다음과 같다.

- 제품 판매 → 회사 매출/원가/이익
- 회사 성장 → Job Posting/고용/급여
- 급여 → 가계 소비/저축/주거 선택
- 고용·인구 이동 → District 수요/월세/부동산 가격
- 회사 실적 → 기업가치/주가/배당
- 세금 → Government 예산/복지/공공 프로젝트
- 모든 결과 → 다차원 Ranking/LIFE RANK

## 4. 필수 사회 시스템 상태표

| 시스템 | 판정 | 현재 실행 코드 | 마스터 설계 대비 핵심 GAP |
|---|---|---|---|
| Person | 부분 구현 | Player/NPC 상태, 12명 고정 시드, 현금·부채·목표·기억·관계 일부 | Household, 계좌/자산 통합, 고용·주거 계약, 일반 NPC 의사결정, 영속화 없음 |
| Job | 부분 구현 | 29개 정적 ProfessionDefinition과 공통 Work Module | Job 시장 엔티티, 수요/공급, 공고, 지원, 고용, 이직, 평균 급여 없음 |
| Company | 부분 구현 | 플레이어 1인 회사 등록과 자본금 분개 | 직원, 채용, 생산, 재고, 매출·비용 결산, 부채, NPC 회사, 파산 없음 |
| Product | 부분 구현 | 10개 타입, 차량 1종의 결정론적 제작/납품/이력 | 범용 생산 BOM·재고·가격·시장 수요·회사 실적 반영 없음 |
| Consumption | 미구현 | 첫 계약 NPC가 제품 대금을 한 번 지불 | 생활 욕구, 예산 배분, 반복 구매, 재고 소진, 수요지수 없음 |
| Salary | 미구현 | 계약 작업자 보상만 존재 | Employment, Payroll, 원천세, 체불, 임금 수요/공급 조정 없음 |
| Housing | 부분 구현 | 평균 월세/공실률 상수, 공간 효과 상수, 읽기 전용 Home 화면 | Property, 소유권, Lease, 월세 청구·연체, 이사, 통근, 가격 형성 없음 |
| Bank | 미구현 | 원장 계정 ID만 존재 | Bank/BankAccount, 예금, 신용점수, Loan/Mortgage, 이자·연체 없음 |
| Stock | 미구현 | 투자 직업/키워드만 등록 | Listing, Share, Order/Trade, Portfolio, 실적 기반 가격·배당 없음 |
| District | 부분 구현 | 7개 정적 지역과 prosperity/footTraffic | DB 엔티티, 인구·일자리·기업·주택 집계, 가격/이동 피드백 없음 |
| Government | 부분 구현 | socialFund 숫자와 거래세/등록비 유입 | 정부 계정, 예산, 세출, 복지, 공공 일자리/임대, 정책 없음 |
| Ranking | 미구현 | Life Event 기록만 존재 | LIFE RANK 7축, 세부 랭킹, 시즌 스냅샷, LIFE HALL 없음 |

## 5. 시스템별 상세 GAP

### 5.1 Person — 부분 구현

현재 구현:

- `PlayerState`는 정체성, 커리어, 현금, 에너지, 평판, 목표, 제품, Life Event를 가진다. `packages/shared/src/index.ts:229-241`.
- `NpcAgentState`는 직업, 기술, 돈, 부채, 에너지, 위험선호, 목표, 관계, 기억, 최근 사건, 선택적 employer/business/property ID를 가진다. `packages/shared/src/index.ts:243-263`.
- 서버는 고정 seed로 12명을 생성한다. `apps/server/src/game-engine.ts:60-155`.
- 납품 시 계약 NPC의 현금·목표·기억·최근 사건·관계 신뢰가 실제로 변한다. `apps/server/src/game-engine.ts:469-497`.
- Unity는 서버에서 받은 NPC의 이름·직업·현재 목표만 월드 표현에 반영한다. `apps/unity/Assets/Scripts/Core/GameModels.cs:188-194`, `apps/unity/Assets/Scripts/World/WorldRuntime.cs:329-337`.

공급자/수요자/돈 흐름:

- 현재 공급자는 플레이어 작업자, 현재 수요자는 첫 번째 NPC 계약자 한 명이다.
- NPC 현금이 계약 보상의 출처다. 플레이어와 사회기금으로 이동하며, 생성되는 돈은 없다.
- 일반 NPC의 노동 공급, 소비 수요, 주택 수요는 아직 계산되지 않는다.

AI와 Rule 경계:

- 현재 NPC 목표/행동 선택에 AI는 호출되지 않는다.
- 납품 결과의 현금·관계 수치는 Rule Engine이 직접 변경한다. 이 경계는 유지해야 한다.
- 목표 전환, 이직/창업/집 구매 같은 고영향 선택만 향후 AI Action Proposal 대상이어야 한다.

주요 GAP:

- Player와 NPC를 공통 `Person` 경제 주체로 다루는 영속 모델과 계좌 연결
- Household, 생활비, 고용, 주거, 자산/부채, 사회적 지위
- Need Engine → 저비용 Rule Planner → 중요도 판정 → 제한적 AI 제안
- 기억 원문 JSON 대신 구조화된 `MemoryEvent`와 요약 버전

### 5.2 Job — 부분 구현

현재 구현:

- `ProfessionDefinition`에 industry, workModules, requiredSkills, inputResources, outputProducts/services, demandTriggers, collaborators, startupPaths, npcAllowed가 있다. `packages/shared/src/index.ts:114-128`.
- 정적 레지스트리에 29개 직업이 등록되어 모든 직업이 NPC 허용이다. `packages/game-data/src/index.ts:28-60`; 검증은 `packages/game-data/src/index.test.ts:5-20`.
- 자유 문장을 등록 직업 ID와 공통 작업 모듈로 제한하는 커리어 해석이 있다. `packages/ai-core/src/agents.ts:70-96`, `:144-161`.

공급자/수요자/돈 흐름:

- 직업 정의는 노동 공급자가 아니라 콘텐츠 카탈로그다.
- 노동 수요자인 Company가 Job Posting을 생성하지 않는다.
- 고용계약과 급여 지급이 없으므로 노동시장 돈 흐름은 0이다.

AI와 Rule 경계:

- AI는 플레이어의 희망을 직업 후보로 해석한다.
- 등록 ID, 가능한 모듈, 기술, 생산물은 allowlist Rule이 정한다.
- 향후 AI 면접은 평가 근거/대화만 제안하고 합격 가능성 범위, 임금 밴드, 차별 방지, 실제 채용은 Rule이 처리해야 한다.

주요 GAP:

- `Job`, `JobMarketMetric`, `JobPosting`, `JobApplication`, `Employment`, `SkillProgress`
- laborDemand, laborSupply, averageSalary, jobOpenings의 Tick 집계
- 채용 → 성과 → 승진/이직/해고 → 실업/재교육
- 직업 생산성과 회사 주문/생산 계획의 연결

### 5.3 Company — 부분 구현

현재 구현:

- 서버는 개인 현금 3,000 CC를 차감하고 회사 현금 2,700 CC와 사회기금 등록비 300 CC를 분개한다. `apps/server/src/game-engine.ts:423-458`.
- 런타임 `PlayerState.company`에는 id/name/cash/brandReputation만 노출된다. `packages/shared/src/index.ts:238`.
- Prisma `Company`에는 assets, debt, revenue, netIncome, 만족도, 생산/연구/보안, 점유율 필드도 있으나 런타임 CRUD와 연결되지 않는다. `apps/server/prisma/schema.prisma:38-56`.
- Unity 회사 화면은 등록과 현재 현금/브랜드 표시까지만 한다. `apps/unity/Assets/Scripts/UI/GameHud.cs:469-496`.

공급자/수요자/돈 흐름:

- 소유자는 자본금을 공급하고 회사가 이를 받는다.
- 등록비는 사회기금으로 간다.
- 회사가 제품을 생산·판매하지 않으므로 이후 매출, 비용, 급여, 대출, 세금 흐름은 없다.

AI와 Rule 경계:

- “AI 직원 지침”은 화면 문구/다음 목표일 뿐 실행 가능한 정책으로 변환되지 않는다.
- 향후 AI는 자연어를 허용된 `CompanyPolicyProposal`로 변환한다.
- 가격, 고객 세그먼트 예산, 안전 하한, 채용 수, 현금 지출은 Rule이 검증하고 실행해야 한다.

주요 GAP:

- NPC 회사와 법인 소유 계좌
- Employee/Role/Org policy, 채용·성과·만족도
- SupplierOrder → Inventory → ProductionBatch → ProductOffer → Sale
- 매출/COGS/급여/임대료/이자/세금 → CorporateResult
- 지급불능, 구조조정, 파산/재기

### 5.4 Product — 부분 구현

현재 구현:

- 10개 `PRODUCT_TYPES`가 있고 기준 원가와 효과가 정의된다. `packages/game-data/src/index.ts:107-118`.
- `ProductInstance`는 품질, 신뢰성, 효율, 내구성, 명성, 재료, 테스트, 소유/정비 이력을 가진다. `packages/shared/src/index.ts:137-155`.
- 차량 한 종류는 플레이어 선택으로 성능과 생산비가 결정되고, 비용이 재료시장 계정으로 이동한 뒤 제품이 생성된다. `apps/server/src/game-engine.ts:324-380`, `:543-610`.
- 납품 후 소유 이력과 도시 뉴스 근거가 남는다. `apps/server/src/game-engine.ts:483-520`.

공급자/수요자/돈 흐름:

- 현재 공급자는 플레이어 개인이며, 수요자는 고정 계약 NPC다.
- 재료시장은 실재 재고나 공급 회사가 아니라 원장 account ID다.
- 회사가 설립된 뒤 제품을 만들면 companyId를 붙일 수 있으나, 현재 튜토리얼 순서는 제품 납품 후 창업이라 첫 제품은 회사 실적에 귀속되지 않는다. `apps/server/src/game-engine.ts:353`, `apps/server/test/unity-api.test.ts:138-139`.

AI와 Rule 경계:

- 자유 지시문은 현재 몇 개 키워드 보너스만 준다. 최종 성능/비용은 Rule이 계산한다. `apps/server/src/game-engine.ts:582-607`.
- 이 원칙은 적절하지만 범용 제품 DSL/BOM과 정책 검증으로 확장해야 한다.

주요 GAP:

- ProductDefinition/BOM/Recipe, 재료 재고, 공급업체, 생산량·리드타임
- Offer/가격/채널, 고객 적합도, 반품·결함·리콜
- 실제 판매량 → 회사 매출/브랜드/주가
- 제품 효용 → 물류 생산성/소비자 생활/지역경제 수치

### 5.5 Consumption — 미구현

현재 구현에 가장 가까운 것은 첫 NPC가 계약 보상을 지불하고 제품을 취득하는 단일 납품이다. `apps/server/src/game-engine.ts:471-483`. 이는 정해진 퀘스트 정산이며 생활 소비 시장은 아니다.

필요한 구조:

- 공급자: 제품/서비스 Offer를 가진 Company, 자영업 Person, 제한적 공공 공급자
- 수요자: Person/Household/Company/Government
- 돈 흐름: 소비자 계좌 → 판매자 계좌 + 판매세; 판매자의 재고 감소
- 영향: 기업 매출 → 생산/채용 → 급여 → 다음 소비, 품절/가격 → 대체재/지역 이동
- AI: 브랜드 선호나 중요한 고가 구매 이유를 설명; Rule: 예산, 필요도, 재고, 가격, 거래 실행

필수 엔티티는 `NeedBudget`, `MarketOffer`, `PurchaseOrder`, `Sale`, `InventoryLot`, `ConsumptionRecord`, `MarketMetric`이다.

### 5.6 Salary — 미구현

`Contract.reward`와 납품 작업자 정산은 존재하지만 Employment에 따른 반복 급여가 아니다. 근거: `packages/shared/src/index.ts:168-185`, `apps/server/src/game-engine.ts:473-482`. 저장소의 런타임/Prisma에 Salary, Wage, Payroll, Employment 모델이 없다.

필요한 구조:

- 공급자: Company/Government의 급여 예산과 일자리
- 수요자: 노동을 제공하는 Person
- 돈 흐름: 고용주 운영계좌 → Person 계좌 + 원천세/사회기금
- 영향: 회사 현금/직원 만족/가계 소비/대출상환/주거 선택
- AI: 협상 문장·이직 의도; Rule: 임금 밴드, 계약, 근무일, 지급 가능성, 실제 송금

급여 체불은 즉시 게임오버가 아니라 직원 이탈, 신뢰 하락, 채무, 공공 지원/조정 경로로 이어져야 한다.

### 5.7 Housing — 부분 구현

현재 구현:

- CityState에 `averageRent`, `vacancyRate`가 초기 상수로 있다. `packages/shared/src/index.ts:265-281`, `packages/game-data/src/index.ts:205-220`.
- 침실·서재·작업실·사무실·차고·서버실 공간 효과와 upkeep 상수가 있다. `packages/game-data/src/index.ts:196-203`.
- Unity Home 화면은 공간 효과와 “일 유지비”를 표시하지만 선택·계약·지급 버튼은 없다. `apps/unity/Assets/Scripts/UI/GameHud.cs:457-467`.
- Unity `CityDto`는 tick/socialFund/activeEvent만 선언하므로 서버의 averageRent/vacancyRate도 현재 클라이언트 상태로 사용하지 않는다. `apps/unity/Assets/Scripts/Core/GameModels.cs:173-179`.
- NPC에 optional `propertyId`가 있으나 seed에서 설정하지 않으며 `Property` Prisma 모델도 없다. `packages/shared/src/index.ts:262`, `apps/server/prisma/schema.prisma:58-84`.

필요한 구조:

- 공급자: Property owner/landlord/Government public housing
- 수요자: Person/Household/Company
- 돈 흐름: 보증금/월세/관리비 → 소유자·관리 계정; Mortgage 상환 → Bank
- 영향: 회복/저장/작업능력/통근 → 생산성; 지역 수요/공실 → 임대료·가격·건설
- AI: 이사/구매 같은 고영향 선호 제안; Rule: 소득 대비 부담률, 매물, 계약, 지급/연체

### 5.8 Bank — 미구현

현재 `LedgerEntry.accountId`는 분개 대상 식별자일 뿐 은행 계좌, 예금, 신용, 대출 상품이 아니다. `packages/shared/src/index.ts:157-166`, `apps/server/src/game-engine.ts:663-683`. `INDUSTRY_CHAINS.housing`의 `banking` 문자열은 설계 힌트일 뿐 실행 시스템이 아니다. `packages/game-data/src/index.ts:228-231`.

필요한 구조:

- 공급자: Bank의 예금/대출 상품과 유동성
- 수요자: Person/Company의 결제·대출·Mortgage 수요
- 돈 흐름: 예금, 대출 원금, 이자, 연체료, 손실충당금
- 영향: 신용 → 주거/창업 가능성, 가계부채 → 소비, 기업금융 → 생산/고용
- AI: 대출 목적/협상 설명; Rule: 신용점수, LTV/DSR에 해당하는 단순 한도, 이율, 원리금, 연체

### 5.9 Stock — 미구현

투자 커리어 archetype과 finance industry는 있으나 Stock/Listing/Portfolio/Trade/Price 모델·규칙·API·Unity 화면은 없다. 직업 콘텐츠와 시장 구현을 구분해야 한다. 근거: `packages/game-data/src/index.ts:170-171`; 현재 API mutation 목록 `apps/server/src/app.ts:177-235`.

필요한 구조:

- 공급자: 상장 Company의 발행 주식, 기존 보유자의 매도 주문
- 수요자: Person/Company 투자자의 매수 주문
- 돈 흐름: 구매자 현금 ↔ 판매자 현금/주식; IPO 자금 → 회사; 배당 → 주주
- 영향: 실적·부채·성장·시장점유율·품질·평판·뉴스 → fundamental value; 거래 수급은 제한된 편차만 허용
- AI: 뉴스 요약·투자 성향·중요 매매 이유; Rule: 주문, 보유량, 체결, 가격 밴드, 현금/주식 이동

### 5.10 District — 부분 구현

현재 구현:

- 7개 정적 지역에 name, specialty, prosperity, footTraffic, color가 있다. `packages/shared/src/index.ts:272-279`, `packages/game-data/src/index.ts:212-220`.
- 값은 Tick에서 변하지 않는다. `advanceCity`는 tick과 이벤트 잔여 시간만 변경한다. `apps/server/src/game-engine.ts:620-623`.
- Prisma에는 District가 없고 `CitySnapshot.stateJson`에 전체 상태를 넣을 수 있을 뿐이다. `apps/server/prisma/schema.prisma:173-180`.
- Unity 월드는 고정 위치의 건물/NPC로 생성되며 District projection을 소비하지 않는다. `apps/unity/Assets/Scripts/World/WorldRuntime.cs:44-122`.

필요한 구조:

- 공급: 주택·상업공간·교통·편의·일자리
- 수요: 거주자, 구직자, 기업, 소비자 유동인구
- 돈 흐름: 지역별 임대료, 임금, 매출, 투자, 세금
- 영향: 기업 입주 → 일자리 → 인구/통근 → 주택수요 → 월세 → 이사/임금 압력
- AI: 지역 사건/서사; Rule: 집계, 가격, 이동 비용, 시설 효과

### 5.11 Government — 부분 구현

현재 구현:

- `CityState.socialFund` 단일 숫자가 있다. 거래세와 회사 등록비가 유입된다. `apps/server/src/game-engine.ts:473-482`, `:431-447`.
- 첫 계약이 UI상 public contract이지만 지급자는 사회기금이 아니라 NPC 개인 현금이다. `apps/server/src/game-engine.ts:157-175`, `:469-481`.
- Government 엔티티, 별도 예산 계정, 지출 규칙, 복지/공공 일자리/공공 임대는 없다.

필요한 구조:

- 공급자: Government가 예산 범위에서 공공 서비스·일자리·주거·교육/회생 프로그램 제공
- 수요자: 실업/저소득/파산 Person, 도시 프로젝트, 취약 District
- 돈 흐름: 세금/등록비 → 정부 기금 → 검증된 지출; 모든 이동은 균형 원장
- 영향: 재취업·소비 안정·지역투자·인력공급; 기금 고갈 시 혜택 축소/우선순위 선택
- AI: 정책 뉴스·개인 상담/서사; Rule: 자격, 예산, 지급, 악용 방지

### 5.12 Ranking — 미구현

Life Event/history는 구현되어 있으나 점수나 순위가 아니다. `packages/shared/src/index.ts:220-227`, `apps/server/src/game-engine.ts:237-255`, `:383-390`, `:525-532`. Unity의 `LIFE ARCHIVE` 오브젝트도 Ranking/LIFE HALL 데이터와 연결되지 않는다. `apps/unity/Assets/Scripts/World/WorldRuntime.cs:74-85`.

필요한 구조:

- 공급 데이터: 자산, 경력, 사업 영향, 혁신, 도시기여, 신뢰, 인생 업적의 **검증된 이벤트/집계**
- 수요자: 플레이어의 비교·목표·LIFE HALL 전시
- 돈 흐름: 직접 화폐 보상은 최소화해 랭킹 파밍/인플레이션을 방지
- 영향: 다양한 성공 경로와 시즌 목표. 부만으로 총점을 지배할 수 없게 축별 cap/정규화 필요
- AI: 타이틀/컴백 스토리 서술; Rule: 7축 점수, 시즌 스냅샷, 동점 규칙, 순위

## 6. City Tick GAP

현재 Tick:

```text
플레이어 명령 성공
  → city.tick += 1
  → activeEvent.remainingTicks -= 1
```

목표 Tick:

```text
고정 world clock / CITY_TICK_SECONDS
  → 이전 Tick checkpoint와 입력 event 고정
  → Production
  → Consumption
  → Salary
  → Rent
  → Loan
  → CompanyExpense
  → JobCreation / JobSearch
  → 저중요도 NPC 규칙 행동
  → 고중요도 AI Action Proposal queue
  → PropertyDemand
  → CorporateResult
  → StockMarket
  → PublicFund / Welfare
  → WorldEvent
  → evidence 기반 News
  → Ranking
  → Tick commit + projection/outbox
```

가장 먼저 필요한 것은 많은 기능이 아니라 **재실행 가능하고 원자적인 Tick 골격**이다. 동일 `worldId + tickNumber`는 한 번만 commit되어야 하며, 실패 시 부분 급여·부분 월세 같은 상태를 남기지 않아야 한다.

### 6.1 Unity 오프라인 복구 경계

`DEMO_MODE`에서는 로컬 fallback이 실제 서버와 같은 화면 흐름을 보장해야 하지만, 두 경제를 병합해서는 안 된다.

- 서버 연결 세션: 서버만 권한을 가지며 불확실한 mutation은 idempotency key로 서버 상태를 재조회한다.
- 명시적 오프라인 데모 세션: 시작부터 `offline-demo` authority로 격리하고 영속 MMORPG World에 업로드하지 않는다.
- 네트워크 단절: 이미 전송한 mutation의 성공 여부가 불확실하면 로컬 보상/소유권을 확정하지 않는다.
- Unity의 `OfflineVehicleRules`는 서버 ruleset의 생성 산출물 또는 contract test 대상으로 관리해 수동 복제 drift를 막는다.

## 7. 현재 DB 스키마 감사

### 7.1 존재하는 모델

`GameSession`, `Player`, `Company`, `NpcAgent`, `Contract`, `Product`, `LedgerEntry`, `NewsItem`, `LifeEvent`, `CitySnapshot`, `IdempotencyRecord`가 정의되어 있다. `apps/server/prisma/schema.prisma:10-193`.

재사용 가치가 높은 기반:

- 정수 금액과 `CITY_CREDIT`
- transactionId 기반 다중 원장 항목
- idempotency record 개념
- Product 품질/이력과 News evidence ID
- NPC 목표/위험선호/기억 필드
- 고정 seed 데모 시드

### 7.2 현재 제약과 위험

- Prisma 관계와 FK가 없어 잘못된 sessionId/companyId/propertyId를 DB가 막지 못한다.
- `Company.ownerId @unique`는 공동창업, NPC 법인, 한 사람이 여러 회사를 갖는 경로를 막는다.
- `Player.sessionId @unique`는 데모 세션당 1인 구조에는 맞지만 MMORPG 계정/캐릭터 수명과 결합되어 있다.
- `NpcAgent.relationshipsJson`, `recentEventsJson`, `Product.*HistoryJson`, `CitySnapshot.stateJson`은 Tick 질의와 원자적 갱신에 불리하다.
- LedgerEntry는 엔트리만 있고 Account/Transaction 헤더가 없다. DB 수준에서 거래별 debit=credit 불변식을 보장하지 못한다.
- Player/NPC/Company의 현금과 `CityState.socialFund`가 mutable 숫자로 따로 존재하며 LedgerEntry에서 재계산되지 않는다. 현재 명령은 함께 갱신하지만 장기적으로 projection drift 검사가 필요하다. 초기 사회기금 50,000 CC도 opening ledger transaction으로 표현되어 있지 않다.
- SQLite migration SQL에는 amount/direction CHECK가 있지만 Prisma schema만 보고 새 migration을 만들 때 동일 제약 유지 여부를 별도 검증해야 한다. `apps/server/prisma/migrations/20260728000000_init/migration.sql:112-124`.
- 서버 명령과 Prisma가 연결되지 않아 스키마가 있어도 실제 권한형 데이터는 아니다.

## 8. 단계적 DB migration 제안

빅뱅 교체를 피하고 **expand → backfill → dual-read 검증 → cutover → contract** 순서로 진행한다.

### Migration 0 — 저장소 계층과 World 경계

추가/변경:

- `World(id, seed, currentTick, status, rulesetVersion)`
- 기존 모든 session-scoped row에 `worldId` 추가
- `GameRepository` 인터페이스와 Prisma 구현
- `TickRun(worldId, tickNumber, status, startedAt, committedAt, inputHash)` unique `(worldId, tickNumber)`

전환:

1. 현재 in-memory snapshot serializer로 DB shadow write.
2. 요청 응답은 계속 메모리를 사용하되 DB 재조회 결과와 hash 비교.
3. 일치율 100%와 재시작 복원 테스트 후 DB read로 전환.

### Migration 1 — Person/Account/정규화된 사건

추가:

- `Person(id, worldId, kind PLAYER|NPC, displayName, cashAccountId, energy, reputation, riskTolerance, currentGoal, ...)`
- `Household(id, worldId, primaryResidenceId, sharedBudgetPolicy)`, `HouseholdMember(householdId, personId, role)`
- `PlayerProfile(personId, userId?, dream, careerDefinitionId, ...)`
- `NpcProfile(personId, personalityJson, decisionTier, ...)`
- `Skill`, `PersonSkill`
- `Relationship(fromPersonId, toPersonId, affinity, trust, note, updatedTick)`
- `MemoryEvent(personId, eventType, subjectId, impact, summary, occurredTick)`
- `Account`, `Transaction`, 기존 `LedgerEntry`에 FK

전환:

- Player/NpcAgent를 Person으로 backfill하고 legacy ID를 유지한다. 현재 가족 데이터가 없으므로 각 Person을 1인 Household로 시작한 뒤 명시적 관계/선택이 생길 때만 합친다.
- JSON 관계/최근 사건을 행 단위로 펼치되 원문 JSON은 한 migration 동안 보존한다.
- 거래별 debit/credit 합계 검증을 application transaction과 DB audit job 모두에서 수행한다.

### Migration 2 — Job/Employment/Salary

추가:

- `JobDefinition`, `JobMarketMetric`
- `JobPosting`, `JobApplication`
- `EmploymentContract`, `PayrollRun`, `SalaryPayment`
- `CompanyMember`, `CompanyRole`

전환:

- `ProfessionDefinition` ID를 `JobDefinition.externalKey`로 seed한다.
- NPC `employerId`는 유효 Company가 있을 때만 EmploymentContract로 변환한다.
- 계약 보상은 Salary와 섞지 않고 gig `ContractSettlement`로 유지한다.

### Migration 3 — Company/Product/Consumption

추가:

- `CompanyOwner`, `CompanyPolicy`, `CompanyMetric`
- `ResourceDefinition`, `InventoryLot`, `ProductDefinition`, `BillOfMaterial`, `ProductionBatch`
- `Market`, `MarketOffer`, `Sale`, `SaleLine`, `ConsumptionRecord`
- `CorporateResult(companyId, tick, revenue, cogs, payroll, rent, interest, tax, netIncome, ...)`

전환:

- 기존 Product를 `ProductInstance`/Inventory로 backfill.
- 납품 원장을 Sale/ContractSettlement와 연결하되 기존 transactionId를 유지.

### Migration 4 — District/Housing

추가:

- `District`, `DistrictMetric`
- `Property`, `PropertyUnit`, `PropertyOwnership`
- `LeaseContract`, `RentCharge`, `Occupancy`
- `PropertyPriceSnapshot`, `CommuteRoute`

전환:

- 현재 7개 district 상수를 stable ID로 seed.
- `averageRent`, `vacancyRate`, prosperity, footTraffic은 최초 DistrictMetric으로 이동.
- unset `propertyId`를 억지로 채우지 말고 초기 공공주거/임시주거 규칙을 통해 배정.

### Migration 5 — Bank/Credit/Loan

추가:

- `Bank`, `BankProduct`, `BankAccount`
- `CreditProfile`, `Loan`, `LoanInstallment`, `DelinquencyEvent`
- Mortgage는 `Loan.collateralPropertyId`로 단순화

전환:

- 기존 Account는 결제 원장 계정으로 유지하고 BankAccount가 이를 참조하게 한다.
- 기존 NPC debt는 출처가 없으므로 `LEGACY_OPENING_BALANCE` 대출로 명시적으로 backfill한다.

### Migration 6 — Government/Stock/Ranking

추가:

- `Government`, `PublicFund`, `GovernmentProgram`, `ProgramEnrollment`, `PublicProject`
- `StockListing`, `ShareHolding`, `StockOrder`, `StockTrade`, `StockPriceSnapshot`, `Dividend`
- `RankingSeason`, `RankingScore`, `RankingSnapshot`, `ContributionEvent`

전환:

- 기존 socialFund를 Government의 `SOCIAL_FUND` Account opening balance로 이동.
- 회사 실적 history가 충분히 쌓이기 전에는 상장을 허용하지 않는다.
- Life Event를 점수로 직접 환산하지 말고 검증된 도메인 event로 재계산한다.

### Migration 7 — JSON 축소와 PostgreSQL 준비

- 읽기 경로가 정규화 테이블로 완전히 전환된 뒤 legacy JSON 컬럼 제거.
- SQLite 데모는 유지 가능하되, 다중 서버/동시 Tick 전에 PostgreSQL로 전환.
- outbox, row lock/advisory lock, isolation 수준, online index 전략을 확정.

## 9. 우선순위와 의존성

UI Window Architecture 안정화와 병행하되 사회 기능 구현 순서는 다음이 안전하다.

1. Prisma Repository + 재시작 복원 + TickRun/idempotency
2. Person/Account/Transaction 불변식
3. City Tick 골격과 event/outbox
4. Job/Employment/Salary
5. Company 생산/재고 + Consumption
6. District/Housing/Rent
7. Bank/Credit/Loan
8. CorporateResult → Stock
9. Government/Welfare
10. Ranking/LIFE HALL projection
11. Unity에 동일 API projection으로 시각화

Stock이나 Ranking을 먼저 만들면 근거가 되는 고용·소비·기업실적이 없어 랜덤 숫자 또는 장식 UI가 된다.

## 10. 테스트 GAP와 완료 게이트

현재 검증되는 것:

- 직업 레지스트리와 AI 경제 권한 분리
- 첫 계약의 상태 전이
- 차량 성능 규칙
- 균형 원장과 idempotent 납품
- 근거 기반 뉴스/관계/Life Event
- 회사 설립 자본금/등록비
- Unity v1 DTO와 REST 호환

근거: `apps/server/test/game-engine.test.ts:61-151`, `apps/server/test/unity-api.test.ts:30-211`, `packages/shared/src/index.test.ts:4-32`, `packages/game-data/src/index.test.ts:4-26`.

사회 시스템에 새로 필요한 최소 테스트:

- 동일 seed + 동일 입력 이벤트 → 동일 Tick 결과
- 동일 Tick 중복 실행 → 두 번째 commit 없음
- 모든 Transaction의 debit 합 = credit 합
- 급여·월세·대출이 부족한 잔액을 음수로 만들지 않으며 정해진 연체 경로로 전환
- Job 수요 증가 → 공고/임금 지표 변화
- 고용 증가 → 가계소득/소비 변화
- 소비 증가 → 회사 매출/재고 변화
- 회사 입주/고용 증가 → District 주택수요 변화
- CorporateResult 변화 → 허용 밴드 안의 주가 변화
- 실업/파산 → 복지/재기 경로가 존재
- 돈만 큰 계정이 LIFE RANK 전 축을 독점하지 않음
- AI가 임의 금액/소유권/DB mutation을 제안해도 validator가 거부
- 서버 재시작 후 직전 committed Tick과 동일 상태 복원
- Unity는 snapshot version을 검증하고 누락된 필드를 로컬 경제 규칙으로 임의 생성하지 않음

## 11. 최종 평가

현재 코드의 강점은 **작지만 실제로 균형이 맞는 거래**, **결정론적 제품 규칙**, **AI 출력 제한**, **뉴스 근거 ID**, **Unity까지 이어지는 첫 수직 흐름**이다. 이를 버리지 않고 확장할 수 있다.

가장 큰 GAP는 기능 개수가 아니라 공통 시간축과 영속 관계다. 먼저 `World + TickRun + Person + Account + Transaction`을 권한형 DB에 고정한 뒤 Job/Company/Consumption/Salary를 연결해야 한다. 그 기반 없이 Housing, Bank, Stock, Ranking UI부터 추가하면 마스터 지시에서 금지한 “숫자만 움직이는 독립 기능”이 된다.
