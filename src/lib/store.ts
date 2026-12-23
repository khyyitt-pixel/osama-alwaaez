import { createContext, useContext } from 'react'
import type { Poem } from './types'

export type Playlist = { id: string; name: string; ids: string[]; at: number }
export type Settings = { wifiOnly: boolean; autoCache: boolean; rate: number }
export type CacheState = { done: number; total: number; active: boolean; bytes: number; current: string }

export type AppState = {
  poems: Poem[]
  byId: Record<string, Poem>
  fav: string[]
  playlists: Playlist[]
  settings: Settings
  recent: { id: string; at: number }[]
  cache: CacheState
  cached: Set<string>
  textsReady: boolean
  online: boolean
  user: { id: string; email?: string } | null
  cloudOn: boolean
  signIn: (email: string) => Promise<{ ok: boolean; message?: string }>
  signOutUser: () => Promise<void>
  syncing: boolean
  toast: (msg: string) => void
  toggleFav: (id: string) => void
  isFav: (id: string) => boolean
  addPlaylist: (name: string) => string
  addToPlaylist: (pid: string, id: string) => void
  removeFromPlaylist: (pid: string, id: string) => void
  deletePlaylist: (pid: string) => void
  setSettings: (s: Partial<Settings>) => void
  refreshCache: () => Promise<any>
  clearCache: () => Promise<void>
  startCache: () => void
  pauseCache: () => void
}

export const AppCtx = createContext<AppState>(null as any)
export const useApp = () => useContext(AppCtx)
