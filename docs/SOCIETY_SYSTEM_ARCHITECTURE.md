# LIFE AGAIN 사회 시스템 아키텍처

> 상태: 목표 아키텍처 제안. 아래 구성요소를 현재 구현으로 오해하지 않는다.  
> 현재 구현 판정과 코드 근거는 [`SOCIETY_SYSTEM_GAP_ANALYSIS.md`](./SOCIETY_SYSTEM_GAP_ANALYSIS.md)를 따른다.

## 1. 아키텍처 목표

LIFE AGAIN의 사회 시스템은 기능 목록이 아니라 **검증 가능한 인과 그래프**다.

```text
플레이어/NPC의 선택
  → 계약과 거래
  → 생산·고용·소비·주거 변화
  → 회사·지역·금융 상태 변화
  → 뉴스·관계·랭킹·새 선택
```

핵심 원칙은 다음과 같다.

1. 서버와 DB가 돈, 소유권, 계약, 재고, 가격, 점수의 유일한 권한자다.
2. 모든 돈 이동은 원천 계정과 목적 계정이 있는 균형 원장으로 기록한다.
3. AI는 의미 해석·고영향 선택 제안·대화·서사를 담당하며 직접 상태를 수정하지 않는다.
4. 일상적인 수백/수천 NPC 행동은 결정론적 규칙과 집계 시뮬레이션으로 처리한다.
5. 하나의 City Tick은 원자적이고 idempotent하며 동일 seed와 입력에 재현 가능해야 한다.
6. Unity는 사회 상태의 projection을 시각화하고 플레이어 의도를 command로 전송한다. 클라이언트가 경제 결과를 확정하지 않는다.
7. 실패는 상태 전이이며 종료 조건이 아니다. 실업·연체·파산에는 항상 재기 route가 있다.
8. 모든 새 기능은 공급자, 수요자, 돈의 출처/목적지, 영향을 받는 직업/회사/NPC/지역, 플레이어 선택을 설명해야 한다.

## 2. 상위 구성

```mermaid
flowchart TB
    subgraph Clients[Clients]
        Unity[Unity World Client]
        Web[Web Demo Client]
    end

    subgraph Gateway[API / Realtime Gateway]
        CommandAPI[Versioned Command API]
        QueryAPI[Projection Query API]
        Socket[Snapshot / Event Stream]
    end

    subgraph Authority[Authoritative Simulation]
        CommandBus[Command Handler]
        Permission[Permission Check]
        Econ[Economy Validator]
        Rules[Rule Validator]
        Tick[City Tick Orchestrator]
        Domain[Domain Services]
        Projector[Projection Builder]
    end

    subgraph AI[Bounded AI Plane]
        Importance[Decision Importance Check]
        GatewayAI[Safe AI Gateway]
        Proposal[Typed Action Proposal]
        Narrative[Narrative / News Draft]
    end

    subgraph Data[Persistence]
        DB[(Relational DB)]
        Ledger[(Account / Transaction / Entry)]
        Events[(Domain Event / Outbox)]
        Projections[(Unity / Ranking / Market Projections)]
    end

    Unity --> CommandAPI
    Web --> CommandAPI
    Unity --> QueryAPI
    Web --> QueryAPI
    CommandAPI --> CommandBus --> Permission --> Econ --> Rules --> Domain
    Tick --> Domain
    Domain --> DB
    Domain --> Ledger
    Domain --> Events
    Events --> Projector --> Projections
    Projections --> QueryAPI
    Projections --> Socket
    Tick --> Importance
    Importance -->|high impact only| GatewayAI --> Proposal --> Permission
    Events --> Narrative --> GatewayAI
    GatewayAI --> Narrative --> Projector
```

### 2.1 명령 경로

플레이어 또는 고중요도 NPC 행동은 항상 다음 순서를 따른다.

```text
Intent / AI 판단
→ Typed Action Proposal
→ Actor 권한 확인
→ 잔액·재고·예산·신용 등 경제 검증
→ 계약·안전·쿨다운·상태전이 규칙 검증
→ 단일 DB transaction 실행
→ Domain Event + Outbox 기록
→ Unity/뉴스/랭킹 projection 갱신
```

AI가 반환한 텍스트나 숫자를 곧바로 `UPDATE`에 사용해서는 안 된다. Proposal의 enum/ID는 서버 allowlist에 있어야 하며, 금액은 AI 출력 필드 자체에서 제외한다.

### 2.2 조회 경로

Unity는 거대한 정규화 DB 그래프를 직접 받지 않는다. 다음과 같은 목적별 projection을 받는다.

- `PlayerLifeProjection`: 현금, 고용, 집, 부채, 회사, 핵심 목표
- `WorldPresenceProjection`: 보이는 NPC, 목적지, 상태, 이동 action
- `DistrictProjection`: 혼잡도, 상권, 일자리, 월세 수준, 사건
- `CompanyProjection`: 대표 제품, 직원, 현금흐름, 현재 문제
- `MarketProjection`: 상품 offer, 주택 매물, CITY EXCHANGE
- `RankingProjection`: LIFE RANK 7축, 세부 랭킹, LIFE HALL 전시

