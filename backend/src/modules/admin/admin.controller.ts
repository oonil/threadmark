import type { Context } from 'hono'
import type { AdminService } from './admin.service.js'

export function createAdminController(admin: AdminService) {
  return {
    async reset(context: Context) {
      context.header('Cache-Control', 'no-store')
      await admin.reset()
      return context.json({ ok: true })
    },
  }
}
