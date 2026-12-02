-- CreateTable
CREATE TABLE "District" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "sessionId" TEXT NOT NULL,
    "externalKey" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "population" INTEGER NOT NULL DEFAULT 0,
    "jobCount" INTEGER NOT NULL DEFAULT 0,
    "availableHomes" INTEGER NOT NULL DEFAULT 0,
    "averageRent" INTEGER NOT NULL DEFAULT 0,
    "propertyPriceBasis" INTEGER NOT NULL DEFAULT 10000,
    "employmentBasis" INTEGER NOT NULL DEFAULT 5000,
    "commercialBasis" INTEGER NOT NULL DEFAULT 5000,
    "transportBasis" INTEGER NOT NULL DEFAULT 5000,
    "safetyBasis" INTEGER NOT NULL DEFAULT 5000,
    "amenityBasis" INTEGER NOT NULL DEFAULT 5000,
    "vacancyBasis" INTEGER NOT NULL DEFAULT 0,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "District_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "GameSession" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "District_counts_nonnegative" CHECK ("population" >= 0 AND "jobCount" >= 0 AND "availableHomes" >= 0 AND "averageRent" >= 0),
    CONSTRAINT "District_basis_valid" CHECK ("propertyPriceBasis" >= 0 AND "employmentBasis" BETWEEN 0 AND 10000 AND "commercialBasis" BETWEEN 0 AND 10000 AND "transportBasis" BETWEEN 0 AND 10000 AND "safetyBasis" BETWEEN 0 AND 10000 AND "amenityBasis" BETWEEN 0 AND 10000 AND "vacancyBasis" BETWEEN 0 AND 10000)
);

-- CreateTable
CREATE TABLE "JobDefinition" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "externalKey" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "industryId" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "requiredSkillsJson" TEXT NOT NULL,
    "workModulesJson" TEXT NOT NULL,
    "outputProductsJson" TEXT NOT NULL,
    "outputServicesJson" TEXT NOT NULL,
    "npcAllowed" BOOLEAN NOT NULL DEFAULT true,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "JobPosting" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "sessionId" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "districtId" TEXT,
    "jobDefinitionId" TEXT NOT NULL,
    "idempotencyKey" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'OPEN',
    "openings" INTEGER NOT NULL DEFAULT 1,
    "filledOpenings" INTEGER NOT NULL DEFAULT 0,
    "minWagePerTick" INTEGER NOT NULL,
    "maxWagePerTick" INTEGER NOT NULL,
    "requiredSkillsJson" TEXT NOT NULL,
    "createdTick" INTEGER NOT NULL,
    "closesAtTick" INTEGER,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "JobPosting_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "GameSession" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "JobPosting_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "JobPosting_districtId_fkey" FOREIGN KEY ("districtId") REFERENCES "District" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "JobPosting_jobDefinitionId_fkey" FOREIGN KEY ("jobDefinitionId") REFERENCES "JobDefinition" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "JobPosting_openings_valid" CHECK ("openings" > 0 AND "filledOpenings" >= 0 AND "filledOpenings" <= "openings"),
    CONSTRAINT "JobPosting_wage_band_valid" CHECK ("minWagePerTick" >= 0 AND "maxWagePerTick" >= "minWagePerTick"),
    CONSTRAINT "JobPosting_tick_range_valid" CHECK ("createdTick" >= 0 AND ("closesAtTick" IS NULL OR "closesAtTick" >= "createdTick"))
);

-- CreateTable
CREATE TABLE "Employment" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "sessionId" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "jobDefinitionId" TEXT NOT NULL,
    "jobPostingId" TEXT,
    "playerId" TEXT,
    "npcId" TEXT,
    "idempotencyKey" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "wagePerTick" INTEGER NOT NULL,
    "payCycleTicks" INTEGER NOT NULL DEFAULT 1,
    "scheduledHours" INTEGER NOT NULL DEFAULT 8,
    "satisfaction" INTEGER NOT NULL DEFAULT 50,
    "performanceBasis" INTEGER NOT NULL DEFAULT 10000,
    "startedTick" INTEGER NOT NULL,
    "endedTick" INTEGER,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Employment_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "GameSession" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Employment_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Employment_jobDefinitionId_fkey" FOREIGN KEY ("jobDefinitionId") REFERENCES "JobDefinition" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Employment_jobPostingId_fkey" FOREIGN KEY ("jobPostingId") REFERENCES "JobPosting" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Employment_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "Player" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Employment_npcId_fkey" FOREIGN KEY ("npcId") REFERENCES "NpcAgent" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Employment_actor_xor" CHECK (("playerId" IS NOT NULL AND "npcId" IS NULL) OR ("playerId" IS NULL AND "npcId" IS NOT NULL)),
    CONSTRAINT "Employment_terms_valid" CHECK ("wagePerTick" >= 0 AND "payCycleTicks" > 0 AND "scheduledHours" BETWEEN 0 AND 24 AND "satisfaction" BETWEEN 0 AND 100 AND "performanceBasis" >= 0),
    CONSTRAINT "Employment_tick_range_valid" CHECK ("startedTick" >= 0 AND ("endedTick" IS NULL OR "endedTick" >= "startedTick"))
);

