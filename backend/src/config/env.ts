import { z } from 'zod'

const envSchema = z.object({
  PORT: z.coerce.number().int().min(1).max(65535).default(8787),
  DATABASE_PATH: z.string().trim().min(1).default('./data/app.db'),
  SPRITES_API_TOKEN: z.string().trim().optional(),
  OPENAI_BASE_URL: z.string().trim().optional(),
  OPENAI_MODEL: z.string().trim().default('gpt-6-luna'),
  FLY_APP_NAME: z.string().optional(),
})

export function loadEnv(input: NodeJS.ProcessEnv) {
  const result = envSchema.safeParse(input)
  if (!result.success) {
    const fields = result.error.issues.map((issue) => issue.path.join('.'))
    throw new Error(`Invalid environment variables: ${fields.join(', ')}`)
  }
  return result.data
}
