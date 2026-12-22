const assert = require('node:assert/strict')
const { chromium } = require('playwright-core')
require('node:fs').mkdirSync('.local', { recursive: true })
;(async () => {
  const b = await chromium.launchPersistentContext('', {
    channel: 'chrome',
    headless: true,
    viewport: { width: 390, height: 844 },
  })
  try {
    const p = await b.newPage()
    const errors = []
    p.on('pageerror', (e) => {
      errors.push(e.message)
      console.error(e.message)
    })
    p.setDefaultTimeout(5000)
    const click = (name) =>
      p
        .locator('[data-do="' + name + '"]:visible')
        .first()
        .click()
    const snap = (name) => p.screenshot({ path: '.local/' + name + '.png' })
    await p.goto(process.argv[2] || 'http://127.0.0.1:4280')
    await click('metro')
    await p.waitForFunction(() => navigator.serviceWorker.controller !== null)
    await p.evaluate(() => document.fonts.ready)
    await snap('metro')
    assert.equal(await p.textContent('#cadence-value'), '180')
    await p.context().setOffline(true)
    await p.reload()
    await click('metro')
    await click('metro:more')
    await click('metro:double')
    await click('settings:metro')
    await p.click('[data-tone="3"]')
    await p.click('#metro-listen')
    await p.waitForSelector('#beats[data-beat=b]')
    await p.click('#metro-listen')
    await p.check('[data-pref=gain]')
    await p.fill('#metro-volume', '45')
    await p.check('[data-pref=light]')
    await click('cancel')
    await click('metro:add')
    await p.fill('[name=minutes]', '0')
    await p.click('#metro-custom .primary')
    assert.ok(await p.textContent('#metro-custom small'))
    await p.fill('[name=minutes]', '1')
    await p.click('#metro-custom .primary')
    assert.ok(await p.isVisible('#metro.day'))
    await click('metro:toggle')
    await p.waitForFunction(() => document.querySelector('#metro-time').textContent === '00:00:01')
    await snap('metro-day')
    await click('metro:more')
    await click('models')
    await click('select:essentials.tabata')
    await click('start')
    await click('metro:toggle')
    assert.equal(await p.textContent('#pause'), '')
    assert.equal(await p.getAttribute('#pause', 'aria-label'), 'Pause')
    await click('exit')
    await p.click('#yes')
    await click('back')
    await click('metro')
    assert.equal(await p.textContent('#metro-toggle'), 'Reprendre')
    await click('metro:stop')
    await p.reload()
    await click('metro')
    assert.equal(await p.inputValue('#target'), '1')
    await click('settings:metro')
    assert.equal(await p.inputValue('#metro-volume'), '45')
    await click('cancel')
    assert.equal(await p.inputValue('#cadence'), '184')
    await p.setViewportSize({ width: 320, height: 568 })
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= 320))
    await snap('metro-small')
    await p.evaluate(() => localStorage.setItem('tp2.metroTime', '59.35'))
    await p.reload()
    await click('metro')
    await click('metro:toggle')
    await p.waitForSelector('body.beating')
    await p.waitForSelector('body:not(.beating)')
    assert.equal(await p.textContent('#metro-time'), '00:00:00')
    assert.match(await p.textContent('#notice'), /atteinte/)
    await click('metro:remove')
    assert.equal(await p.inputValue('#target'), '0')
    const count = await p.evaluate(async () => {
      const { makeLoop } = await import('./pages/metronome/beat.js')
      let count = 0
      for (let mode = 1; mode <= 6; mode++) {
        const ctx = new OfflineAudioContext(2, 44100 * 2, 44100)
        const clips = await Promise.all(
          ['a', 'b'].map(async (suffix) =>
            ctx.decodeAudioData(
              await (await fetch('./sounds/metro' + mode + suffix + '.wav')).arrayBuffer(),
            ),
          ),
        )
        const { node, period } = makeLoop(ctx, { cadence: 180, double: true }, clips)
        node.connect(ctx.destination)
        node.start()
        const data = (await ctx.startRendering()).getChannelData(0)
        for (let i = 0; i < 6; i++) {
          const step = data.slice(i * 14700, (i + 1) * 14700)
          if (step.some((v) => Math.abs(v) > 0.001)) count++
        }
      }
      return count
    })
    assert.equal(count, 36)
    assert.deepEqual(errors, [])
    console.log('Chrome hors ligne OK : 6 paires, 36 pas rendus, objectif, volume, reprise et Tabata')
  } finally {
    await b.close()
  }
})()
