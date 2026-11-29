import { z } from 'zod'

const databaseSchema = z.object({
  DATABASE_URL: z.string().min(1),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
})

export function getDatabaseConfig() {
  return databaseSchema.parse(process.env)
}

export const env = {
  port: process.env.PORT || 4000,
  databaseUrl: process.env.DATABASE_URL,
  triageInterval: Number(process.env.TRIAGE_INTERVAL_MS || 2000),
  aiMode: process.env.AI_MODE,
  openaiApiKey: process.env.OPENAI_API_KEY,
  jwtSecret: process.env.JWT_SECRET || 'dev-secret',
  uploadDir: process.env.UPLOAD_DIR || '/tmp/balcao/uploads',
}
