import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import {
  type AiDecisionProposal,
  type CityTickReport,
  type SocietyRuntime,
  type SocietyState
} from './society/index.js';

const proposalBase = {
  proposalId: z.string().trim().min(1).max(100),
  personId: z.string().trim().min(1).max(100),
  reason: z.string().trim().min(1).max(500)
};

const aiDecisionProposalSchema = z.discriminatedUnion('type', [
  z.object({
    ...proposalBase,
    type: z.literal('APPLY_TO_JOB'),
    jobPostingId: z.string().trim().min(1).max(120)
  }).strict(),
  z.object({
    ...proposalBase,
    type: z.literal('RELOCATE'),
    preferredDistrictId: z.string().trim().min(1).max(100)
  }).strict(),
  z.object({
    ...proposalBase,
    type: z.literal('INVEST'),
    listingId: z.string().trim().min(1).max(100)
  }).strict()
]);

const manualTickSchema = z.object({
  proposals: z.array(aiDecisionProposalSchema).max(12).default([])
}).strict();

export interface SocietySnapshotDto {
  seed: number;
  tick: number;
  timerActive: boolean;
  metrics: SocietyState['metrics'];
  population: Array<{
    id: string;
    name: string;
    professionId: string;
    districtId: string;
    status: string;
    employerId?: string;
    cash: number;
    debt: number;
    creditScore: number;
    reputation: number;
    housingId?: string;
  }>;
  labor: {
    unemploymentRate: number;
    jobs: SocietyState['jobs'];
    postings: SocietyState['jobPostings'];
  };
  companies: SocietyState['companies'];
  products: SocietyState['products'];
  consumption: SocietyState['consumption'];
  salary: SocietyState['salaries'];
  housing: {
    averageRent: number;
    properties: SocietyState['properties'];
    recentRentRecords: SocietyState['rents'];
  };
  bank: {
    institutions: SocietyState['banks'];
    accounts: SocietyState['bankAccounts'];
    loans: SocietyState['loans'];
  };
  stock: {
    listings: SocietyState['stockListings'];
    holdings: SocietyState['stockHoldings'];
  };
  districts: SocietyState['districts'];
  government: SocietyState['government'];
  ranking: SocietyState['rankings'];
  events: SocietyState['events'];
  news: SocietyState['news'];
}

export interface SocietyTickDto {
  snapshot: SocietySnapshotDto;
  report: CityTickReport;
}

export interface RegisterSocietyApiOptions {
  runtime: SocietyRuntime;
  manualTickAllowed: boolean;
  onTick?: (payload: SocietyTickDto) => void;
}

const projectSnapshot = (runtime: SocietyRuntime): SocietySnapshotDto => {
  const state = runtime.getSnapshot();
  return {
    seed: state.seed,
    tick: state.tick,
    timerActive: runtime.timerActive,
    metrics: state.metrics,
    population: state.persons.map((person) => ({
      id: person.id,
      name: person.name,
      professionId: person.professionId,
      districtId: person.districtId,
      status: person.status,
      ...(person.employerId ? { employerId: person.employerId } : {}),
      cash: person.cash,
      debt: person.debt,
      creditScore: person.creditScore,
      reputation: person.reputation,
      ...(person.propertyId ? { housingId: person.propertyId } : {})
    })),
    labor: {
      unemploymentRate: state.metrics.unemploymentRate,
      jobs: state.jobs,
      postings: state.jobPostings
    },
    companies: state.companies,
    products: state.products,
    consumption: state.consumption,
    salary: state.salaries,
    housing: {
      averageRent: state.metrics.averageRent,
      properties: state.properties,
      recentRentRecords: state.rents
    },
    bank: {
      institutions: state.banks,
      accounts: state.bankAccounts,
      loans: state.loans
    },
    stock: {
      listings: state.stockListings,
      holdings: state.stockHoldings
    },
    districts: state.districts,
    government: state.government,
    ranking: state.rankings,
    events: state.events,
    news: state.news
  };
};

export const registerSocietyApi = (
  app: FastifyInstance,
  options: RegisterSocietyApiOptions
): void => {
  app.get('/api/society/snapshot', async () => ({ ok: true, data: projectSnapshot(options.runtime) }));

  app.post('/api/society/tick', async (request, reply) => {
    if (!options.manualTickAllowed) {
      return reply.status(403).send({
        ok: false,
        error: {
          code: 'MANUAL_TICK_DISABLED',
          message: '수동 도시 Tick은 데모 또는 개발 환경에서만 사용할 수 있습니다.'
        }
      });
    }
    const body = manualTickSchema.parse(request.body ?? {});
    const result = options.runtime.advance(body.proposals as AiDecisionProposal[]);
    const payload: SocietyTickDto = {
      snapshot: projectSnapshot(options.runtime),
      report: result.report
    };
    options.onTick?.(payload);
    return { ok: true, data: payload };
  });
};

export { aiDecisionProposalSchema, manualTickSchema, projectSnapshot as toSocietySnapshotDto };
