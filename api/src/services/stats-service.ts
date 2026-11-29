import type { countTicketsByDimensions } from '../repositories/ticket-repository'

export class StatsService {
  constructor(private countTickets: typeof countTicketsByDimensions) {}

  async get() {
    const [statusRows, categoryRows, priorityRows] = await this.countTickets()

    const byStatus = { open: 0, in_progress: 0, resolved: 0 }
    for (const row of statusRows) byStatus[row.status] = row._count._all

    const byCategory = { billing: 0, technical: 0, account: 0, other: 0, untriaged: 0 }
    for (const row of categoryRows) byCategory[row.category || 'untriaged'] = row._count._all

    const byPriority = { low: 0, medium: 0, high: 0, urgent: 0, untriaged: 0 }
    for (const row of priorityRows) byPriority[row.priority || 'untriaged'] = row._count._all

    return { byStatus, byCategory, byPriority }
  }
}
