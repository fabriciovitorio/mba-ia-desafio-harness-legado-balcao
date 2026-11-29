import type { CurrentUser } from './ticket'

export interface UserAccount extends CurrentUser {
  name: string
  email: string
  passwordHash: string
  createdAt: Date
}
