# LIFE AGAIN 사회 시스템 데이터베이스 구현

> 구현 기준: 2026-08-05  
> 범위: Prisma 6.19.3 + SQLite 개발 DB의 **expand 단계**. 기존 11개 모델과 기존 데이터는 유지한다.

## 1. 이번 단계에서 구현된 것

마이그레이션 [`20260805093624_society_foundation`](../apps/server/prisma/migrations/20260805093624_society_foundation/migration.sql)은 기존 테이블을 삭제하거나 재작성하지 않고 다음 관계형 기반을 추가한다.

| 영역 | 현재 상태 모델 | 이력·결과 모델 |
|---|---|---|
| 지역 | `District` | `CityTickRun`이 시뮬레이션 실행 경계를 기록 |
| 노동시장 | `JobDefinition`, `JobPosting`, `Employment` | 채용공고와 고용 모두 session 범위 idempotency key 보유 |
| 주거 | `Property`, `Lease` | 임대료, 연체, 보호 모드, 납부 Tick을 별도 보존 |
| 정부·금융 | `Government`, `Bank`, `BankAccount`, `Loan` | 대출 원금·잔액·이자·연체 단계와 담보 관계 보존 |
| 기업 | 기존 `Company` + `CompanyFinancial` | `CorporateResult`가 Tick별 손익·현금·부채·시장 근거를 불변 이력으로 보존 |
| 자본시장 | `StockListing`, `Portfolio`, `StockHolding` | `StockTrade`, `StockPriceSnapshot` |
| 랭킹 | `RankingSnapshot` | `RankingEntry`가 7개 LIFE RANK 축과 근거 ID를 보존 |

`GameSession`을 현재 world 경계로 재사용한다. 별도의 `World`로 분리하는 cutover는 런타임 저장소 전환과 함께 진행하며, 이번 migration에서는 기존 session ID를 유지해 데이터 손실을 피한다.

## 2. 핵심 관계

```text
GameSession
 ├─ District ─ Property ─ Lease
 ├─ Company ─ JobPosting ─ Employment ─ Player | NpcAgent
 │           ├─ CompanyFinancial
 │           ├─ CorporateResult ─ StockPriceSnapshot
 │           └─ StockListing ─ StockHolding ─ Portfolio
 ├─ Government ─ BankAccount
 ├─ Bank ─ BankAccount ─ Loan ─ Property(collateral)
 ├─ CityTickRun ─ CorporateResult
 └─ RankingSnapshot ─ RankingEntry ─ Player | NpcAgent | Company
```

직업 AI가 만든 자유 직업명은 `JobDefinition.externalKey`를 통해 canonical 직업으로 연결된다. 급여·임대료·대출·주가·랭킹 점수는 모두 정수 Rule Engine 입력이며 AI가 직접 쓰는 필드가 아니다.

## 3. DB 수준 불변식

Prisma schema의 관계와 unique index 외에 SQLite migration에 명시적인 `CHECK`를 넣었다.

- `Employment`: Player 또는 NPC 중 정확히 한 명만 피고용인
- `Lease`: Player, NPC, Company 중 정확히 한 명만 임차인
- `BankAccount`: Player, NPC, Company, Government 중 정확히 한 명만 소유자
- `Loan`: Player, NPC, Company 중 정확히 한 명만 차주
- `Portfolio`: Player, NPC, Company 중 정확히 한 명만 소유자
- `RankingEntry`: Player, NPC, Company 중 정확히 한 명만 랭킹 대상
- `Property`: 소유자는 최대 한 명이며 공공 공급 전의 무소유 상태는 허용
- 임금 band, 수량, 가격, 주식 수, Tick 범위, 임대·대출 금액은 음수나 역전된 범위를 거절
- `StockTrade.grossAmount = quantity × price`, 매수·매도 포트폴리오는 서로 달라야 함
- LIFE RANK 총점은 0~10,000이며 각 축은 설계 상한을 넘을 수 없음

