import { PrismaClient } from '@prisma/client'
import { PrismaMariaDb } from '@prisma/adapter-mariadb'

function createPrismaClient(): PrismaClient {
  // mariadb adapter requires mariadb:// scheme; prisma.config.ts keeps mysql:// for CLI
  const url = process.env.DATABASE_URL!.replace(/^mysql:\/\//, 'mariadb://')
  const adapter = new PrismaMariaDb(url)
  return new PrismaClient({ adapter })
}

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient()

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma
}

export default prisma
