import test from 'node:test'
import assert from 'node:assert/strict'
import { createAudio } from '../web/shared/audio.js'
import { createSignals } from '../web/app/signals.js'

function setup(browser, prefs = { volume: 70 }) {
  const sources = []
  const notices = []
  const audio = createAudio(browser)
  const ctx = {
    createBufferSource() {
      const source = { connect: () => ({ connect() {} }), start: () => sources.push(source) }
      return source
    },
    createGain: () => ({ gain: {} }),
  }
  audio.context = () => ctx
  audio.sample = async () => ({})
  const signals = createSignals({
    audio,
    sounds: ['beep', 'boxingBell'],
    prefs,
    notify: (m) => notices.push(m),
  })
  return { audio, signals, sources, notices }
}

test('Le dernier signal reste audible après la fin du minuteur', async () => {
  const audioSession = { type: 'auto' }
  const { signals, sources } = setup({ audioSession })
  assert.equal(audioSession.type, 'auto')
  signals.setTimerActive(true)
  assert.equal(audioSession.type, 'playback')
  await signals.play('beep')
  const last = signals.play('boxingBell')
  signals.setTimerActive(false)
  sources[0].onended()
  assert.equal(audioSession.type, 'playback')
  await last
  sources[1].onended()
  assert.equal(audioSession.type, 'auto')
})

test('Un essai restitue le mode précédent, même après une erreur de décodage', async () => {
  const audioSession = { type: 'ambient' }
  const { signals, audio, sources, notices } = setup({ audioSession })
  await signals.play('beep')
  assert.equal(audioSession.type, 'playback')
  sources[0].onended()
  assert.equal(audioSession.type, 'ambient')
  audio.sample = async () => {
    throw new Error('décodage')
  }
  await signals.play('beep')
  assert.equal(audioSession.type, 'ambient')
  assert.deepEqual(notices, ['Son indisponible'])
})

test('Le volume nul et la désactivation du mode multimédia sont respectés', async () => {
  const audioSession = { type: 'auto' }
  const prefs = { volume: 0, voice: true }
  const { signals, sources } = setup({ audioSession }, prefs)
  signals.setTimerActive(true)
  signals.signal('Effort', 'beep')
  assert.equal(sources.length, 0)
  assert.equal(audioSession.type, 'auto')
  prefs.volume = 70
  signals.syncPlayback()
  assert.equal(audioSession.type, 'playback')
  prefs.mixMusic = true
  signals.syncPlayback()
  await signals.play('beep')
  assert.equal(audioSession.type, 'ambient')
  assert.equal(sources.length, 1)
})

test('Le mixage reste actif pendant la séance, les pauses et la sonnerie finale', async () => {
  const audioSession = { type: 'auto' }
  const prefs = { volume: 70, mixMusic: true }
  const { signals, sources } = setup({ audioSession }, prefs)
  signals.syncPlayback()
  assert.equal(audioSession.type, 'ambient')
  signals.setTimerActive(true)
  await signals.play('boxingBell')
  assert.equal(audioSession.type, 'ambient')
  signals.setTimerActive(false)
  sources[0].onended()
  assert.equal(audioSession.type, 'ambient')
  prefs.mixMusic = false
  signals.syncPlayback()
  assert.equal(audioSession.type, 'auto')
})

test('Les signaux fonctionnent si la session audio est absente ou refusée', async () => {
  for (const browser of [
    {},
    {
      get audioSession() {
        throw new Error('bloqué')
      },
    },
    { audioSession: Object.freeze({ type: 'auto' }) },
  ]) {
    const { signals, sources, notices } = setup(browser)
    signals.setTimerActive(true)
    await signals.play('beep')
    assert.equal(sources.length, 1)
    assert.deepEqual(notices, [])
    sources[0].onended()
    signals.setTimerActive(false)
  }
})
