import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { config as loadEnv } from 'dotenv';
import { defineConfig } from 'prisma/config';

const configDir = dirname(fileURLToPath(import.meta.url));
loadEnv({ path: resolve(configDir, '../../.env'), quiet: true });
process.env.DATABASE_URL ??= 'file:./dev.db';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'tsx prisma/seed.ts'
  }
});
