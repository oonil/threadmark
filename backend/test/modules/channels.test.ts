import { expect, test } from 'vitest'
import { defaultChannelDescription } from '../../src/shared/default-channel.js'
import { createTestApp } from '../helpers/create-test-app.js'

test('validates unique channel names and lists channels in creation order', async () => {
  const { app, post, create } = createTestApp()
  const { key } = await create('/api/workspaces')
  const workspace = `/api/w/${key}`
  const channels = `${workspace}/channels`
  const initial = await app.request(workspace)
  expect(await initial.json()).toMatchObject({ channels: [{ name: 'unsorted', description: defaultChannelDescription }] })
  const { id, description } = await create(channels, { name: ' notes ', description: ' Links to read later ' })
  expect(description).toBe('Links to read later')
  const { id: otherChannel } = await create(channels, { name: 'ideas' })
  expect((await post(channels, { name: 'notes' })).status).toBe(400)
  expect((await post(channels, { name: 'unsorted' })).status).toBe(400)
  expect((await post(channels, { name: 'Notes!' })).status).toBe(400)
  expect((await post(channels, { name: 'long', description: 'a'.repeat(201) })).status).toBe(400)
  expect((await post('/api/w/unknown/channels', { name: 'Notes!' })).status).toBe(404)
  const info = await app.request(workspace)
  expect(await info.json()).toMatchObject({
    agents: ['uncle', 'reader'].map(name => expect.objectContaining({ name })),
    channels: [
      { name: 'unsorted', description: defaultChannelDescription },
      { id, name: 'notes', description: 'Links to read later' },
      { id: otherChannel, name: 'ideas', description: null },
    ],
  })

  const oldMessages = `${channels}/${id}/messages`
  await create(oldMessages, { body: 'Old channel history' })
  expect((await app.request(`${channels}/${id}`, { method: 'DELETE' })).status).toBe(204)
  const replacement = await create(channels, { name: 'notes' })
  expect(replacement.id).not.toBe(id)
  expect((await app.request(oldMessages)).status).toBe(404)
  const replacementMessages = await app.request(`${channels}/${replacement.id}/messages`)
  expect(await replacementMessages.json()).toEqual({ messages: [] })
  expect((await post(channels, { name: 'notes' })).status).toBe(400)
})

test('updates channel metadata within its workspace and keeps channel identity', async () => {
  const { app, create } = createTestApp()
  const { key } = await create('/api/workspaces')
  const { key: otherKey } = await create('/api/workspaces')
  const path = `/api/w/${key}`
  const original = await create(`${path}/channels`, { name: 'notes', description: 'First description' })
  const patch = (path: string, body: object) => app.request(path, {
    method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  })
  const channelPath = `${path}/channels/${original.id}`
  const renamed = await patch(channelPath, { name: 'reading-list' })
  expect(renamed.status).toBe(200)
  expect(await renamed.json()).toEqual({ ...original, name: 'reading-list' })
  expect((await patch(channelPath, { name: 'unsorted', description: 'Duplicate' })).status).toBe(400)
  expect((await patch(`/api/w/${otherKey}/channels/${original.id}`, { name: 'wrong-workspace' })).status).toBe(404)
  const workspace = await (await app.request(path)).json()
  const defaultPath = `${path}/channels/${workspace.channels[0].id}`
  expect((await patch(defaultPath, { name: 'renamed-default' })).status).toBe(400)
  expect((await patch(defaultPath, { description: ' Quick notes ' })).status).toBe(400)
  expect((await (await app.request(path)).json()).channels[0]).toMatchObject({ name: 'unsorted', description: defaultChannelDescription })
  expect(await (await patch(channelPath, { description: ' ' })).json()).toEqual({ ...original, name: 'reading-list', description: null })
})
