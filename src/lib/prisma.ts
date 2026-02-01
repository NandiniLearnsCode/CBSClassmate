import { PrismaClient } from '@prisma/client'

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

export const prisma = globalForPrisma.prisma ?? new PrismaClient()

// Cache the Prisma client in all environments to prevent connection pool exhaustion
// This is especially critical for serverless environments like Vercel
globalForPrisma.prisma = prisma
