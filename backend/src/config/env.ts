import { z } from 'zod'

const envSchema = z.object({
  PORT: z.coerce.number().int().min(1).max(65535).default(8787),
  DATABASE_PATH: z.string().trim().min(1).default('./data/app.db'),
  FRONTEND_DIST: z.string().trim().min(1).optional(),
  ADMIN_RESET_TOKEN: z.preprocess(value => value === '' ? undefined : value, z.string().min(32).optional()),
  SPRITE_NAME: z.string().trim().optional(),
  SPRITES_API_TOKEN: z.string().trim().optional(),
  OPENAI_BASE_URL: z.string().trim().optional(),
  OPENAI_MODEL: z.string().trim().default('gpt-6-luna'),
  BUCKET_NAME: z.string().trim().optional(),
  AWS_ENDPOINT_URL_S3: z.string().trim().default('https://t3.storage.dev'),
  AWS_REGION: z.string().trim().default('auto'),
  AWS_ACCESS_KEY_ID: z.string().trim().optional(),
  AWS_SECRET_ACCESS_KEY: z.string().trim().optional(),
  TIGRIS_DIRECT_UPLOADS: z.enum(['true', 'false']).default('false'),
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
