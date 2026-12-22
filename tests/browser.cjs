const assert = require('node:assert/strict')
const { chromium } = require('playwright-core')
require('node:fs').mkdirSync('.local', { recursive: true })
;(async () => {
  const b = await chromium.launchPersistentContext('', {
    channel: 'chrome',
    viewport: { width: 390, height: 844 },
    headless: true,
  })
  try {
    const p = await b.newPage()
    p.setDefaultTimeout(4500)
    const errors = []
    p.on('pageerror', (e) => {
      errors.push(e.message)
      console.error(e.message)
    })
    p.on('console', (m) => {
      if (m.type() === 'error') console.error(m.text())
    })
    const click = (k) =>
      p
        .locator('[data-do="' + k + '"]:visible')
        .first()
        .click()
    const snap = (n) => p.screenshot({ path: '.local/' + n + '.png' })
    await p.goto(process.argv[2] || 'http://127.0.0.1:4280')
    await p.waitForSelector('.card')
    await p.evaluate(() => document.fonts.ready)
    await snap('list')
    assert.equal(await p.locator('.card').count(), 33)
    await click('select:essentials.tabata')
    await snap('preview')
    await click('favorite')
    await click('start')
    await click('next')
    await click('pause')
    await snap('timer')
    await p.waitForFunction(() => navigator.serviceWorker.controller !== null)
    const cdp = await p.context().newCDPSession(p)
    const { installabilityErrors } = await cdp.send('Page.getInstallabilityErrors')
    assert.deepEqual(installabilityErrors, [])
    await p.setViewportSize({ width: 568, height: 320 })
    assert.ok(
      await p.evaluate(
        () =>
          document.documentElement.scrollWidth <= 568 && document.documentElement.scrollHeight <= 320,
      ),
    )
    await p.setViewportSize({ width: 320, height: 568 })
    await p.context().setOffline(true)
    await p.reload()
    await p.waitForSelector('#pause')
    const decoded = await p.evaluate(async () => {
      const context = new AudioContext()
      const { sounds } = await (await fetch('./catalog.json')).json()
      for (const sound of sounds) {
        const clip = await fetch('./sounds/' + sound + '.wav')
        await context.decodeAudioData(await clip.arrayBuffer())
      }
      await context.close()
      return sounds.length
    })
    assert.equal(decoded, 20)
    assert.equal(await p.textContent('#phase'), 'Pause')
    await click('pause')
    assert.equal(await p.textContent('#phase'), 'Effort')
    await click('exit')
    await p.click('#yes')
    await click('back')
    await click('mine')
    assert.equal(await p.locator('.card').count(), 1)
    await click('new')
    await p.fill('[data-key="title"]', 'Test')
    await p.fill('[data-key="prepare"]', '0')
    await click('block')
    await p.fill('[data-key="blocks.0.steps.0.seconds"]', '1')
    await click('save')
    await click('start')
    await p.waitForSelector('.summary')
    await click('back')
    assert.equal(await p.locator('.card').count(), 2)
    await click('models')
    await click('select:essentials.stopwatch')
    await click('start')
    await click('next')
    await p.waitForFunction(() => document.querySelector('#digits').textContent === '00:01')
    await click('exit')
    await p.click('#yes')
    await click('back')
    await p.setViewportSize({ width: 1250, height: 800 })
    await click('select:strength.upper-body')
    await snap('desktop')
    await click('edit')
    await click('round')
    await click('append:4')
    await click('save')
    await click('back')
    await click('settings')
    assert.equal(await p.textContent('#status'), 'Disponible hors connexion')
    assert.deepEqual(errors, [])
    console.log(
      'Chrome OK : catalogue, pause, reprise hors ligne, création, fin, chrono, édition, réglages',
    )
  } finally {
    await b.close()
  }
})()
