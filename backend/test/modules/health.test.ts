import { expect, test } from 'vitest'
import { createTestApp } from '../helpers/create-test-app.js'

test('health endpoint returns the contract response', async () => {
  const { app } = createTestApp()
  const response = await app.request('/api/health')
  expect(response.status).toBe(200)
  expect(await response.json()).toEqual({ ok: true })
})
