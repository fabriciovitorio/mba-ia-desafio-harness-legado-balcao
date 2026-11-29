import { ApplicationError } from '../domain/application-error'

export class HealthService {
  constructor(private checkDatabase: () => PromiseLike<unknown>) {}

  async get() {
    try {
      await this.checkDatabase()
      return { status: 'ok', db: 'ok' }
    } catch (err) {
      console.log('health: banco fora', err)
      throw new ApplicationError('db_unavailable', 'Banco de dados não responde')
    }
  }
}
