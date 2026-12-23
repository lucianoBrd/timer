export function createSignals({ audio, sounds, prefs, notify }) {
  let running = false
  let pending = 0
  const players = new Set()
  function syncPlayback() {
    const audible = players.size > 0 || (prefs.volume > 0 && (running || pending > 0))
    audio.setSessionMode(prefs.mixMusic ? 'ambient' : audible ? 'playback' : null)
  }
  function setMediaActive(player, active) {
    if (active) players.add(player)
    else players.delete(player)
    syncPlayback()
  }
  function setTimerActive(active) {
    running = active
    syncPlayback()
  }
  // Previews and the last bell can outlive a session or overlap another cue.
  function ended() {
    pending--
    syncPlayback()
  }
  async function play(sound) {
    const ctx = audio.context()
    if (!prefs.volume || !ctx || !sounds.includes(sound)) return
    pending++
    syncPlayback()
    try {
      const buffer = await audio.sample(sound + '.wav')
      const source = ctx.createBufferSource(),
        gain = ctx.createGain()
      source.buffer = buffer
      gain.gain.value = prefs.volume / 100
      source.connect(gain).connect(ctx.destination)
      source.onended = ended
      source.start()
    } catch {
      ended()
      notify('Son indisponible')
    }
  }
  function signal(name, sound) {
    play(sound)
    if (prefs.vibrate) navigator.vibrate?.(180)
    if (prefs.voice && prefs.volume > 0 && window.speechSynthesis) {
      speechSynthesis.cancel()
      const voice = new SpeechSynthesisUtterance(name)
      voice.lang = 'fr-FR'
      voice.volume = prefs.volume / 100
      speechSynthesis.speak(voice)
    }
  }
  return { play, signal, setTimerActive, syncPlayback, setMediaActive }
}