projection에는 `worldId`, `tick`, `stateVersion`, `generatedAt`을 포함해 오래된 응답이 새 상태를 덮지 못하게 한다.

## 3. 사회 시스템 Dependency Graph

아래 그래프는 마스터 설계의 필수 시스템을 모두 포함한다. 화살표는 단순 UI 이동이 아니라 **상태를 바꾸는 인과 관계**다.

```mermaid
flowchart LR
    Person[Person]
    Job[Job]
    Company[Company]
    Product[Product]
    Consumption[Consumption]
    Salary[Salary]
    Housing[Housing]
    Bank[Bank]
    Stock[Stock]
    District[District]
    Government[Government]
    Ranking[Ranking]

    Person -->|기술·지원·노동 공급| Job
    Job -->|고용계약| Person
    Company -->|채용 수요·공고| Job
    Job -->|직원 배치·생산성| Company
    Company -->|생산·가격·재고| Product
    Product -->|효용·품질·가격| Consumption
    Person -->|필요·예산·선호| Consumption
    Consumption -->|매출·수요 신호| Company
    Company -->|급여 예산| Salary
    Salary -->|가계소득| Person
    Person -->|거주·구매 수요| Housing
    Housing -->|월세·회복·통근| Person
    District -->|임대료·일자리·유동인구| Housing
    Housing -->|인구·공실·가격| District
    District -->|상권·비용·노동 접근성| Company
    Company -->|일자리·투자·매출| District
    Bank -->|예금·신용·대출| Person
    Bank -->|기업대출| Company
    Bank -->|Mortgage| Housing
    Company -->|실적·배당·공시| Stock
    Person -->|투자 주문| Stock
    Stock -->|자본조달·부 효과| Company
    Government -->|복지·공공일자리·임대| Person
    Government -->|세금·지원·공공사업| Company
    Government -->|교통·안전·편의 투자| District
    Person -->|세금·사회기여| Government
    Company -->|세금·고용기여| Government
    Person -->|경력·신뢰·업적| Ranking
    Company -->|고용·혁신·도시기여| Ranking
    Government -->|공공기여 근거| Ranking
    District -->|도시 영향 근거| Ranking
```

### 3.1 핵심 인과 루프

#### 성장 루프

```text
좋은 제품 → 소비 증가 → 기업 매출 증가 → 생산/채용 증가
→ 직업 수요와 임금 상승 → 가계소득 증가 → 추가 소비
```

#### 지역 압력 루프

```text
기업 성장 → 지역 일자리 증가 → 인구 유입 → 주택 수요 증가
→ 월세 상승 → 생활비/임금 압력 → 일부 시민 이사
→ 기업 인력 확보 비용 변화
```

#### 금융 위험 루프

```text
소득 감소 → 대출 연체 → 신용 하락 → 금융비용 증가
→ 소비/주거 선택 축소 → 기업 매출/지역 수요 감소
→ 실업·복지·채무조정 선택 발생
```

#### 재기 루프

```text
실업/파산 → 공공 일자리·재교육·공공임대·채무조정
→ 기술/소득 회복 → 민간 취업 또는 재창업
→ COMEBACK 기여 이벤트 → COMEBACK RANK
```

## 4. 시스템 계약표

| 시스템 | 공급자 | 수요자 | 돈의 출처 → 목적지 | 주요 출력/영향 | 플레이어 선택 | 실패와 재기 |
|---|---|---|---|---|---|---|
| Person | 노동·기술·소비·자본을 가진 개인 | 회사, 시장, 관계망, 공공기관 | 급여/매출/지원 → 생활비/주거/부채/투자 | 목표, 만족, 평판, 자산/부채, 행동 후보 | 취업·이직·소비·이사·투자·창업 | 실업·연체·파산 → 지원/재교육/조정 |
| Job | Company/Government의 일자리 | 구직 Person | 고용주 → 근로자 + 사회기금 | 노동수요/공급, 공고, 고용, 경력 | 지원·면접·협상·퇴사 | 불합격/해고 → 재지원·교육·공공 일자리 |
| Company | 제품·서비스·일자리 | 소비자, 타 회사, 정부 | 매출/대출/투자 → 재료/급여/임대/이자/세금 | 생산, 재고, 실적, 고용, 브랜드 | 창업·정책·제품·채용·투자 | 적자/파산 → 구조조정·회생·재창업 |
| Product | Company/전문가 | Person/Company/Government | 구매자 → 판매자 + 세금 | 품질, 효용, 재고, 판매, 리콜 | 설계 trade-off·가격·출시/리콜 | 결함/반품 → 수리·리콜·브랜드 회복 |
| Consumption | 시장 Offer | Person/Household/Company | 소비자 계좌 → 판매자 계좌 | 매출, 재고 감소, 만족, 수요지수 | 예산·브랜드·대체재·보류 | 품절/고가 → 대체재·절약·지원 |
| Salary | Company/Government | Employment의 Person | 고용주 운영계좌 → 개인 + 원천세 | 소득, 만족, 소비능력, 회사비용 | 협상·성과·이직 | 체불 → 채권·퇴사·실업지원 |
| Housing | 소유자/임대인/Government | Person/Household/Company | 임차인 → 임대인/관리 + Bank | 주거상태, 회복, 저장, 통근, 공실 | 임대·구매·이사·룸메이트 | 연체 → 조정·이사·공공임대 |
| Bank | Bank 자본/예금 기반 금융상품 | Person/Company | 예금·대출원금·이자·상환 | 신용, 유동성, 부채, 투자 가능성 | 대출/상환/저축/Refinance | 연체 → 신용하락·채무조정·회생 |
| Stock | 상장사/매도자 | 투자자 | 매수자 ↔ 매도자; IPO → 회사 | 지분, 가격, 자본조달, 배당 | 매수·매도·보유 | 손실 → 포트폴리오 조정; 보장수익 없음 |
| District | 공간·시설·교통·상권 | 거주자/기업/방문자 | 임대·소비·투자·세금 | 인구, 일자리, 임대료, 공실, 안전/편의 | 입지·이사·지역투자 | 쇠퇴 → 공공 프로젝트·재생사업 |
| Government | 예산 내 공공서비스 | 시민·기업·지역 | 세금/수수료 → 복지/사업/지원 | 안전망, 공공재, 시장 안정 | 프로그램 신청·공공사업 참여 | 기금부족 → 우선순위·단계 지원 |
| Ranking | 검증된 Domain Event/집계 | 플레이어/LIFE HALL | 직접 돈 생성 없음 | LIFE RANK 7축과 세부 랭킹 | 성공 경로·시즌 목표 | 하락 가능, COMEBACK 경로 유지 |

