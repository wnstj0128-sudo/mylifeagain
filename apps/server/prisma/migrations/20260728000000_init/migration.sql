-- CreateTable
CREATE TABLE "GameSession" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "phase" TEXT NOT NULL,
    "aiMode" TEXT NOT NULL,
    "seed" INTEGER NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

CREATE TABLE "Player" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "sessionId" TEXT NOT NULL,
    "nickname" TEXT NOT NULL,
    "dream" TEXT NOT NULL,
    "careerJson" TEXT NOT NULL,
    "cash" INTEGER NOT NULL,
    "energy" INTEGER NOT NULL,
    "reputation" INTEGER NOT NULL,
    "currentGoal" TEXT NOT NULL,
    "companyId" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

CREATE TABLE "Company" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "ownerId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "cash" INTEGER NOT NULL,
    "assets" INTEGER NOT NULL DEFAULT 0,
    "debt" INTEGER NOT NULL DEFAULT 0,
    "revenue" INTEGER NOT NULL DEFAULT 0,
    "netIncome" INTEGER NOT NULL DEFAULT 0,
    "employeeMood" INTEGER NOT NULL DEFAULT 50,
    "customerMood" INTEGER NOT NULL DEFAULT 50,
    "brandReputation" INTEGER NOT NULL DEFAULT 10,
    "productionLevel" INTEGER NOT NULL DEFAULT 1,
    "researchLevel" INTEGER NOT NULL DEFAULT 1,
    "securityLevel" INTEGER NOT NULL DEFAULT 1,
    "marketShareBasis" INTEGER NOT NULL DEFAULT 0,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

CREATE TABLE "NpcAgent" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "sessionId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "ageGroup" TEXT NOT NULL,
    "professionId" TEXT NOT NULL,
    "skillsJson" TEXT NOT NULL,
    "money" INTEGER NOT NULL,
    "debt" INTEGER NOT NULL,
    "energy" INTEGER NOT NULL,
    "reputation" INTEGER NOT NULL,
    "riskTolerance" REAL NOT NULL,
    "traitsJson" TEXT NOT NULL,
    "currentGoal" TEXT NOT NULL,
    "longTermGoal" TEXT NOT NULL,
    "relationshipsJson" TEXT NOT NULL,
    "memorySummary" TEXT NOT NULL,
    "recentEventsJson" TEXT NOT NULL,
    "employerId" TEXT,
    "businessId" TEXT,
    "propertyId" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

CREATE TABLE "Contract" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "sessionId" TEXT NOT NULL,
    "clientId" TEXT NOT NULL,
    "acceptedById" TEXT,
    "title" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "whyItMatters" TEXT NOT NULL,
    "professionIdsJson" TEXT NOT NULL,
    "workModulesJson" TEXT NOT NULL,
    "requirementsJson" TEXT NOT NULL,
    "reward" INTEGER NOT NULL,
    "tax" INTEGER NOT NULL,
    "deadlineTicks" INTEGER NOT NULL,
    "status" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

CREATE TABLE "Product" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "sessionId" TEXT NOT NULL,
    "productTypeId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "creatorId" TEXT NOT NULL,
    "companyId" TEXT,
    "contributorsJson" TEXT NOT NULL,
    "quality" INTEGER NOT NULL,
    "reliability" INTEGER NOT NULL,
    "efficiency" INTEGER NOT NULL,
    "durability" INTEGER NOT NULL,
    "prestige" INTEGER NOT NULL,
    "utilityEffectsJson" TEXT NOT NULL,
    "materialsJson" TEXT NOT NULL,
    "testResultsJson" TEXT NOT NULL,
    "ownershipHistoryJson" TEXT NOT NULL,
    "maintenanceHistoryJson" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

CREATE TABLE "LedgerEntry" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "sessionId" TEXT NOT NULL,
    "transactionId" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,
    "direction" TEXT NOT NULL,
    "amount" INTEGER NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'CITY_CREDIT',
    "reason" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "LedgerEntry_amount_positive" CHECK ("amount" > 0),
    CONSTRAINT "LedgerEntry_direction_valid" CHECK ("direction" IN ('DEBIT', 'CREDIT'))
);

CREATE TABLE "NewsItem" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "sessionId" TEXT NOT NULL,
    "headline" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "evidenceIdsJson" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE "LifeEvent" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "playerId" TEXT NOT NULL,
    "cityYear" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "icon" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE "CitySnapshot" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "sessionId" TEXT NOT NULL,
    "tick" INTEGER NOT NULL,
    "socialFund" INTEGER NOT NULL,
    "stateJson" TEXT NOT NULL,
    "updatedAt" DATETIME NOT NULL
);

CREATE TABLE "IdempotencyRecord" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "sessionId" TEXT NOT NULL,
    "operation" TEXT NOT NULL,
    "requestHash" TEXT NOT NULL,
    "responseJson" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" DATETIME
);

CREATE UNIQUE INDEX "Player_sessionId_key" ON "Player"("sessionId");
CREATE INDEX "Player_companyId_idx" ON "Player"("companyId");
CREATE UNIQUE INDEX "Company_ownerId_key" ON "Company"("ownerId");
CREATE UNIQUE INDEX "NpcAgent_sessionId_name_key" ON "NpcAgent"("sessionId", "name");
CREATE INDEX "NpcAgent_sessionId_professionId_idx" ON "NpcAgent"("sessionId", "professionId");
CREATE INDEX "Contract_sessionId_status_idx" ON "Contract"("sessionId", "status");
CREATE INDEX "Contract_clientId_idx" ON "Contract"("clientId");
CREATE INDEX "Product_sessionId_creatorId_idx" ON "Product"("sessionId", "creatorId");
CREATE INDEX "Product_companyId_idx" ON "Product"("companyId");
CREATE INDEX "LedgerEntry_sessionId_createdAt_idx" ON "LedgerEntry"("sessionId", "createdAt");
CREATE INDEX "LedgerEntry_transactionId_idx" ON "LedgerEntry"("transactionId");
CREATE INDEX "LedgerEntry_accountId_idx" ON "LedgerEntry"("accountId");
CREATE INDEX "NewsItem_sessionId_createdAt_idx" ON "NewsItem"("sessionId", "createdAt");
CREATE INDEX "LifeEvent_playerId_createdAt_idx" ON "LifeEvent"("playerId", "createdAt");
CREATE UNIQUE INDEX "CitySnapshot_sessionId_key" ON "CitySnapshot"("sessionId");
CREATE UNIQUE INDEX "IdempotencyRecord_sessionId_id_key" ON "IdempotencyRecord"("sessionId", "id");
CREATE INDEX "IdempotencyRecord_expiresAt_idx" ON "IdempotencyRecord"("expiresAt");
CREATE INDEX "GameSession_createdAt_idx" ON "GameSession"("createdAt");
