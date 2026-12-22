export function updateMediaSession({ playing, offset, cadence, start, stop }) {
  if ('mediaSession' in navigator && 'MediaMetadata' in window) {
    const media = navigator.mediaSession
    media.playbackState = playing ? 'playing' : offset ? 'paused' : 'none'
    if (playing || offset) {
      media.metadata = new MediaMetadata({
        title: 'Métronome · ' + cadence + ' pas/min',
        artist: 'Timer',
        artwork: [{ src: './timer-512.png', sizes: '512x512', type: 'image/png' }],
      })
    } else media.metadata = null
    for (const [key, fn] of Object.entries({
      pause: () => stop(),
      play: () => start(),
      stop: () => stop(true),
    })) {
      try {
        media.setActionHandler(key, playing || offset ? fn : null)
      } catch {}
    }
  }
}
