import { Download } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { useInstallApp } from '@/hooks/use-install-app'

export function InstallApp() {
  const { installed, canPrompt, install } = useInstallApp()
  const [showHelp, setShowHelp] = useState(false)
  const [pending, setPending] = useState(false)

  async function handleInstall() {
    if (!canPrompt) {
      setShowHelp(true)
      return
    }
    setPending(true)
    try {
      await install()
    } catch {
      setShowHelp(true)
    } finally {
      setPending(false)
    }
  }

  return (
    <section className="mt-6 rounded-lg border p-4" aria-labelledby="install-app-title">
      <h2 id="install-app-title" className="font-semibold">Keep Threadmark handy</h2>
      <p className="mt-1 text-sm text-muted-foreground">Install on this device for quick access from your home screen.</p>
      {installed ? <p role="status" className="mt-3 text-sm text-muted-foreground">App installed on this device.</p> : (
        <>
          <Button className="mt-3 min-h-11" disabled={pending} onClick={() => void handleInstall()}>
            <Download aria-hidden />{pending ? 'Opening installer…' : 'Install app'}
          </Button>
          {showHelp && <p role="status" className="mt-3 text-sm text-muted-foreground">
            In Chrome, open the browser menu and choose “Install app” or “Add to Home screen”.
            On iPhone, open this page in Safari, tap Share, then “Add to Home Screen”.
            If neither option appears, this browser may not support installation or the app may already be installed.
          </p>}
        </>
      )}
    </section>
  )
}
