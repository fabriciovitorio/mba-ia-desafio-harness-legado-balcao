import { PrismaClient } from '@prisma/client'
import { getDatabaseConfig } from '../config/env'

const { DATABASE_URL, NODE_ENV } = getDatabaseConfig()

export const prisma = new PrismaClient({
  datasources: { db: { url: DATABASE_URL } },
  log: NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
})

export function checkDatabase() {
  return prisma.$queryRaw`SELECT 1`
}
