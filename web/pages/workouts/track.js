import { createTrack, renderPcm, wave } from '../../shared/track.js'
import { cues } from './clock.js'

export function createWorkoutTrack({ audio, prefs, notify, setMediaActive, play }) {
  let current
  function stop() {
    if (!current) return
    current.stop()
    setMediaActive(current, false)
    current = null
  }
  async function start(schedule, from, onPause, onResume) {
    stop()
    const ctx = audio.context()
    if (!ctx || prefs.mixMusic || !prefs.volume || !Number.isFinite(schedule.total)) return
    let track
    const failed = (initial) => {
      if (track && current !== track) return
      stop()
      if (initial) {
        const first = cues(schedule, prefs.countdown, from).next().value
        if (first?.at === from) play(first.sound)
      }
      notify('Lecture verrouillée indisponible. Gardez Timer à l’écran.')
    }
    try {
      track = createTrack()
      current = track
      setMediaActive(track, true)
      const events = [...cues(schedule, prefs.countdown, from)].filter((e) => e.sound !== 'none')
      const buffers = new Map()
      await Promise.all(
        [...new Set(events.map((e) => e.sound))].map(async (sound) => {
          buffers.set(sound, await audio.sample(sound + '.wav'))
        }),
      )
      if (current !== track) return
      const clips = events.map(({ at, sound }) => ({ at: at - from, buffer: buffers.get(sound) }))
      const pcm = renderPcm(ctx.sampleRate, clips, prefs.volume / 100)
      await track.play(wave(ctx.sampleRate, pcm))
      if (current !== track) return
      const { player } = track
      player.onended = () => {
        // The entire workout can finish while the display is suspended.
        onResume(schedule.total)
        stop()
      }
      player.onerror = () => failed(false)
      player.onpause = () => {
        if (!player.ended) onPause(from + player.currentTime)
      }
      player.onplaying = player.onseeked = () => {
        if (!player.paused) onResume(from + player.currentTime)
      }
      onResume(from + player.currentTime)
    } catch {
      failed(true)
    }
  }
  return { start, stop, active: () => !!current }
}
