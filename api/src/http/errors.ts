import type { NextFunction, Request, Response } from 'express'
import { ApplicationError } from '../domain/application-error'

const statusByCode: Record<ApplicationError['code'], number> = {
  db_unavailable: 503,
  email_taken: 409,
  file_too_large: 413,
  forbidden: 403,
  invalid_credentials: 401,
  invalid_transition: 409,
  not_found: 404,
  unauthorized: 401,
  unsupported_type: 415,
  validation_error: 422,
}

export function asyncHandler(fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>) {
  return (req: Request, res: Response, next: NextFunction) => {
    fn(req, res, next).catch(next)
  }
}

export function notFoundHandler(_req: Request, res: Response) {
  res.status(404).json({ error: 'not_found', message: 'Rota não encontrada' })
}

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof ApplicationError) {
    return res.status(statusByCode[err.code]).json({ error: err.code, message: err.message })
  }
  if (typeof err === 'object' && err !== null) {
    if ('name' in err && err.name === 'MulterError') {
      return res.status(422).json({
        error: 'validation_error',
        message: 'message' in err ? err.message : undefined,
      })
    }
    if ('type' in err && err.type === 'entity.parse.failed') {
      return res.status(400).json({ error: 'bad_request', message: 'JSON inválido' })
    }
  }
  console.log('erro inesperado', err)
  res.status(500).json({ error: 'internal_error', message: 'Erro interno' })
}
