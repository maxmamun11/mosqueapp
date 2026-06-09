import 'dotenv/config'
import { prisma } from './src/lib/prisma'

async function checkDatabase(): Promise<void> {
  try {
    console.log('Attempting to connect to database...')
    await prisma.$queryRaw`SELECT 1`
    console.log('✓ Database connection successful!')

    console.log('\nChecking existing users...')
    const users = await prisma.user.findMany()
    console.log(`Found ${users.length} user(s)`)

    if (users.length > 0) {
      console.log('\nUser details:')
      users.forEach((user, index) => {
        console.log(`${index + 1}. ID: ${user.id}, Email: ${user.email}, Role: ${user.role}`)
      })
    }
  } catch (error) {
    const err = error as Error
    console.error('✗ Error:', err.message)
  } finally {
    await prisma.$disconnect()
  }
}

checkDatabase()
