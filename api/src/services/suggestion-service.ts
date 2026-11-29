import { ApplicationError } from '../domain/application-error'
import type { CurrentUser } from '../domain/ticket'
import { suggestReply } from '../integrations/ai-client'
import type { UserRepository } from '../repositories/user-repository'
import type { TicketService } from './ticket-service'

export class SuggestionService {
  constructor(
    private tickets: Pick<TicketService, 'getById'>,
    private users: Pick<UserRepository, 'findById'>,
  ) {}

  async get(user: CurrentUser, ticketId: string) {
    if (user.role === 'customer') {
      throw new ApplicationError('forbidden', 'Só atendentes e admins podem pedir sugestão')
    }
    const { customerId, title, description } = await this.tickets.getById(user, ticketId)
    const customer = await this.users.findById(customerId)
    return suggestReply({ customerName: customer ? customer.name : 'cliente', title, description })
  }
}