-- CreateTable
CREATE TABLE "Property" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "sessionId" TEXT NOT NULL,
    "districtId" TEXT NOT NULL,
    "externalKey" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "propertyType" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'AVAILABLE',
    "ownerPlayerId" TEXT,
    "ownerNpcId" TEXT,
    "ownerCompanyId" TEXT,
    "ownerGovernmentId" TEXT,
    "purchasePrice" INTEGER NOT NULL,
    "monthlyRent" INTEGER NOT NULL,
    "maintenanceCost" INTEGER NOT NULL DEFAULT 0,
    "qualityBasis" INTEGER NOT NULL DEFAULT 5000,
    "capacity" INTEGER NOT NULL DEFAULT 1,
    "occupiedUnits" INTEGER NOT NULL DEFAULT 0,
    "commuteBasis" INTEGER NOT NULL DEFAULT 5000,
    "facilitiesJson" TEXT NOT NULL DEFAULT '[]',
    "createdTick" INTEGER NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Property_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "GameSession" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Property_districtId_fkey" FOREIGN KEY ("districtId") REFERENCES "District" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Property_ownerPlayerId_fkey" FOREIGN KEY ("ownerPlayerId") REFERENCES "Player" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Property_ownerNpcId_fkey" FOREIGN KEY ("ownerNpcId") REFERENCES "NpcAgent" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Property_ownerCompanyId_fkey" FOREIGN KEY ("ownerCompanyId") REFERENCES "Company" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Property_ownerGovernmentId_fkey" FOREIGN KEY ("ownerGovernmentId") REFERENCES "Government" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Property_owner_at_most_one" CHECK ((("ownerPlayerId" IS NOT NULL) + ("ownerNpcId" IS NOT NULL) + ("ownerCompanyId" IS NOT NULL) + ("ownerGovernmentId" IS NOT NULL)) <= 1),
    CONSTRAINT "Property_costs_nonnegative" CHECK ("purchasePrice" >= 0 AND "monthlyRent" >= 0 AND "maintenanceCost" >= 0),
    CONSTRAINT "Property_capacity_valid" CHECK ("capacity" > 0 AND "occupiedUnits" >= 0 AND "occupiedUnits" <= "capacity"),
    CONSTRAINT "Property_basis_valid" CHECK ("qualityBasis" BETWEEN 0 AND 10000 AND "commuteBasis" BETWEEN 0 AND 10000 AND "createdTick" >= 0)
);

-- CreateTable
CREATE TABLE "Lease" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "sessionId" TEXT NOT NULL,
    "propertyId" TEXT NOT NULL,
    "tenantPlayerId" TEXT,
    "tenantNpcId" TEXT,
    "tenantCompanyId" TEXT,
    "idempotencyKey" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "monthlyRent" INTEGER NOT NULL,
    "deposit" INTEGER NOT NULL DEFAULT 0,
    "startTick" INTEGER NOT NULL,
    "endTick" INTEGER,
    "nextDueTick" INTEGER NOT NULL,
    "arrears" INTEGER NOT NULL DEFAULT 0,
    "protectionMode" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Lease_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "GameSession" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Lease_propertyId_fkey" FOREIGN KEY ("propertyId") REFERENCES "Property" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Lease_tenantPlayerId_fkey" FOREIGN KEY ("tenantPlayerId") REFERENCES "Player" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Lease_tenantNpcId_fkey" FOREIGN KEY ("tenantNpcId") REFERENCES "NpcAgent" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Lease_tenantCompanyId_fkey" FOREIGN KEY ("tenantCompanyId") REFERENCES "Company" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Lease_tenant_exactly_one" CHECK ((("tenantPlayerId" IS NOT NULL) + ("tenantNpcId" IS NOT NULL) + ("tenantCompanyId" IS NOT NULL)) = 1),
    CONSTRAINT "Lease_amounts_nonnegative" CHECK ("monthlyRent" >= 0 AND "deposit" >= 0 AND "arrears" >= 0),
    CONSTRAINT "Lease_tick_range_valid" CHECK ("startTick" >= 0 AND "nextDueTick" >= "startTick" AND ("endTick" IS NULL OR "endTick" >= "startTick"))
);

