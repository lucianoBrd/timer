// Give the media player a complete WAV. WebKit can suspend both animation
// frames and the Web Audio context when an installed app leaves the screen.
export function wave(rate, pcm) {
  if (pcm.size > 0xffffffff - 36) throw new RangeError('Piste trop longue')
  const header = new DataView(new ArrayBuffer(44))
  const tag = (offset, text) => {
    for (let i = 0; i < text.length; i++) header.setUint8(offset + i, text.charCodeAt(i))
  }
  tag(0, 'RIFF')
  header.setUint32(4, pcm.size + 36, true)
  tag(8, 'WAVEfmt ')
  header.setUint32(16, 16, true)
  header.setUint16(20, 1, true)
  header.setUint16(22, 1, true)
  header.setUint32(24, rate, true)
  header.setUint32(28, rate * 2, true)
  header.setUint16(32, 2, true)
  header.setUint16(34, 16, true)
  tag(36, 'data')
  header.setUint32(40, pcm.size, true)
  return new Blob([header, pcm], { type: 'audio/wav' })
}

// Reuse the same silent ranges and samples for long workouts. Only mix
// overlapping sounds (e.g. a countdown over a gong) into a new buffer.
export function renderPcm(rate, events, volume, duration = Infinity) {
  const parts = []
  const clips = new Map()
  let silence,
    position = 0
  const limit = Math.round(duration * rate)
  if (events.length && events.at(-1).at * rate * 2 > 0xffffffff - 36)
    throw new RangeError('Piste trop longue')
  function pad(to) {
    if (to <= position) return
    silence ??= new Blob([new Int16Array(rate * 10)])
    while (to - position >= rate * 10) {
      parts.push(silence)
      position += rate * 10
    }
    if (to > position) parts.push(silence.slice(0, (to - position) * 2))
    position = to
  }
  function encode(samples) {
    const data = new Int16Array(samples.length)
    for (let i = 0; i < data.length; i++)
      data[i] = Math.round(Math.max(-1, Math.min(1, samples[i] * volume)) * 32767)
    return new Blob([data])
  }
  for (let i = 0; i < events.length; i++) {
    const { at, buffer } = events[i]
    const start = Math.round(at * rate)
    if (start >= limit) break
    pad(start)
    let end = start + buffer.length
    let next = i + 1
    while (next < events.length && Math.round(events[next].at * rate) < end) {
      const event = events[next++]
      end = Math.max(end, Math.round(event.at * rate) + event.buffer.length)
    }
    if (next === i + 1) {
      if (!clips.has(buffer)) clips.set(buffer, encode(buffer.getChannelData(0)))
      const clip = clips.get(buffer)
      parts.push(end > limit ? clip.slice(0, (limit - start) * 2) : clip)
    } else {
      // Short repeated phases can overlap continuously for an entire session.
      // Bound the temporary mix even when the workout has thousands of rounds.
      let first = i
      for (let frame = start; frame < Math.min(end, limit); frame += rate * 10) {
        const mix = new Float32Array(Math.min(end - frame, limit - frame, rate * 10))
        for (let k = first; k < next; k++) {
          const offset = Math.round(events[k].at * rate) - frame
          if (offset >= mix.length) break
          const samples = events[k].buffer.getChannelData(0)
          if (k === first && offset + samples.length <= 0) first++
          const count = Math.min(samples.length, mix.length - offset)
          for (let j = Math.max(0, -offset); j < count; j++) mix[offset + j] += samples[j]
        }
        parts.push(encode(mix))
      }
      i = next - 1
    }
    position = end
  }
  if (Number.isFinite(limit)) pad(limit)
  return new Blob(parts)
}

export function createTrack() {
  // Start this element in the tap handler, before asynchronous sample decoding.
  const player = new Audio()
  let url = URL.createObjectURL(wave(8000, new Blob([new Int16Array(400)])))
  player.src = url
  player.play().catch(() => {})
  function stop() {
    if (!url) return
    player.onended = player.onpause = player.onerror = null
    player.onplaying = player.onseeked = player.ontimeupdate = null
    player.pause()
    player.removeAttribute('src')
    player.load()
    URL.revokeObjectURL(url)
    url = null
  }
  async function play(blob, loop = false) {
    if (!url) return
    URL.revokeObjectURL(url)
    url = URL.createObjectURL(blob)
    player.src = url
    player.loop = loop
    await player.play()
  }
  return { player, play, stop }
}
