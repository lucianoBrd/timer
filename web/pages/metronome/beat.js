export const presets = [5, 10, 15, 20]

export function nextCadence(value, delta) {
  return 70 + ((value - 70 + delta + 132) % 132)
}

export function timeLabel(seconds) {
  return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, Math.floor(seconds) % 60]
    .map((n) => String(n).padStart(2, '0'))
    .join(':')
}

// One stride spans two steps. The native double pattern divides the unused
// duration equally between its two sounds.
export function pattern(cadence, double, first, second) {
  const period = 120 / cadence
  const rest = period - first - (double ? second : 0)
  return { period, secondAt: double ? first + rest / 2 : null }
}

// Audio rendering owns the clock. A looping buffer avoids per-beat JS timers.
export function makeLoop(context, config, clips) {
  const [a, b] = clips
  const { period, secondAt } = pattern(config.cadence, config.double, a.duration, b.duration)
  const rate = context.sampleRate
  const buf = context.createBuffer(2, Math.round(period * rate), rate)
  for (let channel = 0; channel < 2; channel++) {
    buf.copyToChannel(a.getChannelData(channel % a.numberOfChannels), channel)
    if (secondAt !== null)
      buf.copyToChannel(
        b.getChannelData(channel % b.numberOfChannels),
        channel,
        Math.round(secondAt * rate),
      )
  }
  const node = context.createBufferSource()
  node.buffer = buf
  node.playbackRate.value = buf.duration / period
  node.loop = true
  return { node, period, secondAt }
}
