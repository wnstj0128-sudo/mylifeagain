import type { ApiEnvelope } from '@second-life/shared';
import type { FastifyInstance } from 'fastify';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { buildApp } from '../src/app.js';
import type { SocietySnapshotDto, SocietyTickDto } from '../src/society-api.js';
import { createSocietyRuntime } from '../src/society/index.js';

const data = <T>(response: { json(): unknown }): T => {
  const envelope = response.json() as ApiEnvelope<T>;
  if (!envelope.data) throw new Error(envelope.error?.message ?? 'response data missing');
  return envelope.data;
};

describe('Society runtime REST API', () => {
  let app: FastifyInstance;

  beforeEach(async () => {
    app = await buildApp({
      societyRuntime: createSocietyRuntime({ seed: 2026, tickSeconds: 0 }),
      allowManualSocietyTick: true,
      staticDir: false
    });
    await app.ready();
  });

  afterEach(async () => {
    await app.close();
  });

  it('exposes a structured seed snapshot without mutating it on read', async () => {
    const firstResponse = await app.inject({ method: 'GET', url: '/api/society/snapshot' });
    const secondResponse = await app.inject({ method: 'GET', url: '/api/society/snapshot' });
    const first = data<SocietySnapshotDto>(firstResponse);
    const second = data<SocietySnapshotDto>(secondResponse);

    expect(firstResponse.statusCode).toBe(200);
    expect(first).toEqual(second);
    expect(first.tick).toBe(0);
    expect(first.timerActive).toBe(false);
    expect(first.population).toHaveLength(6);
    expect(first.labor.jobs.length).toBeGreaterThan(0);
    expect(first.companies).toHaveLength(2);
    expect(first.housing.properties).toHaveLength(2);
    expect(first.bank.institutions).toHaveLength(1);
    expect(first.stock.listings).toHaveLength(2);
    expect(first.districts).toHaveLength(2);
  });

  it('advances all causal systems through the manual demo tick endpoint', async () => {
    const before = data<SocietySnapshotDto>(await app.inject({ method: 'GET', url: '/api/society/snapshot' }));
    const response = await app.inject({ method: 'POST', url: '/api/society/tick', payload: {} });
    const result = data<SocietyTickDto>(response);
    const mobility = result.snapshot.companies.find(({ id }) => id === 'company-mobility');
    const hired = result.snapshot.population.find(({ id }) => id === 'person-jiho');
    const bankBefore = before.bank.institutions.find(({ id }) => id === 'bank-city');
    const bankAfter = result.snapshot.bank.institutions.find(({ id }) => id === 'bank-city');
    const stockBefore = before.stock.listings.find(({ id }) => id === 'stock-rvm');
    const stockAfter = result.snapshot.stock.listings.find(({ id }) => id === 'stock-rvm');

    expect(response.statusCode).toBe(200);
    expect(result.snapshot.tick).toBe(1);
    expect(result.report.phaseOrder).toHaveLength(16);
    expect(result.snapshot.metrics.productionUnits).toBeGreaterThan(0);
    expect(result.snapshot.consumption.length).toBeGreaterThan(0);
    expect(result.snapshot.salary.length).toBeGreaterThan(0);
    expect(result.snapshot.housing.recentRentRecords.length).toBeGreaterThan(0);
    expect(mobility?.currentRevenue).toBeGreaterThan(0);
    expect(mobility?.currentProfit).toBe(
      (mobility?.currentRevenue ?? 0) - (mobility?.currentSalaryExpense ?? 0) - (mobility?.currentOperatingExpense ?? 0)
    );
    expect(hired).toMatchObject({ status: 'EMPLOYED', employerId: 'company-mobility' });
    expect(bankAfter?.reserves).toBeGreaterThan(bankBefore?.reserves ?? 0);
    expect(stockAfter?.price).not.toBe(stockBefore?.price);
    expect(result.snapshot.government.totalTaxCollected).toBeGreaterThan(0);
    expect(result.snapshot.ranking).toHaveLength(result.snapshot.population.length);
    expect(result.snapshot.news[0]?.evidenceIds.length).toBeGreaterThan(0);
  });

  it('returns identical results from independent runtimes with the same DEMO_SEED', async () => {
    const secondApp = await buildApp({
      societyRuntime: createSocietyRuntime({ seed: 2026, tickSeconds: 0 }),
      allowManualSocietyTick: true,
      staticDir: false
    });
    try {
      await secondApp.ready();
      const first = data<SocietyTickDto>(await app.inject({ method: 'POST', url: '/api/society/tick', payload: {} }));
      const second = data<SocietyTickDto>(await secondApp.inject({ method: 'POST', url: '/api/society/tick', payload: {} }));
      expect(first).toEqual(second);
    } finally {
      await secondApp.close();
    }
  });

  it('rejects numeric authority smuggled into an AI proposal before any tick mutation', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/api/society/tick',
      payload: {
        proposals: [{
          type: 'INVEST',
          proposalId: 'forged-proposal',
          personId: 'person-doyun',
          listingId: 'stock-rvm',
          reason: 'AI가 원하는 수량을 직접 정한다',
          amount: 999_999_999
        }]
      }
    });
    const snapshot = data<SocietySnapshotDto>(await app.inject({ method: 'GET', url: '/api/society/snapshot' }));

    expect(response.statusCode).toBe(400);
    expect((response.json() as ApiEnvelope<never>).error?.code).toBe('VALIDATION_ERROR');
    expect(snapshot.tick).toBe(0);
    expect(snapshot.stock.holdings.some(({ personId }) => personId === 'person-doyun')).toBe(false);
  });

  it('records a rule rejection for a well-shaped proposal that targets a missing entity', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/api/society/tick',
      payload: {
        proposals: [{
          type: 'INVEST',
          proposalId: 'missing-listing-proposal',
          personId: 'person-doyun',
          listingId: 'stock-does-not-exist',
          reason: '존재하지 않는 종목을 요청한다'
        }]
      }
    });
    const result = data<SocietyTickDto>(response);

    expect(response.statusCode).toBe(200);
    expect(result.report.decisions[0]).toMatchObject({
      accepted: false,
      reason: 'stock_unavailable'
    });
    expect(result.snapshot.tick).toBe(1);
  });
});

