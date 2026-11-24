import type { ErrorHandler, NotFoundHandler } from 'hono'
import { AppError, errorStatuses } from './errors.js'

export const notFound: NotFoundHandler = (context) =>
  context.json({ error: { code: 'NOT_FOUND', message: 'Route not found' } }, 404)

export const handleError: ErrorHandler = (error, context) => {
  if (error instanceof AppError) {
    const { code, message } = error
    return context.json({ error: { code, message } }, errorStatuses[code])
  }
  if ('status' in error && error.status === 400) {
    return context.json({ error: { code: 'BAD_REQUEST', message: 'Invalid request' } }, 400)
  }
  return context.json({ error: { code: 'INTERNAL', message: 'Internal server error' } }, 500)
}