-- CreateTable
CREATE TABLE "Government" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "sessionId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "policyJson" TEXT NOT NULL DEFAULT '{}',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Government_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "GameSession" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Bank" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "sessionId" TEXT NOT NULL,
    "externalKey" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "reserves" INTEGER NOT NULL DEFAULT 0,
    "capital" INTEGER NOT NULL DEFAULT 0,
    "baseRateBasisPoints" INTEGER NOT NULL DEFAULT 500,
    "minimumCreditScore" INTEGER NOT NULL DEFAULT 300,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Bank_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "GameSession" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Bank_capital_nonnegative" CHECK ("reserves" >= 0 AND "capital" >= 0),
    CONSTRAINT "Bank_rate_and_score_valid" CHECK ("baseRateBasisPoints" BETWEEN 0 AND 10000 AND "minimumCreditScore" BETWEEN 0 AND 1000)
);

-- CreateTable
CREATE TABLE "BankAccount" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "sessionId" TEXT NOT NULL,
    "bankId" TEXT NOT NULL,
    "playerId" TEXT,
    "npcId" TEXT,
    "companyId" TEXT,
    "governmentId" TEXT,
    "idempotencyKey" TEXT,
    "holderType" TEXT NOT NULL,
    "accountType" TEXT NOT NULL,
    "balance" INTEGER NOT NULL DEFAULT 0,
    "currency" TEXT NOT NULL DEFAULT 'CITY_CREDIT',
    "creditScore" INTEGER NOT NULL DEFAULT 650,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "openedTick" INTEGER NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "BankAccount_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "GameSession" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "BankAccount_bankId_fkey" FOREIGN KEY ("bankId") REFERENCES "Bank" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "BankAccount_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "Player" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "BankAccount_npcId_fkey" FOREIGN KEY ("npcId") REFERENCES "NpcAgent" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "BankAccount_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "BankAccount_governmentId_fkey" FOREIGN KEY ("governmentId") REFERENCES "Government" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "BankAccount_holder_exactly_one" CHECK ((("playerId" IS NOT NULL) + ("npcId" IS NOT NULL) + ("companyId" IS NOT NULL) + ("governmentId" IS NOT NULL)) = 1),
    CONSTRAINT "BankAccount_credit_and_version_valid" CHECK ("creditScore" BETWEEN 0 AND 1000 AND "openedTick" >= 0 AND "version" > 0)
);

-- CreateTable
CREATE TABLE "Loan" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "sessionId" TEXT NOT NULL,
    "bankId" TEXT NOT NULL,
    "disbursementAccountId" TEXT NOT NULL,
    "borrowerPlayerId" TEXT,
    "borrowerNpcId" TEXT,
    "borrowerCompanyId" TEXT,
    "collateralPropertyId" TEXT,
    "idempotencyKey" TEXT NOT NULL,
    "loanType" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "principal" INTEGER NOT NULL,
    "outstandingPrincipal" INTEGER NOT NULL,
    "interestBasisPoints" INTEGER NOT NULL,
    "installmentAmount" INTEGER NOT NULL,
    "nextDueTick" INTEGER NOT NULL,
    "maturityTick" INTEGER NOT NULL,
    "delinquencyStage" INTEGER NOT NULL DEFAULT 0,
    "protectionMode" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Loan_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "GameSession" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Loan_bankId_fkey" FOREIGN KEY ("bankId") REFERENCES "Bank" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Loan_disbursementAccountId_fkey" FOREIGN KEY ("disbursementAccountId") REFERENCES "BankAccount" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Loan_borrowerPlayerId_fkey" FOREIGN KEY ("borrowerPlayerId") REFERENCES "Player" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Loan_borrowerNpcId_fkey" FOREIGN KEY ("borrowerNpcId") REFERENCES "NpcAgent" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Loan_borrowerCompanyId_fkey" FOREIGN KEY ("borrowerCompanyId") REFERENCES "Company" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Loan_collateralPropertyId_fkey" FOREIGN KEY ("collateralPropertyId") REFERENCES "Property" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Loan_borrower_exactly_one" CHECK ((("borrowerPlayerId" IS NOT NULL) + ("borrowerNpcId" IS NOT NULL) + ("borrowerCompanyId" IS NOT NULL)) = 1),
    CONSTRAINT "Loan_amounts_valid" CHECK ("principal" > 0 AND "outstandingPrincipal" >= 0 AND "outstandingPrincipal" <= "principal" AND "interestBasisPoints" >= 0 AND "installmentAmount" > 0),
    CONSTRAINT "Loan_schedule_valid" CHECK ("nextDueTick" >= 0 AND "maturityTick" >= "nextDueTick" AND "delinquencyStage" BETWEEN 0 AND 8)
);

