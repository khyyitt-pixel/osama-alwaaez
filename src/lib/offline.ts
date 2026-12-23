import type { Poem } from './types'

export const AUDIO_CACHE = 'waaez-audio-v2'
const SHELL_CACHE = 'waaez-shell-v2'

export type Progress = { done: number; total: number; active: boolean; current: string }

let listeners: ((p: Progress) => void)[] = []
let prog: Progress = { done: 0, total: 0, active: false, current: '' }
let running = false
let paused = false

export function onProgress(fn: (p: Progress) => void) {
  listeners.push(fn)
  fn(prog)
  return () => { listeners = listeners.filter(l => l !== fn) }
}
function emit(p: Partial<Progress>) {
  prog = { ...prog, ...p }
  listeners.forEach(l => l(prog))
}

export async function isCached(url: string): Promise<boolean> {
  if (!url) return false
  try {
    const c = await caches.open(AUDIO_CACHE)
    return !!(await c.match(url))
  } catch { return false }
}

export async function cachedIds(poems: Poem[]): Promise<Set<string>> {
  const set = new Set<string>()
  try {
    const c = await caches.open(AUDIO_CACHE)
    for (const p of poems) {
      if (!p.a) continue
      if (await c.match(p.a)) set.add(p.id)
    }
  } catch {}
  return set
}

export async function cachedCount(poems: Poem[]): Promise<number> {
  let n = 0
  try {
    const c = await caches.open(AUDIO_CACHE)
    for (const p of poems) {
      if (!p.a) continue
      if (await c.match(p.a)) n++
    }
  } catch {}
  return n
}

async function store(url: string): Promise<boolean> {
  const c = await caches.open(AUDIO_CACHE)
  if (await c.match(url)) return true
  const sameOrigin = new URL(url, location.href).origin === location.origin
  if (sameOrigin) {
    try {
      const res = await fetch(url, { credentials: 'omit' })
      if (!res.ok) return false
      await c.put(url, res.clone())
      return true
    } catch {
      return false
    }
  }
  // مصادر خارجية بدون CORS: بنخزّن الرد كـopaque، وده بيشتغل للتشغيل بدون نت
  try {
    const res = await fetch(url, { mode: 'no-cors', credentials: 'omit' })
    await c.put(url, res)
    return true
  } catch {
    return false
  }
}

function onWifi(): boolean {
  const c: any = (navigator as any).connection
  if (!c || !c.type) return true
  return c.type === 'wifi' || c.type === 'ethernet' || c.type === 'unknown'
}

export async function estimate(): Promise<number> {
  try {
    const e = await navigator.storage?.estimate?.()
    return e?.usage || 0
  } catch { return 0 }
}

/** Cache every recitation, ordered: his list first, then the rest. */
export async function runQueue(poems: Poem[], opts: { wifiOnly: boolean; onDone?: (id: string) => void }) {
  if (running) return
  running = true
  const queue = poems.filter(p => p.a)
  emit({ total: queue.length, active: true, done: prog.done })
  let i = 0
  while (i < queue.length) {
    if (paused) { emit({ active: false }); running = false; return }
    if (!navigator.onLine) { emit({ active: false }); running = false; return }
    if (opts.wifiOnly && !onWifi()) { emit({ active: false }); running = false; return }
    const p = queue[i]
    emit({ current: p.t })
    const ok = await store(p.a)
    if (ok) opts.onDone?.(p.id)
    i++
    emit({ done: i })
    await new Promise(r => setTimeout(r, 120))
  }
  emit({ active: false, current: '' })
  running = false
}

export function pauseQueue() { paused = true; emit({ active: false }) }
export function resumeQueue() { paused = false }

export async function clearAudio() {
  try { await caches.delete(AUDIO_CACHE) } catch {}
  emit({ done: 0 })
}

export async function clearShell() {
  try { await caches.delete(SHELL_CACHE) } catch {}
}
