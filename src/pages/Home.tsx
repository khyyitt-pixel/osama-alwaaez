import { useEffect, useMemo, useState } from 'react'
import { useApp } from '../lib/store'
import { useFiltered } from '../lib/filter'
import PoemRow from '../components/PoemRow'
import { Ic } from '../components/Icons'
import InstallBar from '../components/InstallBar'
import { arNum } from '../lib/text'
import { setPriority } from '../lib/offline'

export default function Home({ go }: { go: (r: string) => void }) {
  const { poems, fav, cache, cached } = useApp()
  const [q, setQ] = useState('')
  const [only, setOnly] = useState<'all' | 'list' | 'fav' | 'audio'>('all')
  const [poet, setPoet] = useState('')
  const [meter, setMeter] = useState('')
  const [sheet, setSheet] = useState(false)
  const list = useFiltered(q, poet, meter, only)
  const poets = useMemo(() => {
    const m: Record<string, number> = {}
    poems.forEach(p => { if (p.p) m[p.p] = (m[p.p] || 0) + 1 })
    return Object.entries(m).sort((a, b) => b[1] - a[1])
  }, [poems])
  const meters = useMemo(() => {
    const m: Record<string, number> = {}
    poems.forEach(p => { if (p.m) m[p.m] = (m[p.m] || 0) + 1 })
    return Object.entries(m).sort((a, b) => b[1] - a[1])
  }, [poems])
  const queue = list.map(p => p.id)
  const listAudio = list.filter(p => p.a).length
  const listStored = list.filter(p => p.a && cached.has(p.id)).length

  // اللي باصص عليه دلوقتي بيتخزّن الأول، بعده المفضلة، والباقي بالترتيب — من غير أي زرار
  useEffect(() => { setPriority([...list.map(p => p.id), ...fav]) }, [q, poet, meter, only, fav.length])

  return (
    <>
      <div className="top">
        <div className="mark">
          <img src="/icons/icon-192.png?v=2" alt="أسامة الواعظ" />
        </div>
        <div className="brand"><b className="wordmark">أنور زكريا</b><span className="kunya"><i>أبو عائشة</i> · أسامة الواعظ</span></div>
        <div className="spacer" />
        <button className={'iconbtn' + (poet || meter ? ' on' : '')} onClick={() => setSheet(true)} aria-label="تصفية"><Ic.filter /></button>
      </div>

      <div className="hero">
        <div className="orb" />
        <h1>أسامة الواعظ</h1>
        <p>الشعر العربي كما ألقاه — صوت، ونص، وبحر</p>
        <div className="stats">
          <div className="stat"><b>{arNum(poems.length)}</b><span>قصيدة</span></div>
          <div className="stat"><b>{arNum(poets.length)}</b><span>شاعر</span></div>
          <div className="stat"><b>{arNum(meters.length)}</b><span>بحر</span></div>
          <div className="stat"><b>{arNum(cache.done)}</b><span>على جهازك</span></div>
        </div>
      </div>

      <InstallBar />

      <div className="search">
        <Ic.search />
        <input value={q} onChange={e => setQ(e.target.value)} placeholder="دوّر على قصيدة أو شاعر أو بحر…" inputMode="search" />
        {q && <button className="clear" onClick={() => setQ('')} aria-label="مسح"><Ic.close /></button>}
      </div>

      <div className="chips">
        <button className={'chip' + (only === 'all' ? ' on' : '')} onClick={() => setOnly('all')}>كل القصائد <small>{arNum(poems.length)}</small></button>
        <button className={'chip' + (only === 'audio' ? ' on' : '')} onClick={() => setOnly('audio')}>فيها تسجيل <small>{arNum(poems.filter(p => p.a).length)}</small></button>
        <button className={'chip' + (only === 'fav' ? ' on' : '')} onClick={() => setOnly('fav')}>المفضلة <small>{arNum(fav.length)}</small></button>
        {poets.slice(0, 4).map(([n, c]) => (
          <button key={n} className={'chip' + (poet === n ? ' on' : '')} onClick={() => setPoet(poet === n ? '' : n)}>{n} <small>{arNum(c)}</small></button>
        ))}
        {(poet || meter) && <button className="chip on" onClick={() => { setPoet(''); setMeter('') }}>مسح التصفية <Ic.close style={{ width: 12, height: 12 }} /></button>}
      </div>

      {listAudio > 0 && listStored < listAudio && (
        <div className="progressline" onClick={() => go('#/settings')}>
          <span className="dotpulse" />
          {arNum(listStored)} من {arNum(listAudio)} متاح بدون نت
        </div>
      )}

      <div className="sectionhead">
        <h2>{poet || meter ? [poet, meter].filter(Boolean).join(' · ') : only === 'fav' ? 'اللي بتحبه' : only === 'audio' ? 'فيها تسجيل' : 'الفهرس'}</h2>
        <span>{arNum(list.length)} قصيدة</span>
      </div>

      <div className="list">
        {list.map((p, i) => <PoemRow key={p.id} p={p} i={i} queue={queue} go={go} />)}
      </div>
      {list.length === 0 && (
        <div className="empty">
          <Ic.search />
          <b>مفيش نتايج</b>
          <p>جرّب كلمة تانية، أو امسح التصفية.</p>
        </div>
      )}

      {sheet && (
        <div className="sheetwrap">
          <div className="bg" onClick={() => setSheet(false)} />
          <div className="sheet">
            <div className="grab" />
            <div className="pad">
              <div className="fgroup">
                <h4>الشاعر</h4>
                <div className="filters">
                  <button className={'chip' + (!poet ? ' on' : '')} onClick={() => setPoet('')}>الكل</button>
                  {poets.map(([n, c]) => <button key={n} className={'chip' + (poet === n ? ' on' : '')} onClick={() => setPoet(n)}>{n} <small>{arNum(c)}</small></button>)}
                </div>
              </div>
              <div className="fgroup">
                <h4>البحر</h4>
                <div className="filters">
                  <button className={'chip' + (!meter ? ' on' : '')} onClick={() => setMeter('')}>الكل</button>
                  {meters.map(([n, c]) => <button key={n} className={'chip' + (meter === n ? ' on' : '')} onClick={() => setMeter(n)}>{n} <small>{arNum(c)}</small></button>)}
                </div>
              </div>
              <button className="btn gold" style={{ width: '100%', marginTop: 10 }} onClick={() => setSheet(false)}>تمام</button>
            </div>
            <div style={{ height: 20 }} />
          </div>
        </div>
      )}
    </>
  )
}
