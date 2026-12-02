export * from './agents.js';
export * from './mock-provider.js';
export * from './provider.js';

import { CareerInterpreterAgent, CityNewsAgent } from './agents.js';
import { MockAiProvider } from './mock-provider.js';
import { RemoteJsonProvider, SafeAiGateway } from './provider.js';

export interface AiSuite {
  gateway: SafeAiGateway;
  careerInterpreter: CareerInterpreterAgent;
  cityNews: CityNewsAgent;
}

export const createAiSuite = (
  env: NodeJS.ProcessEnv = process.env,
  seed = Number(env.DEMO_SEED ?? 2026)
): AiSuite => {
  const mock = new MockAiProvider(seed);
  const demoMode = (env.DEMO_MODE ?? 'true').toLowerCase() === 'true';
  const providerName = (env.AI_PROVIDER ?? 'mock').toLowerCase();
  const apiKey = env.AI_API_KEY?.trim();
  const baseUrl = env.AI_BASE_URL?.trim() ?? (providerName === 'openai' ? 'https://api.openai.com/v1' : undefined);
  const model = env.AI_MODEL?.trim();

  const primary =
    !demoMode && providerName !== 'mock' && apiKey && baseUrl && model
      ? new RemoteJsonProvider({
          id: providerName,
          baseUrl,
          apiKey,
          model,
          timeoutMs: Number(env.AI_TIMEOUT_MS ?? 5_500)
        })
      : mock;

  const gateway = new SafeAiGateway(primary, mock, {
    timeoutMs: Number(env.AI_TIMEOUT_MS ?? 6_000),
    retries: Number(env.AI_RETRIES ?? env.AI_MAX_RETRIES ?? 1),
    maxCallsPerMinute: Number(env.AI_RATE_LIMIT_PER_MINUTE ?? 20),
    cacheSize: Number(env.AI_CACHE_SIZE ?? 128)
  });

  return {
    gateway,
    careerInterpreter: new CareerInterpreterAgent(gateway, seed),
    cityNews: new CityNewsAgent(gateway)
  };
};
