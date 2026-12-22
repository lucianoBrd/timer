import { $, icon } from '../../shared/ui.js'
import { makeLoop, nextCadence, presets, timeLabel } from './beat.js'
import { view, soundPanel } from './view.js'
import { updateMediaSession } from './media.js'
const initial = {
  cadence: 180,
  double: false,
  sound: 1,
  target: 0,
  custom: [],
  volume: 99,
  gain: false,
  light: false,
}
export function createMetronome({
  root,
  modal,
  read,
  save,
  nav,
  notify,
  audio,
  wake,
  prefs,
  onPlayback,
}) {
  let hasMediaControls = false
  const cfg = { ...initial, ...read('metronome', {}) }
  let offset = read('metroTime', 0)
  let playing = false,
    preview = false,
    began = 0,
    generation = 0,
    loop,
    finish,
    gain,
    frame
  const sample = (name) => audio.sample('metro' + name)
  const seconds = () => offset + (playing ? Math.max(0, audio.context().currentTime - began) : 0)
  const persist = () => {
    save('metronome', cfg)
    save('metroTime', offset)
  }
  const level = () => (cfg.gain ? cfg.volume / 100 : 1)
  const isHere = () => !!$('#metro')
  function silence() {
    generation++
    cancelAnimationFrame(frame)
    if (loop) {
      loop.node.onended = null
      loop.node.stop()
      loop.node.disconnect()
      loop = null
    }
    if (finish) {
      finish.stop()
      finish.disconnect()
      finish = null
    }
    preview = false
  }
  function stop(reset = false) {
    offset = reset ? 0 : seconds()
    playing = false
    silence()
    persist()
    sync()
  }
  function complete() {
    playing = false
    loop = null
    offset = 0
    persist()
    sync()
    notify('Métronome · Durée atteinte')
  }
  async function start(audition = false) {
    const ctx = audio.context()
    if (!ctx) return notify('Audio indisponible sur ce navigateur')
    const continuing = playing
    if (continuing) offset = seconds()
    began = ctx.currentTime
    playing = !audition
    silence()
    const token = generation
    preview = audition
    // Sample audition in SettingsFragment uses five cycles at 100 cycles/min.
    const config = { ...cfg, cadence: audition ? 200 : cfg.cadence }
    sync()
    try {
      await ctx.resume()
      const [a, b, end] = await Promise.all([
        sample(config.sound + 'a.wav'),
        sample(config.sound + 'b.wav'),
        sample('-end.mp3'),
      ])
      if (token !== generation) return
      if (!gain) {
        gain = ctx.createGain()
        gain.connect(ctx.destination)
      }
      gain.gain.value = level()
      loop = makeLoop(ctx, config, [a, b])
      loop.node.connect(gain)
      if (continuing) offset = seconds() + 0.02
      began = ctx.currentTime + 0.02
      loop.node.start(began)
      if (audition) {
        loop.node.stop(began + 5 * loop.period)
        loop.node.onended = () => {
          if (token === generation) {
            preview = false
            loop = null
            sync()
          }
        }
      } else if (cfg.target) {
        const expiry = began + Math.max(0, cfg.target * 60 - offset)
        loop.node.stop(expiry)
        finish = ctx.createBufferSource()
        finish.buffer = end
        finish.connect(gain)
        finish.start(expiry)
        loop.node.onended = () => {
          if (token === generation) complete()
        }
      }
      sync()
    } catch {
      if (token === generation) {
        stop()
        notify('Impossible de lire le métronome')
      }
    }
  }
  function sync() {
    wake()
    // Leave headset and lock-screen controls to the music player while mixing.
    const takeControls = !prefs.mixMusic && (playing || offset > 0)
    if (takeControls || hasMediaControls) {
      updateMediaSession({
        playing: takeControls && playing,
        offset: takeControls ? offset : 0,
        cadence: cfg.cadence,
        start,
        stop,
      })
      hasMediaControls = takeControls
    }
    onPlayback({ playing, offset, cadence: cfg.cadence })
    syncListen()
    if (!isHere()) return
    const toggle = $('#metro-toggle')
    toggle.innerHTML =
      icon(playing ? 'pause' : 'play') + (playing ? 'Pause' : offset ? 'Reprendre' : 'Démarrer')
    $('#metro-stop').disabled = !playing && !offset
    $('#metro-reset').disabled = !playing && !offset
    $('#target').disabled = playing
    $('#add-time').disabled = playing
    $('#remove-time').disabled = playing
    paint()
  }
  function paint() {
    cancelAnimationFrame(frame)
    if (!isHere()) return
    const time = seconds()
    const label = timeLabel(time)
    if ($('#metro-time').textContent !== label) $('#metro-time').textContent = label
    $('#metro-progress').value = cfg.target ? Math.min(1, time / (cfg.target * 60)) : 0
    const pulse = $('#beats')
    if (loop) {
      const pos = Math.max(0, audio.context().currentTime - began) % loop.period
      const second = loop.secondAt !== null && pos >= loop.secondAt
      pulse.dataset.beat = (second ? pos - loop.secondAt : pos) < 0.14 ? (second ? 'b' : 'a') : ''
      frame = requestAnimationFrame(paint)
    } else pulse.dataset.beat = ''
  }

  function render() {
    const scroll = $('#metro .scroll')?.scrollTop || 0
    root.innerHTML = view(cfg, nav)
    $('#metro .scroll').scrollTop = scroll
    $('#cadence').oninput = (e) => changeCadence(Number(e.target.value))
    paintScale()
    $('#target').onchange = (e) => {
      cfg.target = Number(e.target.value)
      stop(true)
      render()
    }
    sync()
  }
  function paintScale() {
    $('#cadence').style.setProperty('--position', ((cfg.cadence - 70) / 130) * 100 + '%')
  }
  function syncListen(listen = modal.querySelector('dialog[open] #metro-listen')) {
    if (!listen) return
    listen.disabled = playing
    listen.textContent = playing ? 'Lecture en cours' : preview ? 'Arrêter' : 'Écouter'
  }
  const preferences = {
    summary: () =>
      `Son ${cfg.sound} · ${cfg.gain ? 'Volume ' + cfg.volume + ' %' : 'Volume système'} · ${cfg.light ? 'Clair' : 'Sombre'}`,
    mount(panel) {
      panel.innerHTML = soundPanel(cfg)
      const listen = panel.querySelector('#metro-listen')
      syncListen(listen)
      listen.onclick = () => (preview ? stop() : start(true))
      const tones = panel.querySelectorAll('[data-tone]')
      for (const tone of tones)
        tone.onclick = () => {
          cfg.sound = Number(tone.dataset.tone)
          for (const button of tones) button.setAttribute('aria-pressed', String(button === tone))
          persist()
          if (playing || preview) start(preview)
        }
      panel.querySelector('[data-pref=gain]').onchange = (e) => {
        cfg.gain = e.target.checked
        panel.querySelector('#volume-control').hidden = !cfg.gain
        volume()
      }
      panel.querySelector('#metro-volume').oninput = (e) => {
        cfg.volume = Number(e.target.value)
        panel.querySelector('output').textContent = cfg.volume + ' %'
        volume()
      }
      panel.querySelector('[data-pref=light]').onchange = (e) => {
        cfg.light = e.target.checked
        root.querySelector('#metro')?.classList.toggle('day', cfg.light)
        persist()
      }
      return () => {
        if (preview) stop()
        if (isHere()) {
          $('#metro .sound-row span').textContent = 'Son ' + cfg.sound
          $('#metro .sound-row small').textContent = cfg.gain ? cfg.volume + ' %' : 'Volume système'
        }
      }
    },
  }
  function volume() {
    if (gain) gain.gain.setTargetAtTime(level(), audio.context().currentTime, 0.01)
    persist()
  }
  function changeCadence(value) {
    cfg.cadence = value
    $('#cadence').value = value
    $('#cadence-value').textContent = value
    paintScale()
    persist()
    if (playing) start()
  }
  function customTime() {
    modal.innerHTML = `<form id="metro-custom"><h2>Durée personnalisée</h2>
      <label>Heures<input type="number" min="0" max="2" value="0" required name="hours"></label>
      <label>Minutes<input type="number" min="0" max="59" value="1" required name="minutes"></label>
      <small role="alert"></small>
      <footer><button type="button" data-do="cancel">Annuler</button><button class="primary">Ajouter</button></footer></form>`
    $('#metro-custom').onsubmit = (e) => {
      e.preventDefault()
      const fields = e.target.elements
      const minutes = Number(fields.hours.value) * 60 + Number(fields.minutes.value)
      const error = $('#metro-custom small')
      if (!minutes) {
        error.textContent = 'Choisissez au moins une minute.'
        return
      }
      if (!presets.includes(minutes) && !cfg.custom.includes(minutes)) {
        if (cfg.custom.length >= 4) {
          error.textContent =
            'Supprimez une durée personnalisée avant d’en ajouter une autre (4 maximum).'
          return
        }
        cfg.custom.push(minutes)
      }
      cfg.target = minutes
      modal.close()
      stop(true)
      render()
    }
    modal.showModal()
  }

  function action(key, param) {
    switch (key) {
      case 'toggle':
        if (playing) return stop()
        if (isHere()) $('#metro .scroll').scrollTop = 0
        return start()
      case 'stop':
        return stop(true)
      case 'reset': {
        const wasPlaying = playing
        stop(true)
        if (wasPlaying) start()
        return
      }
      case 'less':
      case 'more':
        return changeCadence(nextCadence(cfg.cadence, key === 'more' ? 2 : -2))
      case 'add':
        return customTime()
      case 'remove':
        cfg.custom = cfg.custom.filter((n) => n !== cfg.target)
        cfg.target = 0
        stop(true)
        break
      case 'double':
      case 'single':
        cfg.double = key === 'double'
        if (playing || preview) start(preview)
        break
    }
    persist()
    render()
  }
  window.addEventListener('pagehide', () => {
    if (playing || preview) stop()
  })
  return {
    open: render,
    preferences,
    action,
    sync,
    space: () => action('toggle'),
    active: () => playing,
    leave: () => {
      if (preview) stop()
    },
  }
}