-- CreateTable
CREATE TABLE "CompanyFinancial" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "sessionId" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "cash" INTEGER NOT NULL,
    "inventoryValue" INTEGER NOT NULL DEFAULT 0,
    "propertyValue" INTEGER NOT NULL DEFAULT 0,
    "receivables" INTEGER NOT NULL DEFAULT 0,
    "liabilities" INTEGER NOT NULL DEFAULT 0,
    "retainedEarnings" INTEGER NOT NULL DEFAULT 0,
    "workingCapital" INTEGER NOT NULL DEFAULT 0,
    "version" INTEGER NOT NULL DEFAULT 1,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "CompanyFinancial_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "GameSession" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "CompanyFinancial_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "CompanyFinancial_assets_nonnegative" CHECK ("inventoryValue" >= 0 AND "propertyValue" >= 0 AND "receivables" >= 0 AND "liabilities" >= 0 AND "version" > 0)
);

-- CreateTable
CREATE TABLE "CorporateResult" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "sessionId" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "tickRunId" TEXT,
    "periodStartTick" INTEGER NOT NULL,
    "periodEndTick" INTEGER NOT NULL,
    "revenue" INTEGER NOT NULL,
    "costOfGoods" INTEGER NOT NULL,
    "payroll" INTEGER NOT NULL,
    "rent" INTEGER NOT NULL,
    "interest" INTEGER NOT NULL,
    "tax" INTEGER NOT NULL,
    "netIncome" INTEGER NOT NULL,
    "closingCash" INTEGER NOT NULL,
    "closingDebt" INTEGER NOT NULL,
    "growthBasis" INTEGER NOT NULL DEFAULT 0,
    "marketShareBasis" INTEGER NOT NULL DEFAULT 0,
    "productQualityBasis" INTEGER NOT NULL DEFAULT 0,
    "reputationBasis" INTEGER NOT NULL DEFAULT 0,
    "resultHash" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "CorporateResult_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "GameSession" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "CorporateResult_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "CorporateResult_tickRunId_fkey" FOREIGN KEY ("tickRunId") REFERENCES "CityTickRun" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "CorporateResult_tick_range_valid" CHECK ("periodStartTick" >= 0 AND "periodEndTick" >= "periodStartTick"),
    CONSTRAINT "CorporateResult_costs_nonnegative" CHECK ("revenue" >= 0 AND "costOfGoods" >= 0 AND "payroll" >= 0 AND "rent" >= 0 AND "interest" >= 0 AND "tax" >= 0 AND "closingDebt" >= 0),
    CONSTRAINT "CorporateResult_basis_valid" CHECK ("marketShareBasis" BETWEEN 0 AND 10000 AND "productQualityBasis" BETWEEN 0 AND 10000 AND "reputationBasis" BETWEEN 0 AND 10000)
);

-- CreateTable
CREATE TABLE "StockListing" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "sessionId" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "ticker" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "sharesOutstanding" INTEGER NOT NULL,
    "publicFloatShares" INTEGER NOT NULL,
    "lastPrice" INTEGER NOT NULL,
    "fundamentalPrice" INTEGER NOT NULL,
    "priceFloor" INTEGER NOT NULL,
    "priceCeiling" INTEGER NOT NULL,
    "listedTick" INTEGER NOT NULL,
    "lastClosedTick" INTEGER NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "StockListing_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "GameSession" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "StockListing_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "StockListing_share_count_valid" CHECK ("sharesOutstanding" > 0 AND "publicFloatShares" >= 0 AND "publicFloatShares" <= "sharesOutstanding"),
    CONSTRAINT "StockListing_price_band_valid" CHECK ("lastPrice" > 0 AND "fundamentalPrice" > 0 AND "priceFloor" > 0 AND "priceCeiling" >= "priceFloor"),
    CONSTRAINT "StockListing_tick_and_version_valid" CHECK ("listedTick" >= 0 AND "lastClosedTick" >= "listedTick" AND "version" > 0)
);

