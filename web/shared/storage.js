// Keep the original namespace so existing installations retain their sessions.
export function createStorage(storage, onError) {
  const prefix = 'tp2.'
  function read(key, fallback) {
    try {
      return JSON.parse(storage.getItem(prefix + key)) ?? fallback
    } catch {
      onError('Lecture impossible pour ' + key)
      return fallback
    }
  }
  function save(key, value) {
    try {
      storage.setItem(prefix + key, JSON.stringify(value))
    } catch {
      onError('Sauvegarde locale impossible')
    }
  }
  return { read, save }
}
