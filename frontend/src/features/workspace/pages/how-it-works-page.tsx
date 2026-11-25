import { useOutletContext } from 'react-router'
import { brand } from '@/app/brand'
import { agentLibraryPath } from '@/app/paths'
import { HowItWorksContent } from '../components/how-it-works-content'
import { PublicHeader } from '../components/public-header'
import type { WorkspaceContext } from '../components/workspace-frame'

export function PublicHowItWorksPage() {
  return (
    <>
      <title>{`How it works · ${brand}`}</title>
      <PublicHeader />
      <main className="px-5 py-8 sm:py-12">
        <HowItWorksContent action={{ to: '/', label: 'Get started' }} />
      </main>
    </>
  )
}

export function WorkspaceHowItWorksPage() {
  const { workspaceKey } = useOutletContext<WorkspaceContext>()

  return (
    <main className="min-h-0 min-w-0 flex-1 overflow-auto px-5 py-6 sm:py-10">
      <title>{`How it works · ${brand}`}</title>
      <HowItWorksContent action={{ to: agentLibraryPath(workspaceKey), label: 'Open Agent Library' }} />
    </main>
  )
}
