import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const seed = Number(process.env.DEMO_SEED ?? 2026);
const sessionId = `demo-seed-${seed}`;

type JobSeed = {
  key: string;
  name: string;
  industry: string;
  modules: string[];
  products?: string[];
  services?: string[];
};

const jobSeeds: JobSeed[] = [
  { key: 'architect', name: '건축가', industry: 'construction_real_estate', modules: ['knowledge_diagnosis', 'design'], products: ['building_plan'] },
  { key: 'contractor', name: '시공업자', industry: 'construction_real_estate', modules: ['craft_assembly', 'operations'], products: ['constructed_space'] },
  { key: 'carpenter', name: '목수', industry: 'construction_real_estate', modules: ['design', 'craft_assembly'], products: ['professional_desk', 'workbench'] },
  { key: 'electrician', name: '전기 기술자', industry: 'construction_real_estate', modules: ['knowledge_diagnosis', 'craft_assembly'], services: ['power_system_service'] },
  { key: 'interior_designer', name: '인테리어 디자이너', industry: 'construction_real_estate', modules: ['design', 'creative_prompting'], products: ['interior_plan'], services: ['interior_service'] },
  { key: 'realtor', name: '부동산 중개인', industry: 'construction_real_estate', modules: ['knowledge_diagnosis', 'negotiation_trade'], services: ['brokerage_service'] },
  { key: 'appraiser', name: '감정평가사', industry: 'construction_real_estate', modules: ['knowledge_diagnosis', 'research_experiment'], services: ['valuation_service'] },
  { key: 'vehicle_designer', name: '자동차 설계자', industry: 'automotive_transport', modules: ['knowledge_diagnosis', 'design', 'research_experiment'], products: ['vehicle_blueprint', 'electric_vehicle'] },
  { key: 'vehicle_software_developer', name: '차량 소프트웨어 개발자', industry: 'automotive_transport', modules: ['coding_automation', 'research_experiment'], products: ['vehicle_control_system'] },
  { key: 'vehicle_manufacturer', name: '자동차 제조업자', industry: 'automotive_transport', modules: ['craft_assembly', 'operations'], products: ['electric_vehicle'] },
  { key: 'car_salesperson', name: '자동차 판매원', industry: 'service_commerce', modules: ['knowledge_diagnosis', 'negotiation_trade'], services: ['vehicle_sales_service'] },
  { key: 'mechanic', name: '정비사', industry: 'automotive_transport', modules: ['knowledge_diagnosis', 'craft_assembly'], services: ['vehicle_maintenance_service'] },
  { key: 'transporter', name: '운송업자', industry: 'manufacturing_logistics', modules: ['logistics_routing', 'operations'], services: ['logistics_service'] },
  { key: 'insurance_planner', name: '보험 설계사', industry: 'finance_insurance', modules: ['knowledge_diagnosis', 'negotiation_trade'], services: ['insurance_service'] },
  { key: 'software_developer', name: '소프트웨어 개발자', industry: 'it_ai', modules: ['knowledge_diagnosis', 'coding_automation'], products: ['business_software'] },
  { key: 'ai_engineer', name: 'AI 엔지니어', industry: 'it_ai', modules: ['coding_automation', 'creative_prompting', 'research_experiment'], products: ['ai_automation'] },
  { key: 'data_analyst', name: '데이터 분석가', industry: 'it_ai', modules: ['knowledge_diagnosis', 'research_experiment'], services: ['analytics_service'] },
  { key: 'security_expert', name: '보안 전문가', industry: 'it_ai', modules: ['knowledge_diagnosis', 'coding_automation'], services: ['security_audit_service'] },
  { key: 'farmer', name: '농부', industry: 'food_agriculture', modules: ['operations', 'research_experiment'], products: ['fresh_ingredients'] },
  { key: 'chef', name: '요리사', industry: 'food_agriculture', modules: ['craft_assembly', 'creative_prompting'], products: ['signature_meal'] },
  { key: 'teacher', name: '교사', industry: 'education_research', modules: ['knowledge_diagnosis', 'creative_prompting'], services: ['education_service'] },
  { key: 'accountant', name: '회계사', industry: 'finance_insurance', modules: ['knowledge_diagnosis', 'management_decision'], services: ['accounting_service'] },
  { key: 'marketer', name: '마케터', industry: 'culture_media', modules: ['creative_prompting', 'negotiation_trade'], services: ['campaign_service'] },
  { key: 'journalist', name: '기자', industry: 'culture_media', modules: ['knowledge_diagnosis', 'creative_prompting'], products: ['city_news'] },
  { key: 'lawyer', name: '변호사', industry: 'public_legal', modules: ['knowledge_diagnosis', 'negotiation_trade'], services: ['legal_review_service'] },
  { key: 'doctor', name: '의사', industry: 'medical_life', modules: ['knowledge_diagnosis', 'operations'], services: ['medical_service'] },
  { key: 'video_creator', name: '영상 제작자', industry: 'culture_media', modules: ['creative_prompting', 'operations'], products: ['video_content'] },
  { key: 'fashion_designer', name: '패션 디자이너', industry: 'culture_media', modules: ['design', 'creative_prompting'], products: ['fashion_collection'] },
  { key: 'pet_care_specialist', name: '반려동물 돌봄 전문가', industry: 'medical_life', modules: ['knowledge_diagnosis', 'operations'], services: ['pet_hotel_service'] }
];

