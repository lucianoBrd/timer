export const exercises = [
  ['Cohérence cardiaque', 5, 5],
  ['Flux énergisant', 6, 4],
  ['Sommeil profond', 4, 6],
  ['Calme clair', 5, 7],
  ['Équilibre intérieur', 4, 4],
  ['Les petits', 3, 3],
]

// Integer milliseconds avoid fractional boundaries when a phase lasts e.g. 3.1 s.
export function breathAt({ inhale, exhale, minutes }, ms) {
  const rise = Math.round(inhale * 1000),
    period = rise + Math.round(exhale * 1000)
  const remaining = Math.max(0, minutes * 60000 - ms)
  const part = ms % period
  const up = part < rise
  const position = up ? part / rise : (period - part) / (period - rise)
  return {
    up,
    height: (1 - Math.cos(position * Math.PI)) / 2,
    phase: 2 * Math.floor(ms / period) + (up ? 0 : 1),
    left: Math.ceil(((up ? rise : period) - part) / 1000),
    seconds: Math.ceil(remaining / 1000),
    breaths: Math.ceil(remaining / period),
    done: remaining === 0,
  }
}

export function dayId(date) {
  const d = new Date(date)
  return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000
}

export function stats(entries, now = Date.now()) {
  const days = new Map()
  let seconds = 0,
    breaths = 0
  for (const entry of entries) {
    const day = dayId(entry.date)
    days.set(day, (days.get(day) || 0) + entry.seconds)
    seconds += entry.seconds
    breaths += Math.round(entry.seconds / (entry.inhale + entry.exhale))
  }
  let best = 0,
    current = 0,
    last
  for (const day of [...days.keys()].sort((a, b) => a - b)) {
    current = day === last + 1 ? current + 1 : 1
    best = Math.max(best, current)
    last = day
  }
  if (dayId(now) - last > 1) current = 0
  return { days, seconds, breaths, best, current }
}

export function calendar(times, now = new Date()) {
  const stamp = now.toISOString().replaceAll(/[-:]/g, '').slice(0, 15) + 'Z'
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Timer//Coherence//FR']
  const pad = (n) => String(n).padStart(2, '0')
  for (const time of times) {
    const date = new Date(now)
    const [hour, min] = time.split(':').map(Number)
    date.setHours(hour, min, 0, 0)
    if (date <= now) date.setDate(date.getDate() + 1)
    const start =
      String(date.getFullYear()) +
      pad(date.getMonth() + 1) +
      pad(date.getDate()) +
      'T' +
      pad(hour) +
      pad(min) +
      '00'
    lines.push(
      'BEGIN:VEVENT',
      // Keep the UID stable for reminders already imported into calendars.
      'UID:coherence-' + pad(hour) + pad(min) + '@timerplus.local',
      'DTSTAMP:' + stamp,
      'DTSTART:' + start,
      'DURATION:PT5M',
      'RRULE:FREQ=DAILY',
      'SUMMARY:Pause respiration - Timer',
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      'DESCRIPTION:Pause respiration',
      'TRIGGER:PT0S',
      'END:VALARM',
      'END:VEVENT',
    )
  }
  return [...lines, 'END:VCALENDAR', ''].join('\r\n')
}
