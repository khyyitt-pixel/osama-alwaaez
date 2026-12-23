import puppeteer from 'puppeteer-core'
import { spawn } from 'node:child_process'
const PORT = 4177
const srv = spawn('python3', ['-m', 'http.server', String(PORT), '--directory', 'dist'], { stdio: 'ignore' })
await new Promise(r => setTimeout(r, 900))
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new',
  args: ['--no-sandbox', '--disable-gpu', '--hide-scrollbars', '--autoplay-policy=no-user-gesture-required'],
  defaultViewport: { width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true } })
const page = await browser.newPage()
const wait = ms => new Promise(r => setTimeout(r, ms))
const errs = []
page.on('pageerror', e => errs.push('PAGEERROR ' + e.message))
await page.goto(`http://localhost:${PORT}/`, { waitUntil: 'load', timeout: 20000 })
await wait(2500)
await page.screenshot({ path: '/tmp/shots/20-home.png' })
await page.evaluate(() => { document.querySelector('.chips .chip:nth-child(2)')?.click() }); await wait(600)
await page.screenshot({ path: '/tmp/shots/21-list-only.png' })
await page.evaluate(() => { location.hash = '#/p/al-watan' }); await wait(1400)
await page.screenshot({ path: '/tmp/shots/22-poem.png' })
await page.evaluate(() => { document.querySelector('.actions .big')?.click() }); await wait(2600)
await page.screenshot({ path: '/tmp/shots/23-player.png' })
await page.evaluate(() => { location.hash = '#/settings' }); await wait(900)
await page.screenshot({ path: '/tmp/shots/24-settings.png' })
await page.evaluate(() => { location.hash = '#/library' }); await wait(700)
await page.screenshot({ path: '/tmp/shots/25-library.png' })
// offline
await page.setOfflineMode(true)
await page.evaluate(() => { location.hash = '#/' }); await wait(600)
await page.reload({ waitUntil: 'domcontentloaded' }).catch(() => {})
await wait(2500)
await page.screenshot({ path: '/tmp/shots/26-offline-home.png' })
const offRows = await page.$$eval('.list .row', e => e.length)
const offState = await page.evaluate(() => ({ caches: 'x', title: document.title, chips: document.querySelectorAll('.chip').length }))
console.log(JSON.stringify({ offRows, offState, errs }, null, 2))
await browser.close(); srv.kill()