## 5. 권한형 데이터 모델

### 5.1 공통 식별과 버전

모든 mutable row는 최소한 다음 문맥을 가진다.

- `worldId`: 어느 도시 경제에 속하는지
- `createdTick`, `updatedTick`: 게임 시간
- `version`: optimistic concurrency
- `rulesetVersion`: 어떤 밸런스 규칙으로 계산되었는지, 결과/스냅샷에 기록
- real timestamp는 운영 감사용이며 게임 경제 계산에는 Tick을 사용

세션은 World가 아니다. `GameSession`은 접속/진행 컨텍스트이고, `World`는 서버 재시작과 플레이어 접속 여부를 넘어 존재하는 사회다.

### 5.2 논리 ER 모델

```mermaid
erDiagram
    WORLD ||--o{ PERSON : contains
    WORLD ||--o{ HOUSEHOLD : contains
    WORLD ||--o{ COMPANY : contains
    WORLD ||--o{ DISTRICT : contains
    WORLD ||--o{ TICK_RUN : advances

    PERSON ||--o| PLAYER_PROFILE : may_be
    PERSON ||--o| NPC_PROFILE : may_be
    HOUSEHOLD ||--|{ HOUSEHOLD_MEMBER : contains
    PERSON ||--o{ HOUSEHOLD_MEMBER : belongs_to
    PERSON ||--o{ PERSON_SKILL : has
    PERSON ||--o{ RELATIONSHIP : forms
    PERSON ||--o{ EMPLOYMENT_CONTRACT : works_under
    HOUSEHOLD ||--o{ OCCUPANCY : lives_in
    PERSON ||--o{ ACCOUNT : controls

    COMPANY ||--o{ JOB_POSTING : opens
    COMPANY ||--o{ EMPLOYMENT_CONTRACT : employs
    COMPANY ||--o{ PRODUCTION_BATCH : produces
    COMPANY ||--o{ INVENTORY_LOT : owns
    COMPANY ||--o{ MARKET_OFFER : sells
    COMPANY ||--o{ CORPORATE_RESULT : reports

    PRODUCT_DEFINITION ||--o{ BILL_OF_MATERIAL : requires
    PRODUCT_DEFINITION ||--o{ PRODUCTION_BATCH : output
    PRODUCTION_BATCH ||--o{ INVENTORY_LOT : creates
    MARKET_OFFER ||--o{ SALE_LINE : purchased_as
    SALE ||--o{ SALE_LINE : contains
    PERSON ||--o{ CONSUMPTION_RECORD : consumes

    DISTRICT ||--o{ PROPERTY : contains
    PROPERTY ||--o{ PROPERTY_UNIT : divided_into
    PROPERTY_UNIT ||--o{ LEASE_CONTRACT : leased_by
    PERSON ||--o{ LEASE_CONTRACT : tenant

    BANK ||--o{ BANK_ACCOUNT : provides
    BANK ||--o{ LOAN : lends
    PERSON ||--o{ LOAN : borrows
    COMPANY ||--o{ LOAN : borrows
    PROPERTY ||--o{ LOAN : collateral

    COMPANY ||--o| STOCK_LISTING : may_list
    STOCK_LISTING ||--o{ SHARE_HOLDING : has
    PERSON ||--o{ SHARE_HOLDING : owns
    STOCK_LISTING ||--o{ STOCK_TRADE : traded

    GOVERNMENT ||--o{ PUBLIC_FUND : controls
    GOVERNMENT ||--o{ GOVERNMENT_PROGRAM : operates
    PERSON ||--o{ PROGRAM_ENROLLMENT : receives

    ACCOUNT ||--o{ LEDGER_ENTRY : posts
    TRANSACTION ||--|{ LEDGER_ENTRY : balances
    WORLD ||--o{ DOMAIN_EVENT : records
    DOMAIN_EVENT ||--o{ CONTRIBUTION_EVENT : may_score
    RANKING_SEASON ||--o{ RANKING_SCORE : contains
    PERSON ||--o{ RANKING_SCORE : earns
```

