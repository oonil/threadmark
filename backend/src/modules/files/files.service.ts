import { createHash } from 'node:crypto'
import { AppError } from '../../shared/errors.js'
import { createId } from '../../shared/ids.js'
import type { Attachment } from '../../shared/types.js'
import type { createFilesRepository, StoredFile } from './files.repository.js'
import type { FileStorage } from './files.storage.js'

export const maxFileBytes = 5 * 1024 * 1024
const mib = 1024 * 1024
const holdMs = 5 * 60_000
const dayMs = 24 * 60 * 60_000
const publicFile = ({ id, filename, size }: Attachment): Attachment => ({ id, filename, size })

export function createFilesService(repo: ReturnType<typeof createFilesRepository>, storage?: FileStorage, signal?: AbortSignal) {
  function configured() {
    if (!storage) throw new AppError('UNAVAILABLE', 'File storage is unavailable')
    return storage
  }

  function find(workspaceId: string, channelId: string, id: string) {
    const record = repo.draft.get(workspaceId, channelId, id)
    if (!record || record.state === 'discarded' || record.expiresAt <= Date.now()) {
      throw new AppError('NOT_FOUND', 'Upload not found')
    }
    return record
  }

  function saveDraft(record: StoredFile) {
    const usage = repo.usage.get(record.workspaceId)!
    if (usage.workspace + record.size > 25 * mib || usage.total + record.size > 1024 * mib) {
      throw new AppError('RATE_LIMITED', 'File storage quota reached')
    }
    repo.insert.run(record)
  }

  async function clean() {
    if (!storage || signal?.aborted) return
    const now = Date.now()
    for (const file of repo.expired.all(now)) {
      await storage.remove(file.storageKey).catch(() => false).then((result) => {
        if (result !== false && !signal?.aborted) repo.purge.run(file.id, now)
      })
    }
  }
  if (storage && signal) {
    let running = false
    const sweep = () => {
      if (running || signal.aborted) return
      running = true
      void clean().catch(() => console.error('Could not clean expired uploads.')).finally(() => { running = false })
    }
    const timer = setInterval(sweep, 60_000).unref()
    signal.addEventListener('abort', () => clearInterval(timer), { once: true })
    setTimeout(sweep, 0).unref()
  }

  return {
    assertResetReady() {
      if (repo.resetFiles().length && !storage) throw new AppError('UNAVAILABLE', 'Configure file storage before resetting workspaces with attachments.')
      if (storage?.direct && repo.hasLiveUploadUrls()) throw new AppError('UNAVAILABLE', 'Wait for direct-upload links to expire before resetting.')
    },
    async removeAllStoredFiles() {
      for (const file of repo.resetFiles()) await configured().remove(file.storageKey)
    },
    enabled: Boolean(storage),
    async start(workspaceId: string, channelId: string, filename: string, size: number, address: string) {
      const store = configured()
      const id = createId()
      const now = Date.now()
      const clientHash = createHash('sha256').update(address).digest('hex')
      const record: StoredFile = { id, workspaceId, channelId, filename, size, clientHash,
        storageKey: `workspaces/${workspaceId}/${id}`, uploader: 'user', state: 'pending', createdAt: now, expiresAt: now + holdMs }
      repo.transaction(() => {
        if (repo.perWorkspace.get(workspaceId, now - holdMs)!.count >= 12 || repo.perClient.get(clientHash, now - holdMs)!.count >= 30) {
          throw new AppError('RATE_LIMITED', 'Too many uploads. Try again in a few minutes.')
        }
        saveDraft(record)
      })
      const uploadUrl = store.direct ? await store.signUpload(record.storageKey, size) : undefined
      return { id, uploadUrl, direct: store.direct, headers: store.direct ? { 'If-None-Match': '*' } : {} }
    },
    async put(workspaceId: string, channelId: string, id: string, body: ReadableStream<Uint8Array> | null) {
      const store = configured()
      const record = find(workspaceId, channelId, id)
      if (store.direct || record.state !== 'pending' || !body) throw new AppError('BAD_REQUEST', 'Invalid upload')
      const chunks: Uint8Array[] = []
      let size = 0
      const reader = body.getReader()
      try {
        for (let chunk = await reader.read(); !chunk.done; chunk = await reader.read()) {
          size += chunk.value.byteLength
          if (size > record.size) {
            await reader.cancel().catch(() => undefined)
            throw new AppError('BAD_REQUEST', 'Uploaded file size does not match')
          }
          chunks.push(chunk.value)
        }
      } finally {
        reader.releaseLock()
      }
      if (size !== record.size) throw new AppError('BAD_REQUEST', 'Uploaded file size does not match')
      find(workspaceId, channelId, id)
      await store.put(record.storageKey, Buffer.concat(chunks, size))
    },
    async complete(workspaceId: string, channelId: string, id: string) {
      const store = configured()
      const record = find(workspaceId, channelId, id)
      if (record.state === 'ready') return publicFile(record)
      if (await store.size(record.storageKey) !== record.size) throw new AppError('BAD_REQUEST', 'Upload is missing or has the wrong size')
      const now = Date.now()
      repo.markReady.run(now + dayMs, id, now)
      const ready = find(workspaceId, channelId, id)
      if (ready.state !== 'ready') throw new AppError('BAD_REQUEST', 'Upload could not be completed')
      return publicFile(ready)
    },
    discard(workspaceId: string, channelId: string, id: string) {
      const file = find(workspaceId, channelId, id)
      repo.discard.run(file.state === 'pending' ? file.expiresAt : Date.now() + holdMs, file.id)
    },
    async download(workspaceId: string, channelId: string, id: string) {
      const file = repo.download.get(workspaceId, channelId, id)
      if (!file) throw new AppError('NOT_FOUND', 'File not found')
      return configured().signDownload(file.storageKey, file.filename)
    },
    attach(workspaceId: string, channelId: string, messageId: string, fileIds: string[]) {
      return fileIds.map(id => {
        const record = find(workspaceId, channelId, id)
        if (!repo.attach.run(messageId, id, Date.now()).changes) throw new AppError('BAD_REQUEST', 'File is not ready')
        return publicFile(record)
      })
    },
    async agentInputs(workspaceId: string, channelId: string, threadId: string) {
      if (!storage) return undefined
      const files = repo.thread.all(workspaceId, channelId, threadId, threadId)
      return Promise.all(files.map(async file => ({
        ...publicFile(file), url: await storage.signDownload(file.storageKey),
      })))
    },
    async saveArtifact(workspaceId: string, channelId: string, runId: string, artifact: { filename: string; text: string }) {
      const store = configured()
      const bytes = Buffer.from(artifact.text)
    if (!bytes.length || bytes.length > 64 * 1024 ||
        artifact.filename.length > 180 || !/^[^\x2f\x5c\p{Cc}\p{Cs}]+\.(txt|md|csv)$/iu.test(artifact.filename)) {
      throw new AppError('BAD_REQUEST', 'Invalid agent attachment')
    }
      const id = `agent-${runId}`
      const now = Date.now()
      const record: StoredFile = { id, workspaceId, channelId, filename: artifact.filename, size: bytes.length,
        storageKey: `workspaces/${workspaceId}/${id}`, uploader: 'agent', state: 'pending', clientHash: null, createdAt: now, expiresAt: now + holdMs }
      repo.transaction(() => {
        if (!repo.draft.get(workspaceId, channelId, id)) saveDraft(record)
      })
      const existing = find(workspaceId, channelId, id)
      if (existing.filename !== record.filename || existing.size !== record.size) throw new AppError('BAD_REQUEST', 'Agent file changed during recovery')
      await store.put(existing.storageKey, bytes)
      if (await store.size(existing.storageKey) !== existing.size) throw new AppError('BAD_REQUEST', 'Could not confirm agent file')
      repo.markReady.run(now + dayMs, id, Date.now())
      return id
    },
  }
}

export type FilesService = ReturnType<typeof createFilesService>
