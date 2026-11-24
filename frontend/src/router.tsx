import { createBrowserRouter } from 'react-router'
import { ChannelPage } from './pages/channel'
import { Landing } from './pages/landing'
import { Placeholder } from './pages/placeholder'
import { WorkspaceHome, WorkspaceLayout } from './pages/workspace-layout'

export const router = createBrowserRouter([
  { path: '/', element: <Landing /> },
  { path: '/join', element: <Landing joinOnly /> },
  {
    path: '/w/:key',
    element: <WorkspaceLayout />,
    children: [
      { index: true, element: <WorkspaceHome /> },
      { path: 'c/:channelId', element: <ChannelPage /> },
      { path: 'c/:channelId/t/:messageId', element: <ChannelPage /> },
      { path: 'share', element: <Placeholder title="Share workspace" /> },
      { path: '*', element: <Placeholder title="Page not found" /> },
    ],
  },
  { path: '*', element: <Placeholder title="Page not found" /> },
])
