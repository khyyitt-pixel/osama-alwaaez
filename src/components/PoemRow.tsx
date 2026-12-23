import { useApp } from '../lib/store'
import { usePlayer } from '../lib/player'
import type { Poem } from '../lib/types'
import { Ic } from './Icons'
import { arNum } from '../lib/text'

export default function PoemRow({ p, i, queue, go }: { p: Poem; i?: number; queue: string[]; go: (r: string) => void }) {
  const { isFav, toggleFav } = useApp()
  const player = usePlayer()
  const playing = player.id === p.id
  return (
    <div className={"row" + (playing ? " playing" : "")} data-id={p.id}>
      {p.a ? (
        <button className="pbtn" aria-label="تشغيل" onClick={e => { e.stopPropagation(); playing ? player.toggle() : player.play(p.id, queue) }}>
          {playing && player.playing ? <Ic.pause /> : <Ic.play />}
        </button>
      ) : (
        <a className="pbtn ghost" aria-label="افتح المصدر" href={p.yt ? 'https://www.youtube.com/watch?v=' + p.yt : p.s} target="_blank" rel="noreferrer" onClick={e => e.stopPropagation()}>
          <Ic.ext />
        </a>
      )}
      <div className="meta" onClick={() => go('#/p/' + p.id)} style={{ cursor: 'pointer' }}>
        <b>{p.t}</b>
        <div className="sub">
          {p.p && <span>{p.p}</span>}
          {p.p && p.m && <i className="dot" />}
          {p.m && <span>{p.m}</span>}
          {p.n ? <><i className="dot" /><span>{arNum(p.n)} بيت</span></> : null}
          {p.d && <><i className="dot" /><span>{p.d}</span></>}
          {!p.a && <span className="badge off">يوتيوب</span>}
        </div>
      </div>
      <button className={'heart' + (isFav(p.id) ? ' on' : '')} aria-label="المفضلة" onClick={() => toggleFav(p.id)}>
        {isFav(p.id) ? <Ic.heartFill /> : <Ic.heart />}
      </button>
    </div>
  )
}
