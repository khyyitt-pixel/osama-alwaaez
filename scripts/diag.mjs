import puppeteer from 'puppeteer-core'
import { spawn } from 'node:child_process'
const PORT = 4174
const srv = spawn('python3', ['-m', 'http.server', String(PORT), '--directory', 'dist'], { stdio: 'ignore' })
await new Promise(r => setTimeout(r, 1000))
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new',
  args: ['--no-sandbox', '--disable-gpu'], defaultViewport: { width: 390, height: 844, isMobile: true, hasTouch: true } })
const page = await browser.newPage()
const logs = []
page.on('console', m => logs.push(m.type() + ': ' + m.text()))
page.on('pageerror', e => logs.push('PAGEERROR: ' + e.message))
page.on('requestfailed', r => logs.push('REQFAIL: ' + r.url() + ' ' + r.failure()?.errorText))
await page.goto(`http://localhost:${PORT}/`, { waitUntil: 'load', timeout: 15000 })
await new Promise(r => setTimeout(r, 2000))
const info = await page.evaluate(async () => {
  const out = { hasSW: 'serviceWorker' in navigator, regs: [], ready: false }
  try {
    const regs = await navigator.serviceWorker.getRegistrations()
    out.regs = regs.map(r => ({ scope: r.scope, active: !!r.active, installing: !!r.installing, waiting: !!r.waiting }))
  } catch (e) { out.err = String(e) }
  out.ready = await Promise.race([navigator.serviceWorker.ready.then(() => true), new Promise(r => setTimeout(() => r(false), 3000))])
  out.controller = !!navigator.serviceWorker.controller
  out.caches = await caches.keys()
  return out
})
console.log(JSON.stringify(info, null, 2))
console.log(logs.join('\n'))
await browser.close(); srv.kill()
