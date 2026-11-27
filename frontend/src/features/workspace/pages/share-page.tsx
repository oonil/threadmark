import { brand } from '@/app/brand'
import { Copy, Link2 } from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import { useState } from 'react'
import { Link, useOutletContext } from 'react-router'
import { workspacePath } from '@/app/paths'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import type { WorkspaceContext } from '../components/workspace-frame'
import { InstallApp } from '../components/install-app'

export function SharePage() {
  const { workspaceKey } = useOutletContext<WorkspaceContext>()
  const workspace = workspacePath(workspaceKey)
  const isLocalhost = ['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname)
  const networkOrigin = import.meta.env.DEV && isLocalhost
    ? document.querySelector<HTMLMetaElement>('meta[name="threadmark-network-origin"]')?.content
    : undefined
  const link = new URL(workspace, networkOrigin || window.location.origin).href
  const [status, setStatus] = useState('')

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(link)
      setStatus('Workspace link copied.')
    } catch {
      setStatus('Select the address and copy it manually.')
    }
  }

  return (
    <main className="flex min-w-0 flex-1 justify-center overflow-auto p-5 py-12">
      <title>{`Share workspace · ${brand}`}</title>
      <div className="w-full max-w-lg">
        <Link to={workspace} className="text-sm font-medium text-link hover:underline">Back to workspace</Link>
        <h1 className="mt-5 flex items-center gap-2 text-lg font-semibold"><Link2 aria-hidden className="size-5" />Open on another device</h1>
        <p className="mt-2 text-muted-foreground">Anyone with this link can open your workspace.</p>
        <label className="mt-5 block text-sm font-medium" htmlFor="shared-workspace-link">Workspace link</label>
        <div className="mt-2 flex gap-2">
          <Input id="shared-workspace-link" readOnly value={link} onFocus={(event) => event.currentTarget.select()} />
          <Button type="button" onClick={() => void copyLink()}><Copy aria-hidden />Copy link</Button>
        </div>
        <p role="status" className="mt-2 text-sm text-muted-foreground">{status}</p>
        {isLocalhost && !networkOrigin ? (
          <p className="mt-5 text-sm text-muted-foreground">
            This address only works on this computer. Open {brand} using the Network URL printed by Vite,
            then return to this page to get a QR code your phone can scan.
          </p>
        ) : (
          <figure className="mt-6 w-fit rounded-lg bg-white p-3">
            <QRCodeSVG value={link} size={192} marginSize={4} title="Scan to open this workspace" />
          </figure>
        )}
        <InstallApp />
      </div>
    </main>
  )
}
