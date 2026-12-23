const assert = require('node:assert/strict')
const { chromium } = require('playwright-core')
require('node:fs').mkdirSync('.local', { recursive: true })
;(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true })
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } })
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.setDefaultTimeout(5000)
    const click = (key) =>
      page
        .locator('[data-do="' + key + '"]:visible')
        .first()
        .click()
    const panel = (id) => click('settings:' + id)
    const close = async () => {
      await page.keyboard.press('Escape')
      await page.waitForSelector('dialog', { state: 'hidden' })
    }
    const snap = (name) => page.screenshot({ path: '.local/' + name + '.png', animations: 'disabled' })
    const fits = async () => {
      const bad = await page.evaluate(() =>
        Array.from(document.querySelectorAll('html,.scroll,dialog[open],nav,.panel-content'))
          .filter((el) => el.scrollWidth > el.clientWidth + 1)
          .map((el) => el.outerHTML.slice(0, 70)),
      )
      assert.deepEqual(bad, [])
    }
    // Simulate the session API only. Chrome still decodes and plays real cues.
    await page.addInitScript(() => {
      const play = HTMLMediaElement.prototype.play
      HTMLMediaElement.prototype.play = function () {
        window.player = this
        return play.call(this)
      }
      // Wait for the preview to finish before changing the audio policy.
      const start = AudioBufferSourceNode.prototype.start
      AudioBufferSourceNode.prototype.start = function (...args) {
        this.addEventListener(
          'ended',
          () => {
            window.cueEnded = true
          },
          { once: true },
        )
        return start.apply(this, args)
      }
      const changes = []
      let type = 'auto'
      Object.defineProperty(navigator, 'audioSession', {
        value: {
          changes,
          get type() {
            return type
          },
          set type(value) {
            type = value
            changes.push(value)
          },
        },
      })
    })
    await page.goto(process.argv[2] || 'http://127.0.0.1:4280/')
    await page.waitForFunction(() => navigator.serviceWorker.controller !== null)
    await page.context().setOffline(true)
    await click('settings')
    await page.evaluate(() => document.fonts.ready)
    await snap('settings')
    assert.equal(await page.locator('.preference-row').count(), 4)
    const mix = page.locator('[data-pref=mixMusic]')
    assert.ok(await mix.isChecked())
    await page.uncheck('[data-pref=awake]')
    await panel('timers')
    assert.deepEqual(await page.evaluate(() => navigator.audioSession.changes), ['ambient'])
    await page.click('.listen')
    await page.fill('[data-pref=volume]', '35')
    await page.check('[data-pref=voice]')
    await snap('timers-panel')
    await close()
    await page.waitForSelector('.preference-row:has-text("35 %")')
    await page.waitForFunction(() => window.cueEnded)
    assert.deepEqual(await page.evaluate(() => navigator.audioSession.changes), ['ambient'])
    await mix.uncheck()
    await panel('timers')
    await page.click('.listen')
    await page.waitForFunction(() => navigator.audioSession.changes.length >= 4)
    assert.deepEqual(await page.evaluate(() => navigator.audioSession.changes), [
      'ambient',
      'auto',
      'playback',
      'auto',
    ])
    await close()
    await panel('metro')
    await page.click('[data-tone="4"]')
    await page.check('[data-pref=gain]')
    await page.fill('#metro-volume', '60')
    await snap('metro-panel')
    await close()
    await panel('coherence')
    await page.uncheck('[data-pref=music]')
    await snap('coherence-panel')
    await close()
    await panel('pace')
    await page.selectOption('#default-split', '1000')
    await close()
    await page.reload()
    await panel('timers')
    assert.equal(await page.inputValue('[data-pref=volume]'), '35')
    assert.ok(await page.isChecked('[data-pref=voice]'))
    await page.uncheck('[data-pref=voice]')
    await close()
    await click('select:essentials.tabata')
    await click('start')
    const mode = () => page.evaluate(() => navigator.audioSession.type)
    const waitForPlayback = () =>
      page.waitForFunction(() => window.player?.duration > 1 && !player.paused && player.currentTime > 0)
    await waitForPlayback()
    assert.ok(await page.evaluate(() => player.duration > 250 && player.duration < 252))
    assert.equal(await mode(), 'playback')
    await page.evaluate(() => player.pause())
    await page.waitForSelector('#pause[aria-label="Reprendre"]')
    await page.evaluate(() => player.play())
    await page.waitForSelector('#pause[aria-label="Pause"]')
    await click('volume')
    assert.ok(await page.evaluate(() => player.paused))
    assert.equal(await mode(), 'auto')
    await click('volume')
    assert.equal(await mode(), 'playback')
    await click('pause')
    await page.waitForFunction(() => navigator.audioSession.type === 'auto')
    await click('pause')
    assert.equal(await mode(), 'playback')
    await waitForPlayback()
    await click('next')
    await waitForPlayback()
    assert.ok(await page.evaluate(() => player.duration > 240 && player.duration < 242))
    await click('exit')
    await page.click('#yes')
    assert.equal(await mode(), 'auto')
    // Let Chrome play the last seconds without allowing the display to tick.
    await click('start')
    await waitForPlayback()
    await page.evaluate(() => {
      window.cueEnded = false
      window.repaint = window.requestAnimationFrame
      window.requestAnimationFrame = () => 0
      player.currentTime = 249.75
    })
    await page.waitForFunction(() => !player.hasAttribute('src'), null, { polling: 50 })
    await page.evaluate(() => (window.requestAnimationFrame = window.repaint))
    assert.equal(await mode(), 'auto')
    assert.ok(await page.isVisible('.summary'))
    assert.equal(await page.evaluate(() => window.cueEnded), false)
    await click('back')
    await click('metro')
    assert.match(await page.textContent('.sound-row'), /Son 4.*60 %/)
    await click('metro:toggle')
    await waitForPlayback()
    assert.ok(await page.evaluate(() => player.loop && Math.abs(player.duration - 60) < 0.01))
    assert.equal(await mode(), 'playback')
    const mediaTitle = () => page.evaluate(() => navigator.mediaSession.metadata?.title)
    assert.match(await mediaTitle(), /Métronome/)
    await click('settings')
    assert.equal(await mix.isChecked(), false)
    await mix.check()
    assert.ok(await page.evaluate(() => player.paused))
    assert.equal(await mode(), 'ambient')
    assert.equal(await mediaTitle(), undefined)
    await click('metro')
    await panel('metro')
    assert.ok(await page.isDisabled('#metro-listen'))
    await close()
    assert.equal(await page.textContent('#metro-toggle'), 'Pause')
    await click('metro:stop')
    await click('coherence')
    await click('coherence:toggle')
    await panel('coherence')
    assert.equal(await page.isChecked('[data-pref=music]'), false)
    await page.uncheck('[data-pref=messages]')
    await close()
    assert.equal(await page.textContent('#breath-tip'), '')
    assert.equal(await page.textContent('[data-do="coherence:toggle"]'), 'Pause')
    await click('pace')
    assert.equal(await page.inputValue('[name=split]'), '1000')
    await page.fill('[name=meters]', '5000')
    await page.fill('[name=minutes]', '25')
    await panel('pace')
    await page.selectOption('#default-split', '200')
    await close()
    assert.equal(await page.textContent('#pace-split'), '05:00')
    await page.click('#pace-clear')
    assert.equal(await page.inputValue('[name=split]'), '200')
    await click('settings')
    assert.equal(await page.isChecked('[data-pref=awake]'), false)
    await page.reload()
    await click('select:essentials.tabata')
    await click('start')
    assert.equal(await mode(), 'ambient')
    assert.equal(await page.evaluate(() => !!window.player), false)
    await click('next')
    await click('pause')
    await click('exit')
    await page.click('#yes')
    await click('back')
    await click('settings')
    assert.ok(await mix.isChecked())
    assert.deepEqual(await page.evaluate(() => navigator.audioSession.changes), ['ambient'])
    for (const [width, height] of [
      [320, 568],
      [1280, 800],
    ]) {
      await page.setViewportSize({ width, height })
      await snap('settings-' + width)
      for (const id of ['timers', 'metro', 'coherence', 'pace']) {
        await panel(id)
        await fits()
        await close()
      }
      for (const key of ['metro', 'coherence', 'pace', 'settings']) {
        await click(key)
        await fits()
      }
    }
    assert.deepEqual(errors, [])
    console.log('Réglages hors ligne OK · panneaux partagés, persistance, séances et écrans étroits')
  } finally {
    await browser.close()
  }
})()
