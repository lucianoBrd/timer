export function createSignals({ audio, sounds, prefs, notify }) {
  async function play(sound) {
    const ctx = audio.context()
    if (!prefs.volume || !ctx || !sounds.includes(sound)) return
    try {
      const buffer = await audio.sample(sound + '.wav')
      const source = ctx.createBufferSource(),
        gain = ctx.createGain()
      source.buffer = buffer
      gain.gain.value = prefs.volume / 100
      source.connect(gain).connect(ctx.destination)
      source.start()
    } catch {
      notify('Son indisponible')
    }
  }
  function signal(name, sound) {
    play(sound)
    if (prefs.vibrate) navigator.vibrate?.(180)
    if (prefs.voice && window.speechSynthesis) {
      speechSynthesis.cancel()
      const voice = new SpeechSynthesisUtterance(name)
      voice.lang = 'fr-FR'
      voice.volume = prefs.volume / 100
      speechSynthesis.speak(voice)
    }
  }
  return { play, signal }
}
