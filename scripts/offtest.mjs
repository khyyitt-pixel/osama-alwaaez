import puppeteer from 'puppeteer-core'
import { spawn } from 'node:child_process'
const PORT = 4176
const srv = spawn('python3', ['-m', 'http.server', String(PORT), '--directory', 'dist'], { stdio: 'ignore' })
await new Promise(r => setTimeout(r, 900))
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new',
  args: ['--no-sandbox', '--disable-gpu', '--hide-scrollbars', '--autoplay-policy=no-user-gesture-required'],
  defaultViewport: { width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true } })
const page = await browser.newPage()
const wait = ms => new Promise(r => setTimeout(r, ms))
await page.goto(`http://localhost:${PORT}/`, { waitUntil: 'load', timeout: 20000 })
await wait(2500)
const firstId = await page.$eval('.list .row', el => el.getAttribute('data-id'))
// cache only this one via debug
await page.evaluate(() => { location.hash = '#/debug' }); await wait(500)
await page.evaluate(() => { [...document.querySelectorAll('button')].find(b => b.textContent.includes('cache shawared'))?.click() }); await wait(6000)
const dbg = await page.evaluate(() => document.querySelector('pre')?.innerText?.slice(0, 260))
// clear the rest so we know it plays from the one cached file
await page.evaluate(async () => { const c = await caches.open('waaez-audio-v2'); const ks = await c.keys(); for (const k of ks) if (!k.url.includes(document.querySelector('pre')?.innerText?.split('testing ')[1]?.split('\n')[0]?.slice(-60) || 'zzz')) {} })
const cachedKeys = await page.evaluate(async () => { const c = await caches.open('waaez-audio-v2'); const k = await c.keys(); return k.map(x => x.url) })
await page.setOfflineMode(true)
await page.reload({ waitUntil: 'domcontentloaded' }).catch(() => {})
await wait(2200)
await page.screenshot({ path: '/tmp/shots/10-offline-home.png' })
const homeRows = await page.$$eval('.list .row', e => e.length)
await page.evaluate(id => { location.hash = '#/p/' + id }, firstId)
await wait(1500)
await page.evaluate(() => { document.querySelector('.actions .big')?.click() })
await wait(4000)
const st = await page.evaluate(() => {
  const a = document.getElementById('waaez-audio')
  return { found: !!a, src: a?.currentSrc || '', t: a?.currentTime, paused: a?.paused, ready: a?.readyState, err: a?.error?.code || 0, dur: a?.duration }
})
await page.screenshot({ path: '/tmp/shots/11-offline-play.png' })
console.log(JSON.stringify({ firstId, dbg, cachedKeys, homeRows, st }, null, 2))
await browser.close(); srv.kill()
