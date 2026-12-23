import { useApp } from '../lib/store'
import { usePlayer } from '../lib/player'
import { Ic } from './Icons'

export default function PlayerBar() {
  const { byId } = useApp()
  const pl = usePlayer()
  const p = pl.id ? byId[pl.id] : null
  if (!p) return null
  const pct = pl.dur ? (pl.time / pl.dur) * 100 : 0
  return (
    <div className="pbar">
      <div className="inner">
        <button className="pbtn sm" onClick={pl.toggle} aria-label="تشغيل">{pl.playing ? <Ic.pause /> : <Ic.play />}</button>
        <div className="t" onClick={() => pl.setOpen(true)} style={{ cursor: 'pointer' }}>
          <b>{p.t}</b>
          <span>{p.p || 'أسامة الواعظ'}</span>
          <div className="mini"><i style={{ width: pct + '%' }} /></div>
        </div>
        <button className="iconbtn" onClick={() => pl.setOpen(true)} aria-label="فتح المشغل"><Ic.mic /></button>
      </div>
    </div>
  )
}
