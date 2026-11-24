export const workspacePath = (key: string) => `/w/${encodeURIComponent(key)}`
export const channelPath = (key: string, channelId: string) => `${workspacePath(key)}/c/${encodeURIComponent(channelId)}`
export const threadPath = (key: string, channelId: string, messageId: string) =>
  `${channelPath(key, channelId)}/t/${encodeURIComponent(messageId)}`

const keyPattern = /^[A-Za-z0-9_-]{24,}$/
const workspacePattern = /^\/w\/([A-Za-z0-9_-]{24,})(?:\/c\/[A-Za-z0-9_-]+(?:\/t\/[A-Za-z0-9_-]+)?|\/share)?\/?$/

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
