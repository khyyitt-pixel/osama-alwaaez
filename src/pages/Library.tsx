import { useState } from 'react'
import { useApp } from '../lib/store'
import PoemRow from '../components/PoemRow'
import { Ic } from '../components/Icons'
import { arNum } from '../lib/text'

export default function Library({ go }: { go: (r: string) => void }) {
  const { poems, byId, fav, playlists, addPlaylist, deletePlaylist, removeFromPlaylist, recent } = useApp()
  const [open, setOpen] = useState<string | null>(null)
  const [name, setName] = useState('')
  const favPoems = fav.map(id => byId[id]).filter(Boolean)
  const cur = open ? playlists.find(p => p.id === open) : null
  const curPoems = cur ? cur.ids.map(id => byId[id]).filter(Boolean) : []
  const recentPoems = recent.map(r => byId[r.id]).filter(Boolean).slice(0, 8)

  return (
    <>
      <div className="top">
        <div className="mark"><svg viewBox="0 0 24 24" fill="none" stroke="var(--gold2)" strokeWidth="1.4"><path d="M12 3c3.5 3 5.5 6 5.5 9S15.5 18 12 21c-3.5-3-5.5-6-5.5-9S8.5 6 12 3Z" /><circle cx="12" cy="12" r="1.6" fill="var(--gold2)" stroke="none" /></svg></div>
        <div className="brand"><b>مكتبتي</b><span>المفضلة وقوائم التشغيل</span></div>
      </div>

      {!cur && (
        <>
          <div className="sectionhead"><h2>المفضلة</h2><span>{arNum(favPoems.length)} قصيدة</span></div>
          <div className="list">
            {favPoems.map((p, i) => <PoemRow key={p.id} p={p} i={i} queue={favPoems.map(x => x.id)} go={go} />)}
          </div>
          {favPoems.length === 0 && <div className="empty"><Ic.heart /><b>لسه مفيش حاجة في المفضلة</b><p>دوس على القلب جنب أي قصيدة وهتلاقيها هنا.</p></div>}

          <div className="sectionhead"><h2>قوائم التشغيل</h2><span>{arNum(playlists.length)}</span></div>
          <div className="list">
            {playlists.map(pl => (
              <div className="row" key={pl.id} onClick={() => setOpen(pl.id)} style={{ cursor: 'pointer' }}>
                <div className="pbtn ghost"><Ic.library /></div>
                <div className="meta"><b style={{ fontFamily: 'var(--font-ui)', fontSize: 15 }}>{pl.name}</b><div className="sub"><span>{arNum(pl.ids.length)} قصيدة</span></div></div>
                <button className="heart" onClick={e => { e.stopPropagation(); deletePlaylist(pl.id) }} aria-label="حذف"><Ic.trash /></button>
              </div>
            ))}
          </div>
          <div className="card">
            <div className="line" style={{ gap: 8 }}>
              <input value={name} onChange={e => setName(e.target.value)} placeholder="اسم قائمة جديدة…"
                style={{ flex: 1, height: 40, borderRadius: 10, border: '1px solid var(--line2)', background: 'rgba(255,255,255,.04)', color: 'var(--ink)', padding: '0 12px', fontSize: 13 }} />
              <button className="btn gold" onClick={() => { if (name.trim()) { addPlaylist(name.trim()); setName('') } }}>أضف</button>
            </div>
          </div>

          {recentPoems.length > 0 && <>
            <div className="sectionhead"><h2>آخر اللي سمعته</h2></div>
            <div className="list">{recentPoems.map((p, i) => <PoemRow key={p.id} p={p} i={i} queue={recentPoems.map(x => x.id)} go={go} />)}</div>
          </>}
        </>
      )}

      {cur && (
        <>
          <div className="top">
            <button className="iconbtn" onClick={() => setOpen(null)} aria-label="رجوع"><Ic.close /></button>
            <div className="brand"><b>{cur.name}</b><span>{arNum(curPoems.length)} قصيدة</span></div>
          </div>
          <div className="list">
            {curPoems.map((p, i) => (
              <div key={p.id} style={{ position: 'relative' }}>
                <PoemRow p={p} i={i} queue={curPoems.map(x => x.id)} go={go} />
                <button className="heart" style={{ position: 'absolute', insetInlineStart: 6, top: '50%', transform: 'translateY(-50%)' }} onClick={() => removeFromPlaylist(cur.id, p.id)} aria-label="شيل"><Ic.close /></button>
              </div>
            ))}
          </div>
          {curPoems.length === 0 && <div className="empty"><Ic.plus /><b>القائمة فاضية</b><p>ضيف قصايد من صفحة أي قصيدة.</p></div>}
        </>
      )}
    </>
  )
}
