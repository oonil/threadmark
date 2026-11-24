import { z } from 'zod'

export const channelBody = z.object({
  name: z.string().trim().min(1).max(40).regex(/^[a-z0-9-]+$/),
  description: z.string().trim().max(200).optional(),
})

export const channelChanges = channelBody.partial().refine(
  ({ name, description }) => name !== undefined || description !== undefined,
)