const npcSeeds = [
  ['윤슬', 'transporter', '도심 배송 시간을 줄일 안전한 적재 차량 확보', ['실용적', '약속 중시']],
  ['민준', 'vehicle_manufacturer', '대량 생산 가능한 전기차 플랫폼 확보', ['안전 우선', '현장 집중']],
  ['서아', 'carpenter', '디지털 지구용 전문 작업대 주문 수주', ['꼼꼼함', '협동적']],
  ['도윤', 'electrician', '신도시 고압 전력 안전 점검 완료', ['신중함', '원칙적']],
  ['지우', 'ai_engineer', '상점 재고 부족을 예측하는 자동화 검증', ['호기심', '설명 중시']],
  ['하린', 'data_analyst', '상업지구 유동인구 변화 원인 분석', ['분석적', '정직함']],
  ['현우', 'realtor', '빈 작업장과 신규 창업가 연결', ['사교적', '현실적']],
  ['나래', 'chef', '지역 농산물로 회복 특선 메뉴 개발', ['창의적', '따뜻함']],
  ['시온', 'accountant', '초기 기업 세 곳의 현금흐름 점검', ['계획적', '냉정함']],
  ['유진', 'journalist', '물류 수요 급증의 실제 근거 취재', ['집요함', '공정함']],
  ['태오', 'mechanic', '배송 차량 정비 시간을 줄이는 표준 절차 제작', ['실용적', '책임감']],
  ['가은', 'teacher', '직업 전환 시민을 위한 설계 기초 수업 준비', ['인내심', '격려형']]
] as const;

const districtSeeds = [
  ['downtown', '도심', 'DOWNTOWN', 5800, 7200, 7800, 8200, 7100, 7600, 850],
  ['residential', '주거지역', 'RESIDENTIAL', 4100, 5600, 5100, 6500, 7800, 7400, 1100],
  ['commerce', '상업지역', 'COMMERCIAL', 5200, 6800, 8600, 7600, 7000, 7900, 900],
  ['industrial', '산업지역', 'INDUSTRIAL', 2600, 4700, 6200, 6000, 5900, 4300, 1450],
  ['digital', '디지털 산업지역', 'DIGITAL', 4900, 6500, 7400, 8100, 7500, 8000, 780],
  ['education', '교육지역', 'EDUCATION', 3900, 5500, 5800, 6900, 8200, 8800, 720],
  ['frontier', '신도시', 'DEVELOPMENT', 2200, 4200, 3800, 5200, 6600, 4900, 2400]
] as const;

const ids = {
  government: `government-${seed}`,
  bank: `bank-${seed}-civic`,
  mobility: `company-${seed}-river-mobility`,
  ai: `company-${seed}-nexus-ai`,
  housing: `company-${seed}-cityhome`,
  tick: `tick-${seed}-0001`
};

