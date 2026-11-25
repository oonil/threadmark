import { z } from 'zod'
import { maxFileBytes } from './files.service.js'

export const uploadBody = z.object({
  filename: z.string().trim().min(1).max(180).regex(/^[^\x2f\x5c\p{Cc}\p{Cs}]+$/u),
  size: z.number().int().min(1).max(maxFileBytes),
})
