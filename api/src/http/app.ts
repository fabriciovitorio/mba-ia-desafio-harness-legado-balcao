import express from 'express'
import cors from 'cors'
import { errorHandler, notFoundHandler } from './errors'
import { createAttachmentRoutes } from './routes/attachments'
import { createAuthRoutes } from './routes/auth'
import { createHealthRoutes } from './routes/health'
import { createStatsRoutes } from './routes/stats'
import { createTicketRoutes } from './routes/tickets'
import type { AttachmentService } from '../services/attachment-service'
import type { AuthService } from '../services/auth-service'
import type { HealthService } from '../services/health-service'
import type { StatsService } from '../services/stats-service'
import type { SuggestionService } from '../services/suggestion-service'
import type { TicketService } from '../services/ticket-service'

type AppServices = {
  attachments: AttachmentService
  auth: AuthService
  health: HealthService
  stats: StatsService
  suggestions: SuggestionService
  tickets: TicketService
}

export function createApp(services: AppServices) {
  const app = express()

  app.use(cors({ origin: 'http://localhost:5173' }))
  app.use(express.json())

  app.use('/api/health', createHealthRoutes(services.health))
  app.use('/api/auth', createAuthRoutes(services.auth))
  app.use('/api/tickets', createTicketRoutes(services.tickets, services.attachments, services.suggestions))
  app.use('/api/attachments', createAttachmentRoutes(services.attachments))
  app.use('/api/stats', createStatsRoutes(services.stats))

  app.use(notFoundHandler)
  app.use(errorHandler)
  return app
}
