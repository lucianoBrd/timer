import test from 'node:test'
import assert from 'node:assert/strict'
import { calculatePace, distances } from '../web/pages/pace/model.js'

test('Distances du calculateur RunMotion', () => {
  assert.deepEqual(
    distances.map(([meters]) => meters),
    [10000, 21097, 42195],
  )
})

for (const [meters, hours, minutes, seconds, split, speed, pace, splitSeconds] of [
  [10000, 0, 50, 0, 400, '12.00', 300, 120],
  [21097, 1, 45, 30, 5000, '12.00', 300, 1500],
  [42195, 3, 30, 0, 21097, '12.06', 298, 6297],
  [1500, 0, 4, '12,5', 400, '21.39', 168, 67],
  [5000, 0, 22, 17, 10000, '13.46', 267, 2674],
]) {
  test('Vitesse, allure et passage sur ' + meters + ' m', () => {
    assert.deepEqual(calculatePace({ meters, hours, minutes, seconds, split }), {
      speed,
      pace,
      splitSeconds,
      errors: {},
    })
  })
}

test('Chrono nul, saisie non numérique et limites des champs', () => {
  for (const entry of [
    { minutes: 60 },
    { seconds: 60 },
    { hours: -1 },
    { minutes: '4m' },
    { seconds: '2,3,4' },
    { meters: 0 },
    {},
  ]) {
    const result = calculatePace({ meters: 10000, ...entry })
    assert.ok(Object.keys(result.errors).length)
    assert.equal(result.speed, undefined)
  }
})
test('Une distance de passage incorrecte ne masque pas la vitesse', () => {
  const result = calculatePace({ meters: 10000, hours: 1, split: '-400' })
  assert.equal(result.speed, '10.00')
  assert.equal(result.pace, 360)
  assert.ok(result.errors.split)
  assert.equal(result.splitSeconds, undefined)
})
