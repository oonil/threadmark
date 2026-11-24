import { PageShell } from '@/components/layout/page-shell'

export function NotFoundPage({ title = 'Page not found' }: { title?: string }) {
  return <PageShell title={title} />
}
