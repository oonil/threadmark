export const errorStatuses = {
  BAD_REQUEST: 400,
  NOT_FOUND: 404,
  RATE_LIMITED: 429,
  INTERNAL: 500,
  UNAVAILABLE: 503,
} as const

export class AppError extends Error {
  constructor(readonly code: keyof typeof errorStatuses, message: string) {
    super(message)
  }
}
