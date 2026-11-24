import { Link } from 'react-router'
import { brand } from '@/app/brand'
import { JoinForm } from '../components/join-form'
import { WorkspaceEntry } from '../components/workspace-entry'

export function JoinPage() {
  return (
    <WorkspaceEntry title="Join a workspace">
      <div className="mt-6"><JoinForm /></div>
      <Link to="/" className="mt-5 inline-block text-sm underline underline-offset-4">Back to {brand}</Link>
    </WorkspaceEntry>
  )
}
