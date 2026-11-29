import { env } from './config/env'
import { createApp } from './http/app'
import { attachmentRepository } from './repositories/attachment-repository'
import { checkDatabase } from './repositories/prisma'
import { replyRepository } from './repositories/reply-repository'
import { countTicketsByDimensions, ticketRepository } from './repositories/ticket-repository'
import { userRepository } from './repositories/user-repository'
import { AttachmentService } from './services/attachment-service'
import { AuthService } from './services/auth-service'
import { HealthService } from './services/health-service'
import { StatsService } from './services/stats-service'
import { SuggestionService } from './services/suggestion-service'
import { TicketService } from './services/ticket-service'

const tickets = new TicketService(ticketRepository, replyRepository)
const app = createApp({
  attachments: new AttachmentService(attachmentRepository, tickets),
  auth: new AuthService(userRepository),
  health: new HealthService(checkDatabase),
  stats: new StatsService(countTicketsByDimensions),
  suggestions: new SuggestionService(tickets, userRepository),
  tickets,
})

app.listen(env.port, () => {
  console.log(`API rodando em http://localhost:${env.port}`)
})
