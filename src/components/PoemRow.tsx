import { useApp } from '../lib/store'
import { usePlayer } from '../lib/player'
import type { Poem } from '../lib/types'
import { Ic } from './Icons'
import { arNum } from '../lib/text'

export default function PoemRow({ p, i, queue, go }: { p: Poem; i?: number; queue: string[]; go: (r: string) => void }) {
  const { isFav, toggleFav, cached } = useApp()
  const player = usePlayer()
  const playing = player.id === p.id
  return (
    <div className={"row" + (playing ? " playing" : "")} data-id={p.id}>
      <button className="pbtn" aria-label="تشغيل" onClick={e => {
        e.stopPropagation()
        if (p.a) { playing ? player.toggle() : player.play(p.id, queue) }
        else { try { sessionStorage.setItem('waaez.autoplay', p.id) } catch {}; go('#/p/' + p.id) }
      }}>
        {p.a && playing && player.playing ? <Ic.pause /> : <Ic.play />}
      </button>
      <div className="meta" onClick={() => go('#/p/' + p.id)} style={{ cursor: 'pointer' }}>
        <b>{p.t}</b>
        <div className="sub">
          {p.p && <span>{p.p}</span>}
          {p.p && p.m && <i className="dot" />}
          {p.m && <span>{p.m}</span>}
          {p.n ? <><i className="dot" /><span>{arNum(p.n)} بيت</span></> : null}
          {p.d && <><i className="dot" /><span>{p.d}</span></>}
          {p.a && cached.has(p.id) && (
            <span title="متاح بدون نت" aria-label="متاح بدون نت"
              style={{ display: 'inline-flex', width: 12, height: 12, color: 'rgba(201,164,92,.7)', marginInlineStart: 2 }}>
              <Ic.check style={{ width: 12, height: 12 }} />
            </span>
          )}
          {!p.a && <span className="badge off net" title="محتاجة اتصال بالنت — مش أوفلاين"><Ic.wifi /> نت</span>}
        </div>
      </div>
      <button className={'heart' + (isFav(p.id) ? ' on' : '')} aria-label="المفضلة" onClick={() => toggleFav(p.id)}>
        {isFav(p.id) ? <Ic.heartFill /> : <Ic.heart />}
      </button>
    </div>
  )
}
