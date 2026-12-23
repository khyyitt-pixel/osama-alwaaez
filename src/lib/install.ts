// حالة تثبيت التطبيق في مكان واحد: البيت والإعدادات بيسمعوا لنفس الحدث
export type InstallState = { installed: boolean; evt: any }

const KEY = 'waaez.installed'
let state: InstallState = { installed: false, evt: null }
const subs = new Set<(s: InstallState) => void>()

function readFlag(): boolean {
  try { return localStorage.getItem(KEY) === '1' } catch { return false }
}

function standalone(): boolean {
  try {
    return matchMedia('(display-mode: standalone)').matches || (navigator as any).standalone === true
  } catch { return false }
}

export function get(): InstallState { return state }

export function subscribe(fn: (s: InstallState) => void) {
  subs.add(fn)
  fn(state)
  return () => { subs.delete(fn) }
}

function emit(p: Partial<InstallState>) {
  state = { ...state, ...p }
  subs.forEach(f => f(state))
}

export function markInstalled() {
  try { localStorage.setItem(KEY, '1') } catch {}
  emit({ installed: true, evt: null })
}

export function setPrompt(e: any) {
  if (state.installed) return
  emit({ evt: e })
}

export function clearPrompt() { emit({ evt: null }) }

let started = false
export function initInstall() {
  if (started) return
  started = true

  // لو اتفتح كتطبيق متثبت (آيفون ما بيبعتش appinstalled) نعتبره متثبت ونسجّلها
  if (standalone()) markInstalled()
  else if (readFlag()) emit({ installed: true })

  window.addEventListener('appinstalled', () => markInstalled())

  try {
    const mq = matchMedia('(display-mode: standalone)')
    const on = () => { if (mq.matches) markInstalled() }
    if ((mq as any).addEventListener) mq.addEventListener('change', on)
    else if ((mq as any).addListener) (mq as any).addListener(on)
  } catch {}

  // أندرويد كروم: لو التطبيق متثبت فعلًا على الجهاز
  try {
    const fn = (navigator as any).getInstalledRelatedApps
    if (typeof fn === 'function') {
      fn.call(navigator).then((apps: any[]) => { if (apps && apps.length) markInstalled() }).catch(() => {})
    }
  } catch {}
}
