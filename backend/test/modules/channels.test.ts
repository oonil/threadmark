import { expect, test } from 'vitest'
import { createTestApp } from '../helpers/create-test-app.js'

test('validates unique channel names and lists channels in creation order', async () => {
  const { app, post, create } = createTestApp()
  const { key } = await create('/api/workspaces')
  const workspace = `/api/w/${key}`
  const channels = `${workspace}/channels`
  const initial = await app.request(workspace)
  expect(await initial.json()).toMatchObject({ channels: [{ name: 'unsorted' }] })
  const { id } = await create(channels, { name: ' notes ' })
  const { id: otherChannel } = await create(channels, { name: 'ideas' })
  expect((await post(channels, { name: 'notes' })).status).toBe(400)
  expect((await post(channels, { name: 'unsorted' })).status).toBe(400)
  expect((await post(channels, { name: 'Notes!' })).status).toBe(400)
  expect((await post('/api/w/unknown/channels', { name: 'Notes!' })).status).toBe(404)
  const info = await app.request(workspace)
  expect(await info.json()).toMatchObject({
    agents: [],
    channels: [{ name: 'unsorted' }, { id, name: 'notes' }, { id: otherChannel, name: 'ideas' }],
  })
})
