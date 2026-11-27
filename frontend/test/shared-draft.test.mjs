import assert from 'node:assert/strict'
import test from 'node:test'
import { sharedDraft } from '../src/features/workspace/lib/shared-draft.ts'

test('combines a shared title, text, and URL', () => {
  const search = new URLSearchParams({ title: 'Article', text: 'Read later', url: 'https://example.com' })
  assert.equal(sharedDraft(search.toString()), 'Article\n\nRead later\n\nhttps://example.com')
})

test('does not repeat a URL already present in shared text', () => {
  const search = new URLSearchParams({ text: 'Read https://example.com', url: 'https://example.com' })
  assert.equal(sharedDraft(search.toString()), 'Read https://example.com')
})

test('handles text-only shares, whitespace, and empty shares', () => {
  assert.equal(sharedDraft('?text=hello+world'), 'hello world')
  assert.equal(sharedDraft('?title=hello&text=hello'), 'hello')
  assert.equal(sharedDraft('?text=+++'), '')
  assert.equal(sharedDraft(''), '')
})

test('preserves oversized input for the preview to reject without truncating', () => {
  const text = 'a'.repeat(8001)
  assert.equal(sharedDraft(new URLSearchParams({ text }).toString()).length, 8001)
})
