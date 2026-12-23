import test from 'node:test'
import assert from 'node:assert/strict'
import { exercises, breathAt, calendar } from '../web/pages/coherence/breath.js'

for (const [title, inhale, exhale] of exercises)
  test(title, () => {
    const cfg = { inhale, exhale, minutes: 5 }
    assert.equal(breathAt(cfg, 0).height, 0)
    assert.equal(breathAt(cfg, inhale * 1000 - 1).up, true)
    const peak = breathAt(cfg, inhale * 1000)
    assert.equal(peak.up, false)
    assert.equal(peak.height, 1)
    assert.equal(breathAt(cfg, (inhale + exhale) * 1000).phase, 2)
    assert.equal(breathAt(cfg, 0).breaths, Math.ceil(300 / (inhale + exhale)))
    assert.equal(breathAt(cfg, 299999).seconds, 1)
    assert.equal(breathAt(cfg, 300000).done, true)
  })
test('Cycles au dixième et séance de dix heures', () => {
  const cfg = { minutes: 600, inhale: 3.1, exhale: 5.2 }
  assert.equal(breathAt(cfg, 8300 * 3999).phase, 7998)
  assert.equal(breathAt(cfg, 36000000).done, true)
})
test('Rappels quotidiens à heure locale et changement d’année', () => {
  const data = calendar(['08:00', '21:30'], new Date(2026, 11, 31, 9))
  assert.ok(data.includes('DTSTART:20270101T080000'))
  assert.ok(data.includes('DTSTART:20261231T213000'))
  assert.equal(data.match(/RRULE:FREQ=DAILY/g).length, 2)
})
