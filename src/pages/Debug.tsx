import { useEffect, useState } from 'react'
import { useApp } from '../lib/store'
import { AUDIO_CACHE, isCached } from '../lib/offline'

export default function Debug() {
  const { poems } = useApp()
  const [log, setLog] = useState<string[]>([])
  const [keys, setKeys] = useState<string[]>([])
  const add = (s: string) => setLog(l => [...l, s])

  const listKeys = async () => {
    const c = await caches.open(AUDIO_CACHE)
    const ks = await c.keys()
    setKeys(ks.map(k => k.url))
  }
  useEffect(() => { listKeys() }, [])

  const test = async (url: string) => {
    add('testing ' + url)
    const t0 = performance.now()
    try {
      const res = await fetch(url, { mode: 'cors', credentials: 'omit' })
      add(`cors ok status=${res.status} type=${res.type}`)
      const c = await caches.open(AUDIO_CACHE)
      await c.put(url, res.clone())
      add('stored via cors in ' + Math.round(performance.now() - t0) + 'ms')
    } catch (e: any) {
      add('cors failed: ' + e.message)
      try {
        const res2 = await fetch(url, { mode: 'no-cors', credentials: 'omit' })
        add(`no-cors type=${res2.type} ok=${res2.ok}`)
        const c = await caches.open(AUDIO_CACHE)
        await c.put(url, res2)
        add('stored opaque in ' + Math.round(performance.now() - t0) + 'ms')
      } catch (e2: any) { add('no-cors failed: ' + e2.message) }
    }
    add('isCached=' + (await isCached(url)))
    listKeys()
  }

  const sw = 'serviceWorker' in navigator ? (navigator.serviceWorker.controller ? 'active' : 'not controlling') : 'unsupported'

  return (
    <div style={{ paddingTop: 20, fontFamily: 'monospace', direction: 'ltr', fontSize: 12 }}>
      <h3>debug</h3>
      <p>sw: {sw} | online: {String(navigator.onLine)} | cached keys: {keys.length}</p>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', margin: '10px 0' }}>
        <button className="btn" onClick={() => test(poems.find(p => p.a)!.a)}>cache shawared audio</button>
        <button className="btn" onClick={() => test('/icons/icon-192.png')}>cache same-origin</button>
        <button className="btn" onClick={listKeys}>refresh keys</button>
      </div>
      <pre style={{ whiteSpace: 'pre-wrap', color: '#9ad' }}>{log.join('\n')}</pre>
      <pre style={{ whiteSpace: 'pre-wrap', color: '#7a7' }}>{keys.slice(0, 20).join('\n')}</pre>
    </div>
  )
}
