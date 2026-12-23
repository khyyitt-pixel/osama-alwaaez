import { useMemo } from 'react'
import { useApp } from './store'
import { norm } from './text'

export function useFiltered(query: string, poet: string, meter: string, only: 'all' | 'list' | 'fav' | 'audio') {
  const { poems, fav } = useApp()
  return useMemo(() => {
    const q = norm(query)
    return poems.filter(p => {
      if (only === 'list' && !p.u) return false
      if (only === 'audio' && !p.a) return false
      if (only === 'fav' && !fav.includes(p.id)) return false
      if (poet && p.p !== poet) return false
      if (meter && p.m !== meter) return false
      if (!q) return true
      if (norm(p.t).includes(q) || norm(p.p).includes(q) || norm(p.m).includes(q)) return true
      const first = p.v?.[0] ? norm(p.v[0][0] + ' ' + p.v[0][1]) : ''
      return first.includes(q)
    })
  }, [poems, fav, query, poet, meter, only])
}
