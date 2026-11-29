import { Router } from 'express'
import multer from 'multer'
import type { ReplyWithAuthor, Ticket } from '../../domain/ticket'
import type { AttachmentService } from '../../services/attachment-service'
import type { SuggestionService } from '../../services/suggestion-service'
import type { TicketService } from '../../services/ticket-service'
import { authenticatedHandler, requireAuth } from '../middlewares/auth'

const upload = multer({ storage: multer.memoryStorage() })

function toTicketJson(t: Ticket) {
  return {
    id: t.id,
    title: t.title,
    description: t.description,
    status: t.status,
    category: t.category,
    priority: t.priority,
    triageStatus: t.triageStatus,
    customerId: t.customerId,
    assigneeId: t.assigneeId,
    createdAt: t.createdAt.toISOString(),
    updatedAt: t.updatedAt.toISOString(),
  }
}

function toReplyJson(r: ReplyWithAuthor) {
  return {
    id: r.id,
    ticketId: r.ticketId,
    authorId: r.authorId,
    body: r.body,
    createdAt: r.createdAt.toISOString(),
    author: r.author,
  }
}

export function createTicketRoutes(
  ticketService: TicketService,
  attachmentService: AttachmentService,
  suggestionService: SuggestionService,
) {
  const router = Router()
  router.use(requireAuth)

  router.get(
    '/',
    authenticatedHandler(async (user, req, res) => {
      const result = await ticketService.list(user, { status: req.query.status, page: req.query.page })
      res.json({ ...result, items: result.items.map(toTicketJson) })
    }),
  )

  router.post(
    '/',
    authenticatedHandler(async (user, req, res) => {
      const ticket = await ticketService.create(user, req.body)
      res.status(201).json(toTicketJson(ticket))
    }),
  )

  router.get(
    '/:id',
    authenticatedHandler(async (user, req, res) => {
      const ticket = await ticketService.getDetails(user, req.params.id)
      res.json({
        ...toTicketJson(ticket),
        replies: ticket.replies.map(toReplyJson),
        attachments: ticket.attachments,
      })
    }),
  )

  router.post(
    '/:id/assign',
    authenticatedHandler(async (user, req, res) => {
      const ticket = await ticketService.assign(user, req.params.id)
      res.json(toTicketJson(ticket))
    }),
  )

  router.post(
    '/:id/resolve',
    authenticatedHandler(async (user, req, res) => {
      const ticket = await ticketService.resolve(user, req.params.id)
      res.json(toTicketJson(ticket))
    }),
  )

  router.post(
    '/:id/replies',
    authenticatedHandler(async (user, req, res) => {
      const reply = await ticketService.addReply(user, req.params.id, req.body)
      res.status(201).json(toReplyJson(reply))
    }),
  )

  router.post(
    '/:id/attachments',
    upload.single('file'),
    authenticatedHandler(async (user, req, res) => {
      const file = req.file && {
        size: req.file.size,
        mimeType: req.file.mimetype,
        originalName: req.file.originalname,
        buffer: req.file.buffer,
      }
      const attachment = await attachmentService.upload(user, req.params.id, file)
      res.status(201).json(attachment)
    }),
  )

  router.post(
    '/:id/suggest-reply',
    authenticatedHandler(async (user, req, res) => {
      const suggestion = await suggestionService.get(user, req.params.id)
      res.json({ suggestion })
    }),
  )

  return router
}