describe('Society runtime lifecycle', () => {
  it('advances on the configured interval and stops advancing after stop', () => {
    vi.useFakeTimers();
    try {
      const runtime = createSocietyRuntime({ seed: 2026, tickSeconds: 5 });
      expect(runtime.tick).toBe(0);
      vi.advanceTimersByTime(10_000);
      expect(runtime.tick).toBe(2);

      runtime.stop();
      vi.advanceTimersByTime(10_000);
      expect(runtime.tick).toBe(2);
    } finally {
      vi.useRealTimers();
    }
  });

  it('stops its unref timer when Fastify closes', async () => {
    const runtime = createSocietyRuntime({ seed: 2026, tickSeconds: 30 });
    const app = await buildApp({ societyRuntime: runtime, staticDir: false });
    await app.ready();
    expect(runtime.timerActive).toBe(true);

    await app.close();
    expect(runtime.timerActive).toBe(false);
  });

  it('disables the manual endpoint in production policy mode', async () => {
    const app = await buildApp({
      societyRuntime: createSocietyRuntime({ seed: 2026, tickSeconds: 0 }),
      allowManualSocietyTick: false,
      staticDir: false
    });
    try {
      await app.ready();
      const response = await app.inject({ method: 'POST', url: '/api/society/tick', payload: {} });
      expect(response.statusCode).toBe(403);
      expect((response.json() as ApiEnvelope<never>).error?.code).toBe('MANUAL_TICK_DISABLED');
    } finally {
      await app.close();
    }
  });
});
