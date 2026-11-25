import { createBrowserRouter } from 'react-router'
import { AgentLibraryPage, AgentPage } from '@/features/agents'
import { ChannelPage } from '@/features/channels'
import { NotificationsPage } from '@/features/notifications'
import {
  JoinPage, LandingPage, PublicHowItWorksPage, SharePage, WorkspaceHome, WorkspaceHowItWorksPage, WorkspaceLayout,
} from '@/features/workspace'
import { NotFoundPage } from '@/pages/not-found-page'
import { howItWorksPath } from './paths'

export const router = createBrowserRouter([
  ...(import.meta.env.DEV ? [{
    path: '/dev/preview',
    hydrateFallbackElement: <p role="status" className="p-6">Loading preview…</p>,
    lazy: async () => ({ Component: (await import('@/dev/preview-page')).PreviewPage }),
  }] : []),
  { path: '/', element: <LandingPage /> },
  { path: howItWorksPath, element: <PublicHowItWorksPage /> },
  { path: '/join', element: <JoinPage /> },
  {
    path: '/w/:key',
    element: <WorkspaceLayout />,
    children: [
      { index: true, element: <WorkspaceHome /> },
      { path: 'c/:channelId', element: <ChannelPage /> },
      { path: 'c/:channelId/t/:messageId', element: <ChannelPage /> },
      { path: howItWorksPath.slice(1), element: <WorkspaceHowItWorksPage /> },
      { path: 'share', element: <SharePage /> },
      { path: 'notifications', element: <NotificationsPage /> },
      { path: 'agents-library', element: <AgentLibraryPage /> },
      { path: 'agents/:agentName', element: <AgentPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
  { path: '*', element: <NotFoundPage /> },
])
