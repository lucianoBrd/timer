const assert = require('node:assert/strict')
const { chromium } = require('playwright-core')
const { createServer } = require('node:http')
const { readFileSync } = require('node:fs')
const { once } = require('node:events')

// Keep the app open across releases. Serve long-lived HTTP responses so that
// blindly copying the old browser cache into the new one would fail this test.
;(async () => {
  const sw = readFileSync('dist/sw.js', 'utf8')
  const html = readFileSync('dist/index.html', 'utf8')
  const original = sw.match(/const version='(\w+)'/)[1]
  let version = '11111111'
  let broken = false
  const server = createServer(async (req, res) => {
    const path = new URL(req.url, 'http://localhost').pathname
    const headers = { 'Cache-Control': 'max-age=3600' }
    if (path === '/timer/sw.js') {
      res.writeHead(200, { 'Content-Type': 'text/javascript', 'Cache-Control': 'no-store' })
      return res.end(sw.replace(original, version))
    }
    if (path === '/timer/' || path === '/timer/index.html') {
      res.writeHead(200, { ...headers, 'Content-Type': 'text/html' })
      return res.end(html.replace(original, version))
    }
    if (broken && path.endsWith('/catalog.json')) return res.writeHead(503).end()
    const response = await fetch(new URL(req.url, process.argv[2]))
    res.writeHead(response.status, { ...headers, 'Content-Type': response.headers.get('content-type') })
    res.end(Buffer.from(await response.arrayBuffer()))
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const browser = await chromium.launch({ channel: 'chrome', headless: true })
  try {
    const page = await browser.newPage({ viewport: { width: 320, height: 568 } })
    page.setDefaultTimeout(10000)
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    await page.goto('http://127.0.0.1:' + server.address().port + '/timer/')
    await page.waitForFunction(() => !!navigator.serviceWorker.controller)
    const settings = () => page.click('[data-do="settings"]:visible')
    const update = () => page.click('#update')
    const waitForVersion = (v) =>
      page.waitForFunction((id) => document.documentElement.dataset.version === id, v)
    await settings()
    await page.uncheck('[data-pref=awake]')
    await update()
    await page.waitForSelector('#update-result:has-text("Timer est à jour")')
    version = '22222222'
    broken = true
    await update()
    await page.waitForSelector('#update-result:has-text("impossible")')
    await page.context().setOffline(true)
    await page.reload()
    await waitForVersion('11111111')
    await settings()
    await update()
    await page.waitForSelector('#update-result:has-text("impossible")')
    await page.context().setOffline(false)
    broken = false
    await page.click('[data-do="metro"]:visible')
    await page.click('#metro-toggle')
    await settings()
    await update()
    await page.waitForSelector('#update:has-text("Appliquer")')
    await update()
    await page.waitForSelector('#update-result:has-text("pause")')
    await page.click('[data-do="metro"]:visible')
    await page.click('#metro-stop')
    await settings()
    await page.context().setOffline(true)
    await update()
    await waitForVersion('22222222')
    await settings()
    assert.equal(await page.textContent('#version'), 'Version 22222222')
    assert.equal(await page.isChecked('[data-pref=awake]'), false)
    assert.equal(await page.evaluate(async () => (await caches.keys()).length), 1)
    // On a fresh launch with no interaction the new document loads by itself.
    await page.reload()
    await page.waitForSelector('.card')
    version = '33333333'
    await page.context().setOffline(false)
    await page.evaluate(async () => {
      const registration = await navigator.serviceWorker.ready
      await registration.update()
    })
    await waitForVersion('33333333')
    await settings()
    assert.equal(await page.isChecked('[data-pref=awake]'), false)
    assert.deepEqual(errors, [])
    console.log('Mise à jour OK · échec réseau, reprise, métronome, cache et préférences')
  } finally {
    await browser.close()
    server.close()
  }
})()
