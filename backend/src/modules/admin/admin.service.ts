import { createHash, timingSafeEqual } from 'node:crypto'
import { AppError } from '../../shared/errors.js'
import type { AgentRunsService } from '../agents/agent-runs.service.js'
import type { FilesService } from '../files/files.service.js'
import type { createAdminRepository } from './admin.repository.js'

export function createAdminService(
  repository: ReturnType<typeof createAdminRepository>, files: FilesService, runs: AgentRunsService, token?: string,
) {
  let activeRequests = 0
  let resetting = false
  let failures = 0
  let windowStart = Date.now()
  const digest = (value: string) => createHash('sha256').update(value).digest()
  const expected = token && token.length >= 32 ? digest(token) : null

  return {
    enterRequest() {
      if (resetting) throw new AppError('UNAVAILABLE', 'Workspace reset in progress. Try again shortly.')
      activeRequests++
      return () => { activeRequests-- }
    },
    authorize(authorization: string | undefined) {
      if (!expected) throw new AppError('NOT_FOUND', 'Route not found')
      if (Date.now() - windowStart >= 60_000) { failures = 0; windowStart = Date.now() }
      if (failures >= 10) throw new AppError('RATE_LIMITED', 'Too many reset authentication attempts. Try again in a minute.')
      const supplied = authorization?.startsWith('Bearer ') ? authorization.slice(7) : ''
      if (!supplied || !timingSafeEqual(expected, digest(supplied))) {
        failures++
        throw new AppError('NOT_FOUND', 'Route not found')
      }
    },
    async reset() {
      if (resetting || activeRequests > 1) throw new AppError('UNAVAILABLE', 'Other requests are active. Wait a moment and try again.')
      runs.assertResetReady()
      files.assertResetReady()
      resetting = true
      try {
        await runs.removeAllSavedResults()
        await files.removeAllStoredFiles()
        repository.resetWorkspaces()
      } catch {
        throw new AppError('UNAVAILABLE', 'Reset did not complete. Some external cleanup may have finished. Database records were retained; resolve the cleanup issue and retry.')
      } finally {
        resetting = false
      }
    },
  }
}

export type AdminService = ReturnType<typeof createAdminService>
