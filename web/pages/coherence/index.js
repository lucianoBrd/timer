import { $, icon, toggle } from '../../shared/ui.js'
import { format } from '../../shared/time.js'
import { breathAt, calendar, dayId, exercises } from './breath.js'
import { createPlayer } from './player.js'
import { field, main, alarms } from './view.js'
const options = {
  music: 'Musique d’ambiance',
  bells: 'Sons d’inspiration et d’expiration',
  end: 'Son de fin',
  vibrate: 'Vibrations',
  messages: 'Messages de guidage',
}
const prompts = [
  'Suivez le soleil du regard',
  'Relâchez les épaules',
  'Gardez le visage détendu',
  'Prenez le temps de souffler',
  'Revenez au mouvement du soleil',
]
const themes = ['Jour', 'Nuit', 'Auto']
const defaults = {
  inhale: 5,
  exhale: 5,
  minutes: 5,
  theme: 1,
  music: true,
  bells: false,
  vibrate: true,
  end: true,
  messages: true,
}
export function createCoherence({ root, modal, read, save, nav, notify, audio, wake, confirmAction }) {
  const cfg = { ...defaults, ...read('breathPrefs', {}) }
  const lightMode = matchMedia('(prefers-color-scheme: light)')
  function updateTheme() {
    const page = root.querySelector('#coherence')
    if (page) page.classList.toggle('day', cfg.theme === 0 || (cfg.theme === 2 && lightMode.matches))
  }
  lightMode.addEventListener('change', updateTheme)
  let reminders = read('breathReminders', [])
  let session = read('breathSession', null),
    since = null,
    phase = -1,
    lastSecond = -1,
    frame
  let view = 'main'

  const { stopSound, stopAll, sound } = createPlayer({ audio, notify, cfg })
  const active = () => since !== null
  const elapsed = () => session.offset + (active() ? Math.max(0, Date.now() - since) : 0)
  const persist = () => save('breathSession', session)
  function tick() {
    if (!session || !$('#breath-phase')) return
    const ms = elapsed()
    const state = breathAt(cfg, ms)
    if (state.done) {
      finish(true)
      return
    }
    const sec = Math.floor(ms / 1000)
    if (phase !== state.phase) {
      phase = state.phase
      if (active() && cfg.bells) {
        stopSound(state.up ? 'out' : 'in')
        sound(state.up ? 'in' : 'out')
      }
      $('#breath-phase').textContent = active() ? (state.up ? 'Inspirez' : 'Expirez') : 'En pause'
    }
    if (lastSecond !== sec) {
      lastSecond = sec
      if (active() && cfg.vibrate && state.up) navigator.vibrate?.(100)
      $('#breath-tip').textContent = cfg.messages ? prompts[Math.floor(sec / 12) % prompts.length] : ''
    }
    const label = String(state.left)
    if ($('#breath-sec').textContent !== label) $('#breath-sec').textContent = label
    $('#sun').style.bottom = state.height * 100 + '%'
    const time = format(state.seconds)
    if ($('#breath-time').textContent !== time) {
      $('#breath-time').textContent = time
      $('#breath-count').textContent = state.breaths
    }
    $('#breath-progress').value = Math.min(1, ms / (cfg.minutes * 60000))
    if (active()) frame = requestAnimationFrame(tick)
  }
  function pause() {
    if (!active()) return
    session.offset = elapsed()
    since = null
    cancelAnimationFrame(frame)
    stopAll()
    persist()
    wake()
  }
  function start() {
    if (!session) session = { offset: 0 }
    stopAll()
    since = Date.now()
    persist()
    if (cfg.music) sound('music')
    render()
    wake()
  }
  function finish(complete) {
    pause()
    if (modal.open) modal.close()
    session = null
    persist()
    if (complete && cfg.end) sound('end')
    render()
    if (complete) notify('Séance terminée')
  }
  function popup(title, body) {
    modal.innerHTML = `<div class="breath-popup"><header><h2>${title}</h2><button class="circle" data-do="cancel" aria-label="Fermer">${icon('close')}</button></header>${body}</div>`
    if (!modal.open) modal.showModal()
  }
  const preferences = {
    summary: () =>
      [themes[cfg.theme], cfg.music ? 'Musique' : 'Sans musique', cfg.messages && 'Messages']
        .filter(Boolean)
        .join(' · '),
    mount(panel) {
      panel.innerHTML = `<h3>Ambiance</h3><article>
      <label>Thème<select id="breath-theme">${themes.map((t, i) => `<option value="${i}" ${cfg.theme === i ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
      ${toggle('music', options.music, cfg.music)}</article>
      <h3>Guidage</h3><article>${['bells', 'end', 'vibrate', 'messages'].map((k) => toggle(k, options[k], cfg[k])).join('')}</article>`
      panel.onchange = ({ target }) => {
        if (target.id === 'breath-theme') {
          cfg.theme = Number(target.value)
          updateTheme()
        } else {
          const key = target.dataset.pref
          cfg[key] = target.checked
          if (key === 'music' && active()) cfg.music ? sound('music') : stopSound('music')
          if (key === 'bells' && !cfg.bells) {
            stopSound('in')
            stopSound('out')
          }
          if (key === 'messages' && $('#breath-tip')) {
            $('#breath-tip').textContent = cfg.messages
              ? prompts[Math.floor(elapsed() / 12000) % prompts.length]
              : ''
          }
        }
        save('breathPrefs', cfg)
      }
    },
  }
  function config() {
    popup(
      'Ma respiration',
      `<form id="breath-form">
      ${field('inhale', 'Inspiration (s)', cfg.inhale, 999, 0.1)}
      ${field('exhale', 'Expiration (s)', cfg.exhale, 999, 0.1)}
      ${field('minutes', 'Durée (min)', cfg.minutes, 600)}
      <footer><button class="primary">Enregistrer</button></footer></form>`,
    )
    $('#breath-form').onsubmit = (e) => {
      e.preventDefault()
      for (const [key, val] of new FormData(e.target)) cfg[key] = Number(val)
      save('breathPrefs', cfg)
      modal.close()
      render()
    }
  }
  function download(name, type, data) {
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob([data], { type }))
    link.download = name
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 30000)
  }
  function remind() {
    const now = new Date(),
      time = now.toTimeString().slice(0, 5)
    if (!reminders.includes(time) || active()) return
    const id = dayId(now) + ' ' + time
    if (read('breathLastReminder', '') === id) return
    save('breathLastReminder', id)
    const text = 'Cohérence · Une pause respiration ?'
    notify(text)
    if (window.Notification?.permission === 'granted' && navigator.serviceWorker) {
      navigator.serviceWorker.ready
        .then((reg) =>
          reg.showNotification('Timer', { body: text, tag: 'coherence', icon: './timer-192.png' }),
        )
        .catch(() => {})
    }
  }
  setInterval(remind, 15000)
  function render() {
    const scroll =
      view === 'main' && !session ? $('#coherence .breath-config')?.parentElement.scrollTop : 0
    cancelAnimationFrame(frame)
    root.innerHTML = `<section class="single activity" id="coherence">
      ${view === 'alarms' ? alarms(reminders) : main(cfg, session, active())}${nav()}</section>`
    updateTheme()
    if (scroll) $('#coherence .scroll').scrollTop = scroll
    for (const [key, label] of Object.entries({
      reminders: 'Rappels',
      home: 'Retour',
    })) {
      $(`#coherence [data-do="coherence:${key}"]`)?.setAttribute('aria-label', label)
    }
    if (view === 'alarms') {
      $('#new-reminder').onsubmit = (e) => {
        e.preventDefault()
        reminders = [...new Set([...reminders, e.target.elements.time.value])].sort()
        save('breathReminders', reminders)
        render()
      }
    }
    if (view === 'main' && session) {
      phase = -1
      lastSecond = -1
      tick()
    }
  }
  function action(key, arg) {
    const i = Number(arg)
    switch (key) {
      case 'home':
        view = 'main'
        break
      case 'reminders':
        view = 'alarms'
        break
      case 'remove':
        reminders.splice(i, 1)
        save('breathReminders', reminders)
        break
      case 'calendar':
        return download('coherence.ics', 'text/calendar', calendar(reminders))
      case 'permission':
        return Notification.requestPermission().then(() => {
          if ($('#new-reminder')) render()
        })
      case 'preset': {
        const [, a, b] = exercises[i]
        cfg.inhale = a
        cfg.exhale = b
        save('breathPrefs', cfg)
        break
      }
      case 'minutes':
        cfg.minutes = i
        save('breathPrefs', cfg)
        break
      case 'config':
        return config()
      case 'toggle':
        if (view !== 'main') return
        if (!active()) return start()
        pause()
        break
      case 'stop':
        pause()
        render()
        return confirmAction('Finir la séance ?', () => finish(false))
    }
    render()
  }
  window.addEventListener('pagehide', () => {
    if (active()) {
      pause()
      render()
    }
  })
  return {
    active,
    action,
    preferences,
    keepOnReselect: true,
    space: () => action('toggle'),
    open: () => {
      view = 'main'
      render()
    },
    leave: () => {
      pause()
      stopAll()
    },
  }
}