### 5.3 핵심 테이블 그룹

| 그룹 | 핵심 테이블 | 중요한 제약 |
|---|---|---|
| World/Tick | World, TickRun, DomainEvent, Outbox | unique `(worldId, tickNumber)`, committed Tick 불변 |
| Person | Person, PlayerProfile, NpcProfile, Household, HouseholdMember, PersonSkill, Relationship, MemoryEvent | Player/NPC 공통 경제 actor, 기본 1인 가구, 관계 unique 방향 쌍 |
| Ledger | Account, Transaction, LedgerEntry | amount > 0, 통화 일치, 거래별 debit=credit |
| Labor | JobDefinition, JobMarketMetric, JobPosting, JobApplication, EmploymentContract, PayrollRun | 활성 고용 중복 방지, posting capacity 제한 |
| Company | Company, CompanyOwner, CompanyMember, CompanyPolicy, CorporateResult | 소유와 고용 분리, 현금은 Account에서 계산 |
| Product/Market | ProductDefinition, BillOfMaterial, ProductionBatch, InventoryLot, MarketOffer, Sale, ConsumptionRecord | 재고 음수 금지, sale과 원장 transaction 연결 |
| Housing | District, DistrictMetric, Property, PropertyUnit, Ownership, LeaseContract, RentCharge, Occupancy | 같은 unit의 활성 lease/occupancy 충돌 방지 |
| Finance | Bank, BankProduct, BankAccount, CreditProfile, Loan, LoanInstallment | 대출 원금/상환 원장 연결, 담보 중복 제한 |
| Stock | StockListing, ShareHolding, StockOrder, StockTrade, StockPriceSnapshot, Dividend | 총 발행주식 보존, 보유량/현금 음수 금지 |
| Government | Government, PublicFund, GovernmentProgram, Enrollment, PublicProject | fund 계정 잔액 범위 안에서만 지출 |
| Ranking | RankingSeason, ContributionEvent, RankingScore, RankingSnapshot | 점수 입력은 검증된 event, 시즌별 immutable snapshot |

## 6. Account와 돈 보존

현금 필드를 여러 엔티티에 중복 저장하면 drift가 생긴다. 권한형 잔액은 `Account + LedgerEntry`에서 계산하고, 화면용 잔액은 projection/cache로만 둔다.

계정 유형 예:

- Person cash/deposit
- Company operating/capital
- Bank reserve/loan receivable/interest income
- Government social fund/tax/public program
- Market escrow
- Stock settlement escrow

### 6.1 필수 불변식

```text
각 Transaction에서 Σ DEBIT = Σ CREDIT
모든 amount는 양의 정수 CITY_CREDIT
허용되지 않은 overdraft는 commit 불가
Sale/Payroll/Rent/Loan/Trade마다 정확히 하나의 settlement transaction
동일 idempotencyKey + operation은 한 번만 실행
```

### 6.2 화폐 생성과 소각

초기 단계에서는 화폐 공급 변화 기능을 만들지 않는다. `World` 초기 잔액과 기존 actor 간 이동으로 닫힌 순환을 유지한다.

- 세금과 수수료는 소각이 아니라 Government Account로 이동
- 대출은 Bank balance sheet 규칙을 통해 제한된 원금 생성/회수로 모델링하며, 단순 `cash += loan` 금지
- 파산은 부채 숫자 삭제가 아니라 write-off transaction과 Bank/Government 손실로 기록
- 랭킹, 뉴스, AI는 돈을 생성하지 않음

## 7. City Tick 설계

### 7.1 실행 모델

- 설정: `CITY_TICK_SECONDS`; 데모 기본 60초 = 게임 1일
- 서버 리더 한 개만 특정 World Tick을 실행
- `(worldId, tickNumber)` unique lock 획득
- 이전 committed Tick과 그 이후 접수된 command event를 입력으로 고정
- 단계별 계산은 memory working set에서 수행 가능하지만 commit은 하나의 DB transaction
- 무거운 AI 호출은 Tick transaction 밖에서 Proposal queue로 처리하고 deadline 내 결과만 다음 Tick 입력으로 채택
- 실패 시 Tick 전체 rollback, 같은 inputHash로 재시도

### 7.2 처리 순서

마스터 지시의 순서를 유지하되 각 단계의 입출력을 명확히 한다.

