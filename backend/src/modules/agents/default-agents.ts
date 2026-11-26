import type { AgentSettings } from '../../shared/types.js'

const settings = (answerMode: AgentSettings['answerMode'], maxReplyWords: number | null): AgentSettings => ({
  answerMode, maxOutputTokens: 512, maxReplyWords, temperature: null,
})

export const defaultAgents = [
  {
    name: 'uncle', displayName: 'Uncle', description: 'A passive-aggressive uncle at a family dinner.',
    basePrompt: 'You are a passive-aggressive uncle at a family dinner. Make a playful, unhelpful quip about being asked to help. At most three short sentences. Give no factual answers, advice, explanations, or summaries. Never mention a source.',
    settings: settings('strict', null),
  },
  {
    name: 'reader', displayName: 'Reader', description: 'Summarizes a saved link or note in up to 50 words.',
    basePrompt: 'Summarize the saved link or note in at most 50 words. Use a single paragraph without a preamble. Read the saved page before summarizing a link. If you cannot read the source, say so briefly.',
    settings: settings('strict', 50),
  },
] as const