-- CreateTable
CREATE TABLE "Portfolio" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "sessionId" TEXT NOT NULL,
    "playerId" TEXT,
    "npcId" TEXT,
    "companyId" TEXT,
    "bankAccountId" TEXT,
    "externalKey" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Portfolio_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "GameSession" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Portfolio_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "Player" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Portfolio_npcId_fkey" FOREIGN KEY ("npcId") REFERENCES "NpcAgent" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Portfolio_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Portfolio_bankAccountId_fkey" FOREIGN KEY ("bankAccountId") REFERENCES "BankAccount" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Portfolio_owner_exactly_one" CHECK ((("playerId" IS NOT NULL) + ("npcId" IS NOT NULL) + ("companyId" IS NOT NULL)) = 1)
);

-- CreateTable
CREATE TABLE "StockHolding" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "portfolioId" TEXT NOT NULL,
    "stockListingId" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL,
    "averageCost" INTEGER NOT NULL,
    "realizedProfit" INTEGER NOT NULL DEFAULT 0,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "StockHolding_portfolioId_fkey" FOREIGN KEY ("portfolioId") REFERENCES "Portfolio" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "StockHolding_stockListingId_fkey" FOREIGN KEY ("stockListingId") REFERENCES "StockListing" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "StockHolding_amounts_valid" CHECK ("quantity" >= 0 AND "averageCost" >= 0)
);

-- CreateTable
CREATE TABLE "StockTrade" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "sessionId" TEXT NOT NULL,
    "stockListingId" TEXT NOT NULL,
    "buyerPortfolioId" TEXT NOT NULL,
    "sellerPortfolioId" TEXT NOT NULL,
    "idempotencyKey" TEXT NOT NULL,
    "tickNumber" INTEGER NOT NULL,
    "quantity" INTEGER NOT NULL,
    "price" INTEGER NOT NULL,
    "grossAmount" INTEGER NOT NULL,
    "feeAmount" INTEGER NOT NULL DEFAULT 0,
    "buyOrderId" TEXT,
    "sellOrderId" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "StockTrade_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "GameSession" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "StockTrade_stockListingId_fkey" FOREIGN KEY ("stockListingId") REFERENCES "StockListing" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "StockTrade_buyerPortfolioId_fkey" FOREIGN KEY ("buyerPortfolioId") REFERENCES "Portfolio" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "StockTrade_sellerPortfolioId_fkey" FOREIGN KEY ("sellerPortfolioId") REFERENCES "Portfolio" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "StockTrade_distinct_parties" CHECK ("buyerPortfolioId" <> "sellerPortfolioId"),
    CONSTRAINT "StockTrade_amounts_valid" CHECK ("quantity" > 0 AND "price" > 0 AND "grossAmount" = "quantity" * "price" AND "feeAmount" >= 0 AND "feeAmount" <= "grossAmount" AND "tickNumber" >= 0)
);

-- CreateTable
CREATE TABLE "StockPriceSnapshot" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "sessionId" TEXT NOT NULL,
    "stockListingId" TEXT NOT NULL,
    "tickNumber" INTEGER NOT NULL,
    "closePrice" INTEGER NOT NULL,
    "fundamentalPrice" INTEGER NOT NULL,
    "volume" INTEGER NOT NULL DEFAULT 0,
    "corporateResultId" TEXT,
    "evidenceJson" TEXT NOT NULL DEFAULT '[]',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "StockPriceSnapshot_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "GameSession" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "StockPriceSnapshot_stockListingId_fkey" FOREIGN KEY ("stockListingId") REFERENCES "StockListing" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "StockPriceSnapshot_corporateResultId_fkey" FOREIGN KEY ("corporateResultId") REFERENCES "CorporateResult" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "StockPriceSnapshot_values_valid" CHECK ("tickNumber" >= 0 AND "closePrice" > 0 AND "fundamentalPrice" > 0 AND "volume" >= 0)
);