| 순서 | Processor | 입력 | 출력 Event |
|---:|---|---|---|
| 1 | Production | 주문, BOM, 인력, 설비, 재고 | BatchProduced, InventoryConsumed, ProductionBlocked |
| 2 | Consumption | NeedBudget, Offer, 가격, 선호, 재고 | SaleCompleted, NeedDeferred, Stockout |
| 3 | Salary | 활성 Employment, 근무/성과, 고용주 현금 | SalaryPaid, SalaryArrears |
| 4 | Rent | Lease, RentCharge, 임차인 현금 | RentPaid, RentArrears, EvictionReviewQueued |
| 5 | Loan | LoanInstallment, 잔액 | InstallmentPaid, DelinquencyChanged |
| 6 | CompanyExpense | 재료/임대/유지/마케팅/보험 | ExpensePaid, ServiceReduced |
| 7 | JobCreation | 생산 계획, 빈 역할, 현금 runway | JobPostingOpened/Closed, WageBandChanged |
| 8 | JobSearch | 구직자 skill/선호/통근, 공고 | ApplicationCreated, MatchShortlisted |
| 9 | NPCDecision | Need Engine, 후보 행동, 중요도 | DeterministicAction 또는 AIProposalRequested |
| 10 | PropertyDemand | 가구소득, 일자리, 공실, 통근 | MoveCandidate, RentIndexChanged, PropertyDemandChanged |
| 11 | CorporateResult | Sale/비용/재고/부채/만족 | CorporateResultClosed, BankruptcyRiskChanged |
| 12 | StockMarket | 실적, 부채, 성장, 평판, 뉴스, 주문 | PriceClosed, TradeSettled, ListingSuspended |
| 13 | PublicFund | 세입, 프로그램 자격, 예산 | BenefitPaid, PublicJobOpened, ProgramWaitlisted |
| 14 | WorldEvent | 지표와 seed, cooldown | WorldEventStarted/Ended |
| 15 | News | committed evidence event | NewsEvidenceReady, NewsPublished |
| 16 | Ranking | Contribution/Event aggregates | RankingScoreUpdated, RankChanged |

### 7.3 결정론

- 난수는 `hash(worldSeed, tick, processor, entityId, decisionSlot)`로 생성한다.
- 배열/질의 처리 순서는 stable ID로 정렬한다.
- 밸런스 상수는 `rulesetVersion`이 있는 데이터로 관리한다.
- 실시간 clock, DB 반환 순서, LLM 문장에 경제 결과가 의존하지 않게 한다.
- Tick 결과 hash를 저장해 DEMO_MODE 회귀 테스트에서 비교한다.

### 7.4 규모 확장

NPC를 중요도 tier로 나눈다.

- Tier A: 플레이어와 최근 상호작용한 주요 NPC. 개별 상태와 고영향 AI 제안 가능.
- Tier B: 회사 핵심 직원/관계 NPC. 개별 규칙 시뮬레이션, 요약 기억.
- Tier C: 배경 인구. Household/직업/지역 cohort 집계로 소비·노동 공급 계산.

Tier C 전체에 LLM을 호출하지 않는다. 플레이어 근처에 나타날 때 seed로 외형/일정을 materialize하되 경제 총량을 중복 생성하지 않는다.

## 8. 도메인 규칙

### 8.1 Person / Need Engine

Person의 일상 후보는 다음 우선순위로 규칙 계산한다.

1. 생존/주거/필수 납부
2. 고용 유지와 출근
3. 부채/저축
4. 소비·관계·교육
5. 투자·창업·이사 같은 장기 선택

`riskTolerance`, 안정성 선호, 소비/저축 성향, 브랜드 선호, 직업 만족, 사회적 욕구를 0~1 범위 trait로 두되 결과는 확률 한 번이 아니라 설명 가능한 점수 항목으로 남긴다.

고영향 판정 예:

- 이직, 창업, 해고, 고용, 큰 대출, 집 구매, 투자 집중, 파산/회생
- AI는 Rule이 만든 2~5개 가능한 후보 중 하나와 이유를 제안
- 서버는 제안을 재검증하고, 거부되면 안전한 Rule 기본안을 선택

### 8.2 Labor Market

직업은 클래스가 아니라 생산 계획에 필요한 역할이다.

```text
requiredLaborHours = plannedProduction × roleHoursPerUnit
availableLaborHours = Σ(employeeSkillFactor × scheduledHours)
laborGap = requiredLaborHours - availableLaborHours
```

- `laborGap > threshold`면 채용 공고 후보
- 공고의 wage band는 시장 평균, skill 희소성, 회사 지급능력, 지역 생활비를 사용
- Tick별 임금 변화 상한을 둔다
- 노동 공급은 해당 직업 가능 Person, 통근 범위, 교육 중 여부로 계산
- 직업 지표: demand, supply, averageSalary, openings, hireRate, separationRate

채용 흐름:

```text
JobPosting → Application → Rule eligibility
→ 미니게임/기술검증 → AI interview narrative
→ Rule score/band → Negotiation Proposal
→ EmploymentContract → Payroll
```

AI 면접은 보호 특성 추론이나 자유로운 차별 점수를 만들 수 없다. 등록 skill, 경력, 검증 결과, 직무 선호만 사용한다.

### 8.3 Company / Production

회사 상태는 cash 숫자 하나가 아니라 흐름으로 계산한다.

```text
SupplierOrder → InventoryLot → ProductionBatch
→ MarketOffer → Sale → Revenue
→ Payroll/Rent/Interest/Tax → CorporateResult
→ Hiring/Investment/Restructuring
```

자연어 경영 지시 예:

