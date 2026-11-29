import bcrypt from 'bcryptjs'
import { z } from 'zod'
import { ApplicationError } from '../domain/application-error'
import type { UserAccount } from '../domain/user'
import type { UserRepository } from '../repositories/user-repository'

export class EmailTakenError extends ApplicationError {
  constructor(message: string) {
    super('email_taken', message)
  }
}

export class InvalidCredentialsError extends ApplicationError {
  constructor(message: string) {
    super('invalid_credentials', message)
  }
}

const registerSchema = z.object({
  name: z.string().trim().min(1, 'Nome é obrigatório'),
  email: z.string().trim().toLowerCase().email('E-mail inválido'),
  password: z.string().min(8, 'A senha precisa ter pelo menos 8 caracteres'),
})

const loginSchema = z.object({
  email: z.string().trim().toLowerCase(),
  password: z.string(),
})

function serializeUser(user: UserAccount) {
  return { id: user.id, name: user.name, email: user.email, role: user.role }
}

export class AuthService {
  constructor(private users: UserRepository) {}

  async register(input: unknown) {
    const parsed = registerSchema.safeParse(input)
    if (!parsed.success) {
      throw new ApplicationError('validation_error', parsed.error.issues[0].message)
    }

    const { name, email, password } = parsed.data
    const existing = await this.users.findByEmail(email)
    if (existing) throw new EmailTakenError('E-mail já cadastrado')
    const passwordHash = await bcrypt.hash(password, 10)
    const user = await this.users.create({ name, email, passwordHash, role: 'customer' })
    return serializeUser(user)
  }

  async login(input: unknown) {
    const parsed = loginSchema.safeParse(input)
    if (!parsed.success) {
      throw new ApplicationError('validation_error', parsed.error.issues[0].message)
    }

    const { email, password } = parsed.data
    const user = await this.users.findByEmail(email)
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      throw new InvalidCredentialsError('E-mail ou senha inválidos')
    }
    return serializeUser(user)
  }

  async getCurrentUser(id: string) {
    const user = await this.users.findById(id)
    if (!user) throw new ApplicationError('unauthorized', 'Usuário não encontrado')
    return serializeUser(user)
  }
}
