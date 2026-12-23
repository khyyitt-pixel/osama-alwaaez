import puppeteer from 'puppeteer-core'
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new',
  args: ['--no-sandbox','--disable-gpu','--autoplay-policy=no-user-gesture-required','--hide-scrollbars'],
  defaultViewport: { width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true } })
const page = await b.newPage()
const errs = []; page.on('pageerror', e => errs.push('PAGEERROR ' + e.message))
page.on('console', m => { if (m.type()==='error') errs.push('CONSOLE ' + m.text().slice(0,120)) })
const wait = ms => new Promise(r => setTimeout(r, ms))
const out = {}

await page.goto('https://osama-alwaaez.vercel.app/?qa=1', { waitUntil: 'load', timeout: 30000 })
await wait(7000)
out.home = await page.evaluate(() => ({
  rows: document.querySelectorAll('.list .row').length,
  chips: [...document.querySelectorAll('.chips .chip')].map(c => c.textContent.replace(/\s+/g,' ').trim()).slice(0,4),
  install: !!document.querySelector('.installbar'),
  stats: [...document.querySelectorAll('.stat b')].map(x=>x.textContent),
}))

// search
await page.type('.search input', 'بسامة'); await wait(900)
out.search = await page.evaluate(() => [...document.querySelectorAll('.list .row .meta b')].map(x=>x.textContent).slice(0,3))
await page.evaluate(() => { const i=document.querySelector('.search input'); i.value=''; i.dispatchEvent(new Event('input',{bubbles:true})) }); await wait(600)

// filter sheet
await page.evaluate(() => { document.querySelector('.top .iconbtn')?.click() }); await wait(800)
out.filter = await page.evaluate(() => ({ sheet: !!document.querySelector('.sheet'), groups: [...document.querySelectorAll('.fgroup h4')].map(h=>h.textContent) }))
await page.evaluate(() => { [...document.querySelectorAll('.sheet .chip')].find(c=>c.textContent.includes('المتنبي'))?.click() }); await wait(700)
await page.evaluate(() => { [...document.querySelectorAll('.sheet .btn')].find(b=>b.textContent.includes('تمام'))?.click() }); await wait(700)
out.afterFilter = await page.evaluate(() => ({ rows: document.querySelectorAll('.list .row').length, head: document.querySelector('.sectionhead h2')?.textContent }))
await page.evaluate(() => { [...document.querySelectorAll('.chips .chip')].find(c=>c.textContent.includes('مسح'))?.click() }); await wait(500)

// play first audio poem
const firstId = await page.$eval('.list .row', el => el.dataset.id)
await page.evaluate(() => { document.querySelector('.list .row .pbtn')?.click() }); await wait(4000)
out.play = await page.evaluate(() => { const a=document.getElementById('waaez-audio'); return { id: !!a, t: a?.currentTime, paused: a?.paused, dur: a?.duration, sheet: !!document.querySelector('.sheet'), verse: (document.querySelector('.curverse')?.innerText||'').slice(0,40) } })
await page.screenshot({ path: '/downloads/qa-player.png' })
await page.evaluate(() => { document.querySelector('.sheet .bg')?.click() }); await wait(500)

// favourite + playlist
await page.evaluate(() => { document.querySelector('.list .row .heart')?.click() }); await wait(600)
out.fav = await page.evaluate(() => JSON.parse(localStorage.getItem('waaez.fav')||'[]'))
await page.evaluate(() => { location.hash = '#/library' }); await wait(1200)
await page.evaluate(() => {
  const inp = document.querySelector('.card input')
  const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype,'value').set
  setter.call(inp,'تجربة'); inp.dispatchEvent(new Event('input',{bubbles:true}))
  ;[...document.querySelectorAll('.card .btn')].find(b=>b.textContent.trim()==='أضف')?.click()
}); await wait(1200)
out.playlists = await page.evaluate(() => JSON.parse(localStorage.getItem('waaez.pl')||'[]').map(p=>p.name))

// youtube-only poem
await page.evaluate(() => { location.hash = '#/p/x-ma-lil-muniyya' }); await wait(1500)
out.ytPoem = await page.evaluate(() => ({
  badge: document.querySelector('.facts')?.innerText.replace(/\n/g,' | '),
  cta: document.querySelector('.actions .big')?.textContent.trim(),
  href: document.querySelector('.actions .big')?.getAttribute('href'),
}))
await page.screenshot({ path: '/downloads/qa-ytpoem.png' })

// settings pause/resume
await page.evaluate(() => { location.hash = '#/settings' }); await wait(1500)
out.settings = await page.evaluate(() => ({ progress: document.querySelector('.progress + div')?.innerText.replace(/\n/g,' '), buttons: [...document.querySelectorAll('.card .btn')].map(b=>b.textContent.trim()).slice(0,4) }))
await page.evaluate(() => { [...document.querySelectorAll('.btn')].find(b=>b.textContent.includes('وقّف'))?.click() }); await wait(1200)
out.paused = await page.evaluate(() => document.body.innerText.includes('متوقف'))
await page.evaluate(() => { [...document.querySelectorAll('.btn')].find(b=>b.textContent.includes('كمّل'))?.click() }); await wait(1500)
out.resumed = await page.evaluate(() => document.body.innerText.includes('بيتحمّل'))

out.errs = errs.slice(0, 8)
console.log(JSON.stringify(out, null, 2))
await b.close()
