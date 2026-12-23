import { useState } from 'react'
import { useApp } from '../lib/store'
import { usePlayer } from '../lib/player'
import { Ic, Ornament } from './Icons'
import { fmtTime } from '../lib/text'

export default function PlayerSheet() {
  const { byId, isFav, toggleFav, playlists, addToPlaylist, toast } = useApp()
  const pl = usePlayer()
  const [plOpen, setPlOpen] = useState(false)
  const p = pl.id ? byId[pl.id] : null
  if (!p) return null
  const pct = pl.dur ? (pl.time / pl.dur) * 100 : 0
  const cv = pl.curVerse >= 0 && p.v[pl.curVerse] ? p.v[pl.curVerse] : null
  return (
    <div className="sheetwrap">
      <div className="bg" onClick={() => pl.setOpen(false)} />
      <div className="sheet">
        <div className="grab" />
        <div className="art">
          <Ornament className="orn" style={{ color: 'var(--gold2)' }} />
          <div className="cap">أسامة الواعظ</div>
        </div>
        <div className="nowplay">
          <h2>{p.t}</h2>
          <p>{[p.p, p.m, p.n ? p.n + ' بيت' : ''].filter(Boolean).join(' · ')}</p>
        </div>
        <div className="curverse">
          {pl.error ? <div style={{ color: 'var(--danger)', fontSize: 14, fontFamily: 'var(--font-ui)' }}>{pl.error}</div>
            : cv ? <><div>{cv[0]}</div><div>{cv[1]}</div></> : <div style={{ opacity: .45, fontSize: 15, fontFamily: 'var(--font-ui)' }}>♪</div>}
        </div>
        <div className="seek">
          <div className="bar" onClick={e => {
            const r = (e.currentTarget as HTMLElement).getBoundingClientRect()
            const x = r.right - e.clientX
            pl.seek((x / r.width) * (pl.dur || 0))
          }}>
            <i style={{ width: pct + '%' }} />
            <b style={{ insetInlineStart: `calc(${pct}% - 6px)` }} />
          </div>
          <div className="times"><span>{fmtTime(pl.time)}</span><span>{fmtTime(pl.dur)}</span></div>
        </div>
        <div className="controls">
          <button className="c" onClick={pl.prev} aria-label="السابق"><Ic.next /></button>
          <button className="c" onClick={() => pl.seek(pl.time - 10)} aria-label="رجوع ١٠"><span style={{ fontSize: 11, fontWeight: 700 }}>١٠−</span></button>
          <button className="c play" onClick={pl.toggle} aria-label="تشغيل">{pl.playing ? <Ic.pause /> : <Ic.play />}</button>
          <button className="c" onClick={() => pl.seek(pl.time + 10)} aria-label="تقدم ١٠"><span style={{ fontSize: 11, fontWeight: 700 }}>+١٠</span></button>
          <button className="c" onClick={pl.next} aria-label="التالي"><Ic.prev /></button>
        </div>
        <div className="extra">
          <button className={'x' + (isFav(p.id) ? ' on' : '')} onClick={() => toggleFav(p.id)}>{isFav(p.id) ? 'في المفضلة' : 'أضف للمفضلة'}</button>
          <button className="x" onClick={() => setPlOpen(v => !v)}>قائمة تشغيل</button>
          <button className={'x' + (pl.rate !== 1 ? ' on' : '')} onClick={() => {
            const rates = [0.75, 1, 1.25, 1.5]
            const i = rates.indexOf(pl.rate)
            pl.setRate(rates[(i + 1) % rates.length])
          }}>السرعة {pl.rate}×</button>
        </div>
        {plOpen && (
          <div className="extra" style={{ flexDirection: 'column', alignItems: 'stretch' }}>
            {playlists.length === 0 && <div style={{ fontSize: 12, color: 'var(--muted)', textAlign: 'center', padding: 8 }}>مفيش قوائم لسه — اعملها من مكتبتي</div>}
            {playlists.map(pl2 => (
              <button key={pl2.id} className="x" onClick={() => { addToPlaylist(pl2.id, p.id); toast('اتضافت في ' + pl2.name) }}>{pl2.name}</button>
            ))}
          </div>
        )}
        <div className="pad" style={{ paddingTop: 14 }}>
          <div className="links">
            {p.s && <a className="link" href={p.s} target="_blank" rel="noreferrer"><Ic.ext /><b style={{ fontSize: 12.5 }}>المصدر الأصلي</b><span>{p.s}</span></a>}
            {p.yt && <a className="link" href={'https://www.youtube.com/watch?v=' + p.yt} target="_blank" rel="noreferrer"><Ic.ext /><b style={{ fontSize: 12.5 }}>يوتيوب</b><span>{'youtube.com/watch?v=' + p.yt}</span></a>}
          </div>
        </div>
        <div style={{ height: 18 }} />
      </div>
    </div>
  )
}