const companySeeds = [
  { id: ids.mobility, ownerId: `npc-${seed}-02`, name: '리버 모빌리티', cash: 120_000, assets: 260_000, debt: 60_000, revenue: 42_000, netIncome: 6_800, brand: 58, production: 3, research: 3, security: 2, share: 1750 },
  { id: ids.ai, ownerId: `npc-${seed}-05`, name: '넥서스 AI', cash: 84_000, assets: 130_000, debt: 24_000, revenue: 31_000, netIncome: 8_200, brand: 62, production: 2, research: 4, security: 4, share: 1280 },
  { id: ids.housing, ownerId: `npc-${seed}-07`, name: '시티홈 파트너스', cash: 76_000, assets: 310_000, debt: 115_000, revenue: 27_000, netIncome: 4_100, brand: 51, production: 2, research: 2, security: 2, share: 940 }
] as const;

const main = async (): Promise<void> => {
  await prisma.gameSession.upsert({
    where: { id: sessionId },
    update: { phase: 'CITY', aiMode: 'mock', seed },
    create: { id: sessionId, phase: 'CITY', aiMode: 'mock', seed }
  });

  await prisma.citySnapshot.upsert({
    where: { sessionId },
    update: { tick: 1, socialFund: 50_000, stateJson: JSON.stringify({ name: '리버스 시티', districts: 7, rulesetVersion: 'society-v1' }) },
    create: {
      id: `city-${seed}`,
      sessionId,
      tick: 1,
      socialFund: 50_000,
      stateJson: JSON.stringify({ name: '리버스 시티', districts: 7, rulesetVersion: 'society-v1' })
    }
  });

  for (const job of jobSeeds) {
    const data = {
      externalKey: job.key,
      name: job.name,
      industryId: job.industry,
      description: `${job.name} 직무를 게임 경제의 생산·서비스 수요와 연결합니다.`,
      requiredSkillsJson: JSON.stringify(job.modules.map((module) => `skill_${module}`)),
      workModulesJson: JSON.stringify(job.modules),
      outputProductsJson: JSON.stringify(job.products ?? []),
      outputServicesJson: JSON.stringify(job.services ?? []),
      npcAllowed: true,
      active: true
    };
    await prisma.jobDefinition.upsert({
      where: { externalKey: job.key },
      update: data,
      create: { id: `job-${job.key}`, ...data }
    });
  }

  for (const [index, [name, professionId, currentGoal, traits]] of npcSeeds.entries()) {
    const id = `npc-${seed}-${String(index + 1).padStart(2, '0')}`;
    const employerId = index === 0 || index === 1 ? ids.mobility : index === 4 ? ids.ai : index === 6 ? ids.housing : null;
    await prisma.npcAgent.upsert({
      where: { id },
      update: { sessionId, name, professionId, currentGoal, traitsJson: JSON.stringify(traits), employerId },
      create: {
        id,
        sessionId,
        name,
        ageGroup: index % 3 === 0 ? '30대' : index % 3 === 1 ? '40대' : '20대',
        professionId,
        skillsJson: JSON.stringify({ primary: 54 + index * 2 }),
        money: 17_000 + index * 1_300,
        debt: index % 4 === 0 ? 2_400 : 0,
        energy: 75,
        reputation: 42 + index * 3,
        riskTolerance: 0.25 + (index % 5) * 0.08,
        traitsJson: JSON.stringify(traits),
        currentGoal,
        longTermGoal: `${name}만의 전문 사업을 리버스 시티에서 안정적으로 운영`,
        relationshipsJson: '[]',
        memorySummary: `${name}은 계약 조건과 과거 거래 결과를 기억한다.`,
        recentEventsJson: JSON.stringify([{ type: 'CITY_ROUTINE', tick: 1, summary: currentGoal }]),
        employerId
      }
    });
  }

  for (const [key, name, kind, averageRent, propertyPriceBasis, employmentBasis, commercialBasis, transportBasis, safetyBasis, vacancyBasis] of districtSeeds) {
    await prisma.district.upsert({
      where: { sessionId_externalKey: { sessionId, externalKey: key } },
      update: { name, kind, averageRent, propertyPriceBasis, employmentBasis, commercialBasis, transportBasis, safetyBasis, amenityBasis: Math.round((commercialBasis + safetyBasis) / 2), vacancyBasis },
      create: {
        id: `district-${seed}-${key}`,
        sessionId,
        externalKey: key,
        name,
        kind,
        population: 180 + employmentBasis / 100,
        jobCount: 70 + commercialBasis / 200,
        availableHomes: Math.max(6, Math.round(vacancyBasis / 100)),
        averageRent,
        propertyPriceBasis,
        employmentBasis,
        commercialBasis,
        transportBasis,
        safetyBasis,
        amenityBasis: Math.round((commercialBasis + safetyBasis) / 2),
        vacancyBasis
      }
    });
  }

  await prisma.government.upsert({
    where: { sessionId },
    update: { name: '리버스 시티 행정청', status: 'ACTIVE' },
    create: { id: ids.government, sessionId, name: '리버스 시티 행정청', policyJson: JSON.stringify({ protectionMode: true, publicJobs: true }) }
  });

  await prisma.bank.upsert({
    where: { sessionId_externalKey: { sessionId, externalKey: 'civic_bank' } },
    update: { reserves: 1_000_000, capital: 300_000, baseRateBasisPoints: 450 },
    create: { id: ids.bank, sessionId, externalKey: 'civic_bank', name: '시민은행', reserves: 1_000_000, capital: 300_000, baseRateBasisPoints: 450, minimumCreditScore: 300 }
  });

  for (const company of companySeeds) {
    await prisma.company.upsert({
      where: { id: company.id },
      update: { name: company.name, cash: company.cash, assets: company.assets, debt: company.debt, revenue: company.revenue, netIncome: company.netIncome, brandReputation: company.brand, productionLevel: company.production, researchLevel: company.research, securityLevel: company.security, marketShareBasis: company.share },
      create: { id: company.id, ownerId: company.ownerId, name: company.name, cash: company.cash, assets: company.assets, debt: company.debt, revenue: company.revenue, netIncome: company.netIncome, brandReputation: company.brand, productionLevel: company.production, researchLevel: company.research, securityLevel: company.security, marketShareBasis: company.share }
    });

    await prisma.companyFinancial.upsert({
      where: { companyId: company.id },
      update: { sessionId, cash: company.cash, inventoryValue: Math.round(company.assets * 0.2), propertyValue: Math.round(company.assets * 0.6), receivables: Math.round(company.revenue * 0.15), liabilities: company.debt, retainedEarnings: company.netIncome, workingCapital: company.cash - Math.round(company.debt * 0.2) },
      create: { id: `financial-${company.id}`, sessionId, companyId: company.id, cash: company.cash, inventoryValue: Math.round(company.assets * 0.2), propertyValue: Math.round(company.assets * 0.6), receivables: Math.round(company.revenue * 0.15), liabilities: company.debt, retainedEarnings: company.netIncome, workingCapital: company.cash - Math.round(company.debt * 0.2) }
    });
  }

  const governmentAccountId = `account-${seed}-government`;
  await prisma.bankAccount.upsert({
    where: { id: governmentAccountId },
    update: { balance: 50_000, creditScore: 900, status: 'ACTIVE' },
    create: { id: governmentAccountId, sessionId, bankId: ids.bank, governmentId: ids.government, idempotencyKey: `seed-${seed}-government-account`, holderType: 'GOVERNMENT', accountType: 'SOCIAL_FUND', balance: 50_000, creditScore: 900, openedTick: 0 }
  });

  for (const company of companySeeds) {
    await prisma.bankAccount.upsert({
      where: { id: `account-${company.id}` },
      update: { balance: company.cash, creditScore: 700 },
      create: { id: `account-${company.id}`, sessionId, bankId: ids.bank, companyId: company.id, idempotencyKey: `seed-${company.id}-account`, holderType: 'COMPANY', accountType: 'OPERATING', balance: company.cash, creditScore: 700, openedTick: 0 }
    });
  }

  for (const [index] of npcSeeds.entries()) {
    const npcId = `npc-${seed}-${String(index + 1).padStart(2, '0')}`;
    await prisma.bankAccount.upsert({
      where: { id: `account-${npcId}` },
      update: { balance: 17_000 + index * 1_300, creditScore: 610 + index * 8 },
      create: { id: `account-${npcId}`, sessionId, bankId: ids.bank, npcId, idempotencyKey: `seed-${npcId}-account`, holderType: 'NPC', accountType: 'CHECKING', balance: 17_000 + index * 1_300, creditScore: 610 + index * 8, openedTick: 0 }
    });
  }

  await prisma.cityTickRun.upsert({
    where: { sessionId_tickNumber: { sessionId, tickNumber: 1 } },
    update: { status: 'COMMITTED', resultHash: `demo-${seed}-tick-1-result`, committedAt: new Date('2026-01-01T00:01:00.000Z') },
    create: { id: ids.tick, sessionId, tickNumber: 1, status: 'COMMITTED', seed, rulesetVersion: 'society-v1', inputHash: `demo-${seed}-tick-1-input`, resultHash: `demo-${seed}-tick-1-result`, startedAt: new Date('2026-01-01T00:00:00.000Z'), committedAt: new Date('2026-01-01T00:01:00.000Z') }
  });

  for (const company of companySeeds) {
    await prisma.corporateResult.upsert({
      where: { companyId_periodEndTick: { companyId: company.id, periodEndTick: 1 } },
      update: { revenue: company.revenue, netIncome: company.netIncome, closingCash: company.cash, closingDebt: company.debt },
      create: {
        id: `result-${company.id}-0001`, sessionId, companyId: company.id, tickRunId: ids.tick, periodStartTick: 0, periodEndTick: 1,
        revenue: company.revenue, costOfGoods: Math.round(company.revenue * 0.38), payroll: Math.round(company.revenue * 0.2), rent: Math.round(company.revenue * 0.08), interest: Math.round(company.debt * 0.002), tax: Math.max(0, Math.round(company.netIncome * 0.1)), netIncome: company.netIncome,
        closingCash: company.cash, closingDebt: company.debt, growthBasis: 300 + company.research * 120, marketShareBasis: company.share, productQualityBasis: 5600 + company.production * 500, reputationBasis: company.brand * 100, resultHash: `result-${company.id}-tick-1`
      }
    });
  }

  const postingSeeds = [
    { id: `posting-${seed}-vehicle-designer`, companyId: ids.mobility, district: 'industrial', job: 'vehicle_designer', title: '배송용 EV 설계자', min: 1500, max: 2100 },
    { id: `posting-${seed}-ai-engineer`, companyId: ids.ai, district: 'digital', job: 'ai_engineer', title: '도시 자동화 AI 엔지니어', min: 1700, max: 2300 },
    { id: `posting-${seed}-realtor`, companyId: ids.housing, district: 'commerce', job: 'realtor', title: '창업 공간 중개인', min: 1200, max: 1800 }
  ] as const;
  for (const posting of postingSeeds) {
    await prisma.jobPosting.upsert({
      where: { id: posting.id },
      update: { status: 'OPEN', minWagePerTick: posting.min, maxWagePerTick: posting.max },
      create: { id: posting.id, sessionId, companyId: posting.companyId, districtId: `district-${seed}-${posting.district}`, jobDefinitionId: `job-${posting.job}`, idempotencyKey: `seed-${posting.id}`, title: posting.title, summary: `${posting.title} 채용은 실제 생산 수요와 연결됩니다.`, openings: 1, filledOpenings: 0, minWagePerTick: posting.min, maxWagePerTick: posting.max, requiredSkillsJson: '[]', createdTick: 1, closesAtTick: 12 }
    });
  }

  const employmentSeeds = [
    { npc: 1, company: ids.mobility, job: 'transporter', wage: 1250 },
    { npc: 2, company: ids.mobility, job: 'vehicle_manufacturer', wage: 1600 },
    { npc: 5, company: ids.ai, job: 'ai_engineer', wage: 1900 },
    { npc: 7, company: ids.housing, job: 'realtor', wage: 1450 }
  ];
  for (const employment of employmentSeeds) {
    const npcId = `npc-${seed}-${String(employment.npc).padStart(2, '0')}`;
    const id = `employment-${seed}-${employment.npc}`;
    await prisma.employment.upsert({
      where: { id },
      update: { status: 'ACTIVE', wagePerTick: employment.wage, satisfaction: 68 },
      create: { id, sessionId, companyId: employment.company, jobDefinitionId: `job-${employment.job}`, npcId, idempotencyKey: `seed-${id}`, status: 'ACTIVE', wagePerTick: employment.wage, payCycleTicks: 1, scheduledHours: 8, satisfaction: 68, startedTick: 0 }
    });
  }

  const properties = [
    { id: `property-${seed}-public-studio`, district: 'residential', key: 'public_studio_a', name: '시민안심 스튜디오 A', type: 'PUBLIC_HOUSING', government: ids.government, company: null, price: 64_000, rent: 2100, maintenance: 250, capacity: 4, occupied: 1, facilities: ['recovery', 'storage'] },
    { id: `property-${seed}-mobility-factory`, district: 'industrial', key: 'river_mobility_factory', name: '리버 모빌리티 공장', type: 'FACTORY', government: null, company: ids.mobility, price: 280_000, rent: 11_000, maintenance: 2400, capacity: 24, occupied: 12, facilities: ['workshop', 'garage', 'warehouse'] },
    { id: `property-${seed}-ai-office`, district: 'digital', key: 'nexus_ai_office', name: '넥서스 AI 오피스', type: 'OFFICE', government: null, company: ids.ai, price: 190_000, rent: 8200, maintenance: 1600, capacity: 18, occupied: 8, facilities: ['office', 'server_room', 'meeting_room'] }
  ] as const;
  for (const property of properties) {
    await prisma.property.upsert({
      where: { id: property.id },
      update: { monthlyRent: property.rent, occupiedUnits: property.occupied, status: 'ACTIVE' },
      create: { id: property.id, sessionId, districtId: `district-${seed}-${property.district}`, externalKey: property.key, name: property.name, propertyType: property.type, status: 'ACTIVE', ownerGovernmentId: property.government, ownerCompanyId: property.company, purchasePrice: property.price, monthlyRent: property.rent, maintenanceCost: property.maintenance, qualityBasis: 6500, capacity: property.capacity, occupiedUnits: property.occupied, commuteBasis: 7200, facilitiesJson: JSON.stringify(property.facilities), createdTick: 0 }
    });
  }

  await prisma.lease.upsert({
    where: { id: `lease-${seed}-npc-01` },
    update: { status: 'ACTIVE', monthlyRent: 2100, nextDueTick: 2 },
    create: { id: `lease-${seed}-npc-01`, sessionId, propertyId: `property-${seed}-public-studio`, tenantNpcId: `npc-${seed}-01`, idempotencyKey: `seed-${seed}-lease-npc-01`, status: 'ACTIVE', monthlyRent: 2100, deposit: 4200, startTick: 0, nextDueTick: 2, protectionMode: true }
  });

  await prisma.loan.upsert({
    where: { id: `loan-${seed}-npc-01-opening` },
    update: { outstandingPrincipal: 2400, status: 'ACTIVE' },
    create: { id: `loan-${seed}-npc-01-opening`, sessionId, bankId: ids.bank, disbursementAccountId: `account-npc-${seed}-01`, borrowerNpcId: `npc-${seed}-01`, idempotencyKey: `seed-${seed}-loan-npc-01`, loanType: 'LEGACY_OPENING_BALANCE', principal: 2400, outstandingPrincipal: 2400, interestBasisPoints: 550, installmentAmount: 400, nextDueTick: 2, maturityTick: 8 }
  });

  const listingId = `listing-${seed}-river-mobility`;
  await prisma.stockListing.upsert({
    where: { companyId: ids.mobility },
    update: { lastPrice: 128, fundamentalPrice: 125, lastClosedTick: 1 },
    create: { id: listingId, sessionId, companyId: ids.mobility, ticker: 'RVM', sharesOutstanding: 1000, publicFloatShares: 300, lastPrice: 128, fundamentalPrice: 125, priceFloor: 90, priceCeiling: 160, listedTick: 0, lastClosedTick: 1 }
  });

  const treasuryPortfolioId = `portfolio-${seed}-river-treasury`;
  const investorPortfolioId = `portfolio-${seed}-npc-06`;
  await prisma.portfolio.upsert({
    where: { id: treasuryPortfolioId },
    update: { status: 'ACTIVE' },
    create: { id: treasuryPortfolioId, sessionId, companyId: ids.mobility, bankAccountId: `account-${ids.mobility}`, externalKey: 'river_treasury', name: '리버 모빌리티 자사주 계정' }
  });
  await prisma.portfolio.upsert({
    where: { id: investorPortfolioId },
    update: { status: 'ACTIVE' },
    create: { id: investorPortfolioId, sessionId, npcId: `npc-${seed}-06`, bankAccountId: `account-npc-${seed}-06`, externalKey: 'harin_investment', name: '하린의 장기 투자' }
  });
  await prisma.stockHolding.upsert({
    where: { portfolioId_stockListingId: { portfolioId: treasuryPortfolioId, stockListingId: listingId } },
    update: { quantity: 290, averageCost: 100 },
    create: { id: `holding-${seed}-treasury-rvm`, portfolioId: treasuryPortfolioId, stockListingId: listingId, quantity: 290, averageCost: 100 }
  });
  await prisma.stockHolding.upsert({
    where: { portfolioId_stockListingId: { portfolioId: investorPortfolioId, stockListingId: listingId } },
    update: { quantity: 10, averageCost: 128 },
    create: { id: `holding-${seed}-npc-06-rvm`, portfolioId: investorPortfolioId, stockListingId: listingId, quantity: 10, averageCost: 128 }
  });
  await prisma.stockTrade.upsert({
    where: { id: `trade-${seed}-rvm-0001` },
    update: { quantity: 10, price: 128, grossAmount: 1280 },
    create: { id: `trade-${seed}-rvm-0001`, sessionId, stockListingId: listingId, buyerPortfolioId: investorPortfolioId, sellerPortfolioId: treasuryPortfolioId, idempotencyKey: `seed-${seed}-trade-rvm-0001`, tickNumber: 1, quantity: 10, price: 128, grossAmount: 1280, feeAmount: 12 }
  });
  await prisma.stockPriceSnapshot.upsert({
    where: { stockListingId_tickNumber: { stockListingId: listingId, tickNumber: 1 } },
    update: { closePrice: 128, volume: 10 },
    create: { id: `stock-price-${seed}-rvm-0001`, sessionId, stockListingId: listingId, tickNumber: 1, closePrice: 128, fundamentalPrice: 125, volume: 10, corporateResultId: `result-${ids.mobility}-0001`, evidenceJson: JSON.stringify([`result-${ids.mobility}-0001`]) }
  });

  const rankingSnapshotId = `ranking-${seed}-life-0001`;
  await prisma.rankingSnapshot.upsert({
    where: { id: rankingSnapshotId },
    update: { tickNumber: 1, boardType: 'LIFE', inputHash: `ranking-${seed}-life-tick-1` },
    create: { id: rankingSnapshotId, sessionId, tickRunId: ids.tick, tickNumber: 1, boardType: 'LIFE', inputHash: `ranking-${seed}-life-tick-1` }
  });
  await prisma.rankingEntry.upsert({
    where: { id: `ranking-entry-${seed}-company-mobility` },
    update: { rank: 1, totalScore: 3440 },
    create: { id: `ranking-entry-${seed}-company-mobility`, snapshotId: rankingSnapshotId, subjectKey: ids.mobility, subjectType: 'COMPANY', companyId: ids.mobility, rank: 1, totalScore: 3440, economicPower: 850, businessImpact: 900, innovation: 820, cityContribution: 450, trustReputation: 420, tierTitle: 'PIONEER II', evidenceJson: JSON.stringify([`result-${ids.mobility}-0001`]) }
  });
  await prisma.rankingEntry.upsert({
    where: { id: `ranking-entry-${seed}-npc-05` },
    update: { rank: 2, totalScore: 2830 },
    create: { id: `ranking-entry-${seed}-npc-05`, snapshotId: rankingSnapshotId, subjectKey: `npc-${seed}-05`, subjectType: 'NPC', npcId: `npc-${seed}-05`, rank: 2, totalScore: 2830, economicPower: 330, careerAchievement: 620, businessImpact: 100, innovation: 430, cityContribution: 290, trustReputation: 520, lifeAchievement: 540, tierTitle: 'BUILDER III', evidenceJson: JSON.stringify([`employment-${seed}-5`]) }
  });
};

main()
  .then(async () => prisma.$disconnect())
  .catch(async (error: unknown) => {
    console.error(error instanceof Error ? error.message : 'Database seed failed');
    await prisma.$disconnect();
    process.exit(1);
  });
