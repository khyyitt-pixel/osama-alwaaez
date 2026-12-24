import { useEffect, useState } from 'react'
import { useApp } from '../lib/store'
import { Ic } from '../components/Icons'
import { arNum } from '../lib/text'
import { appUrl, cancelHold, copyAppUrl, fire, get, holdTap, inWebview, subscribe, webviewName } from '../lib/install'

export default function SettingsPage() {
  const { cache, settings, setSettings, clearCache, startCache, pauseCache, poems, user, cloudOn, signIn, signOutUser, syncing, toast } = useApp()
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState('')
  const [busy, setBusy] = useState(false)
  const [inst, setInst] = useState(() => get())
  const [instWait, setInstWait] = useState(false)
  const [instSteps, setInstSteps] = useState(false)
  const [instCopied, setInstCopied] = useState(false)
  const [instUrl, setInstUrl] = useState(false)
  const total = poems.filter(p => p.a).length
  const pct = total ? Math.round((cache.done / total) * 100) : 0
  const mb = (cache.bytes / (1024 * 1024))

  useEffect(() => subscribe(setInst), [])

  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent)

  // نفس مسار زرار البيت: دوسة واحدة بتنفّذ نافذة التثبيت الحقيقية،
  // ولو المتصفح لسه ما جهّزهاش بنمسك الدوسة وننفّذها أول ما توصل،
  // وبعد ٨ ثواني من غير عرض بنوري الخطوات اليدوية بدل ما الزرار يفضل ساكت.
  const copyLink = async () => {
    const ok = await copyAppUrl()
    if (ok) { setInstCopied(true); setTimeout(() => setInstCopied(false), 3000) }
    else setInstUrl(true)
  }

  const goInstall = async () => {
    if (isIOS && !inst.evt) { setInstSteps(true); return }
    if (!inst.evt) {
      holdTap()
      setInstWait(true)
      setTimeout(() => {
        if (!get().evt) { setInstWait(false); setInstSteps(true) }
      }, 8000)
      return
    }
    setInstWait(false)
    cancelHold()
    const r = await fire()
    if (r === 'no-event') setInstSteps(true)
  }

  return (
    <>
      <div className="top">
        <div className="mark"><img src="/icons/icon-192.png?v=2" alt="أسامة الواعظ" /></div>
        <div className="brand"><b>الإعدادات</b><span>التحميل والتطبيق</span></div>
      </div>

      {cloudOn && (
        <div className="card">
          <h3>الحساب والمزامنة</h3>
          {user ? (
            <>
              <p>المفضلة محفوظة على جهازك ومتزامنة مع السيرفر كمان، فمش بتضيع لو مسحت بيانات المتصفح.</p>
              <div className="line" style={{ marginTop: 10 }}>
                <div><b>{user.email || 'حساب الجهاز'}</b><small>{syncing ? 'بيزامن…' : 'متزامن مع السيرفر'}</small></div>
                <button className="btn" onClick={async () => { await signOutUser(); toast('اتفصل') }}>فصل</button>
              </div>
            </>
          ) : (
            <>
              <p>المفضلة والقوايم محفوظة على جهازك. لو دخلت بحسابك، المفضلة بتتزامن مع السيرفر وتلاقيها على أي جهاز.</p>
              <div className="line" style={{ gap: 8, marginTop: 10 }}>
                <input value={email} onChange={e => setEmail(e.target.value)} placeholder="إيميلك" inputMode="email"
                  style={{ flex: 1, height: 40, borderRadius: 10, border: '1px solid var(--line2)', background: 'rgba(255,255,255,.04)', color: 'var(--ink)', padding: '0 12px', fontSize: 13, direction: 'ltr', textAlign: 'left' }} />
                <button className="btn gold" disabled={busy || !email.includes('@')} onClick={async () => {
                  setBusy(true)
                  const r = await signIn(email.trim())
                  setBusy(false)
                  setSent(r.ok ? 'بعتنا رابط الدخول على إيميلك — افتحه من نفس الجهاز.' : (r.message || 'حصلت مشكلة'))
                  if (r.ok) toast('شوف إيميلك')
                }}>{busy ? '…' : 'ابعت رابط'}</button>
              </div>
              {sent && <p style={{ marginTop: 8, fontSize: 12, color: 'var(--gold2)' }}>{sent}</p>}
            </>
          )}
        </div>
      )}

      <div className="card">
        <h3>الاستماع بدون نت</h3>
        <p>التطبيق بينزّل الإلقاءات على جهازك لوحده، من غير ما تدوس على حاجة، وبيبدأ بالقصايد اللي ليها تسجيل الأول.</p>
        <div className="progress"><i style={{ width: pct + '%' }} /></div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, color: 'var(--muted)' }}>
          <span>{cache.active ? 'بيتحمّل دلوقتي' : pct >= 100 ? 'كل حاجة على جهازك' : 'متوقف'} · {arNum(cache.done)} من {arNum(total)}</span>
          <span>{mb.toFixed(0)} م.ب على الجهاز</span>
        </div>
        {cache.active && cache.current && <p style={{ marginTop: 6, fontSize: 11.5, color: 'var(--gold2)' }}>بيتحمّل: {cache.current}</p>}
        <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
          {cache.active
            ? <button className="btn" onClick={pauseCache}>وقّف شوية</button>
            : cache.done < total ? <button className="btn gold" onClick={startCache}>كمّل التحميل</button> : null}
          <button className="btn danger" onClick={clearCache}>امسح اللي متحمّل</button>
        </div>
      </div>

      <div className="card">
        <div className="line">
          <div><b>حمّل على الواي فاي بس</b><small>يمنع التحميل على بيانات الموبايل</small></div>
          <button className={'switch' + (settings.wifiOnly ? ' on' : '')} onClick={() => setSettings({ wifiOnly: !settings.wifiOnly })}><i /></button>
        </div>
        <div className="line">
          <div><b>تحميل تلقائي</b><small>يبدأ لوحده أول ما تفتح التطبيق</small></div>
          <button className={'switch' + (settings.autoCache ? ' on' : '')} onClick={() => setSettings({ autoCache: !settings.autoCache })}><i /></button>
        </div>
      </div>

      {!inst.installed && (
        <div className="card">
          <h3>ثبّت التطبيق على الشاشة</h3>
          {inWebview() ? (
            <>
              <p>{webviewName() ? 'إنت جوه متصفح ' + webviewName() : 'إنت جوه متصفح تطبيق'}، ومش بيثبّت تطبيقات. انسخ اللينك وافتحه في كروم.</p>
              <button className="btn gold" style={{ width: '100%', marginTop: 10 }} onClick={copyLink}>{instCopied ? 'اتنسخ ✓' : 'انسخ اللينك'}</button>
              {instUrl && (
                <p dir="ltr" style={{ fontSize: 12, color: 'var(--muted)', marginTop: 8, textAlign: 'left', wordBreak: 'break-all' }}>{appUrl()}</p>
              )}
            </>
          ) : (
            <>
              <p>زي أي تطبيق: يفتح لوحده بدون شريط المتصفح، ويشتغل من غير نت.</p>
              <div style={{ marginTop: 10 }}>
                <button className="btn gold" style={{ width: '100%' }} onClick={goInstall}>{instWait ? '…' : 'ثبّت دلوقتي'}</button>
              </div>
              {instSteps && (
                <p style={{ fontSize: 12, color: 'var(--muted)', marginTop: 8 }}>
                  {isIOS
                    ? 'من سفاري: دوس على زرار المشاركة ⤴ تحت، وبعدين «إضافة إلى الشاشة الرئيسية» → «إضافة».'
                    : 'كروم ما عرضش نافذة التثبيت لسه. اعمل تحديث للصفحة (اسحب لتحت) وجرّب تاني.'}
                </p>
              )}
            </>
          )}
        </div>
      )}

      <div className="card">
        <h3>عن التطبيق</h3>
        <div className="line"><div><b>الفهرس</b><small>١٠٧ قصيدة و٥ تلاوات قرآنية، مجموعة من قناة الشيخ على يوتيوب ومن شوارد وساوندكلاود</small></div></div>
        <div className="line"><div><b>الصوت</b><small>التسجيلات بتتخزّن على جهازك للاستماع بدون نت، وبتتقرأ من مصدرها الأصلي. حقوق التسجيلات لأصحابها.</small></div></div>
        <div className="line"><div><b>الملفات المرفوعة</b><small>١٥ مقطع مش متاح تحميلها من يوتيوب، مرفوعة بإذن الشيخ للاستماع الشخصي.</small></div></div>
        <div className="line"><div><b>الإصدار</b><small>1.0 — نسخة أولى</small></div></div>
      </div>
      <p className="hint">اتعمل بحب لأبي عائشة · أسامة الواعظ</p>
    </>
  )
}
