import { z } from 'zod'
import type { AgentSettings } from '../../shared/types.js'

export const agentSettingsSchema = z.object({
  answerMode: z.enum(['strict', 'open']).default('open'),
  maxOutputTokens: z.number().int().min(64).max(2048).default(512),
  maxReplyWords: z.number().int().min(10).max(500).nullable().default(null),
  temperature: z.number().min(0).max(2).nullable().default(null),
}).strict()

export function readAgentSettings(json: string | null): AgentSettings {
  return agentSettingsSchema.parse(json ? JSON.parse(json) : {})
}

const words = new Intl.Segmenter(undefined, { granularity: 'word' })

export function limitReplyWords(body: string, max: number | null) {
  if (max === null) return body
  let count = 0
  for (const word of words.segment(body)) {
    if (word.isWordLike && ++count > max) return body.slice(0, word.index).trimEnd() + '…'
  }
  return body
}
