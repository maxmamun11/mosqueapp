import bcrypt from 'bcryptjs'

const SALT_ROUNDS = 10

export async function hashPassword(plainPassword: string): Promise<string> {
  try {
    return await bcrypt.hash(plainPassword, SALT_ROUNDS)
  } catch (error) {
    const err = error as Error
    throw new Error(`Error hashing password: ${err.message}`)
  }
}

export async function comparePassword(
  plainPassword: string,
  hashedPassword: string
): Promise<boolean> {
  try {
    return await bcrypt.compare(plainPassword, hashedPassword)
  } catch (error) {
    const err = error as Error
    throw new Error(`Error comparing passwords: ${err.message}`)
  }
}
