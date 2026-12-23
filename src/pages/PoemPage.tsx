import { useEffect, useRef, useState } from 'react'
import { useApp } from '../lib/store'
import { usePlayer } from '../lib/player'
import { Ic } from '../components/Icons'
import { arNum } from '../lib/text'
import EmbedPlayer, { hasEmbed } from '../components/EmbedPlayer'

export default function PoemPage({ id, go }: { id: string; go: (r: string) => void }) {
  const { byId, poems, isFav, toggleFav, playlists, addToPlaylist, toast, textsReady, cached } = useApp()
  const pl = usePlayer()
  const p = byId[id]
  const curRef = useRef<HTMLDivElement | null>(null)
  const [embed, setEmbed] = useState(false)
  useEffect(() => {
    if (!p) return
    try {
      if (sessionStorage.getItem('waaez.autoplay') === p.id) { sessionStorage.removeItem('waaez.autoplay'); setEmbed(true) }
    } catch {}
  }, [p?.id])
  useEffect(() => { if (curRef.current) curRef.current.scrollIntoView({ block: 'center', behavior: 'smooth' }) }, [pl.curVerse])
  if (!p) return <div className="empty"><b>القصيدة مش موجودة</b></div>
  const queue = poems.map(x => x.id)
  const playing = pl.id === p.id

  return (
    <>
      <div className="top">
        <button className="iconbtn" onClick={() => go('#/')} aria-label="رجوع"><Ic.close /></button>
        <div className="brand"><b>{p.p || 'أسامة الواعظ'}</b><span>{p.m || 'قصيدة'}</span></div>
        <div className="spacer" />
        <button className={'iconbtn' + (isFav(p.id) ? ' on' : '')} onClick={() => toggleFav(p.id)} aria-label="المفضلة">
          {isFav(p.id) ? <Ic.heartFill /> : <Ic.heart />}
        </button>
      </div>

      <div className="poemhead">
        <h1>{p.t}</h1>
        <div className="by">إلقاء <b>أسامة الواعظ</b>{p.p && p.p !== 'أسامة الواعظ' ? <> — {p.p}</> : null}</div>
        <div className="facts">
          {p.m && <span className="fact">البحر: <b>{p.m}</b></span>}
          {p.n ? <span className="fact">الأبيات: <b>{arNum(p.n)}</b></span> : null}
          {p.d && <span className="fact">المدة: <b>{p.d}</b></span>}
          {p.a
            ? (cached.has(p.id) ? <span className="fact"><b>متاح بدون نت</b></span> : null)
            : <span className="fact"><Ic.wifi style={{ width: 13, height: 13, verticalAlign: '-2px' }} /> محتاجة نت</span>}
        </div>
        <div className="actions">
          {p.a ? (
            <button className="big" onClick={() => playing ? pl.setOpen(true) : pl.play(p.id, queue)}>
              {playing && pl.playing ? <Ic.pause /> : <Ic.play />} {playing && pl.playing ? 'شغّال دلوقتي' : 'اسمع القصيدة'}
            </button>
          ) : hasEmbed(p) ? (
            <button className="big" onClick={() => setEmbed(v => !v)}>
              {embed ? <Ic.pause /> : <Ic.play />} {embed ? 'اقفل المشغّل' : 'اسمع القصيدة'}
            </button>
          ) : (
            <a className="big" href={p.s} target="_blank" rel="noreferrer"><Ic.ext /> اسمعها من المصدر</a>
          )}
          <button className="big ghost" onClick={() => { if (playlists[0]) { addToPlaylist(playlists[0].id, p.id); toast('اتضافت في ' + playlists[0].name) } else toast('اعمل قائمة من مكتبتي الأول') }} aria-label="أضف لقائمة"><Ic.plus /></button>
        </div>
      </div>

      {embed && !p.a && hasEmbed(p) && <EmbedPlayer p={p} onClose={() => setEmbed(false)} />}

      <div className="verses">
        {p.v && p.v.length ? p.v.map((b, i) => (
          <div key={i} ref={pl.curVerse === i ? curRef : null} className={'bayt' + (pl.curVerse === i && pl.id === p.id ? ' cur' : '')} onClick={() => { if (pl.id !== p.id) pl.play(p.id, queue); setTimeout(() => pl.seekVerse(i), 350) }}>
            <span className="num">{arNum(i + 1)}</span>
            <div className="s">{b[0]}</div>
            <div className="a">{b[1]}</div>
          </div>
        )) : <div style={{ textAlign: 'center', color: 'var(--muted)', fontSize: 13, padding: 16 }}>{textsReady ? 'نص القصيدة مش متاح للقصيدة دي' : 'بيتحمّل النص…'}</div>}
      </div>

      {p.intro && (
        <div className="note">
          <h3>عن القصيدة</h3>
          {p.intro}
        </div>
      )}

      <div className="links">
        {p.s && <a className="link" href={p.s} target="_blank" rel="noreferrer"><Ic.book /><b style={{ fontSize: 12.5 }}>المصدر</b><span>{p.s}</span></a>}
        {p.yt && <a className="link" href={'https://www.youtube.com/watch?v=' + p.yt} target="_blank" rel="noreferrer"><Ic.ext /><b style={{ fontSize: 12.5 }}>يوتيوب</b><span>{'youtube.com/watch?v=' + p.yt}</span></a>}
        <button className="link" onClick={async () => {
          const url = location.origin + '/#/p/' + p.id
          try { if (navigator.share) await navigator.share({ title: p.t, url }); else { await navigator.clipboard.writeText(url); toast('اتنسخ اللينك') } } catch {}
        }}><Ic.share /><b style={{ fontSize: 12.5 }}>شارك</b><span>{location.origin + '/#/p/' + p.id}</span></button>
      </div>
      <div style={{ height: 30 }} />
    </>
  )
}
