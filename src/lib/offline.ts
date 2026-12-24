import type { Poem } from './types'

export const AUDIO_CACHE = 'waaez-audio-v2'
const SHELL_CACHE = 'waaez-shell-v3'
const PIN_KEY = 'waaez.pin'
const USE_KEY = 'waaez.use'
const SZ_KEY = 'waaez.sz'

/** أقصى مساحة ياخدها الصوت على الجهاز */
export const CAP_BYTES = 400 * 1024 * 1024

export type Progress = { done: number; total: number; active: boolean; current: string }

let listeners: ((p: Progress) => void)[] = []
let prog: Progress = { done: 0, total: 0, active: false, current: '' }
let running = false
let paused = false
let prio: string[] = []

export function onProgress(fn: (p: Progress) => void) {
  listeners.push(fn)
  fn(prog)
  return () => { listeners = listeners.filter(l => l !== fn) }
}
function emit(p: Partial<Progress>) {
  prog = { ...prog, ...p }
  listeners.forEach(l => l(prog))
}

function readJson<T>(k: string, d: T): T {
  try { const v = localStorage.getItem(k); return v ? JSON.parse(v) as T : d } catch { return d }
}
function writeJson(k: string, v: any) {
  try { localStorage.setItem(k, JSON.stringify(v)) } catch {}
}

/** التسجيلات اللي اتشغّلت قبل كده بتفضل على الجهاز ومش بتتمسح لو المساحة ضاقت */
function pins(): string[] { return readJson<string[]>(PIN_KEY, []) }
export function pin(url: string) {
  if (!url) return
  const p = pins()
  if (p.includes(url)) return
  p.push(url)
  writeJson(PIN_KEY, p.slice(-400))
}

function sizes(): Record<string, number> { return readJson<Record<string, number>>(SZ_KEY, {}) }
function setSize(url: string, bytes: number) {
  const m = sizes()
  m[url] = bytes
  writeJson(SZ_KEY, m)
}
function dropSize(url: string) {
  const m = sizes()
  if (m[url] != null) { delete m[url]; writeJson(SZ_KEY, m) }
}
/** المساحة اللي الصوت واخدها على الجهاز فعلاً */
export function storedBytes(): number {
  const m = sizes()
  return Object.keys(m).reduce((a, k) => a + (m[k] || 0), 0)
}

function uses(): Record<string, number> { return readJson<Record<string, number>>(USE_KEY, {}) }
function touch(url: string) {
  if (!url) return
  const m = uses()
  m[url] = Date.now()
  writeJson(USE_KEY, m)
}

/** اللي هو باصص عليه دلوقتي بيتخزّن قبل الباقي */
export function setPriority(ids: string[]) { prio = ids.filter(Boolean).slice(0, 60) }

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

/** بيمسح أقدم n تسجيل مش محفوظ (LRU) ويرجّع عدد اللي اتمسح */
async function evictSome(n: number): Promise<number> {
  try {
    const c = await caches.open(AUDIO_CACHE)
    const keys = await c.keys()
    const keep = new Set(pins())
    const use = uses()
    const victims = keys
      .map(k => ({ url: k.url, at: use[k.url] || 0 }))
      .filter(v => !keep.has(v.url))
      .sort((a, b) => a.at - b.at)
      .slice(0, n)
    for (const v of victims) { await c.delete(v.url); dropSize(v.url) }
    return victims.length
  } catch { return 0 }
}

/** ميزانية المساحة: سقف للصوت + بنسيب فاضي للجهاز، ولو ضاق بنفضّي الأقدم غير المحفوظ */
async function ensureRoom(needBytes: number) {
  // السقف: الصوت ما يعديش CAP_BYTES
  let total = storedBytes()
  let guard = 0
  while (total + needBytes > CAP_BYTES && guard++ < 20) {
    const freed = await evictSome(10)
    if (!freed) break
    total = storedBytes()
  }
  // الفاضي: بنسيب مساحة للجهاز
  try {
    const e = await navigator.storage?.estimate?.()
    if (!e || !e.quota) return
    const free = e.quota - (e.usage || 0)
    const reserve = Math.max(200 * 1024 * 1024, e.quota * 0.15)
    if (free - needBytes < reserve) await evictSome(14)
  } catch {}
}

let persistAsked = false
function requestPersist() {
  if (persistAsked) return
  persistAsked = true
  try { navigator.storage?.persist?.() } catch {}
}

async function store(url: string, bytes = 0): Promise<boolean> {
  if (!url) return false
  const c = await caches.open(AUDIO_CACHE)
  if (await c.match(url)) { touch(url); return true }

  // بنحسب المساحة الفاضية قبل ما ننزّل حاجة جديدة
  await ensureRoom(bytes)

  const sameOrigin = new URL(url, location.href).origin === location.origin
  let res: Response | null = null
  try {
    res = sameOrigin
      ? await fetch(url, { credentials: 'omit' })
      : await fetch(url, { mode: 'no-cors', credentials: 'omit' })
  } catch { return false }
  if (!res) return false
  if (sameOrigin && !res.ok) return false

  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      await c.put(url, res.clone())
      touch(url)
      if (bytes) setSize(url, bytes)
      return true
    } catch {
      const freed = await evictSome(attempt === 0 ? 10 : 25)
      if (!freed) return false
    }
  }
  return false
}

/** تخزين تسجيل واحد على طول (بيتستدعى لما يشغّل قصيدة) */
export async function cacheOne(url: string, opts?: { pin?: boolean; bytes?: number }): Promise<boolean> {
  if (opts?.pin) pin(url)
  return store(url, opts?.bytes || 0)
}

/** القصيدة اللي اتشغّلت بتتحفظ على الجهاز وبتفضل */
export async function pinPlayed(p: Poem | undefined | null) {
  if (!p || !p.a) return
  pin(p.a)
  await store(p.a, p.b || 0)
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

/** يخزّن كل الإلقاءات في الخلفية، من غير أي زرار: الأولوية للّي هو باصص عليه، وبعدين الباقي */
export async function runQueue(poems: Poem[], opts: { wifiOnly: boolean; onDone?: (id: string) => void }) {
  if (running) return
  running = true
  paused = false
  requestPersist()

  const withAudio = poems.filter(p => p.a)
  const byId: Record<string, Poem> = {}
  withAudio.forEach(p => { byId[p.id] = p })
  const order = withAudio.map(p => p.id)
  const pending = new Set(order)
  const already = await cachedIds(poems)
  // لو فيه تسجيلات متخزّنة من قبل من غير حجم مسجّل، بنسجّل حجمها عشان حساب السقف يبقى صح
  const sz = sizes()
  withAudio.forEach(p => { if (already.has(p.id) && sz[p.a] == null && p.b) setSize(p.a, p.b) })
  let done = already.size

  emit({ total: order.length, active: true, done, current: '' })

  while (pending.size) {
    if (paused) break
    if (!navigator.onLine) break
    if (opts.wifiOnly && !onWifi()) break
    const id = prio.find(x => pending.has(x)) || order.find(x => pending.has(x))
    if (!id) break
    pending.delete(id)
    const p = byId[id]
    if (!p) continue
    emit({ current: p.t })
    const ok = await store(p.a, p.b || 0)
    if (ok) {
      opts.onDone?.(id)
      if (!already.has(id)) { done++; emit({ done }) }
    }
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
