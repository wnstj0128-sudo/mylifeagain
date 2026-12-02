import { CityTickEngine, type CityTickEngineOptions } from './city-tick-engine.js';
import { createSeedSociety } from './seed.js';
import type { AiDecisionProposal, CityTickResult, SocietyState } from './types.js';

const clone = <T>(value: T): T => structuredClone(value);

export interface SocietyRuntimeOptions extends CityTickEngineOptions {
  seed?: number;
  initialState?: SocietyState;
  tickSeconds?: number;
  onTick?: (result: CityTickResult) => void;
}

export const resolveSocietyTickSeconds = (env: NodeJS.ProcessEnv = process.env): number => {
  const configured = env.CITY_TICK_SECONDS;
  if (configured !== undefined && configured.trim() !== '') {
    const seconds = Number(configured);
    if (!Number.isFinite(seconds) || seconds < 0) {
      throw new Error('CITY_TICK_SECONDS must be a finite number greater than or equal to 0.');
    }
    return seconds;
  }
  if (env.NODE_ENV === 'test' || env.VITEST === 'true') return 0;
  return 60;
};

/** Owns the single authoritative in-memory society snapshot for one server. */
export class SocietyRuntime {
  private state: SocietyState;
  private readonly engine: CityTickEngine;
  private readonly tickListeners = new Set<(result: CityTickResult) => void>();
  private timer: ReturnType<typeof setInterval> | undefined;

  constructor(options: SocietyRuntimeOptions = {}) {
    const seed = options.seed ?? Number(process.env.DEMO_SEED ?? 2026);
    this.state = clone(options.initialState ?? createSeedSociety(seed));
    this.engine = new CityTickEngine({
      ...(options.aiDecisionProvider ? { aiDecisionProvider: options.aiDecisionProvider } : {}),
      ...(options.maxAiProposalsPerTick !== undefined ? { maxAiProposalsPerTick: options.maxAiProposalsPerTick } : {})
    });
    if (options.onTick) this.tickListeners.add(options.onTick);
    this.start(options.tickSeconds ?? resolveSocietyTickSeconds());
  }

  get tick(): number {
    return this.state.tick;
  }

  get timerActive(): boolean {
    return this.timer !== undefined;
  }

  getSnapshot(): SocietyState {
    return clone(this.state);
  }

  advance(proposals?: readonly AiDecisionProposal[]): CityTickResult {
    const result = this.engine.runTick(this.state, proposals);
    this.state = result.state;
    const copy = clone(result);
    for (const listener of this.tickListeners) listener(clone(copy));
    return copy;
  }

  subscribe(listener: (result: CityTickResult) => void): () => void {
    this.tickListeners.add(listener);
    return () => this.tickListeners.delete(listener);
  }

  start(tickSeconds: number): void {
    this.stop();
    if (!Number.isFinite(tickSeconds) || tickSeconds < 0) {
      throw new Error('Society tick interval must be a finite number greater than or equal to 0.');
    }
    if (tickSeconds === 0) return;
    this.timer = setInterval(() => {
      this.advance();
    }, tickSeconds * 1_000);
    this.timer.unref();
  }

  stop(): void {
    if (!this.timer) return;
    clearInterval(this.timer);
    this.timer = undefined;
  }
}

export const createSocietyRuntime = (options: SocietyRuntimeOptions = {}): SocietyRuntime => new SocietyRuntime(options);
