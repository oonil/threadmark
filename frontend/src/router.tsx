import { createBrowserRouter } from 'react-router'
import { Landing } from './pages/landing'
import { Placeholder } from './pages/placeholder'

export const router = createBrowserRouter([
  { path: '/', element: <Landing /> },
  { path: '/join', element: <Placeholder title="Join workspace" /> },
  { path: '/w/:key', element: <Placeholder title="Workspace" /> },
  { path: '/w/:key/c/:channelId', element: <Placeholder title="Channel" /> },
  { path: '/w/:key/c/:channelId/t/:messageId', element: <Placeholder title="Thread" /> },
  { path: '/w/:key/share', element: <Placeholder title="Share workspace" /> },
  { path: '*', element: <Placeholder title="Page not found" /> },
])
