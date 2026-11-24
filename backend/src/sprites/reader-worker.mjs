import { setTimeout } from 'node:timers/promises'

let input = ''
for await (const chunk of process.stdin.setEncoding('utf8')) {
  input += chunk
  if (input.length > 16_000) throw new Error('Reader input is too large')
}

const { agent, context } = JSON.parse(input)
if (agent !== 'reader') throw new Error('Unknown agent')

const preview = (value) => value.replace(/\s+/g, ' ').trim().slice(0, 200)
await setTimeout(3_000)
process.stdout.write(JSON.stringify({
  reply: [
    'Mock Reader response',
    `Saved context: ${preview(context.root) || '(empty)'}`,
    `Earlier replies included: ${context.recent.length}`,
    `Request: ${preview(context.request)}`,
  ].join('\n\n'),
}))
