export function createAudio() {
  let context
  const samples = new Map()
  function unlock() {
    if (!window.AudioContext) return
    context ??= new AudioContext()
    if (context.state !== 'running') context.resume().catch(() => {})
  }
  async function decode(file) {
    const response = await fetch('./sounds/' + file)
    if (!response.ok) throw new Error('Son introuvable ' + file)
    return context.decodeAudioData(await response.arrayBuffer())
  }
  function sample(file) {
    if (!samples.has(file)) {
      // Concurrent playback shares a decode. A failed request can be retried.
      samples.set(
        file,
        decode(file).catch((error) => {
          samples.delete(file)
          throw error
        }),
      )
    }
    return samples.get(file)
  }
  return { context: () => context, unlock, sample }
}
