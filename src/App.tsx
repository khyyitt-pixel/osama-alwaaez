import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import raw from './data/poems.json'
import type { Poem } from './lib/types'
import { AppCtx, Playlist, Settings, useApp } from './lib/store'
import { PlayerProvider, usePlayer } from './lib/player'
import { cloudEnabled, ensureSession, pullFavorites, pushFavorite, pullState, pushState, signInWithEmail, signOut } from './lib/cloud'
import { cachedCount, cachedIds, clearAudio, estimate, onProgress, pauseQueue, pinPlayed, resumeQueue, runQueue } from './lib/offline'
import Home from './pages/Home'
import PoemPage from './pages/PoemPage'
import Library from './pages/Library'
import SettingsPage from './pages/Settings'
import Debug from './pages/Debug'
import PlayerBar from './components/PlayerBar'
import PlayerSheet from './components/PlayerSheet'
import { Ic } from './components/Icons'

const POEMS = (raw as Poem[]).filter(p => p.rel !== 0).sort((a, b) =>
  (b.u - a.u) || ((b.a ? 1 : 0) - (a.a ? 1 : 0)) || a.p.localeCompare(b.p, 'ar') || a.t.localeCompare(b.t, 'ar'))

const ls = {
  get<T>(k: string, d: T): T { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) as T : d } catch { return d } },
  set(k: string, v: any) { try { localStorage.setItem(k, JSON.stringify(v)) } catch {} },
}

