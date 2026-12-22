import { $, header, circle, icon } from '../../shared/ui.js'
import { format } from '../../shared/time.js'
import { colors, isStopwatch } from './config.js'
import { plan, locate, elapsed } from './clock.js'

export function createSession({
  root,
  modal,
  prefs,
  play,
  signal,
  setTimerActive,
  save,
  notify,
  wake,
  confirmAction,
  onFinish,
  sessionTools,
  onMount,
}) {
  let current,
    run = null,
    schedule,
    lastKey,
    lastTick,
    frame
  function start(timer = current) {
    current = timer
    run = { timer: current, since: Date.now(), offset: 0 }
    session()
  }
  function session() {
    $('#notice').textContent = ''
    current = run.timer
    schedule = plan(current)
    lastKey = null
    lastTick = null
    root.innerHTML = `<div class="running">
  ${header(current.title, circle('exit', 'Quitter', 'close'), '<strong id="remaining"></strong>')}
  <div class="face">
    <div class="tools">${circle('reset', 'Recommencer', 'reset')}${sessionTools}${circle('volume', 'Activer ou couper le son', 'sound')}</div>
    <div class="readout"><h2 id="phase"></h2><strong id="digits"></strong></div>
    <div class="tools">${circle('previous', 'Précédent', 'back')}${circle('next', 'Suivant', 'next')}</div>
    <div id="progress"></div>
  </div>
  <div id="upcoming"><small>Ensuite</small><b></b></div>
  <div class="controls"><div><small>Round</small><strong id="round"></strong></div>
  <button data-do="pause" id="pause"></button><div><small>Cycle</small><strong id="cycle"></strong></div></div></div>`
    onMount()
    refresh()
  }
  function refresh() {
    save('active', run)
    wake()
    const paused = run.since === null
    setTimerActive(!paused)
    $('#pause').innerHTML = icon(paused ? 'play' : 'pause')
    $('#pause').setAttribute('aria-label', paused ? 'Reprendre' : 'Pause')
    $('[data-do="volume"]').classList.toggle('muted', !prefs.volume)
    cancelAnimationFrame(frame)
    tick()
  }
  function finish(done) {
    cancelAnimationFrame(frame)
    run = null
    save('active', null)
    wake()
    modal.close()
    if (done) {
      signal('Séance terminée', 'boxingBell')
      notify('Séance terminée !')
    }
    setTimerActive(false)
    onFinish(current)
  }
  function tick() {
    const time = elapsed(run, Date.now())
    const state = locate(schedule, time, current.lapTime)
    if (!state) return finish(true)
    const { phase: p, index, display, progress, lap } = state,
      next = schedule.phases[index + 1]
    const key = index + ':' + lap,
      paused = run.since === null,
      up = p.end === Infinity
    const changed = lastKey !== key
    if (changed) {
      if (!paused) signal(p.name, p.sound)
      lastKey = key
      $('.face').style.background = colors[p.color]
      $('#round').textContent = up ? lap + 1 : p.round
      $('#cycle').textContent = p.cycle + ' / ' + current.cycles
      $('#upcoming b').textContent = next?.name || (up ? 'Tour suivant' : 'Fin de séance')
      $('#upcoming').style.backgroundColor = colors[next?.color || 'green']
      $('[data-do="next"]').disabled = !next
    }
    if (!paused && !up && display <= 3 && prefs.countdown && lastTick !== key + ':' + display) {
      if (!changed) play('countdownPip')
      lastTick = key + ':' + display
    }
    const label = paused ? 'Pause' : p.name
    if ($('#phase').textContent !== label) {
      $('#phase').textContent = label
      $('#phase').classList.toggle('verbose', label.length > 22)
    }
    const value = format(display)
    if ($('#digits').textContent !== value) {
      $('#digits').textContent = value
      $('#digits').classList.toggle('long', value.length > 5)
    }
    const total = isStopwatch(current) ? format(Math.floor(time)) : format(schedule.total - time)
    if ($('#remaining').textContent !== total) $('#remaining').textContent = total
    $('#progress').style.transform = 'scaleX(' + progress + ')'
    if (!paused) frame = requestAnimationFrame(tick)
  }

  function action(command) {
    switch (command) {
      case 'pause':
        if (run.since === null) run.since = Date.now()
        else {
          run.offset = elapsed(run, Date.now())
          run.since = null
          window.speechSynthesis?.cancel()
        }
        refresh()
        break
      case 'exit':
        confirmAction('Arrêter la séance ?', () => finish(false))
        break
      case 'reset':
        confirmAction('Recommencer au début ?', () => start())
        break
      case 'volume':
        if (prefs.volume) {
          prefs.previous = prefs.volume
          prefs.volume = 0
        } else prefs.volume = prefs.previous || 70
        save('options', prefs)
        refresh()
        break
      case 'previous':
      case 'next': {
        const state = locate(schedule, elapsed(run, Date.now()), current.lapTime)
        if (!state) return finish(true)
        const phase = schedule.phases[Math.max(0, state.index + (command === 'next' ? 1 : -1))]
        if (phase) {
          run.offset = phase.start
          if (run.since !== null) run.since = Date.now()
          refresh()
        }
      }
    }
  }

  return {
    start,
    action,
    active: () => run?.since != null,
    restore(saved) {
      run = saved
      session()
    },
  }
}
