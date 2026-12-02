import type { SocietyState, SocietyTickMetrics } from './types.js';

export const createEmptyTickMetrics = (): SocietyTickMetrics => ({
  productionUnits: 0,
  consumptionAmount: 0,
  salaryAmount: 0,
  rentAmount: 0,
  loanPaymentAmount: 0,
  companyExpenseAmount: 0,
  jobsCreated: 0,
  jobsFilled: 0,
  benefitsPaid: 0,
  unemploymentRate: 0,
  averageRent: 0
});

/** A deliberately small city whose first tick exercises every economic chain. */
export const createSeedSociety = (seed = 2026): SocietyState => ({
  seed,
  tick: 0,
  persons: [
    {
      id: 'person-haeun',
      name: '하은',
      districtId: 'district-digital',
      professionId: 'vehicle_designer',
      skills: { vehicle_design: 82, negotiation: 54 },
      status: 'EMPLOYED',
      employerId: 'company-mobility',
      propertyId: 'property-city-apartment',
      cash: 5_200,
      debt: 2_000,
      creditScore: 710,
      reputation: 62,
      jobSatisfaction: 67,
      riskTolerance: 0.42,
      energy: 78,
      rentArrears: 0,
      desiredProductCategories: ['FOOD'],
      ownedProductTypeIds: []
    },
    {
      id: 'person-minjun',
      name: '민준',
      districtId: 'district-industrial',
      professionId: 'mechanic',
      skills: { mechanic: 74, manufacturing: 61 },
      status: 'EMPLOYED',
      employerId: 'company-mobility',
      propertyId: 'property-worker-housing',
      cash: 3_600,
      debt: 0,
      creditScore: 684,
      reputation: 48,
      jobSatisfaction: 61,
      riskTolerance: 0.31,
      energy: 72,
      rentArrears: 0,
      desiredProductCategories: ['FOOD'],
      ownedProductTypeIds: []
    },
    {
      id: 'person-sora',
      name: '소라',
      districtId: 'district-digital',
      professionId: 'chef',
      skills: { cooking: 79, customer_service: 68 },
      status: 'EMPLOYED',
      employerId: 'company-kitchen',
      propertyId: 'property-city-apartment',
      cash: 3_100,
      debt: 0,
      creditScore: 698,
      reputation: 55,
      jobSatisfaction: 73,
      riskTolerance: 0.37,
      energy: 81,
      rentArrears: 0,
      desiredProductCategories: ['FOOD'],
      ownedProductTypeIds: []
    },
    {
      id: 'person-jiho',
      name: '지호',
      districtId: 'district-digital',
      professionId: 'vehicle_software_developer',
      skills: { vehicle_software: 77, software: 84 },
      status: 'UNEMPLOYED',
      propertyId: 'property-city-apartment',
      cash: 920,
      debt: 0,
      creditScore: 641,
      reputation: 39,
      jobSatisfaction: 36,
      riskTolerance: 0.57,
      energy: 69,
      rentArrears: 0,
      desiredProductCategories: ['FOOD', 'DIGITAL'],
      ownedProductTypeIds: []
    },
    {
      id: 'person-doyun',
      name: '도윤',
      districtId: 'district-industrial',
      professionId: 'transporter',
      skills: { logistics: 71, driving: 76 },
      status: 'UNEMPLOYED',
      propertyId: 'property-worker-housing',
      cash: 8_500,
      debt: 1_200,
      creditScore: 655,
      reputation: 44,
      jobSatisfaction: 42,
      riskTolerance: 0.49,
      energy: 75,
      rentArrears: 0,
      desiredProductCategories: ['FOOD', 'TRANSPORT'],
      ownedProductTypeIds: []
    },
    {
      id: 'person-yuna',
      name: '유나',
      districtId: 'district-digital',
      professionId: 'journalist',
      skills: { journalism: 72, interview: 66 },
      status: 'UNEMPLOYED',
      propertyId: 'property-city-apartment',
      cash: 200,
      debt: 0,
      creditScore: 618,
      reputation: 46,
      jobSatisfaction: 33,
      riskTolerance: 0.28,
      energy: 64,
      rentArrears: 0,
      desiredProductCategories: ['FOOD'],
      ownedProductTypeIds: []
    }
  ],
  jobs: [
    {
      id: 'vehicle_software_developer',
      industryId: 'mobility',
      baseSalary: 920,
      requiredSkillId: 'vehicle_software',
      laborDemand: 3,
      laborSupply: 1,
      averageSalary: 920,
      jobOpenings: 0
    },
    {
      id: 'mechanic',
      industryId: 'mobility',
      baseSalary: 760,
      requiredSkillId: 'mechanic',
      laborDemand: 2,
      laborSupply: 1,
      averageSalary: 760,
      jobOpenings: 0
    },
    {
      id: 'chef',
      industryId: 'food_service',
      baseSalary: 640,
      requiredSkillId: 'cooking',
      laborDemand: 2,
      laborSupply: 1,
      averageSalary: 640,
      jobOpenings: 0
    },
    {
      id: 'transporter',
      industryId: 'logistics',
      baseSalary: 720,
      requiredSkillId: 'logistics',
      laborDemand: 2,
      laborSupply: 1,
      averageSalary: 720,
      jobOpenings: 0
    }
  ],
  jobPostings: [],
  companies: [
    {
      id: 'company-mobility',
      name: '리버 모빌리티',
      districtId: 'district-industrial',
      industryId: 'mobility',
      productTypeId: 'product-delivery-ev',
      employeeIds: ['person-haeun', 'person-minjun'],
      preferredProfessionId: 'vehicle_software_developer',
      cash: 20_000,
      debt: 2_500,
      wageOffer: 920,
      operatingCost: 420,
      productionCapacity: 3,
      reputation: 64,
      marketShare: 0.5,
      valuation: 45_000,
      currentRevenue: 0,
      currentSalaryExpense: 0,
      currentOperatingExpense: 0,
      currentProfit: 0,
      previousProfit: 900,
      unitsProduced: 0,
      unitsSold: 0,
      pendingProductionCost: 0
    },
    {
      id: 'company-kitchen',
      name: '온기 키친',
      districtId: 'district-digital',
      industryId: 'food_service',
      productTypeId: 'product-city-meal',
      employeeIds: ['person-sora'],
      preferredProfessionId: 'chef',
      cash: 11_000,
      debt: 0,
      wageOffer: 640,
      operatingCost: 210,
      productionCapacity: 6,
      reputation: 58,
      marketShare: 0.5,
      valuation: 22_000,
      currentRevenue: 0,
      currentSalaryExpense: 0,
      currentOperatingExpense: 0,
      currentProfit: 0,
      previousProfit: 180,
      unitsProduced: 0,
      unitsSold: 0,
      pendingProductionCost: 0
    }
  ],
  products: [
    {
      id: 'product-delivery-ev',
      name: '도심 배송 전기차',
      companyId: 'company-mobility',
      category: 'TRANSPORT',
      unitPrice: 4_200,
      unitCost: 1_150,
      quality: 74,
      utility: 82,
      inventory: 0,
      durable: true
    },
    {
      id: 'product-city-meal',
      name: '도시 회복 식사',
      companyId: 'company-kitchen',
      category: 'FOOD',
      unitPrice: 180,
      unitCost: 55,
      quality: 68,
      utility: 61,
      inventory: 1,
      durable: false
    }
  ],
  consumption: [],
  salaries: [],
  properties: [
    {
      id: 'property-city-apartment',
      districtId: 'district-digital',
      ownerType: 'GOVERNMENT',
      ownerId: 'government-city',
      quality: 68,
      capacity: 4,
      tenantIds: ['person-haeun', 'person-sora', 'person-jiho', 'person-yuna'],
      monthlyRent: 700,
      marketValue: 82_000,
      vacancyTicks: 0
    },
    {
      id: 'property-worker-housing',
      districtId: 'district-industrial',
      ownerType: 'COMPANY',
      ownerId: 'company-mobility',
      quality: 57,
      capacity: 3,
      tenantIds: ['person-minjun', 'person-doyun'],
      monthlyRent: 500,
      marketValue: 59_000,
      vacancyTicks: 0
    }
  ],
  rents: [],
  banks: [
    { id: 'bank-city', name: '시티 커뮤니티 은행', reserves: 80_000, baseInterestRate: 0.04 }
  ],
  bankAccounts: [
    { id: 'account-haeun', bankId: 'bank-city', personId: 'person-haeun', depositBalance: 0 },
    { id: 'account-doyun', bankId: 'bank-city', personId: 'person-doyun', depositBalance: 0 }
  ],
  loans: [
    {
      id: 'loan-haeun',
      bankId: 'bank-city',
      borrowerId: 'person-haeun',
      principalRemaining: 2_000,
      interestRate: 0.04,
      scheduledPayment: 240,
      missedPayments: 0,
      status: 'ACTIVE'
    },
    {
      id: 'loan-doyun',
      bankId: 'bank-city',
      borrowerId: 'person-doyun',
      principalRemaining: 1_200,
      interestRate: 0.055,
      scheduledPayment: 180,
      missedPayments: 0,
      status: 'ACTIVE'
    }
  ],
  stockListings: [
    {
      id: 'stock-rvm',
      companyId: 'company-mobility',
      symbol: 'RVM',
      price: 120,
      previousPrice: 120,
      sharesOutstanding: 1_000,
      sharesAvailable: 300,
      history: [{ tick: 0, price: 120 }]
    },
    {
      id: 'stock-wmk',
      companyId: 'company-kitchen',
      symbol: 'WMK',
      price: 75,
      previousPrice: 75,
      sharesOutstanding: 800,
      sharesAvailable: 240,
      history: [{ tick: 0, price: 75 }]
    }
  ],
  stockHoldings: [{ personId: 'person-sora', listingId: 'stock-wmk', quantity: 4, averagePrice: 70 }],
  districts: [
    {
      id: 'district-digital',
      name: '디지털 생활권',
      employmentCapacity: 8,
      population: 4,
      vacancyRate: 0,
      propertyDemandIndex: 58,
      averageRent: 700,
      commercialActivity: 66,
      prosperity: 63
    },
    {
      id: 'district-industrial',
      name: '메이커 산업지구',
      employmentCapacity: 10,
      population: 2,
      vacancyRate: 0.33,
      propertyDemandIndex: 52,
      averageRent: 500,
      commercialActivity: 61,
      prosperity: 57
    }
  ],
  government: {
    id: 'government-city',
    socialFund: 50_000,
    taxRate: 0.1,
    unemploymentBenefit: 420,
    publicHousingOwnerId: 'government-city',
    totalTaxCollected: 0,
    totalBenefitsPaid: 0
  },
  rankings: [],
  transactions: [],
  events: [],
  news: [],
  metrics: createEmptyTickMetrics()
});
