import { Hono } from 'hono'
import { z } from 'zod'
import { AppError } from '../../shared/errors.js'
import { validateJson } from '../../shared/validate.js'
import type { createAdminController } from './admin.controller.js'
import type { AdminService } from './admin.service.js'

export function createAdminRoutes(admin: AdminService, controller: ReturnType<typeof createAdminController>) {
  return new Hono().post('/admin/reset', async (context, next) => {
    context.header('Cache-Control', 'no-store')
    admin.authorize(context.req.header('Authorization'))
    const origin = context.req.header('Origin')
    if (origin && origin !== `https://${new URL(context.req.url).host}` && origin !== `http://${new URL(context.req.url).host}`) {
      throw new AppError('BAD_REQUEST', 'Reset must be requested from this app.')
    }
    await next()
  }, validateJson(z.object({ confirmation: z.literal('DELETE ALL WORKSPACES') }).strict(),
    'Type DELETE ALL WORKSPACES exactly to confirm.'), controller.reset)
}
