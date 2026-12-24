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
  if (pending) { pending = false; fire() }
}

let pending = false
let firing = false

/** ينفّذ نافذة التثبيت الحقيقية. بيرجّع: prompted / no-event / busy */
export async function fire(): Promise<'prompted' | 'no-event' | 'busy'> {
  if (state.installed) return 'no-event'
  const e = state.evt
  if (!e) return 'no-event'
  if (firing) return 'busy'
  firing = true
  try {
    e.prompt()
    let choice: any = null
    try { choice = await e.userChoice } catch {}
    emit({ evt: null })
    if (choice && choice.outcome === 'accepted') markInstalled()
    return 'prompted'
  } catch {
    emit({ evt: null })
    return 'no-event'
  } finally {
    firing = false
  }
}

/** لو المستخدم دوس قبل ما المتصفح يجهّز العرض، بننفّذه أول ما يوصل */
export function holdTap() { pending = true }
export function cancelHold() { pending = false }

export function clearPrompt() { emit({ evt: null }) }

/** متصفحات جوه التطبيقات (ماسنجر، إنستجرام…) ما بتبعتش beforeinstallprompt وما بتثبّتش PWAs خالص */
const WEBVIEWS: [RegExp, string][] = [
  [/Messenger/i, 'ماسنجر'],
  [/FBAN\/|FBAV\/|FB_IAB/i, 'فيسبوك'],
  [/Instagram/i, 'إنستجرام'],
  [/TikTok|musical_ly|BytedanceWebview|ByteLocale/i, 'تيك توك'],
  [/LinkedInApp/i, 'لينكد إن'],
  [/WhatsApp/i, 'واتساب'],
  [/Twitter/i, 'إكس'],
  [/Snapchat/i, 'سناب شات'],
  [/Telegram/i, 'تليجرام'],
]

function ua(): string { try { return navigator.userAgent || '' } catch { return '' } }

/** اسم التطبيق اللي فاتح جواه المتصفح، أو '' لو مش معروف */
export function webviewName(): string {
  const s = ua()
  for (const [re, name] of WEBVIEWS) if (re.test(s)) return name
  return ''
}

/** هل إحنا جوه متصفح تطبيق (ويب فيو) مش متصفح حقيقي؟ */
export function inWebview(): boolean {
  const s = ua()
  if (WEBVIEWS.some(([re]) => re.test(s))) return true
  return /\bwv\b/.test(s) && /Android/i.test(s)
}

export function appUrl(): string {
  try { return location.origin + '/' } catch { return '' }
}

/** نسخ لينك التطبيق للحافظة. بيرجّع false لو المتصفح رفض، وبعدها بنوري اللينك نفسه. */
export async function copyAppUrl(): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(appUrl())
    return true
  } catch { return false }
}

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
