import { createNavigation, listen } from './navigation.js'
import { registerOffline } from './offline.js'
import { createSignals } from './signals.js'
import { createAudio } from '../shared/audio.js'
import { createStorage } from '../shared/storage.js'
import { createWakeLock } from '../shared/wake.js'
import { notify, confirmAction } from '../shared/feedback.js'
import { $ } from '../shared/ui.js'
import { createWorkouts } from '../pages/workouts/index.js'
import { createMetronome } from '../pages/metronome/index.js'
import { createCoherence } from '../pages/coherence/index.js'
import { createPace } from '../pages/pace/index.js'
import { createSettings } from '../pages/settings/index.js'

function updateMetronomeShortcut({ playing, offset, cadence }) {
  document.body.classList.toggle('beating', playing)
  const shortcut = $('.metro-shortcut')
  if (!shortcut) return
  shortcut.hidden = !playing && !offset
  shortcut.textContent = (playing ? 'Ⅱ ' : '▶ ') + cadence
  shortcut.setAttribute('aria-label', playing ? 'Suspendre le métronome' : 'Reprendre le métronome')
}

async function start() {
  const root = $('#app'),
    modal = $('#modal')
  const storage = createStorage(localStorage, notify)
  const prefs = storage.read('options', {
    volume: 70,
    voice: false,
    vibrate: false,
    countdown: true,
    awake: true,
  })
  // Keep the previous explicit choice to hear timers through the silent switch.
  prefs.mixMusic ??= prefs.mediaPlayback !== true
  const audio = createAudio()
  const offline = registerOffline(notify, () => !storage.read('active', null))
  const response = await fetch('./catalog.json')
  if (!response.ok) throw new Error('Catalogue indisponible')
  const { workouts, sounds } = await response.json()
  const signals = createSignals({ audio, sounds, prefs, notify })
  signals.syncPlayback()
  const wake = createWakeLock(() => prefs.awake && pages.some((page) => page.active?.()))
  const shared = {
    root,
    modal,
    ...storage,
    notify,
    confirmAction,
    audio,
    setMediaActive: signals.setMediaActive,
    wake,
    nav: (id) => navigation.nav(id),
  }
  const metronome = createMetronome({ ...shared, prefs, onPlayback: updateMetronomeShortcut })
  const timers = createWorkouts({
    ...shared,
    workouts,
    sounds,
    prefs,
    ...signals,
    sessionTools: '<button class="metro-shortcut" data-do="metro:toggle" hidden></button>',
    onMount: metronome.sync,
  })
  const coherence = createCoherence(shared)
  const pace = createPace(shared)
  const panels = [
    { id: 'timers', title: 'Minuteurs', symbol: 'timer', ...timers.preferences },
    { id: 'metro', title: 'Métronome', symbol: 'metro', ...metronome.preferences },
    { id: 'coherence', title: 'Cohérence', symbol: 'coherence', ...coherence.preferences },
    { id: 'pace', title: 'Allure', symbol: 'pace', ...pace.preferences },
  ]
  const tabs = [
    { id: 'mine', title: 'Mes minuteurs', label: 'Minuteurs', symbol: 'heart', page: timers },
    { id: 'models', title: 'Modèles', page: timers },
    { id: 'metro', title: 'Métronome', page: metronome },
    { id: 'coherence', title: 'Cohérence', page: coherence },
    { id: 'pace', title: 'Allure', page: pace },
    {
      id: 'settings',
      title: 'Réglages',
      page: createSettings({
        ...shared,
        prefs,
        panels,
        offline,
        canReload: () => !pages.some((page) => page.active?.()),
        onMixChange() {
          signals.syncPlayback()
          metronome.mixChanged()
        },
      }),
    },
  ]
  const pages = [...new Set(tabs.map((tab) => tab.page))]
  const navigation = createNavigation(tabs)
  listen({ navigation, unlock: audio.unlock, modal })
  navigation.open('models')
  timers.restore()
}

start().catch((error) => {
  console.error(error)
  $('#app').textContent = 'Impossible de démarrer Timer. Rechargez la page.'
})
