import { createBrowserRouter } from 'react-router'
import { ChannelPage } from '@/features/channels'
import { JoinPage, LandingPage, SharePage, WorkspaceHome, WorkspaceLayout } from '@/features/workspace'
import { NotFoundPage } from '@/pages/not-found-page'

export const router = createBrowserRouter([
  { path: '/', element: <LandingPage /> },
  { path: '/join', element: <JoinPage /> },
  {
    path: '/w/:key',
    element: <WorkspaceLayout />,
    children: [
      { index: true, element: <WorkspaceHome /> },
      { path: 'c/:channelId', element: <ChannelPage /> },
      { path: 'c/:channelId/t/:messageId', element: <ChannelPage /> },
      { path: 'share', element: <SharePage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
  { path: '*', element: <NotFoundPage /> },
])
