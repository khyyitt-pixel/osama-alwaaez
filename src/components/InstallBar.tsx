import { useEffect, useState } from 'react'
import { Ic } from './Icons'

export default function InstallBar() {
  const [evt, setEvt] = useState<any>(null)
  const [hidden, setHidden] = useState(() => localStorage.getItem('waaez.insthide') === '1')
  const [installed, setInstalled] = useState(false)
  const [steps, setSteps] = useState(false)

  useEffect(() => {
    if (matchMedia('(display-mode: standalone)').matches || (navigator as any).standalone) { setInstalled(true); return }
    const pick = () => { const e = (window as any).__bip; if (e) setEvt(e) }
    pick()
    const t = setInterval(pick, 800)
    const done = () => { setInstalled(true); setEvt(null) }
    window.addEventListener('appinstalled', done)
    const off = setTimeout(() => clearInterval(t), 12000)
    return () => { clearInterval(t); clearTimeout(off); window.removeEventListener('appinstalled', done) }
  }, [])

  if (installed || hidden) return null
  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent)

  const go = async () => {
    if (evt) {
      evt.prompt()
      try { await evt.userChoice } catch {}
      setEvt(null)
      return
    }
    setSteps(true)
  }

  return (
    <>
      <div className="installbar">
        <div className="ic"><img src="/icons/icon-192.png?v=2" alt="" /></div>
        <div className="tx"><b>ثبّت التطبيق على شاشتك</b>يفتح لوحده، ويشتغل بدون نت.</div>
        <button className="cta" onClick={go}>تثبيت</button>
        <button className="x" aria-label="إخفاء" onClick={() => { setHidden(true); localStorage.setItem('waaez.insthide', '1') }}><Ic.close /></button>
      </div>
      {steps && (
        <div className="sheetwrap">
          <div className="bg" onClick={() => setSteps(false)} />
          <div className="sheet">
            <div className="grab" />
            <div className="pad">
              <h3 style={{ margin: '6px 0 10px', fontSize: 16 }}>تثبيت التطبيق</h3>
              <div className="note" style={{ marginTop: 0 }}>
                {isIOS ? (
                  <>من سفاري: دوس على زرار المشاركة <b>⤴</b> تحت، وبعدين «إضافة إلى الشاشة الرئيسية» → «إضافة».</>
                ) : (
                  <>من كروم: دوس على النقط التلاتة <b>⋮</b> فوق على اليمين، وبعدين «إضافة إلى الشاشة الرئيسية» أو «تثبيت التطبيق».</>
                )}
              </div>
              <button className="btn gold" style={{ width: '100%', marginTop: 10 }} onClick={() => setSteps(false)}>تمام</button>
            </div>
            <div style={{ height: 18 }} />
          </div>
        </div>
      )}
    </>
  )
}
