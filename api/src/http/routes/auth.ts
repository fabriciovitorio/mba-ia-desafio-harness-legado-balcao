import { Router } from 'express'
import type { AuthService } from '../../services/auth-service'
import { asyncHandler } from '../errors'
import { authenticatedHandler, requireAuth, signToken } from '../middlewares/auth'

export function createAuthRoutes(authService: AuthService) {
  const router = Router()

  router.post(
    '/register',
    asyncHandler(async (req, res) => {
      const user = await authService.register(req.body)
      res.status(201).json(user)
    }),
  )

  router.post(
    '/login',
    asyncHandler(async (req, res) => {
      const user = await authService.login(req.body)
      res.json({ token: signToken(user), user })
    }),
  )

  router.get(
    '/me',
    requireAuth,
    authenticatedHandler(async (user, _req, res) => {
      res.json(await authService.getCurrentUser(user.id))
    }),
  )

  return router
}
