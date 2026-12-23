import { createContext, useContext, useEffect, useMemo, useRef, useState, ReactNode } from 'react'
import type { Poem } from './types'

type PlayerState = {
  id: string | null
  queue: string[]
  playing: boolean
  time: number
  dur: number
  rate: number
  open: boolean
  curVerse: number
  error: string
}

type Ctx = PlayerState & {
  play: (id: string, queue?: string[]) => void
  toggle: () => void
  next: () => void
  prev: () => void
  seek: (t: number) => void
  seekVerse: (idx: number) => void
  setRate: (r: number) => void
  setOpen: (b: boolean) => void
  stop: () => void
  el: () => HTMLAudioElement | null
}

const P = createContext<Ctx>(null as any)
export const usePlayer = () => useContext(P)

const LS_POS = 'waaez.pos'

export function PlayerProvider({ poems, byId, children, onPlay }: { poems: Poem[]; byId: Record<string, Poem>; children: ReactNode; onPlay?: (id: string) => void }) {
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const [st, setSt] = useState<PlayerState>({ id: null, queue: [], playing: false, time: 0, dur: 0, rate: 1, open: false, curVerse: -1, error: '' })

  if (!audioRef.current && typeof Audio !== 'undefined') {
    const a = new Audio()
    a.preload = 'auto'
    a.id = 'waaez-audio'
    ;(a as any).playsInline = true
    if (typeof document !== 'undefined') {
      a.style.display = 'none'
      document.body.appendChild(a)
    }
    audioRef.current = a
  }

  useEffect(() => {
    const a = audioRef.current
    if (!a) return
    const onTime = () => setSt(s => ({ ...s, time: a.currentTime, dur: isFinite(a.duration) ? a.duration : s.dur }))
    const onEnd = () => { setSt(s => { const nx = s.queue[s.queue.indexOf(s.id || '') + 1]; if (nx) { setTimeout(() => play(nx), 30); return { ...s, playing: false } } return { ...s, playing: false } }) }
    const onPlay = () => setSt(s => ({ ...s, playing: true, error: '' }))
    const onPause = () => setSt(s => ({ ...s, playing: false }))
    const onErr = () => setSt(s => ({ ...s, playing: false, error: navigator.onLine ? 'مش قادر يشغّل التسجيل' : 'التسجيل ده لسه ما اتحمّلش على الجهاز' }))
    a.addEventListener('timeupdate', onTime)
    a.addEventListener('ended', onEnd)
    a.addEventListener('play', onPlay)
    a.addEventListener('pause', onPause)
    a.addEventListener('error', onErr)
    return () => {
      a.removeEventListener('timeupdate', onTime)
      a.removeEventListener('ended', onEnd)
      a.removeEventListener('play', onPlay)
      a.removeEventListener('pause', onPause)
      a.removeEventListener('error', onErr)
    }
  }, [])

  const savePos = (id: string, t: number) => {
    try {
      const all = JSON.parse(localStorage.getItem(LS_POS) || '{}')
      all[id] = Math.floor(t)
      localStorage.setItem(LS_POS, JSON.stringify(all))
    } catch {}
  }

  const play = (id: string, queue?: string[]) => {
    const p = byId[id]
    const a = audioRef.current
    if (!p || !a) return
    if (!p.a) { setSt(s => ({ ...s, id, open: true, error: 'التسجيل ده على يوتيوب بس', playing: false, queue: queue || s.queue })); return }
    const same = st.id === id
    setSt(s => ({ ...s, id, queue: queue && queue.length ? queue : (s.queue.includes(id) ? s.queue : [id]), open: true, error: '', curVerse: -1 }))
    if (!same) {
      a.src = p.a
      try {
        const all = JSON.parse(localStorage.getItem(LS_POS) || '{}')
        a.currentTime = all[id] || 0
      } catch {}
      a.playbackRate = st.rate
    }
    a.play().catch(() => setSt(s => ({ ...s, playing: false, error: 'مش قادر يشغّل التسجيل' })))
    onPlay?.(id)
    if ('mediaSession' in navigator) {
      try {
        navigator.mediaSession.metadata = new MediaMetadata({ title: p.t, artist: p.p || 'أسامة الواعظ', album: 'أسامة الواعظ', artwork: [{ src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' }] })
        navigator.mediaSession.setActionHandler('play', () => a.play())
        navigator.mediaSession.setActionHandler('pause', () => a.pause())
        navigator.mediaSession.setActionHandler('nexttrack', () => next())
        navigator.mediaSession.setActionHandler('previoustrack', () => prev())
      } catch {}
    }
  }

  const toggle = () => {
    const a = audioRef.current
    if (!a) return
    if (!st.id) return
    if (a.paused) a.play().catch(() => {})
    else a.pause()
  }

  const next = () => {
    const i = st.queue.indexOf(st.id || '')
    const nx = st.queue[i + 1]
    if (nx) play(nx, st.queue)
  }
  const prev = () => {
    const i = st.queue.indexOf(st.id || '')
    const pv = st.queue[i - 1]
    if (pv) play(pv, st.queue)
  }

  const seek = (t: number) => {
    const a = audioRef.current
    if (!a) return
    a.currentTime = Math.max(0, Math.min(t, a.duration || t))
    setSt(s => ({ ...s, time: a.currentTime }))
  }

  const seekVerse = (idx: number) => {
    const p = st.id ? byId[st.id] : null
    if (!p || !p.tl[idx]) return
    seek(p.tl[idx][1])
  }

  const setRate = (r: number) => {
    const a = audioRef.current
    if (a) a.playbackRate = r
    setSt(s => ({ ...s, rate: r }))
  }

  const stop = () => {
    const a = audioRef.current
    if (a) { a.pause(); a.removeAttribute('src'); a.load() }
    setSt(s => ({ ...s, id: null, playing: false, time: 0, open: false }))
  }

  useEffect(() => {
    const a = audioRef.current
    if (!a) return
    const iv = setInterval(() => { if (st.id && !a.paused) savePos(st.id, a.currentTime) }, 4000)
    return () => clearInterval(iv)
  }, [st.id])

  // verse sync
  const curVerse = useMemo(() => {
    const p = st.id ? byId[st.id] : null
    if (!p || !p.tl?.length) return -1
    const t = st.time
    for (let i = 0; i < p.tl.length; i++) {
      const [, s, e] = p.tl[i]
      if (t >= s - 0.15 && t < e + 0.15) return i
    }
    return -1
  }, [st.time, st.id])

  const value: Ctx = { ...st, curVerse, play, toggle, next, prev, seek, seekVerse, setRate, setOpen: b => setSt(s => ({ ...s, open: b })), stop, el: () => audioRef.current }
  return <P.Provider value={value}>{children}</P.Provider>
}
