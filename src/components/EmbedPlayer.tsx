import { useEffect, useRef } from 'react'
import type { Poem } from '../lib/types'
import { Ic } from './Icons'
import { useApp } from '../lib/store'

export function hasEmbed(p: Poem) {
  return !!p.yt || /soundcloud\.com/i.test(p.s || '')
}

export default function EmbedPlayer({ p, onClose }: { p: Poem; onClose: () => void }) {
  const { online } = useApp()
  const box = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (box.current) box.current.scrollIntoView({ block: 'center', behavior: 'smooth' })
  }, [])

  if (!online) {
    return (
      <div className="embed off" ref={box}>
        <Ic.cloud />
        <b>القصيدة دي محتاجة اتصال بالنت</b>
        <span>تسجيلها على {p.yt ? 'يوتيوب' : 'ساوندكلاود'}، مش متخزّن على جهازك. اتصل بالنت وشغّلها تاني.</span>
        <button className="btn" onClick={onClose}>تمام</button>
      </div>
    )
  }

  const src = p.yt
    ? `https://www.youtube-nocookie.com/embed/${p.yt}?autoplay=1&playsinline=1&rel=0&modestbranding=1`
    : `https://w.soundcloud.com/player/?url=${encodeURIComponent(p.s)}&color=%23c9a45c&auto_play=true&hide_related=true&show_comments=false&show_reposts=false&show_user=true&visual=false`

  return (
    <div className={'embed' + (p.yt ? ' yt' : ' sc')} ref={box}>
      <iframe
        src={src}
        title={p.t}
        allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
        allowFullScreen
        loading="eager"
        referrerPolicy="strict-origin-when-cross-origin"
      />
    </div>
  )
}
