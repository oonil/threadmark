export function sharedDraft(search: string) {
  const params = new URLSearchParams(search)
  const parts = ['title', 'text', 'url'].map(key => params.get(key)?.trim() ?? '').filter(Boolean)
  return [...new Set(parts)].filter(part =>
    !parts.some(other => other !== part && other.includes(part)),
  ).join('\n\n')
}
