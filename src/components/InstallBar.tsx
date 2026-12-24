import { useEffect, useState } from 'react'
import { Ic } from './Icons'
import { appUrl, cancelHold, copyAppUrl, fire, get, holdTap, inWebview, subscribe, webviewName } from '../lib/install'

export default function InstallBar() {
  const [hidden, setHidden] = useState(() => localStorage.getItem('waaez.insthide') === '1')
  const [st, setSt] = useState(() => get())
  const [steps, setSteps] = useState(false)
  const [waiting, setWaiting] = useState(false)
  const [late, setLate] = useState(false)
  const [copied, setCopied] = useState(false)
  const [urlShown, setUrlShown] = useState(false)

  useEffect(() => subscribe(setSt), [])
  useEffect(() => {
    const t = setTimeout(() => { if (!get().evt) setLate(true) }, 8000)
    return () => clearTimeout(t)
  }, [])

  if (st.installed || hidden) return null

  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent)
  const hide = () => { setHidden(true); localStorage.setItem('waaez.insthide', '1') }

  // جوه ماسنجر/إنستجرام/… مفيش beforeinstallprompt خالص ومفيش تثبيت PWAs،
  // فبنقول له الحقيقة على طول بدل زرار بيدوس ومايحصلش حاجة.
  if (inWebview()) {
    const name = webviewName()
    const copy = async () => {
      const ok = await copyAppUrl()
      if (ok) { setCopied(true); setTimeout(() => setCopied(false), 3000) }
      else setUrlShown(true)
    }
    return (
      <>
        <div className="installbar">
          <div className="ic"><img src="/icons/icon-192.png?v=2" alt="" /></div>
          <div className="tx">
            <b>{name ? 'إنت جوه متصفح ' + name : 'إنت جوه متصفح تطبيق'}</b>
            مش بيثبّت تطبيقات — انسخ اللينك وافتحه في كروم.
          </div>
          <button className="cta" onClick={copy}>{copied ? 'اتنسخ ✓' : 'انسخ اللينك'}</button>
          <button className="x" aria-label="إخفاء" onClick={hide}><Ic.close /></button>
        </div>
        {urlShown && (
          <input readOnly dir="ltr" value={appUrl()} onFocus={e => e.currentTarget.select()}
            style={{ display: 'block', margin: '8px 18px 0', width: 'calc(100% - 36px)', height: 36, borderRadius: 10, border: '1px solid var(--line2)', background: 'rgba(255,255,255,.05)', color: 'var(--ink)', padding: '0 10px', fontSize: 12, textAlign: 'left' }} />
        )}
      </>
    )
  }

  const evt = st.evt

  const go = async () => {
    // آيفون/سفاري مفيش عندهم beforeinstallprompt خالص — بنوري الخطوات
    if (isIOS && !evt) { setSteps(true); return }
    if (!evt) {
      // المتصفح لسه ما جهّزش العرض: بنمسك الدوسة وننفّذها أول ما يوصل،
      // ولو عدّى وقت طويل بنقول له الحقيقة بدل ما الزرار يفضل ساكت
      if (late) { setSteps(true); return }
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
        <button className="x" aria-label="إخفاء" onClick={hide}><Ic.close /></button>
      </div>
      {steps && (
        <div className="sheetwrap">
          <div className="bg" onClick={() => setSteps(false)} />
          <div className="sheet">
            <div className="grab" />
            <div className="pad">
              <h3 style={{ margin: '6px 0 10px', fontSize: 16 }}>تثبيت التطبيق</h3>
              <div className="note" style={{ marginTop: 0 }}>
                {isIOS
                  ? <>من سفاري: دوس على زرار المشاركة <b>⤴</b> تحت، وبعدين «إضافة إلى الشاشة الرئيسية» → «إضافة».</>
                  : <>كروم ما عرضش نافذة التثبيت لسه. اعمل تحديث للصفحة (اسحب لتحت) وجرّب تاني.</>}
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