type Route = { name: 'home' | 'poem' | 'library' | 'settings' | 'debug'; id?: string }
function parseHash(): Route {
  const h = location.hash.replace(/^#\/?/, '')
  const [seg, id] = h.split('/')
  if (seg === 'p' && id) return { name: 'poem', id }
  if (seg === 'library') return { name: 'library' }
  if (seg === 'settings') return { name: 'settings' }
  if (seg === 'debug') return { name: 'debug' }
  return { name: 'home' }
}

export default function App() {
  const [route, setRoute] = useState<Route>(parseHash())
  const [fav, setFav] = useState<string[]>(() => ls.get('waaez.fav', []))
  const [playlists, setPlaylists] = useState<Playlist[]>(() => ls.get('waaez.pl', []))
  const [settings, setSettingsState] = useState<Settings>(() => ls.get('waaez.set', { wifiOnly: true, autoCache: true, rate: 1 }))
  const [recent, setRecent] = useState<{ id: string; at: number }[]>(() => ls.get('waaez.recent', []))
  const [cached, setCached] = useState<Set<string>>(new Set())
  const [texts, setTexts] = useState<Record<string, any> | null>(null)
  const [user, setUser] = useState<{ id: string; email?: string } | null>(null)
  const [syncing, setSyncing] = useState(false)
  const [cache, setCache] = useState({ done: 0, total: POEMS.filter(p => p.a).length, active: false, bytes: 0, current: '' })
  const [toastMsg, setToastMsg] = useState('')
  const [online, setOnline] = useState(navigator.onLine)
  const started = useRef(false)
  const toastTimer = useRef<any>(null)

  useEffect(() => {
    const on = () => setRoute(parseHash())
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])

  const go = (r: string) => { location.hash = r }

  const toast = useCallback((m: string) => {
    setToastMsg(m)
    clearTimeout(toastTimer.current)
    toastTimer.current = setTimeout(() => setToastMsg(''), 2600)
  }, [])

  const refreshCache = useCallback(async () => {
    const n = await cachedCount(POEMS)
    const ids = await cachedIds(POEMS)
    let b = POEMS.reduce((a, p) => a + (ids.has(p.id) ? (p.b || 0) : 0), 0)
    if (!b) b = await estimate()
    setCache(c => ({ ...c, done: n, bytes: b }))
    setCached(ids)
    return n
  }, [])

  useEffect(() => {
    import('./data/texts.json').then(m => setTexts((m as any).default)).catch(() => setTexts({}))
  }, [])

  useEffect(() => {
    if (!cloudEnabled) return
    let alive = true
    ensureSession().then(async u => {
      if (!alive || !u) return
      setUser(u)
      setSyncing(true)
      const [remote, st] = await Promise.all([pullFavorites(u.id), pullState(u.id)])
      setFav(local => {
        const merged = Array.from(new Set([...local, ...(st?.fav || []), ...remote]))
        ls.set('waaez.fav', merged)
        return merged
      })
      setPlaylists(local => {
        const remotePls = (st?.playlists || []) as any[]
        const byId = new Map<string, any>()
        for (const p of remotePls) byId.set(p.id, p)
        for (const p of local) {
          const r = byId.get(p.id)
          byId.set(p.id, r ? { ...r, ids: Array.from(new Set([...(r.ids || []), ...p.ids])) } : p)
        }
        const merged = Array.from(byId.values())
        ls.set('waaez.pl', merged)
        return merged
      })
      setSyncing(false)
    })
    return () => { alive = false }
  }, [])

  const signIn = async (email: string) => signInWithEmail(email)
  const signOutUser = async () => { await signOut(); setUser(null) }

  const BY = useMemo(() => {
    const m: Record<string, Poem> = {}
    for (const p of POEMS) {
      const t = texts?.[p.id]
      m[p.id] = t ? { ...p, v: t.v || [], tl: t.tl || [], intro: t.intro || '' } : { ...p, v: [], tl: [], intro: '' }
    }
    return m
  }, [texts])

  useEffect(() => {
    onProgress(p => {
      setCache(c => ({ ...c, ...p }))
      if (p.active) {
        const q = POEMS.filter(x => x.a)
        const b = q.slice(0, p.done).reduce((a, x) => a + (x.b || 0), 0)
        if (b) setCache(c => ({ ...c, bytes: b }))
      }
      if (!p.active) refreshCache()
    })
    refreshCache().then(n => {
      setCache(c => ({ ...c, done: n }))
      if (settings.autoCache && !started.current) {
        started.current = true
        setTimeout(() => runQueue(POEMS, { wifiOnly: settings.wifiOnly, onDone: id => setCached(s => new Set(s).add(id)) }), 2500)
      }
    })
  }, [])

  useEffect(() => {
    const kick = () => {
      if (!navigator.onLine || !settings.autoCache) return
      if (cache.done >= POEMS.filter(p => p.a).length) return
      resumeQueue()
      runQueue(POEMS, { wifiOnly: settings.wifiOnly, onDone: id => setCached(s => new Set(s).add(id)) })
    }
    const vis = () => { if (document.visibilityState === 'visible') kick() }
    document.addEventListener('visibilitychange', vis)
    const on = () => { setOnline(navigator.onLine); kick() }
    const off = () => setOnline(false)
    window.addEventListener('online', on)
    window.addEventListener('offline', off)
    return () => {
      window.removeEventListener('online', on)
      window.removeEventListener('offline', off)
      document.removeEventListener('visibilitychange', vis)
    }
  }, [settings, cache.done])

  const toggleFav = (id: string) => {
    setFav(f => {
      const on = !f.includes(id)
      const n = on ? [...f, id] : f.filter(x => x !== id)
      ls.set('waaez.fav', n)
      if (user) pushFavorite(user.id, id, on)
      return n
    })
  }

  const setSettings = (s: Partial<Settings>) => {
    setSettingsState(prev => { const n = { ...prev, ...s }; ls.set('waaez.set', n); return n })
  }

  const addPlaylist = (name: string) => {
    const id = 'pl' + Date.now()
    setPlaylists(p => { const n = [...p, { id, name, ids: [], at: Date.now() }]; ls.set('waaez.pl', n); return n })
    return id
  }
  const addToPlaylist = (pid: string, id: string) => {
    setPlaylists(p => { const n = p.map(x => x.id === pid ? { ...x, ids: x.ids.includes(id) ? x.ids : [...x.ids, id] } : x); ls.set('waaez.pl', n); return n })
  }
  const removeFromPlaylist = (pid: string, id: string) => {
    setPlaylists(p => { const n = p.map(x => x.id === pid ? { ...x, ids: x.ids.filter(i => i !== id) } : x); ls.set('waaez.pl', n); return n })
  }
  const deletePlaylist = (pid: string) => {
    setPlaylists(p => { const n = p.filter(x => x.id !== pid); ls.set('waaez.pl', n); return n })
  }

  useEffect(() => {
    if (!user || !cloudEnabled) return
    const t = setTimeout(() => { pushState(user.id, { fav, playlists }) }, 900)
    return () => clearTimeout(t)
  }, [fav, playlists, user])

  const startCache = () => { resumeQueue(); runQueue(POEMS, { wifiOnly: settings.wifiOnly, onDone: id => setCached(s => new Set(s).add(id)) }) }
  const pauseCache = () => pauseQueue()
  const clearCache = async () => { await clearAudio(); setCached(new Set()); setCache(c => ({ ...c, done: 0, bytes: 0 })); toast('اتمسح كل اللي متحمّل') }

  const value = {
    poems: POEMS, byId: BY, fav, playlists, settings, recent, cache, cached, toast, textsReady: !!texts, online,
    user, cloudOn: cloudEnabled, signIn, signOutUser, syncing,
    toggleFav, isFav: (id: string) => fav.includes(id), addPlaylist, addToPlaylist, removeFromPlaylist, deletePlaylist,
    setSettings, refreshCache, clearCache, startCache, pauseCache,
  }

  return (
    <AppCtx.Provider value={value}>
      <PlayerProvider poems={POEMS} byId={BY} onPlay={id => {
        setRecent(r => { const n = [{ id, at: Date.now() }, ...r.filter(x => x.id !== id)].slice(0, 30); ls.set('waaez.recent', n); return n })
        // اللي اتشغّل بيتحفظ على الجهاز ويفضل، حتى لو المساحة ضاقت بعدين
        pinPlayed(BY[id]).then(() => setCached(s => new Set(s).add(id))).catch(() => {})
      }}>
        <Shell route={route} go={go} online={online} />
        {toastMsg && <div className="toast">{toastMsg}</div>}
      </PlayerProvider>
    </AppCtx.Provider>
  )
}

function Shell({ route, go, online }: { route: Route; go: (r: string) => void; online: boolean }) {
  const app = useApp()
  const player = usePlayer()
  useEffect(() => { player.setOpen(false) }, [route.name, route.id])
  return (
    <>
      <div className={'app' + (route.name === 'home' ? '' : ' wide')}>
        {route.name === 'home' && <Home go={go} />}
        {route.name === 'poem' && <PoemPage id={route.id!} go={go} />}
        {route.name === 'library' && <Library go={go} />}
        {route.name === 'settings' && <SettingsPage />}
        {route.name === 'debug' && <Debug />}
      </div>
      {player.id && <PlayerBar />}
      {player.open && player.id && <PlayerSheet />}
      <nav className="nav">
        <a href="#/" className={route.name === 'home' ? 'on' : ''}><Ic.home /><span>القصائد</span></a>
        <a href="#/library" className={route.name === 'library' ? 'on' : ''}><Ic.library /><span>مكتبتي</span></a>
        <a href="#/settings" className={route.name === 'settings' ? 'on' : ''}><Ic.settings /><span>الإعدادات</span></a>
      </nav>
      {!online && <div className="toast" style={{ bottom: 'calc(var(--nav) + 130px)' }}>مفيش نت — كل حاجة متحمّلة شغالة عادي</div>}
    </>
  )
}
