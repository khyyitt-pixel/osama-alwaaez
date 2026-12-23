import { useEffect, useState } from 'react'
import { Ic } from './Icons'
import { cancelHold, fire, get, holdTap, subscribe } from '../lib/install'

export default function InstallBar() {
  const [hidden, setHidden] = useState(() => localStorage.getItem('waaez.insthide') === '1')
  const [st, setSt] = useState(() => get())
  const [steps, setSteps] = useState(false)
  const [waiting, setWaiting] = useState(false)

  useEffect(() => subscribe(setSt), [])

  if (st.installed || hidden) return null
  const evt = st.evt
  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent)

  const go = async () => {
    // آيفون/سفاري مفيش عندهم beforeinstallprompt خالص — بنوري الخطوات
    if (isIOS && !evt) { setSteps(true); return }
    if (!evt) {
      // المتصفح لسه ما جهّزش العرض: بنمسك الدوسة وننفّذها أول ما يوصل
      holdTap()
      setWaiting(true)
      return
    }
    setWaiting(false)
    cancelHold()
    const r = await fire()
    if (r === 'no-event') setSteps(true)
  }

  return (
    <>
      <div className="installbar">
        <div className="ic"><img src="/icons/icon-192.png?v=2" alt="" /></div>
        <div className="tx"><b>ثبّت التطبيق على شاشتك</b>يفتح لوحده، ويشتغل بدون نت.</div>
        <button className="cta" onClick={go}>{waiting ? '…' : 'تثبيت'}</button>
        <button className="x" aria-label="إخفاء" onClick={() => { setHidden(true); localStorage.setItem('waaez.insthide', '1') }}><Ic.close /></button>
      </div>
      {waiting && !evt && (
        <div className="installhint">
          المتصفح لسه ما جهّزش نافذة التثبيت. لو ما فتحتش لوحدها في ثانية، اعمل تحديث للصفحة وجرّب تاني.
        </div>
      )}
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
