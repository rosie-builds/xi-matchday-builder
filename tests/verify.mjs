import puppeteer from 'puppeteer-core'
import fs from 'node:fs'
import path from 'node:path'

const BASE = process.env.BASE_URL || 'http://127.0.0.1:4173/'
const SHOTS = new URL('../shots/', import.meta.url).pathname
const results = []
const ok = (name, extra = '') => {
  results.push({ name, pass: true, extra })
  console.log('PASS', name, extra)
}
const fail = (name, extra = '') => {
  results.push({ name, pass: false, extra })
  console.log('FAIL', name, extra)
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

// the store debounces its localStorage write, so wait for the chip to settle
const waitSaved = async (page) => {
  await sleep(220)
  return page.waitForFunction(
    () => {
      const chip = document.querySelector('.save-chip')
      return chip && !chip.classList.contains('is-dirty')
    },
    { timeout: 5000 },
  )
}

async function setInput(page, sel, value) {
  await page.evaluate(
    (selector, val) => {
      const el = document.querySelector(selector)
      if (!el) throw new Error('missing ' + selector)
      const proto = el.tagName === 'SELECT' ? window.HTMLSelectElement.prototype : window.HTMLInputElement.prototype
      const setter = Object.getOwnPropertyDescriptor(proto, 'value').set
      setter.call(el, val)
      el.dispatchEvent(new Event('input', { bubbles: true }))
      el.dispatchEvent(new Event('change', { bubbles: true }))
    },
    sel,
    value,
  )
}

const readState = (page) =>
  page.evaluate(() => JSON.parse(localStorage.getItem('xi.matchday.v1') || 'null'))

const activeSquad = async (page) => {
  const st = await readState(page)
  return st.squads.find((s) => s.id === st.activeId)
}

async function main() {
  const browser = await puppeteer.launch({
    executablePath: '/usr/bin/google-chrome',
    headless: 'new',
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--font-render-hinting=none', '--lang=ar'],
    defaultViewport: { width: 1440, height: 1000, deviceScaleFactor: 2 },
  })
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push('console: ' + m.text())
  })

  const cdp = await page.createCDPSession()
  await cdp.send('Browser.setDownloadBehavior', {
    behavior: 'allow',
    downloadPath: '/tmp/xi-downloads',
    eventsEnabled: true,
  })

  await page.goto(BASE, { waitUntil: 'networkidle0' })
  await page.waitForSelector('.pitch')
  await page.evaluate(() => localStorage.clear())
  await page.reload({ waitUntil: 'networkidle0' })
  await page.waitForSelector('[data-testid="token-p0"]')

  // fonts actually loaded?
  const fontsReady = await page.evaluate(async () => {
    await Promise.all([
      document.fonts.load('400 20px Anton'),
      document.fonts.load('400 20px Almarai'),
      document.fonts.load('800 20px Almarai'),
      document.fonts.load('800 20px "Noto Kufi Arabic"'),
    ])
    await document.fonts.ready
    return {
      anton: document.fonts.check('400 20px Anton'),
      almarai: document.fonts.check('800 20px Almarai'),
      kufi: document.fonts.check('800 20px "Noto Kufi Arabic"'),
    }
  })
  fontsReady.anton && fontsReady.almarai && fontsReady.kufi
    ? ok('fonts loaded', JSON.stringify(fontsReady))
    : fail('fonts loaded', JSON.stringify(fontsReady))

  // RTL + Arabic first
  const dir = await page.evaluate(() => document.documentElement.dir)
  dir === 'rtl' ? ok('arabic RTL default') : fail('arabic RTL default', dir)

  await page.screenshot({ path: path.join(SHOTS, '01-empty.png'), fullPage: true })

  // ---- add players through the editor ----
  await page.click('[data-testid="token-p9"]')
  await page.waitForSelector('[data-testid="player-editor"]')
  await setInput(page, '[data-testid="player-name"]', 'محمد صلاح')
  await setInput(page, '[data-testid="player-number"]', '10')
  await page.click('[data-testid="editor-done"]')
  await waitSaved(page)
  let squad = await activeSquad(page)
  squad.players[9].name === 'محمد صلاح' && squad.players[9].number === 10
    ? ok('typed a player name + number from the pitch')
    : fail('typed a player name + number', JSON.stringify(squad.players[9]))

  // ---- upload a photo through the crop step ----
  await page.click('[data-testid="token-p4"]')
  await page.waitForSelector('[data-testid="player-editor"]')
  await setInput(page, '[data-testid="player-name"]', 'زياد')
  const input = await page.$('[data-testid="photo-input"]')
  await input.uploadFile('/home/sandbox/builds/xi/tests/fixture-face.png')
  await page.waitForSelector('.crop-stage', { timeout: 5000 })
  await sleep(250)
  await page.screenshot({ path: path.join(SHOTS, '03-crop.png') })
  await page.click('.crop-sheet .btn-primary')
  await sleep(300)
  const photoOk = await page.evaluate(() => {
    const img = document.querySelector('[data-testid="photo-preview"] img')
    return img ? img.src.slice(0, 22) : null
  })
  photoOk && photoOk.startsWith('data:image/jpeg')
    ? ok('photo uploaded and cropped to a circle', photoOk)
    : fail('photo uploaded and cropped', String(photoOk))
  await page.screenshot({ path: path.join(SHOTS, '04-editor.png') })
  await page.click('[data-testid="editor-done"]')
  await sleep(200)

  // ---- quick fill the rest + team identity ----
  await page.click('[data-testid="quick-fill"]')
  await setInput(page, '[data-testid="team-name"]', 'نجوم المحلة')
  await setInput(page, '[data-testid="team-short"]', 'NSM')
  await waitSaved(page)
  squad = await activeSquad(page)
  const filled = squad.players.filter((p) => p.name.trim()).length
  filled === 11 ? ok('all eleven players named') : fail('all eleven players named', String(filled))

  // ---- drag a player ----
  const before = (await activeSquad(page)).players[7]
  const box = await page.$eval('[data-testid="token-p7"]', (el) => {
    const r = el.getBoundingClientRect()
    return { x: r.x + r.width / 2, y: r.y + r.height / 2 }
  })
  await page.mouse.move(box.x, box.y)
  await page.mouse.down()
  for (let i = 1; i <= 8; i++) {
    await page.mouse.move(box.x - i * 9, box.y - i * 5)
    await sleep(16)
  }
  await page.mouse.up()
  await waitSaved(page)
  const after = (await activeSquad(page)).players[7]
  const moved = Math.abs(after.x - before.x) > 2 || Math.abs(after.y - before.y) > 2
  moved
    ? ok('dragged a player on the pitch', `${before.x.toFixed(1)},${before.y.toFixed(1)} -> ${after.x.toFixed(1)},${after.y.toFixed(1)}`)
    : fail('dragged a player on the pitch', JSON.stringify({ before, after }))

  // dragging must not have opened the editor
  const editorOpen = await page.$('[data-testid="player-editor"]')
  !editorOpen ? ok('drag did not open the editor') : fail('drag did not open the editor')

  await page.screenshot({ path: path.join(SHOTS, '02-filled.png'), fullPage: true })

  // ---- switch formation ----
  await page.click('[data-testid="formation-4-4-2"]')
  await waitSaved(page)
  squad = await activeSquad(page)
  const tokens = await page.$$('.token')
  const p7 = squad.players[7]
  squad.formation === '4-4-2' && tokens.length === 11 && p7.name === after.name
    ? ok('switched to 4-4-2, kept all 11 players', `p7 ${p7.position} @ ${p7.x.toFixed(0)},${p7.y.toFixed(0)}`)
    : fail('switched to 4-4-2', JSON.stringify({ formation: squad.formation, tokens: tokens.length }))
  await page.screenshot({ path: path.join(SHOTS, '05-442.png'), fullPage: true })

  // ---- export the poster ----
  await page.evaluate(() => {
    window.__xiLastExport = null
  })
  await page.click('[data-testid="export-poster"]')
  await page.waitForFunction(() => window.__xiLastExport && window.__xiLastExport.dataURL, { timeout: 20000 })
  const poster = await page.evaluate(() => window.__xiLastExport)
  fs.writeFileSync(path.join(SHOTS, '06-poster.png'), Buffer.from(poster.dataURL.split(',')[1], 'base64'))
  poster.width === 2160 && poster.height === 2700
    ? ok('poster exported', `${poster.width}x${poster.height} ${poster.filename}`)
    : fail('poster exported', JSON.stringify(poster).slice(0, 120))

  // ---- export the squad list ----
  await page.evaluate(() => {
    window.__xiLastExport = null
  })
  await page.click('[data-testid="export-list"]')
  await page.waitForFunction(() => window.__xiLastExport && window.__xiLastExport.dataURL, { timeout: 20000 })
  const list = await page.evaluate(() => window.__xiLastExport)
  fs.writeFileSync(path.join(SHOTS, '07-squad-list.png'), Buffer.from(list.dataURL.split(',')[1], 'base64'))
  list.width === 2160 ? ok('squad list exported', list.filename) : fail('squad list exported')

  // ---- english switch ----
  await page.click('.lang-btn')
  await sleep(400)
  const en = await page.evaluate(() => ({
    dir: document.documentElement.dir,
    title: document.querySelector('.stage-team h1').textContent,
    btn: document.querySelector('[data-testid="export-poster"]').textContent,
  }))
  en.dir === 'ltr' && /Export/.test(en.btn) ? ok('english switch', JSON.stringify(en)) : fail('english switch', JSON.stringify(en))
  await page.screenshot({ path: path.join(SHOTS, '08-english.png'), fullPage: true })
  await page.click('.lang-btn')
  await sleep(300)

  // ---- persistence ----
  await page.reload({ waitUntil: 'networkidle0' })
  await page.waitForSelector('.pitch')
  const persisted = await page.evaluate(() => ({
    name: document.querySelector('[data-testid="team-name"]').value,
    rows: document.querySelectorAll('.squad-row').length,
    formation: document.querySelector('.stage-meta .tag').textContent,
  }))
  persisted.name === 'نجوم المحلة' && persisted.rows === 11
    ? ok('squad saved locally and restored after reload', JSON.stringify(persisted))
    : fail('squad restored after reload', JSON.stringify(persisted))

  // ---- second squad ----
  await page.click('[data-testid="new-squad"]')
  await sleep(300)
  const st = await readState(page)
  st.squads.length === 2 ? ok('created a second squad', String(st.squads.length)) : fail('created a second squad')

  // ---- mobile layout ----
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 })
  await page.reload({ waitUntil: 'networkidle0' })
  await page.waitForSelector('.pitch')
  await sleep(400)
  await page.screenshot({ path: path.join(SHOTS, '09-mobile.png'), fullPage: true })
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
  overflow <= 1 ? ok('mobile layout has no sideways scroll', `${overflow}px`) : fail('mobile overflow', `${overflow}px`)

  // phone export
  await page.evaluate(() => {
    window.__xiLastExport = null
  })
  await page.click('[data-testid="export-poster"]')
  await page.waitForFunction(() => window.__xiLastExport && window.__xiLastExport.dataURL, { timeout: 20000 })
  const phonePoster = await page.evaluate(() => window.__xiLastExport)
  fs.writeFileSync(path.join(SHOTS, '10-poster-empty-squad.png'), Buffer.from(phonePoster.dataURL.split(',')[1], 'base64'))
  ok('poster export works on a phone viewport (empty squad)', `${phonePoster.width}x${phonePoster.height}`)

  if (errors.length) fail('console/page errors', errors.join(' | ').slice(0, 400))
  else ok('no console or page errors')

  await browser.close()
  const failed = results.filter((r) => !r.pass)
  console.log(`\n${results.length - failed.length}/${results.length} checks passed`)
  fs.writeFileSync(path.join(SHOTS, 'verify-results.json'), JSON.stringify(results, null, 2))
  if (failed.length) process.exit(1)
}

main().catch((e) => {
  console.error('VERIFY CRASHED', e)
  process.exit(2)
})
