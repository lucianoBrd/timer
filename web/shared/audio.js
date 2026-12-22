export function createAudio(browser = navigator) {
  let context
  const samples = new Map()
  // WebKit normally routes Web Audio through the iPhone's silent switch.
  // Only claim the media channel when a caller actually needs playback.
  let session, previousType, requestedType
  try {
    session = browser.audioSession
  } catch {
    // Some embedded browsers restrict access to the experimental API.
  }
  function setSessionMode(type) {
    if (!session) return
    try {
      if (type) {
        if (session.type === type) return
        previousType ??= session.type
        session.type = type
        requestedType = type
      } else if (previousType != null) {
        if (session.type === requestedType) session.type = previousType
        previousType = requestedType = undefined
      }
    } catch {
      // Keep ordinary Web Audio available if the browser rejects a type.
    }
  }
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
  return { context: () => context, unlock, sample, setSessionMode, supportsPlayback: !!session }
}
