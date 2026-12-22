export const distances = [
  [10000, '10 km'],
  [21097, 'Semi-marathon'],
  [42195, 'Marathon'],
]

export function parseValue(raw, decimal = true) {
  const value = String(raw).trim().replace(',', '.')
  const pattern = decimal ? /^(?:\d+(?:\.\d*)?|\.\d+)$/ : /^\d+$/
  return pattern.test(value) && Number(value) <= Number.MAX_SAFE_INTEGER ? Number(value) : NaN
}

export function calculatePace({ meters, hours = '', minutes = '', seconds = '', split = '400' }) {
  const distance = parseValue(meters)
  const h = parseValue(hours || 0, false),
    m = parseValue(minutes || 0, false),
    s = parseValue(seconds || 0)
  const total = h * 3600 + m * 60 + s
  const errors = {}
  if (!(distance > 0)) errors.meters = 'Indiquez une distance supérieure à zéro.'
  if (!Number.isFinite(h)) errors.hours = 'Indiquez un nombre entier d’heures positif ou nul.'
  if (!(m < 60)) errors.minutes = 'Les minutes doivent être comprises entre 0 et 59.'
  if (!(s < 60)) errors.seconds = 'Les secondes doivent être comprises entre 0 et 60 exclu.'
  if (total === 0) errors.minutes = 'Indiquez un chrono supérieur à zéro.'
  const leg = parseValue(split)
  if (!(leg > 0)) errors.split = 'Indiquez une distance de passage supérieure à zéro.'
  if (!(distance > 0 && total > 0 && m < 60 && s < 60)) return { errors }

  // The reference uses the exact speed for pace, but the displayed speed for splits.
  const speed = (distance / total) * 3.6
  const display = speed.toFixed(2)
  const pace = Math.floor(3600 / speed)
  if (Number(display) <= 0 || !Number.isSafeInteger(pace) || speed > Number.MAX_SAFE_INTEGER) {
    errors.meters = 'Vérifiez la distance et le chrono, la vitesse est hors plage.'
    return { errors }
  }
  const splitSeconds = Math.floor((leg / Number(display)) * 3.6)
  if (!Number.isSafeInteger(splitSeconds)) errors.split = 'Vérifiez la distance de passage.'
  return { speed: display, pace, splitSeconds: errors.split ? undefined : splitSeconds, errors }
}
