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

export function forgetSavedWorkspace(key: string) {
  try {
    if (localStorage.getItem(storageName) === key) localStorage.removeItem(storageName)
  } catch {
    // The redirect still works when storage is unavailable.
  }
}

export function clearSavedWorkspace() {
  try {
    localStorage.removeItem(storageName)
  } catch {
    // Workspace shortcuts are optional.
  }
}