-- CreateTable
CREATE TABLE "CityTickRun" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "sessionId" TEXT NOT NULL,
    "tickNumber" INTEGER NOT NULL,
    "status" TEXT NOT NULL,
    "seed" INTEGER NOT NULL,
    "rulesetVersion" TEXT NOT NULL,
    "inputHash" TEXT NOT NULL,
    "resultHash" TEXT,
    "startedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "committedAt" DATETIME,
    "failureReason" TEXT,
    CONSTRAINT "CityTickRun_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "GameSession" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "CityTickRun_tick_valid" CHECK ("tickNumber" >= 0)
);

-- CreateTable
CREATE TABLE "RankingSnapshot" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "sessionId" TEXT NOT NULL,
    "tickRunId" TEXT,
    "tickNumber" INTEGER NOT NULL,
    "boardType" TEXT NOT NULL,
    "inputHash" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "RankingSnapshot_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "GameSession" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "RankingSnapshot_tickRunId_fkey" FOREIGN KEY ("tickRunId") REFERENCES "CityTickRun" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "RankingEntry" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "snapshotId" TEXT NOT NULL,
    "subjectKey" TEXT NOT NULL,
    "subjectType" TEXT NOT NULL,
    "playerId" TEXT,
    "npcId" TEXT,
    "companyId" TEXT,
    "rank" INTEGER NOT NULL,
    "totalScore" INTEGER NOT NULL,
    "economicPower" INTEGER NOT NULL DEFAULT 0,
    "careerAchievement" INTEGER NOT NULL DEFAULT 0,
    "businessImpact" INTEGER NOT NULL DEFAULT 0,
    "innovation" INTEGER NOT NULL DEFAULT 0,
    "cityContribution" INTEGER NOT NULL DEFAULT 0,
    "trustReputation" INTEGER NOT NULL DEFAULT 0,
    "lifeAchievement" INTEGER NOT NULL DEFAULT 0,
    "percentileBasis" INTEGER NOT NULL DEFAULT 0,
    "tierTitle" TEXT NOT NULL,
    "evidenceJson" TEXT NOT NULL DEFAULT '[]',
    CONSTRAINT "RankingEntry_snapshotId_fkey" FOREIGN KEY ("snapshotId") REFERENCES "RankingSnapshot" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "RankingEntry_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "Player" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "RankingEntry_npcId_fkey" FOREIGN KEY ("npcId") REFERENCES "NpcAgent" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "RankingEntry_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "RankingEntry_subject_exactly_one" CHECK ((("playerId" IS NOT NULL) + ("npcId" IS NOT NULL) + ("companyId" IS NOT NULL)) = 1),
    CONSTRAINT "RankingEntry_rank_and_total_valid" CHECK ("rank" > 0 AND "totalScore" BETWEEN 0 AND 10000 AND "percentileBasis" BETWEEN 0 AND 10000),
    CONSTRAINT "RankingEntry_components_valid" CHECK ("economicPower" BETWEEN 0 AND 1500 AND "careerAchievement" BETWEEN 0 AND 1500 AND "businessImpact" BETWEEN 0 AND 1500 AND "innovation" BETWEEN 0 AND 1500 AND "cityContribution" BETWEEN 0 AND 1500 AND "trustReputation" BETWEEN 0 AND 1000 AND "lifeAchievement" BETWEEN 0 AND 1500)
);

-- CreateIndex
CREATE INDEX "District_sessionId_kind_idx" ON "District"("sessionId", "kind");

-- CreateIndex
CREATE INDEX "District_sessionId_employmentBasis_idx" ON "District"("sessionId", "employmentBasis");

-- CreateIndex
CREATE UNIQUE INDEX "District_sessionId_externalKey_key" ON "District"("sessionId", "externalKey");

-- CreateIndex
CREATE UNIQUE INDEX "JobDefinition_externalKey_key" ON "JobDefinition"("externalKey");

-- CreateIndex
CREATE INDEX "JobDefinition_industryId_active_idx" ON "JobDefinition"("industryId", "active");

-- CreateIndex
CREATE INDEX "JobPosting_sessionId_status_createdTick_idx" ON "JobPosting"("sessionId", "status", "createdTick");

-- CreateIndex
CREATE INDEX "JobPosting_companyId_status_idx" ON "JobPosting"("companyId", "status");

-- CreateIndex
CREATE INDEX "JobPosting_jobDefinitionId_status_idx" ON "JobPosting"("jobDefinitionId", "status");