주의: Prisma SDL은 SQLite `CHECK`를 직접 표현하지 못한다. 따라서 새 migration을 생성할 때 이 migration SQL의 불변식이 유지되는지 shadow DB와 실제 빈 DB migration 검증을 모두 수행한다.

## 4. Idempotency와 인덱스

다음 명령성 모델은 `@@unique([sessionId, idempotencyKey])`를 가진다.

- `JobPosting`
- `Employment`
- `Lease`
- `BankAccount`(opening/import 요청에는 key 사용, legacy row는 null 허용)
- `Loan`
- `StockTrade`

Tick은 `(sessionId, tickNumber)`와 `(sessionId, inputHash)`, 기업 실적은 `(companyId, periodEndTick)`와 `(sessionId, resultHash)`, 랭킹은 `(sessionId, tickNumber, boardType)`로 중복 실행을 막는다. 시장·주거·노동 쿼리에 맞춰 상태, due Tick, district, company, canonical job 인덱스를 추가했다.

DB unique만으로 session 간 참조 일치까지 증명할 수는 없다. 예를 들어 한 session의 Company ID를 다른 session 명령에 넣는 행위는 API의 Permission/Rule Validation에서 거절해야 한다.

## 5. Demo seed

`apps/server/prisma/seed.ts`는 `DEMO_SEED`로 stable ID를 생성하고 전부 upsert한다. 같은 seed로 반복 실행해도 행이 늘어나지 않는다.

기본 seed 2026:

- GameSession 1, NPC 12
- District 7
- canonical JobDefinition 29
- Company/CompanyFinancial/CorporateResult 각 3
- JobPosting 3, Employment 4
- Property 3, Lease 1
- Government 1, Bank 1, BankAccount 16, Loan 1
- StockListing 1, Portfolio 2, StockHolding 2, StockTrade 1
- CityTickRun 1, RankingSnapshot 1, RankingEntry 2

seed 주식 가격은 랜덤 워크가 아니다. `CorporateResult`를 evidence로 참조하는 `StockPriceSnapshot`을 함께 만들며, 이후 Tick에서는 서버 Rule Engine이 같은 관계를 유지해야 한다.

## 6. 실행과 검증

저장소 루트:

```bash
npm run db:validate
npm run db:generate
npm run db:migrate
npm run db:seed
```

배포·CI처럼 interactive migration 생성을 허용하지 않는 환경:

```bash
npm run db:migrate:deploy
npm run db:seed
```

검증한 내용:

- 기존 `dev.db`에 additive migration 적용 성공
- 빈 임시 SQLite DB에 초기 migration과 사회 foundation migration 순차 적용 성공
- 빈 DB seed 및 같은 DB seed 2회 반복 성공
- `PRAGMA foreign_key_check`: 위반 0
- 잘못된 `Employment` actor 삽입: `Employment_actor_xor` CHECK로 거절
- `prisma validate`, `prisma generate`, server typecheck, server 22 tests, repository lint 통과

## 7. 아직 연결되지 않은 부분

이 schema는 영속화 기반이며 현재 `GameEngine`의 권한형 상태를 자동으로 저장하지 않는다. 다음 단계는 다음 순서로 진행한다.

1. `GameRepository`와 Prisma transaction 구현
2. 메모리 결과를 DB에 shadow write하고 snapshot hash 비교
3. City Tick 전체를 한 DB transaction으로 commit
4. 재시작 복원과 같은 Tick 재시도 검증
5. 100% parity 이후 DB read로 cutover

또한 기존 `LedgerEntry`에는 거래 header와 Account FK가 아직 없다. 돈 이동은 당분간 기존 원장 규칙을 유지하며, `BankAccount.balance`·`Company.cash`·legacy NPC money와의 projection drift 검사를 추가한 뒤 정규화된 Transaction/Account로 전환해야 한다.
