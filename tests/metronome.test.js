import test from 'node:test'
import assert from 'node:assert/strict'
import { pattern, nextCadence, timeLabel, presets } from '../web/pages/metronome/beat.js'
import { readFileSync } from 'node:fs'

test('66 cadences et sélecteur circulaire', () => {
  let n = 70
  for (let i = 0; i < 66; i++) {
    assert.equal(n, 70 + 2 * i)
    assert.equal(nextCadence(nextCadence(n, 2), -2), n)
    n = nextCadence(n, 2)
  }
  assert.equal(n, 70)
})
test('180 pas/min donnent 90 cycles de deux pas', () => {
  const simple = pattern(180, false, 0.15, 0.1)
  assert.equal(simple.period * 90, 60)
  assert.equal(simple.secondAt, null)
  const double = pattern(180, true, 0.15, 0.1)
  assert.ok(Math.abs(double.secondAt - 0.15 - (double.period - double.secondAt - 0.1)) < 1e-10)
})
test('Les 12 sons tiennent dans chaque cycle sans se chevaucher', () => {
  const duration = (name) => {
    const wav = readFileSync('web/sounds/metro' + name + '.wav')
    return wav.readUInt32LE(wav.indexOf('data') + 4) / wav.readUInt32LE(28)
  }
  for (let mode = 1; mode <= 6; mode++) {
    const a = duration(mode + 'a'),
      b = duration(mode + 'b')
    for (let n = 70; n <= 200; n += 2) {
      const { secondAt, period } = pattern(n, true, a, b)
      assert.ok(secondAt >= a && secondAt + b <= period)
    }
  }
})
test('Durées cibles', () => {
  assert.deepEqual(presets, [5, 10, 15, 20])
  assert.equal(timeLabel(0), '00:00:00')
  assert.equal(timeLabel(300), '00:05:00')
  assert.equal(timeLabel(179 * 60), '02:59:00')
})
