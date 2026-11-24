import { expect, test } from 'vitest'
import { createTestApp } from './helpers/create-test-app.js'

test('unknown routes return the contract error format', async () => {
  const { app } = createTestApp()
  const response = await app.request('/api/unknown')
  expect(response.status).toBe(404)
  expect(await response.json()).toEqual({
    error: { code: 'NOT_FOUND', message: 'Route not found' },
  })
})
