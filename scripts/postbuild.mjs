import { readdirSync, statSync, writeFileSync } from 'node:fs'
import { join, extname } from 'node:path'

const dist = 'dist'
const out = []
function walk(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    const s = statSync(p)
    if (s.isDirectory()) { if (name !== 'audio') walk(p); continue }
    const ext = extname(name)
    if (['.js', '.css', '.woff2', '.svg', '.png', '.webmanifest', '.html'].includes(ext)) {
      out.push('/' + p.slice(dist.length + 1).replace(/\\/g, '/'))
    }
  }
}
walk(dist)
writeFileSync(join(dist, 'sw-manifest.json'), JSON.stringify(out.filter(u => !u.startsWith('/sw-manifest'))))
console.log('sw-manifest:', out.length, 'files')
