import { createLibrary } from './library.js'
import { createEditor } from './editor.js'
import { createSession } from './session.js'
import { timerPreferences } from './preferences.js'

export function createWorkouts(deps) {
  const library = createLibrary(deps)
  let current = library
  const editor = createEditor({
    ...deps,
    onSave(draft) {
      current = library
      library.saveWorkout(draft)
    },
    onCancel(editing) {
      current = library
      if (editing) library.show()
      else library.renderList()
    },
  })
  const player = createSession({
    ...deps,
    onFinish(timer) {
      current = library
      library.select(timer)
    },
  })

  function open(tab) {
    current = library
    library.open(tab)
  }
  function restore() {
    const saved = deps.read('active', null)
    if (saved) {
      current = player
      player.restore(saved)
    }
  }
  function action(command, ...args) {
    if (current === library) {
      if (command === 'edit' || command === 'new') {
        current = editor
        editor.open(command === 'edit' ? library.current : null)
        return
      }
      if (command === 'start') {
        current = player
        player.start(library.current)
        return
      }
    }
    current.action(command, ...args)
  }
  function space() {
    if (current === player) action('pause')
    else if (current === library && library.screen === 'preview') action('start')
  }
  function escape() {
    if (current === player) action('exit')
    else if (current === editor) action('discard')
    else if (library.screen === 'preview') action('back')
  }
  return {
    open,
    restore,
    action,
    active: player.active,
    space,
    escape,
    preferences: timerPreferences(deps),
  }
}