```json
{
  "policyType": "CUSTOMER_AND_SAFETY_PRIORITY",
  "targetSegment": "LOW_COST_LOGISTICS",
  "growthPriority": "CUSTOMER_COUNT",
  "safetyFloorPolicy": "DO_NOT_RECOMMEND_BELOW_CERTIFIED",
  "durationTicks": 30
}
```

AI는 위 Proposal을 만들 수 있지만 `safetyFloor` 숫자나 할인율을 임의 결정하지 않는다. 서버가 제품 인증, 법정/게임 하한, 현금 runway, 재고를 이용해 실제 적용값을 계산한다.

### 8.4 Product / Consumption

범용 제품은 다음 구조를 공유한다.

- ProductDefinition: industry, category, base utility, durability
- BillOfMaterial: 자원과 수량
- ProductionRecipe: 필요한 Work Module/skill/시간/설비
- ProductInstance 또는 fungible InventoryLot
- MarketOffer: 가격, 수량, district/channel, segment
- UtilityProfile: housing, food, transport, leisure, education, investment 중 어떤 Need를 얼마나 충족하는지

소비 선택은 다음을 설명 가능하게 점수화한다.

```text
affordability + needUrgency + utilityFit + qualityTrust
+ brandPreference + locationConvenience - switchingCost
```

필수 소비는 예산 제약 때문에 지연될 수 있고, 공공 지원/저가 대체재/부채 선택을 발생시킨다. 구매가 성사되어야만 회사 매출이 생긴다.

### 8.5 Salary

- 급여는 EmploymentContract의 wage, payCycle, workedTicks, performance modifier로 산출
- modifier와 보너스는 contract cap 안에서만 허용
- `PayrollRun`이 고용주 계좌의 지급능력을 먼저 확인
- 부족하면 가능한 만큼 임의 지급하지 말고 `SalaryArrears` 정책에 따라 전액 체불 또는 명시된 분할 지급
- 체불은 직원 만족·신뢰·이직확률·회사 평판에 반영
- 급여 수령은 Consumption/Housing/Loan 단계의 다음 입력이 된다

### 8.6 Housing / District

Property 가격과 임대료는 개별 랜덤이 아니라 District 지표에 연결한다.

```text
demandPressure = householdsSeeking / max(availableUnits, 1)
districtAttractiveness = employment + transport + safety + amenities + commercialActivity
costPressure = maintenance + financing + propertyTax
targetRent = baseRent × demandPressureFactor × attractivenessFactor + costPressureShare
```

Tick별 상승/하락 상한과 최저/최고 affordability guard를 둔다. 높은 월세는 이사, 룸메이트, 주택구매, 공공임대 신청이라는 LIFE CHOICE를 만든다.

집 효과:

- recovery, storage, workspace, garage, office, prestige, commute
- 효과는 소유 여부가 아니라 활성 Occupancy/Lease와 실제 공간/시설에서 계산
- 통근은 직장 District와 주거 District 간 비용/시간으로 생산성·만족도에 반영

### 8.7 Bank / Credit

신용점수는 설명 가능한 제한 지표로 단순화한다.

- on-time payment history
- active debt burden
- income stability
- recent delinquency/restructuring
- secured collateral

AI는 점수를 계산하지 않는다. BankProduct의 최소 조건과 금리 band는 Rule이 정한다. 연체 시 즉시 모든 자산을 빼앗지 않고 알림 → 유예 → 조정 → 담보 처분 심사 순서를 거친다.

### 8.8 Stock / CITY EXCHANGE

주가의 기준은 회사 실적이다.

```text
fundamental = earningsComponent
            + growthComponent
            + assetComponent
            + marketShareComponent
            + productQuality/reputationComponent
            - debt/riskComponent
```

- 주문 수급은 fundamental 주변의 제한된 price band 안에서만 종가에 영향
- 실적 데이터가 부족한 신생 회사는 상장 불가
- News는 이미 committed event를 통해 risk/reputation modifier를 만들 수 있으나 AI 문장 자체는 가격 입력이 아님
- 총 발행주식과 모든 holding 합은 항상 같다
- 매수/매도는 현금과 주식의 동시 settlement
- 랜덤 walk 금지, 보장 수익 금지

### 8.9 Government / Welfare

Government는 `socialFund` 숫자를 넘어 Account와 프로그램을 가진다.

기본 프로그램:

- 실업 지원: 구직/교육 참여와 연결
- 공공 일자리: District 공공 프로젝트의 실제 노동 수요
- 공공 임대: PropertyUnit 재고와 Lease 연결
- 채무 조정: Bank 손실과 Person 상환계획을 함께 기록
- 재교육: Job supply 부족 직업으로 skill 전환
- 창업 지원: 사업계획 검증, 매칭 자금, 사후 milestone
- 개인/기업 회생: 파산 후 제한과 재기 목표

무료 돈 지급이 아니라 새로운 계약, 교육 미니게임, 공공 프로젝트, 상환 계획을 제공한다. 모든 지출은 PublicFund 잔액과 자격 규칙을 통과한다.

### 8.10 Ranking

LIFE RANK 총점 10,000:

