import { workspacePath } from '@/app/paths'

const keyPattern = /^[A-Za-z0-9_-]{24,}$/
const workspacePattern = /^\/w\/([A-Za-z0-9_-]{24,})(?:\/c\/[A-Za-z0-9_-]+(?:\/t\/[A-Za-z0-9_-]+)?|\/agents\/[A-Za-z0-9_-]+|\/(?:share|notifications|agents-library))?\/?$/

export function parseWorkspace(value: string) {
  const input = value.trim()
  if (keyPattern.test(input)) return { key: input, path: workspacePath(input) }
  try {
    const url = new URL(input)
    const match = url.pathname.match(workspacePattern)
    if ((url.protocol === 'https:' || url.protocol === 'http:') && match) {
      return { key: match[1], path: url.pathname.replace(/\/$/, '') }
    }
  } catch {
    return null
  }
  return null
}