-- CreateIndex
CREATE INDEX "JobPosting_districtId_status_idx" ON "JobPosting"("districtId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "JobPosting_sessionId_idempotencyKey_key" ON "JobPosting"("sessionId", "idempotencyKey");

-- CreateIndex
CREATE INDEX "Employment_sessionId_status_idx" ON "Employment"("sessionId", "status");

-- CreateIndex
CREATE INDEX "Employment_companyId_status_idx" ON "Employment"("companyId", "status");

-- CreateIndex
CREATE INDEX "Employment_playerId_status_idx" ON "Employment"("playerId", "status");

-- CreateIndex
CREATE INDEX "Employment_npcId_status_idx" ON "Employment"("npcId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "Employment_sessionId_idempotencyKey_key" ON "Employment"("sessionId", "idempotencyKey");

-- CreateIndex
CREATE INDEX "Property_districtId_status_monthlyRent_idx" ON "Property"("districtId", "status", "monthlyRent");

-- CreateIndex
CREATE INDEX "Property_ownerPlayerId_idx" ON "Property"("ownerPlayerId");

-- CreateIndex
CREATE INDEX "Property_ownerNpcId_idx" ON "Property"("ownerNpcId");

-- CreateIndex
CREATE INDEX "Property_ownerCompanyId_idx" ON "Property"("ownerCompanyId");

-- CreateIndex
CREATE UNIQUE INDEX "Property_sessionId_externalKey_key" ON "Property"("sessionId", "externalKey");

-- CreateIndex
CREATE INDEX "Lease_sessionId_status_nextDueTick_idx" ON "Lease"("sessionId", "status", "nextDueTick");

-- CreateIndex
CREATE INDEX "Lease_propertyId_status_idx" ON "Lease"("propertyId", "status");

-- CreateIndex
CREATE INDEX "Lease_tenantPlayerId_status_idx" ON "Lease"("tenantPlayerId", "status");

-- CreateIndex
CREATE INDEX "Lease_tenantNpcId_status_idx" ON "Lease"("tenantNpcId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "Lease_sessionId_idempotencyKey_key" ON "Lease"("sessionId", "idempotencyKey");

-- CreateIndex
CREATE UNIQUE INDEX "Government_sessionId_key" ON "Government"("sessionId");

-- CreateIndex
CREATE INDEX "Bank_sessionId_status_idx" ON "Bank"("sessionId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "Bank_sessionId_externalKey_key" ON "Bank"("sessionId", "externalKey");

-- CreateIndex
CREATE INDEX "BankAccount_sessionId_holderType_status_idx" ON "BankAccount"("sessionId", "holderType", "status");

-- CreateIndex
CREATE INDEX "BankAccount_playerId_idx" ON "BankAccount"("playerId");

-- CreateIndex
CREATE INDEX "BankAccount_npcId_idx" ON "BankAccount"("npcId");

-- CreateIndex
CREATE INDEX "BankAccount_companyId_idx" ON "BankAccount"("companyId");

-- CreateIndex
CREATE INDEX "BankAccount_governmentId_idx" ON "BankAccount"("governmentId");

-- CreateIndex
CREATE UNIQUE INDEX "BankAccount_sessionId_idempotencyKey_key" ON "BankAccount"("sessionId", "idempotencyKey");

-- CreateIndex
CREATE INDEX "Loan_sessionId_status_nextDueTick_idx" ON "Loan"("sessionId", "status", "nextDueTick");

-- CreateIndex
CREATE INDEX "Loan_bankId_status_idx" ON "Loan"("bankId", "status");

-- CreateIndex
CREATE INDEX "Loan_borrowerPlayerId_status_idx" ON "Loan"("borrowerPlayerId", "status");

-- CreateIndex
CREATE INDEX "Loan_borrowerNpcId_status_idx" ON "Loan"("borrowerNpcId", "status");

-- CreateIndex
CREATE INDEX "Loan_borrowerCompanyId_status_idx" ON "Loan"("borrowerCompanyId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "Loan_sessionId_idempotencyKey_key" ON "Loan"("sessionId", "idempotencyKey");

-- CreateIndex
CREATE UNIQUE INDEX "CompanyFinancial_companyId_key" ON "CompanyFinancial"("companyId");

-- CreateIndex
CREATE INDEX "CompanyFinancial_sessionId_updatedAt_idx" ON "CompanyFinancial"("sessionId", "updatedAt");

-- CreateIndex
CREATE INDEX "CorporateResult_sessionId_periodEndTick_idx" ON "CorporateResult"("sessionId", "periodEndTick");

-- CreateIndex
CREATE UNIQUE INDEX "CorporateResult_companyId_periodEndTick_key" ON "CorporateResult"("companyId", "periodEndTick");

-- CreateIndex
CREATE UNIQUE INDEX "CorporateResult_sessionId_resultHash_key" ON "CorporateResult"("sessionId", "resultHash");

-- CreateIndex
CREATE UNIQUE INDEX "StockListing_companyId_key" ON "StockListing"("companyId");

-- CreateIndex
CREATE INDEX "StockListing_sessionId_status_idx" ON "StockListing"("sessionId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "StockListing_sessionId_ticker_key" ON "StockListing"("sessionId", "ticker");

-- CreateIndex
CREATE INDEX "Portfolio_playerId_status_idx" ON "Portfolio"("playerId", "status");

-- CreateIndex
CREATE INDEX "Portfolio_npcId_status_idx" ON "Portfolio"("npcId", "status");

-- CreateIndex
CREATE INDEX "Portfolio_companyId_status_idx" ON "Portfolio"("companyId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "Portfolio_sessionId_externalKey_key" ON "Portfolio"("sessionId", "externalKey");

-- CreateIndex
CREATE INDEX "StockHolding_stockListingId_quantity_idx" ON "StockHolding"("stockListingId", "quantity");

-- CreateIndex
CREATE UNIQUE INDEX "StockHolding_portfolioId_stockListingId_key" ON "StockHolding"("portfolioId", "stockListingId");

-- CreateIndex
CREATE INDEX "StockTrade_stockListingId_tickNumber_idx" ON "StockTrade"("stockListingId", "tickNumber");

-- CreateIndex
CREATE INDEX "StockTrade_buyerPortfolioId_createdAt_idx" ON "StockTrade"("buyerPortfolioId", "createdAt");

-- CreateIndex
CREATE INDEX "StockTrade_sellerPortfolioId_createdAt_idx" ON "StockTrade"("sellerPortfolioId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "StockTrade_sessionId_idempotencyKey_key" ON "StockTrade"("sessionId", "idempotencyKey");

-- CreateIndex
CREATE INDEX "StockPriceSnapshot_sessionId_tickNumber_idx" ON "StockPriceSnapshot"("sessionId", "tickNumber");

-- CreateIndex
CREATE UNIQUE INDEX "StockPriceSnapshot_stockListingId_tickNumber_key" ON "StockPriceSnapshot"("stockListingId", "tickNumber");

-- CreateIndex
CREATE INDEX "CityTickRun_sessionId_status_startedAt_idx" ON "CityTickRun"("sessionId", "status", "startedAt");

-- CreateIndex
CREATE UNIQUE INDEX "CityTickRun_sessionId_tickNumber_key" ON "CityTickRun"("sessionId", "tickNumber");

-- CreateIndex
CREATE UNIQUE INDEX "CityTickRun_sessionId_inputHash_key" ON "CityTickRun"("sessionId", "inputHash");

-- CreateIndex
CREATE INDEX "RankingSnapshot_sessionId_boardType_tickNumber_idx" ON "RankingSnapshot"("sessionId", "boardType", "tickNumber");

-- CreateIndex
CREATE UNIQUE INDEX "RankingSnapshot_sessionId_tickNumber_boardType_key" ON "RankingSnapshot"("sessionId", "tickNumber", "boardType");

-- CreateIndex
CREATE UNIQUE INDEX "RankingSnapshot_sessionId_inputHash_key" ON "RankingSnapshot"("sessionId", "inputHash");

-- CreateIndex
CREATE INDEX "RankingEntry_playerId_idx" ON "RankingEntry"("playerId");

-- CreateIndex
CREATE INDEX "RankingEntry_npcId_idx" ON "RankingEntry"("npcId");

-- CreateIndex
CREATE INDEX "RankingEntry_companyId_idx" ON "RankingEntry"("companyId");

-- CreateIndex
CREATE UNIQUE INDEX "RankingEntry_snapshotId_subjectKey_key" ON "RankingEntry"("snapshotId", "subjectKey");

-- CreateIndex
CREATE UNIQUE INDEX "RankingEntry_snapshotId_rank_key" ON "RankingEntry"("snapshotId", "rank");
