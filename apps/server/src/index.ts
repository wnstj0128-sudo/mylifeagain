import 'dotenv/config';
import { buildApp } from './app.js';

const port = Number(process.env.PORT ?? 4100);
const host = process.env.HOST ?? '0.0.0.0';
const app = await buildApp({ logger: true });

const shutdown = async (signal: string): Promise<void> => {
  app.log.info({ signal }, 'shutting down');
  await app.close();
  process.exit(0);
};

process.once('SIGINT', () => void shutdown('SIGINT'));
process.once('SIGTERM', () => void shutdown('SIGTERM'));

try {
  await app.listen({ port, host });
  app.log.info({ port, host }, 'Reverse City server ready');
} catch (error) {
  app.log.error(error);
  process.exit(1);
}
