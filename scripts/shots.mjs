import puppeteer from 'puppeteer-core'
import { spawn } from 'node:child_process'
const PORT = 4175
const srv = spawn('python3', ['-m', 'http.server', String(PORT), '--directory', 'dist'], { stdio: 'ignore' })
await new Promise(r => setTimeout(r, 1000))
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new',
  args: ['--no-sandbox', '--disable-gpu', '--hide-scrollbars', '--autoplay-policy=no-user-gesture-required'],
  defaultViewport: { width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true } })
const page = await browser.newPage()
const logs = []
page.on('console', m => { if (m.type() === 'error') logs.push('E: ' + m.text().slice(0, 160)) })
page.on('pageerror', e => logs.push('PAGEERROR: ' + e.message))
const wait = ms => new Promise(r => setTimeout(r, ms))
const shot = async n => { await page.screenshot({ path: `/tmp/shots/${n}.png` }); }

await page.goto(`http://localhost:${PORT}/`, { waitUntil: 'load', timeout: 20000 })
await wait(2500)
await shot('01-home')
const sw = await page.evaluate(async () => {
  const ready = await Promise.race([navigator.serviceWorker.ready.then(() => true), new Promise(r => setTimeout(() => r(false), 4000))])
  return { ready, controller: !!navigator.serviceWorker.controller, caches: await caches.keys() }
})

await page.type('.search input', 'متنبي'); await wait(500); await shot('02-search')
const searchCount = await page.$$eval('.list .row', e => e.length)
await page.evaluate(() => { const i = document.querySelector('.search input'); i.value = ''; i.dispatchEvent(new Event('input', { bubbles: true })) }); await wait(400)

await page.evaluate(() => { location.hash = '#/p/al-watan' }); await wait(1500); await shot('03-poem')
const verses = await page.$$eval('.bayt', e => e.length)

await page.evaluate(() => { document.querySelector('.actions .big')?.click() }); await wait(3000); await shot('04-player')
const play = await page.evaluate(() => {
  const a = document.querySelector('audio')
  return { hasEl: !!a, src: a?.currentSrc || '', t: a?.currentTime, paused: a?.paused, dur: a?.duration, err: a?.error?.code || 0, sheet: !!document.querySelector('.sheet') }
})

await page.evaluate(() => { location.hash = '#/settings' }); await wait(900); await shot('05-settings')
await page.evaluate(() => { location.hash = '#/library' }); await wait(700); await shot('06-library')

// force-cache one poem from the debug page, then test offline playback
await page.evaluate(() => { location.hash = '#/debug' }); await wait(600)
await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find(x => x.textContent.includes('cache shawared')); b?.click() }); await wait(7000)
const dbg = await page.evaluate(() => document.querySelector('pre')?.innerText?.slice(0, 300))
const cacheKeys = await page.evaluate(async () => { const c = await caches.open('waaez-audio-v2'); const k = await c.keys(); return k.length })

await page.setOfflineMode(true)
await page.reload({ waitUntil: 'domcontentloaded' }).catch(e => logs.push('reload:' + e.message))
await wait(2000); await shot('07-offline-home')
const off = await page.evaluate(() => ({ rows: document.querySelectorAll('.list .row').length }))
await page.evaluate(() => { location.hash = '#/p/al-watan' }); await wait(1500); await shot('08-offline-poem')
const offPoem = await page.evaluate(() => ({ verses: document.querySelectorAll('.bayt').length }))
await page.evaluate(() => { document.querySelector('.actions .big')?.click() }); await wait(3500)
const offPlay = await page.evaluate(() => {
  const a = document.querySelector('audio')
  return { src: a?.currentSrc || '', t: a?.currentTime, paused: a?.paused, err: a?.error?.code || 0, errMsg: a?.error?.message || '', readyState: a?.readyState }
})
await shot('09-offline-player')

console.log(JSON.stringify({ sw, searchCount, verses, play, dbg, cacheKeys, off, offPoem, offPlay, logs: logs.slice(0, 12) }, null, 2))
await browser.close(); srv.kill()
