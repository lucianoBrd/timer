import test from 'node:test'
import assert from 'node:assert/strict'
import { renderPcm, wave } from '../web/shared/track.js'
import { cues } from '../web/pages/workouts/clock.js'
import { beatTrack } from '../web/pages/metronome/beat.js'

function clip(samples, sampleRate = 100) {
  return {
    sampleRate,
    duration: samples.length / sampleRate,
    length: samples.length,
    getChannelData: () => Float32Array.from(samples),
  }
}

test('Décompte, intervalles courts et cloche finale, y compris après un saut', () => {
  const schedule = {
    phases: [
      { start: 0, end: 5, seconds: 5, sound: 'beep' },
      { start: 5, end: 7, seconds: 2, sound: 'censor' },
    ],
    total: 7,
  }
  const events = [...cues(schedule, true)]
  assert.deepEqual(events, [
    { at: 0, sound: 'beep' },
    { at: 2, sound: 'countdownPip' },
    { at: 3, sound: 'countdownPip' },
    { at: 4, sound: 'countdownPip' },
    { at: 5, sound: 'censor' },
    { at: 6, sound: 'countdownPip' },
    { at: 7, sound: 'boxingBell' },
  ])
  assert.deepEqual([...cues(schedule, true, 3.2)], events.slice(3))
  assert.deepEqual([...cues(schedule, false, 5)], [events[4], events[6]])
})

test('La piste conserve le silence, les superpositions et le volume', async () => {
  const buffer = clip([1, 0.5, -1])
  const pcm = renderPcm(
    100,
    [
      { at: 0, buffer },
      { at: 0.01, buffer },
      { at: 21, buffer },
    ],
    0.5,
  )
  const file = wave(100, pcm)
  const bytes = await file.arrayBuffer()
  assert.equal(new DataView(bytes).getUint32(40, true), 2103 * 2)
  const samples = new Int16Array(bytes, 44)
  assert.deepEqual([...samples.slice(0, 4)], [16384, 24575, -8192, -16383])
  assert.ok(samples.slice(4, 2100).every((v) => !v))
  assert.equal(samples[2100], 16384)
})

test('Un son long peut déborder sur plusieurs blocs de mixage', async () => {
  const buffer = clip(Array(125).fill(0.25), 10)
  const events = [0, 9, 18, 27].map((at) => ({ at, buffer }))
  const pcm = renderPcm(10, events, 1)
  const samples = new Int16Array(await pcm.arrayBuffer())
  assert.equal(samples.length, 395)
  for (let i = 0; i < samples.length; i++) {
    const active = events.filter(({ at }) => at * 10 <= i && i < at * 10 + buffer.length)
    assert.equal(samples[i], active.length * 8192)
  }
})

test('Métronome libre et reprise avec objectif et signal final intégré', async () => {
  const clips = [clip([1]), clip([-1]), clip([0.25])]
  const config = { cadence: 120, double: true, target: 0 }
  const free = beatTrack(config, clips, 1, 0)
  const beats = new Int16Array(await free.blob.arrayBuffer(), 44)
  assert.equal(beats.length, 6000)
  assert.equal(beats.filter((v) => v > 0).length, 60)
  assert.equal(beats.filter((v) => v < 0).length, 60)
  const timed = beatTrack({ ...config, target: 2 }, clips, 1, 59.25)
  const samples = new Int16Array(await timed.blob.arrayBuffer(), 44)
  assert.equal(samples.length, 6076)
  assert.equal(samples[6000], 32767)
  assert.equal(samples[6050], -32767)
  assert.equal(samples[6075], 8192)
})
