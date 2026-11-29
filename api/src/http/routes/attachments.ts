import { Router } from 'express'
import type { AttachmentService } from '../../services/attachment-service'
import { authenticatedHandler, requireAuth } from '../middlewares/auth'

export function createAttachmentRoutes(attachmentService: AttachmentService) {
  const router = Router()

  router.get(
    '/:id/download',
    requireAuth,
    authenticatedHandler(async (user, req, res) => {
      const { attachment, filePath } = await attachmentService.getForDownload(user, req.params.id)
      const asciiName = attachment.originalName.replace(/[^\x20-\x7e]/g, '_').replace(/"/g, '')
      res.setHeader('Content-Type', attachment.mimeType)
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="${asciiName}"; filename*=UTF-8''${encodeURIComponent(attachment.originalName)}`,
      )
      res.sendFile(filePath)
    }),
  )

  return router
}
