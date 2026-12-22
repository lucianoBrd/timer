import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { plan, locate, elapsed } from '../web/pages/workouts/clock.js'
import { format } from '../web/shared/time.js'

const { workouts, sounds } = JSON.parse(readFileSync('web/catalog.json'))
const get = (id) => workouts.find((t) => t.id === id)
test('Catalogue et sons du paquet 2.0.8', () => {
  assert.equal(new Set(workouts.map((t) => t.id)).size, 33)
  assert.equal(sounds.length, 20)
  for (const s of sounds) assert.ok(existsSync('web/sounds/' + s + '.wav'))
})
for (const t of workouts)
  test(t.title, () => {
    const result = plan(t)
    const blockTime = t.blocks.reduce(
      (sum, b) => sum + b.repeat * b.steps.reduce((n, s) => n + s.seconds, 0),
      0,
    )
    const expected =
      t.mode === 'stopwatch'
        ? Infinity
        : blockTime * t.cycles + (t.cycles - 1) * t.restBetweenCycles + t.cooldown
    assert.equal(result.duration, expected)
    assert.equal(result.total, expected + t.prepare)
    for (const [i, p] of result.phases.entries()) {
      assert.ok(p.end > p.start)
      assert.ok(sounds.includes(p.sound))
      assert.equal(locate(result, p.start, t.lapTime).index, i)
      if (p.end !== Infinity) assert.equal(locate(result, p.end - 0.01).display, 1)
    }
    if (Number.isFinite(expected)) assert.equal(locate(result, result.total), null)
  })
test('Durées visibles dans la démonstration intégrée', () => {
  for (const [id, duration] of Object.entries({
    'hiit-cardio.hiit-beginner': '18:00',
    'hiit-cardio.hiit-advanced': '22:00',
    'hiit-cardio.full-body': '14:30',
    'hiit-cardio.cardio-core': '14:00',
    'strength.upper-body': '15:30',
    'strength.lower-body': '15:30',
    'strength.quick-rest': '01:00',
    'strength.standard-rest': '01:30',
    'strength.heavy-rest': '03:00',
  }))
    assert.equal(format(plan(get(id)).duration), duration)
  assert.equal(format(plan(get('strength.upper-body')).total), '15:40')
})
test('Tabata, transitions et dernier repos explicite', () => {
  const t = plan(get('essentials.tabata'))
  assert.equal(t.total, 250)
  assert.equal(locate(t, 10).phase.name, 'Effort')
  assert.equal(locate(t, 30).phase.name, 'Repos')
  assert.equal(locate(t, 240).phase.round, 8)
})
test('Pause, reprise, horloge antérieure et saut de plusieurs phases', () => {
  const run = { offset: 12, since: null }
  assert.equal(elapsed(run, 200000), 12)
  run.since = 200000
  assert.equal(elapsed(run, 100000), 12)
  assert.equal(locate(plan(get('essentials.tabata')), elapsed(run, 330000)).phase.round, 5)
})
test('Chronomètre au-delà de la première heure', () => {
  const state = locate(plan(get('essentials.stopwatch')), 3666.5, 60)
  assert.equal(state.lap, 61)
  assert.equal(format(state.display), '1:01:01')
})
