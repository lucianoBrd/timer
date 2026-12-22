export function createPlayer({ audio, notify, cfg }) {
  const nodes = new Map()
  function stopSound(name) {
    nodes.get(name)?.node?.stop()
    nodes.delete(name)
  }
  function stopAll() {
    for (const name of nodes.keys()) stopSound(name)
    if (cfg.vibrate) navigator.vibrate?.(0)
  }
  async function sound(name) {
    const ctx = audio.context()
    if (!ctx) return
    stopSound(name)
    const token = {}
    nodes.set(name, token)
    try {
      const buf = await audio.sample('coherence-' + name + '.mp3')
      if (nodes.get(name) !== token) return
      const node = ctx.createBufferSource()
      token.node = node
      node.buffer = buf
      node.loop = name === 'music'
      const gain = ctx.createGain()
      gain.gain.value = node.loop ? 0.36 : 0.72
      node.connect(gain).connect(ctx.destination)
      node.start()
    } catch {
      notify('Son indisponible')
    }
  }

  return { stopSound, stopAll, sound }
}
