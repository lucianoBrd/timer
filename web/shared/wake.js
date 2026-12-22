export function createWakeLock(shouldStayAwake) {
  let lock
  const needsLock = () => document.visibilityState === 'visible' && shouldStayAwake()
  let requestingLock = false
  async function wake() {
    if (!needsLock()) {
      lock?.release().catch(() => {})
      lock = null
      return
    }
    if (requestingLock || !navigator.wakeLock || (lock && !lock.released)) return
    requestingLock = true
    try {
      const granted = await navigator.wakeLock.request('screen')
      if (needsLock()) lock = granted
      else await granted.release()
    } catch {
    } finally {
      requestingLock = false
    }
  }
  document.addEventListener('visibilitychange', wake)
  return wake
}
