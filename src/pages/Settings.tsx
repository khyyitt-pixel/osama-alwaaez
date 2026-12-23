import { useEffect, useState } from 'react'
import { useApp } from '../lib/store'
import { Ic } from '../components/Icons'
import { arNum } from '../lib/text'

export default function SettingsPage() {
  const { cache, settings, setSettings, clearCache, startCache, pauseCache, poems } = useApp()
  const [installEvt, setInstallEvt] = useState<any>(null)
  const [installed, setInstalled] = useState(false)
  const total = poems.filter(p => p.a).length
  const pct = total ? Math.round((cache.done / total) * 100) : 0
  const mb = (cache.bytes / (1024 * 1024))

  useEffect(() => {
    const h = (e: any) => { e.preventDefault(); setInstallEvt(e) }
    window.addEventListener('beforeinstallprompt', h)
    if (matchMedia('(display-mode: standalone)').matches) setInstalled(true)
    return () => window.removeEventListener('beforeinstallprompt', h)
  }, [])

  return (
    <>
      <div className="top">
        <div className="mark"><svg viewBox="0 0 24 24" fill="none" stroke="var(--gold2)" strokeWidth="1.4"><path d="M12 3c3.5 3 5.5 6 5.5 9S15.5 18 12 21c-3.5-3-5.5-6-5.5-9S8.5 6 12 3Z" /><circle cx="12" cy="12" r="1.6" fill="var(--gold2)" stroke="none" /></svg></div>
        <div className="brand"><b>الإعدادات</b><span>التحميل والتطبيق</span></div>
      </div>

      <div className="card">
        <h3>الاستماع بدون نت</h3>
        <p>التطبيق بينزّل الإلقاءات على جهازك لوحده، من غير ما تدوس على حاجة. أول ما تفتح التطبيق بيبدأ بليستتك الأول وبعدين الباقي.</p>
        <div className="progress"><i style={{ width: pct + '%' }} /></div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, color: 'var(--muted)' }}>
          <span>{cache.active ? 'بيتحمّل دلوقتي' : pct >= 100 ? 'كل حاجة على جهازك' : 'متوقف'} · {arNum(cache.done)} من {arNum(total)}</span>
          <span>{mb.toFixed(0)} م.ب على الجهاز</span>
        </div>
        {cache.active && cache.current && <p style={{ marginTop: 6, fontSize: 11.5, color: 'var(--gold2)' }}>بيتحمّل: {cache.current}</p>}
        <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
          {cache.active
            ? <button className="btn" onClick={pauseCache}>وقّف شوية</button>
            : <button className="btn gold" onClick={startCache}>كمّل التحميل</button>}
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

      {!installed && (
        <div className="card">
          <h3>ثبّت التطبيق على الشاشة</h3>
          <p>زي أي تطبيق: يفتح لوحده بدون شريط المتصفح، ويشتغل من غير نت.</p>
          <div style={{ marginTop: 10 }}>
            {installEvt
              ? <button className="btn gold" onClick={async () => { installEvt.prompt(); setInstallEvt(null) }}>ثبّت دلوقتي</button>
              : <p style={{ fontSize: 12, color: 'var(--muted)' }}>من قائمة المتصفح (⋮) اختار «إضافة إلى الشاشة الرئيسية».</p>}
          </div>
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
