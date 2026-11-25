export const howItWorksPath = '/how-it-works'
export const workspacePath = (key: string) => `/w/${encodeURIComponent(key)}`
export const workspaceGuidePath = (key: string) => `${workspacePath(key)}${howItWorksPath}`
export const notificationsPath = (key: string) => `${workspacePath(key)}/notifications`
export const agentLibraryPath = (key: string) => `${workspacePath(key)}/agents-library`
export const agentPath = (key: string, name: string) => `${workspacePath(key)}/agents/${encodeURIComponent(name)}`
export const channelPath = (key: string, channelId: string) => `${workspacePath(key)}/c/${encodeURIComponent(channelId)}`
export const threadPath = (key: string, channelId: string, messageId: string) =>
  `${channelPath(key, channelId)}/t/${encodeURIComponent(messageId)}`
