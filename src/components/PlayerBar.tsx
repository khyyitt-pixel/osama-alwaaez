import { useApp } from '../lib/store'
import { usePlayer } from '../lib/player'
import { Ic } from './Icons'
import { fmtTime } from '../lib/text'

export default function PlayerBar() {
  const { byId } = useApp()
  const pl = usePlayer()
  const p = pl.id ? byId[pl.id] : null
  if (!p) return null
  const pct = pl.dur ? Math.min(100, (pl.time / pl.dur) * 100) : 0

  return (
    <div className="pbar">
      <div className="inner">
        <button className="pbtn sm" onClick={pl.toggle} aria-label="تشغيل">{pl.playing ? <Ic.pause /> : <Ic.play />}</button>
        <div className="t">
          <b onClick={() => pl.setOpen(true)} style={{ cursor: 'pointer' }}>{p.t}</b>
          <span>{p.p || 'أسامة الواعظ'} · {fmtTime(pl.time)} / {fmtTime(pl.dur)}</span>
          <input className="seekbar" type="range" min={0} max={Math.max(1, Math.round(pl.dur) || 1)} step={1}
            value={Math.min(Math.round(pl.time), Math.max(1, Math.round(pl.dur) || 1))}
            onChange={e => pl.seek(Number(e.target.value))}
            style={{ ['--p' as any]: pct + '%' }}
            aria-label="شريط التقدم" aria-valuetext={fmtTime(pl.time)} />
        </div>
        <button className="iconbtn" onClick={pl.prev} aria-label="اللي قبله"><Ic.prev /></button>
        <button className="iconbtn" onClick={pl.next} aria-label="اللي بعده"><Ic.next /></button>
        <button className="iconbtn" onClick={() => pl.setOpen(true)} aria-label="فتح المشغل"><Ic.mic /></button>
      </div>
    </div>
  )
}