| 축 | 최대점 |
|---|---:|
| Economic Power | 1,500 |
| Career Achievement | 1,500 |
| Business Impact | 1,500 |
| Innovation | 1,500 |
| City Contribution | 1,500 |
| Trust / Reputation | 1,000 |
| Life Achievement | 1,500 |

규칙:

- 각 축은 검증된 ContributionEvent의 시즌 집계로 계산
- 자산을 Business/City/Trust 축에 중복 반영하지 않음
- outlier는 cap/로그 정규화/percentile을 조합해 부의 독점을 제한
- `jobsCreated`, `peopleTrained`, `publicProjects`, `socialFundContribution`, `districtInvestment`, `productsUsedByCitizens`를 별도 근거로 기록
- 파산 후 이전 최고점 대비 회복량, 채무 이행, 신규 고용/기여를 COMEBACK에 반영
- AI는 “VISIONARY III”, Comeback Story 같은 문구를 만들 수 있지만 점수는 Rule만 계산

세부 랭킹: WEALTH, CAREER, BUSINESS, INVESTOR, INNOVATION, CITY IMPACT, COMEBACK, LIFESTYLE.

## 9. AI Multi-Agent 경계

### 9.1 허용 AI 작업

- 자유 인생 문장 → 등록된 직업/산업/목표 후보
- 고중요도 NPC 후보 행동 중 선호 선택과 이유
- 면접·협상 대화와 관계에 맞는 태도
- 회사 자연어 지시 → 등록된 정책 Proposal
- committed evidence → 뉴스/인생 서사/기억 요약
- LIFE CHOICE 문맥과 결과 설명

### 9.2 Rule Engine 전용 작업

- 현금, 계좌, 원장, 가격, 급여, 월세, 이자, 세금
- 재고, 생산량, 품질 수치, 안전 인증
- 소유권, 계약 상태, 취업/해고 실행
- 신용점수와 대출 한도
- 주식 주문/체결/가격 밴드
- Government 자격/예산/지급
- Ranking 점수와 순위

### 9.3 Proposal envelope

```json
{
  "proposalId": "...",
  "worldId": "...",
  "actorId": "...",
  "decisionType": "CHANGE_JOB",
  "candidateId": "employment-or-posting-id",
  "reasonCodes": ["LOW_SATISFACTION", "HIGHER_SKILL_FIT"],
  "narrative": "...",
  "basedOnTick": 42,
  "expiresAtTick": 44,
  "modelInfo": { "mode": "mock", "schemaVersion": 1 }
}
```

금액 필드가 없다. 실행 시 서버가 현재 상태를 다시 읽고 허용 여부를 계산한다. 오래된 Proposal은 폐기한다.

## 10. 이벤트와 뉴스

경제 상태 변경과 그 설명을 분리한다.

```text
Domain Service commit
→ DomainEvent(type, actor, subject, amounts, evidence IDs, tick)
→ Outbox
→ Projection/News queue
→ AI 또는 Mock이 framing 제안
→ 서버가 수치 본문을 evidence에서 재구성
→ NewsItem 저장
```

AI가 가짜 지표를 쓰지 못하도록 headline/톤만 맡기거나, 모든 숫자를 placeholder token으로 받고 서버가 치환한다. 뉴스가 Stock에 영향을 줄 때도 문장 감성 분석이 아니라 원래 DomainEvent의 검증된 category/severity를 사용한다.

Life History 후보:

- 첫 취업/해고/이직/급여
- 첫 제품/판매/집/대출/투자
- 첫 창업/직원/흑자/파산/회생
- 중요한 관계·지역기여·LIFE RANK milestone

## 11. Unity 시각화 계약

Unity에서 보이는 변화는 Tick event의 projection이어야 한다.

| 사회 상태 | Unity 표현 |
|---|---|
| Employment 출근 | NPC가 주거 anchor → 회사 entrance로 이동 |
| Consumption | NPC가 선택한 상점/서비스 위치 방문, 재고/혼잡 표현 |
| Product 보급 | 실제 Product visual/vehicle variant를 NPC 또는 회사가 사용 |
| Housing move | NPC home anchor와 통근 route 변경 |
| Company growth | 건물 signage/직원 수/물류 차량/출입량 변화 |
| District prosperity | 유동인구, 공실 signage, 상점 활성, 공공 props 변화 |
| World Event | 해당 지역의 제한된 visual modifier와 NPC 행동 변화 |
| Ranking | LIFE HALL avatar/hologram과 시즌 projection |

월드 표현 명령 예:

```json
{
  "tick": 42,
  "entityId": "npc-...",
  "visualAction": "COMMUTE_TO_WORK",
  "fromAnchorId": "property-unit-...",
  "toAnchorId": "company-building-...",
  "startOffset": 0.18,
  "duration": 12
}
```

Unity 로컬 랜덤 순찰은 비경제 ambient 행동으로만 유지할 수 있다. 출근, 이사, 구매, 회사 출입 같은 의미 있는 행동은 서버 projection을 따라야 한다.

`DEMO_MODE`의 오프라인 흐름은 `authority: offline-demo`인 별도 World로 명시한다. 서버 요청의 성공 여부가 불확실한 상태에서 로컬 납품/급여/소유권을 확정하지 않으며, 오프라인 원장을 운영 World에 병합하지 않는다. 서버 규칙의 Unity fallback이 꼭 필요하면 동일 ruleset 데이터에서 생성하거나 서버/클라이언트 contract test로 drift를 검출한다.

