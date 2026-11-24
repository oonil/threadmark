const storageName = 'threadmark-workspace'

export function getSavedWorkspace() {
  try {
    return localStorage.getItem(storageName)
  } catch {
    return null
  }
}

export function saveWorkspace(key: string) {
  try {
    localStorage.setItem(storageName, key)
  } catch {
    // A workspace is still available through its URL.
  }
}
