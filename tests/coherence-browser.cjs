const assert = require('node:assert/strict')
const { chromium } = require('playwright-core')
require('node:fs').mkdirSync('.local', { recursive: true })
;(async () => {
  const b = await chromium.launchPersistentContext('', {
    channel: 'chrome',
    headless: true,
    viewport: { width: 390, height: 844 },
  })
  const p = await b.newPage()
  const errors = []
  p.on('pageerror', (e) => {
    errors.push(e.message)
    console.error(e.message)
  })
  p.setDefaultTimeout(7000)
  const click = (k) =>
    p
      .locator('[data-do="' + k + '"]:visible')
      .last()
      .click()
  const c = (k) => click('coherence:' + k)
  const snap = (k) => p.screenshot({ path: '.local/coh-' + k + '.png' })
  try {
    await p.goto(process.argv[2] || 'http://127.0.0.1:4280')
    await p.waitForFunction(() => navigator.serviceWorker.controller !== null)
    await p.context().setOffline(true)
    await p.reload()
    await click('coherence')
    await p.evaluate(() => document.fonts.ready)
    await snap('main')
    assert.equal(await p.locator('.breath-presets button').count(), 6)
    await c('preset:2')
    await c('config')
    await p.fill('[name=inhale]', '1.2')
    await p.fill('[name=exhale]', '1.6')
    await p.fill('[name=minutes]', '1')
    await p.click('#breath-form .primary')
    await click('settings:coherence')
    await p.check('[data-pref=bells]')
    await p.selectOption('#breath-theme', '0')
    assert.ok(await p.isVisible('#coherence.day'))
    await p.selectOption('#breath-theme', '1')
    await click('cancel')
    await c('toggle')
    await p.waitForSelector('#breath-phase:has-text("Expirez")')
    await snap('running')
    await click('metro')
    await click('coherence')
    assert.equal(await p.textContent('#breath-phase'), 'En pause')
    await c('toggle')
    await p.waitForTimeout(500)
    await c('stop')
    await c('save')
    await c('journal')
    await snap('journal')
    await p.click('.record')
    await p.fill('[name=seconds]', '90')
    await p.click('#edit-record .primary')
    assert.ok((await p.textContent('.record')).includes('01:30'))
    await c('home')
    await c('reminders')
    await p.fill('[name=time]', '15:02')
    await p.click('#new-reminder .primary')
    const download = p.waitForEvent('download')
    await c('calendar')
    assert.equal((await download).suggestedFilename(), 'coherence.ics')
    await c('remove:0')
    await c('home')
    await p.setViewportSize({ width: 320, height: 568 })
    await snap('small')
    assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), 320)
    await p.evaluate(() =>
      localStorage.setItem(
        'tp2.breathSession',
        JSON.stringify({ date: Date.now() - 59000, offset: 59000 }),
      ),
    )
    await p.reload()
    await click('coherence')
    await c('toggle')
    await p.waitForSelector('dialog[open] h2:has-text("enregistrée")')
    await c('journal')
    assert.equal(await p.locator('.record').count(), 2)
    await p.locator('.record').first().click()
    await p.click('button[data-do^="coherence:delete"]')
    await p.click('#yes')
    assert.equal(await p.locator('.record').count(), 1)
    await p.evaluate(async () => {
      const ctx = new AudioContext()
      for (const name of ['music', 'in', 'out', 'end']) {
        const res = await fetch('./sounds/coherence-' + name + '.mp3')
        await ctx.decodeAudioData(await res.arrayBuffer())
      }
      await ctx.close()
    })
    assert.deepEqual(errors, [])
    console.log(
      'Coherence hors ligne OK : cycle, pause, reprise, objectif, journal, calendrier et quatre pistes',
    )
  } catch (e) {
    await snap('failure')
    throw e
  } finally {
    await b.close()
  }
})()