UI는 모든 숫자를 상시 표시하지 않고 다음만 기본 HUD에 둔다.

- 나는 누구인가
- 현재 위치
- 다음 행동
- 중요한 사건
- 상호작용 prompt

Job/Company/Housing/Stock/Ranking은 동일 `UIWindowManager`의 Window/Drawer metadata를 사용하며 자기 Canvas나 독립 입력 규칙을 만들지 않는다.

## 12. API 표면 제안

명령 API 예:

- `POST /api/worlds/:worldId/commands/job/apply`
- `POST /api/worlds/:worldId/commands/employment/negotiate`
- `POST /api/worlds/:worldId/commands/company/create`
- `POST /api/worlds/:worldId/commands/company/policy`
- `POST /api/worlds/:worldId/commands/market/buy`
- `POST /api/worlds/:worldId/commands/housing/lease`
- `POST /api/worlds/:worldId/commands/bank/loan/apply`
- `POST /api/worlds/:worldId/commands/stock/order`
- `POST /api/worlds/:worldId/commands/government/program/apply`

조회 API 예:

- `GET /api/worlds/:worldId/player-life`
- `GET /api/worlds/:worldId/districts/:districtId`
- `GET /api/worlds/:worldId/job-market`
- `GET /api/worlds/:worldId/companies/:companyId`
- `GET /api/worlds/:worldId/housing/market`
- `GET /api/worlds/:worldId/city-exchange`
- `GET /api/worlds/:worldId/rankings/:boardId`
- `GET /api/worlds/:worldId/world-visuals?sinceTick=...`

모든 mutation:

- idempotency key 필수
- actor/session/world 일치 검증
- `expectedVersion` 또는 `basedOnTick` 사용
- 응답에 authoritative stateVersion과 emitted event ID 반환
- Unity v1 adapter는 공통 command를 호출하고 별도 경제 로직을 갖지 않음

## 13. 단계적 구현 순서

UI Window Architecture 안정화를 선행한다는 상위 지시를 유지하면서, 서버 사회 시스템은 다음 의존 순서로 확장한다.

### Foundation

1. World/TickRun/Repository와 Prisma 런타임 연결
2. Account/Transaction/LedgerEntry와 재시작 복원
3. DomainEvent/Outbox/Projection
4. 결정론적 City Tick 빈 pipeline과 processor contract

### Labor Economy

5. Person 정규화, Skill/Relationship/MemoryEvent
6. JobMarketMetric/JobPosting/Application
7. EmploymentContract/Salary/실업 상태
8. Unity 채용/출근 projection

### Corporate Consumer Economy

9. CompanyMember/Policy
10. Inventory/BOM/ProductionBatch
11. MarketOffer/Sale/Consumption
12. CorporateResult와 회사/제품 Unity 변화

### Housing and Finance

13. DistrictMetric/Property/Lease/Rent/통근
14. Bank/Credit/Loan/Mortgage/연체·조정
15. 공공 임대/재교육/공공 일자리

### Capital and Meta

16. 실적 기반 CITY EXCHANGE
17. ContributionEvent/LIFE RANK/세부 랭킹
18. LIFE HALL projection
19. World Event와 evidence 뉴스 확장

각 단계는 이전 단계의 실데이터를 소비해야 한다. 예를 들어 Stock은 최소 여러 Tick의 CorporateResult가 쌓인 뒤에만 시작한다.

DB migration의 구체적인 expand/backfill/cutover 순서는 [`SOCIETY_SYSTEM_GAP_ANALYSIS.md`](./SOCIETY_SYSTEM_GAP_ANALYSIS.md#8-단계적-db-migration-제안)에 정의한다.

## 14. 완료 기준

사회 시스템 Foundation 완료:

- 서버 재시작 후 마지막 committed Tick 복원
- 동일 Tick 중복 실행 불가
- 균형 원장 불변식 100%
- AI 없이도 Production→Ranking pipeline 실행
- Mock/Live AI 모두 동일 Proposal validator 통과

첫 연결 사회 루프 완료:

- 회사의 실제 주문이 생산과 Job 수요를 만든다
- 고용이 급여를 만들고 급여가 소비/주거 능력을 바꾼다
- 소비가 회사 매출과 재고를 바꾼다
- 회사/고용 변화가 District 지표와 Housing 가격에 반영된다
- CorporateResult가 Stock fundamental을 바꾼다
- 세금이 Government 프로그램의 실제 재원이 된다
- 실업/연체/파산 뒤 재기 route를 플레이할 수 있다
- 위 사건이 evidence 뉴스, Life History, Ranking에 중복 없이 연결된다
- Unity에서 최소 출근, 구매, 제품 사용, 이사, 회사 성장 중 세 가지 이상이 눈에 보인다

최종 판단 기준은 “시스템 수가 많은가”가 아니다. 하나의 선택이 다른 시민의 일자리, 소비, 집, 회사, 투자, 평판을 바꾸고 그 결과가 다시 플레이어에게 새로운 선택으로 돌아오는가다.
