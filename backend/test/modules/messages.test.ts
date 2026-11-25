import { expect, test } from 'vitest'
import { createTestApp } from '../helpers/create-test-app.js'

test('workspace API scopes channels and stores flat thread replies', async () => {
  const { app, post, create } = createTestApp()
  const { key } = await create('/api/workspaces')
  const { key: otherKey } = await create('/api/workspaces')
  const workspace = `/api/w/${key}`
  const channels = `${workspace}/channels`
  const { id } = await create(channels, { name: ' notes ' })
  const { id: otherChannel } = await create(channels, { name: 'ideas' })

  const messages = `${channels}/${id}/messages`
  expect((await app.request(`/api/w/${otherKey}/channels/${id}/messages`)).status).toBe(404)
  const first = await create(messages, { body: 'A link https://example.com' })
  const second = await create(messages, { body: 'Second note' })
  const rootId = first.message.id
  await create(`${workspace}/agents-library/mock/install`)
  const reply = await create(messages, { body: '@mock follow-up', parentId: rootId })
  expect(reply).toMatchObject({
    agentReply: { body: expect.stringContaining('SPRITES_API_TOKEN'), status: 'error', runStatus: 'failed' },
    message: { parentId: rootId, body: '@mock follow-up', replyCount: 0 },
  })
  expect((await post(messages, { body: 'Nested', parentId: reply.message.id })).status).toBe(400)
  expect((await post(`${channels}/${otherChannel}/messages`, {
    body: 'Wrong channel', parentId: rootId,
  })).status).toBe(400)
  expect((await app.request(`${messages}?parentId=${reply.message.id}`)).status).toBe(400)

  const list = await app.request(messages)
  expect(await list.json()).toEqual({
    messages: [{ ...first.message, replyCount: 2 }, second.message],
  })
  const thread = await app.request(`${messages}?parentId=${rootId}`)
  expect(await thread.json()).toEqual({ messages: [reply.message, reply.agentReply] })
  const notifications = await app.request(`${workspace}/notifications`)
  expect(await notifications.json()).toMatchObject({ runs: [{ agent: 'mock', status: 'failed', threadId: rootId }] })
})
