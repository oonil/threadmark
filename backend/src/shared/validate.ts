import { zValidator } from '@hono/zod-validator'
import type { ZodType } from 'zod'
import { AppError } from './errors.js'

export function validateJson<Schema extends ZodType>(schema: Schema, message: string) {
  return zValidator('json', schema, (result) => {
    if (!result.success) throw new AppError('BAD_REQUEST', message)
  })
}
