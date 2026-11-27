import { useSyncExternalStore } from 'react'

type InstallPrompt = Event & {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

const listeners = new Set<() => void>()
let state: { prompt: InstallPrompt | null; installed: boolean } = {
  prompt: null,
  installed: window.matchMedia('(display-mode: standalone)').matches ||
    Boolean((navigator as Navigator & { standalone?: boolean }).standalone),
}

function update(next: typeof state) {
  state = next
  listeners.forEach(listener => listener())
}

// Capture before routing so visiting the QR page later still has the install prompt.
window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault()
  update({ ...state, prompt: event as InstallPrompt })
})
window.addEventListener('appinstalled', () => update({ prompt: null, installed: true }))

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}

export function useInstallApp() {
  const current = useSyncExternalStore(subscribe, () => state)

  async function install() {
    const prompt = state.prompt
    if (!prompt) return false
    // A browser install event can only be used once.
    update({ ...state, prompt: null })
    await prompt.prompt()
    await prompt.userChoice
    return true
  }

  return { installed: current.installed, canPrompt: current.prompt !== null, install }
}
