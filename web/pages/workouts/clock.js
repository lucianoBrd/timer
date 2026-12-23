// Store absolute boundaries so a delayed animation frame never lengthens a phase.
export function plan(timer) {
  const phases = []
  let total = 0
  function add(name, seconds, color, sound, cycle = 1, round = 1) {
    if (!seconds) return
    const start = total
    total += seconds
    phases.push({ name, seconds, color, sound, cycle, round, start, end: total })
  }
  add('Préparation', timer.prepare, 'yellow', 'countdownPip')
  if (timer.mode === 'stopwatch') {
    add('Chronomètre', Infinity, 'green', timer.soundScheme)
  } else {
    for (let c = 1; c <= timer.cycles; c++) {
      let round = 0
      for (const block of timer.blocks) {
        for (let r = 0; r < block.repeat; r++) {
          round++
          for (const step of block.steps)
            add(
              step.name,
              step.seconds,
              step.color || (step.role === 'rest' ? 'red' : 'green'),
              step.sound,
              c,
              round,
            )
        }
      }
      if (c < timer.cycles) add('Entre les cycles', timer.restBetweenCycles, 'orange', 'beep', c, round)
    }
    add('Récupération', timer.cooldown, 'blue', 'bellGong', timer.cycles)
  }
  return { phases, total, duration: total - timer.prepare }
}
export function elapsed(run, now) {
  return run.offset + (run.since === null ? 0 : Math.max(0, now - run.since) / 1000)
}

// A short phase starts with its own signal, never with a second, simultaneous pip.
export function* cues(schedule, countdown, from = 0) {
  for (const phase of schedule.phases) {
    if (phase.end <= from) continue
    if (phase.start >= from) yield { at: phase.start, sound: phase.sound }
    if (phase.end === Infinity) return
    if (countdown) {
      for (let n = Math.min(3, phase.seconds - 1); n > 0; n--) {
        const at = phase.end - n
        if (at >= from) yield { at, sound: 'countdownPip' }
      }
    }
  }
  yield { at: schedule.total, sound: 'boxingBell' }
}

export function locate(schedule, time, lapTime) {
  let low = 0,
    high = schedule.phases.length
  while (low < high) {
    const mid = (low + high) >>> 1
    if (schedule.phases[mid].end <= time) low = mid + 1
    else high = mid
  }
  const phase = schedule.phases[low]
  if (!phase) return null
  const up = phase.end === Infinity
  const position = time - phase.start
  const lap = up && lapTime ? Math.floor(position / lapTime) : 0
  return {
    phase,
    index: low,
    lap,
    display: up ? Math.floor(position) : Math.ceil(phase.end - time),
    progress: up ? (lapTime ? (position % lapTime) / lapTime : 0) : position / phase.seconds,
  }
}
