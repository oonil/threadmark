import { z } from 'zod'

export const messageBody = z.object({
  body: z.string().max(8000),
  parentId: z.string().optional(),
  fileIds: z.array(z.string().min(1).max(32)).max(3).default([]),
}).refine(({ body, fileIds }) => (body.length > 0 || fileIds.length > 0) && new Set(fileIds).size === fileIds.length)
