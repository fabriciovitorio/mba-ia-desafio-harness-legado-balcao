import type { NextFunction, Request, Response } from 'express'
import jwt from 'jsonwebtoken'
import { env } from '../../config/env'
import { ApplicationError } from '../../domain/application-error'
import type { CurrentUser, Role } from '../../domain/ticket'
import { asyncHandler } from '../errors'

declare module 'express-serve-static-core' {
  interface Request {
    user?: CurrentUser
  }
}

export function signToken(user: CurrentUser) {
  return jwt.sign({ sub: user.id, role: user.role }, env.jwtSecret, { expiresIn: '8h' })
}

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const header = req.headers.authorization
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'unauthorized', message: 'Token ausente' })
  }
  try {
    const payload = jwt.verify(header.slice(7), env.jwtSecret) as { sub: string; role: Role }
    req.user = { id: payload.sub, role: payload.role }
    next()
  } catch {
    return res.status(401).json({ error: 'unauthorized', message: 'Token inválido' })
  }
}

export function requireRole(...roles: Role[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'forbidden', message: 'Sem permissão' })
    }
    next()
  }
}

export function authenticatedHandler(fn: (user: CurrentUser, req: Request, res: Response) => Promise<unknown>) {
  return asyncHandler(async (req, res) => {
    if (!req.user) throw new ApplicationError('unauthorized', 'Token ausente')
    return fn(req.user, req, res)
  })
}
