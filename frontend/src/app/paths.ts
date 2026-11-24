export const workspacePath = (key: string) => `/w/${encodeURIComponent(key)}`
export const notificationsPath = (key: string) => `${workspacePath(key)}/notifications`
export const channelPath = (key: string, channelId: string) => `${workspacePath(key)}/c/${encodeURIComponent(channelId)}`
export const threadPath = (key: string, channelId: string, messageId: string) =>
  `${channelPath(key, channelId)}/t/${encodeURIComponent(messageId)}`
