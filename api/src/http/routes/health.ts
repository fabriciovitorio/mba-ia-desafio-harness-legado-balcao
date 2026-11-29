import { Router } from 'express'
import type { HealthService } from '../../services/health-service'
import { asyncHandler } from '../errors'

export function createHealthRoutes(healthService: HealthService) {
  const router = Router()
  router.get('/', asyncHandler(async (_req, res) => {
    res.json(await healthService.get())
  }))
  return router
}
