import puppeteer from 'puppeteer-core'
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new',
  args: ['--no-sandbox','--disable-gpu','--autoplay-policy=no-user-gesture-required'],
  defaultViewport: { width: 390, height: 844, isMobile: true, hasTouch: true } })
const page = await browser.newPage()
const errs=[]; page.on('pageerror', e=>errs.push(e.message))
await page.goto('https://osama-alwaaez.vercel.app/?sync=1', { waitUntil: 'load', timeout: 30000 })
await new Promise(r=>setTimeout(r, 9000))
const sess = await page.evaluate(() => {
  const k = Object.keys(localStorage).find(k => k.includes('auth-token'))
  return { hasSession: !!k, keys: Object.keys(localStorage) }
})
// favourite the first poem
await page.evaluate(() => { const b = document.querySelector('.list .row .heart'); b && b.click() })
await new Promise(r=>setTimeout(r, 4000))
const fav = await page.evaluate(() => JSON.parse(localStorage.getItem('waaez.fav') || '[]'))
console.log(JSON.stringify({ sess, fav, errs }, null, 2))
await browser.close()
