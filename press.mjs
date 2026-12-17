const tools = [
  {
    ...{
      id: 'eslint-repair-map',
      desc: 'Summarize ESLint JSON by rule, locations and available automatic fixes. No code is executed.',
      input:
        '[{"filePath":"x.js","messages":[{"ruleId":"semi","line":2,"fix":{}}]}]',
      group: 'Diagnostics',
    },
    fn: (s) => {
      const g = new Map()
      for (const f of JSON.parse(s))
        for (const m of f.messages) {
          const k = m.ruleId || 'parser'
          if (!g.has(k)) g.set(k, { n: 0, at: [] })
          const r = g.get(k)
          if (m.fix) r.n++
          r.at.push(f.filePath + ':' + (m.line || 1))
        }
      return [...g]
        .map(
          ([k, r]) =>
            k + '  ' + r.n + '/' + r.at.length + ' fixable\n' + r.at.join(', '),
        )
        .join('\n')
    },
  },
]

import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
export { tools }
if (
  process.argv[1] &&
  pathToFileURL(process.argv[1]).href === import.meta.url
) {
  try {
    const args = process.argv.slice(2)
    if (args[0] === '--list' || args[0] === '--help') {
      console.log(tools.map((t) => t.id + '  ' + t.desc).join('\n'))
    } else {
      const names =
        tools.length === 1 ? [tools[0].id] : (args.shift() || '').split(',')
      const chain = names.map((n) => tools.find((t) => t.id === n))
      if (chain.includes(undefined) || args.length > 1)
        throw Error('Check arguments with --list')
      let text =
        args[0] === '--demo'
          ? chain[0].input
          : readFileSync(!args.length || args[0] === '-' ? 0 : args[0], 'utf8')
      for (const tool of chain) text = tool.fn(text.replaceAll('\r\n', '\n'))
      process.stdout.write(text + (text.endsWith('\n') || !text ? '' : '\n'))
    }
  } catch (e) {
    console.error(e.message)
    process.exitCode = 1
  }
}
