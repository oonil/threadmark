import { z } from 'zod'

export const messageBody = z.object({ body: z.string().min(1).max(8000), parentId: z.string().optional() })
