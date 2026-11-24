export async function getHealth(): Promise<{ ok: true }> {
  const response = await fetch('/api/health')
  if (!response.ok) throw new Error('Health check failed')
  return response.json()
}
