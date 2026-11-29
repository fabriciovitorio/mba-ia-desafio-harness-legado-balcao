import { describe, expect, it } from 'vitest'
import { ApplicationError } from '../domain/application-error'
import type { CurrentUser, Ticket } from '../domain/ticket'
import type { AttachmentRepository } from '../repositories/attachment-repository'
import { AttachmentService } from './attachment-service'
import type { TicketService } from './ticket-service'

const ticket: Ticket = {
  id: 't1',
  title: 'Chamado',
  description: 'Descrição',
  status: 'open',
  category: null,
  priority: null,
  triageStatus: 'pending',
  customerId: 'c1',
  assigneeId: null,
  createdAt: new Date(),
  updatedAt: new Date(),
}

const tickets: Pick<TicketService, 'getById'> = {
  async getById(user, id) {
    if (id !== ticket.id || (user.role === 'customer' && user.id !== ticket.customerId)) {
      throw new ApplicationError('not_found', 'Chamado não encontrado')
    }
    return ticket
  },
}

const attachments: AttachmentRepository = {
  create: async (data) => ({ id: 'att1', createdAt: new Date(), ...data }),
  findById: async () => null,
}

const customer: CurrentUser = { id: 'c1', role: 'customer' }

describe('AttachmentService', () => {
  const service = new AttachmentService(attachments, tickets)

  it('exige arquivo', async () => {
    await expect(service.upload(customer, 't1', undefined)).rejects.toMatchObject({ code: 'validation_error' })
  })

  it('recusa arquivo maior que 5 MB', async () => {
    const file = { size: 5 * 1024 * 1024 + 1, mimeType: 'text/plain', originalName: 'a.txt', buffer: Buffer.alloc(0) }
    await expect(service.upload(customer, 't1', file)).rejects.toMatchObject({ code: 'file_too_large' })
  })

  it('recusa tipo não suportado', async () => {
    const file = { size: 10, mimeType: 'image/gif', originalName: 'a.gif', buffer: Buffer.alloc(0) }
    await expect(service.upload(customer, 't1', file)).rejects.toMatchObject({ code: 'unsupported_type' })
  })

  it('não deixa outro cliente enviar', async () => {
    const otherCustomer: CurrentUser = { id: 'c2', role: 'customer' }
    await expect(service.upload(otherCustomer, 't1', undefined)).rejects.toMatchObject({ code: 'not_found' })
  })
})
