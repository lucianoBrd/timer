import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { posix as paths } from 'node:path'
import { createNavigation } from '../web/app/navigation.js'
import { createStorage } from '../web/shared/storage.js'

// Modules use relative, literal imports so the browser can run the tree as-is.
test('Les pages sont indépendantes et exposent uniquement index.js à app', () => {
  const files = new Set(
    readdirSync('web', { recursive: true })
      .map((file) => file.replaceAll('\\', '/'))
      .filter((file) => file.endsWith('.js')),
  )
  const imports = /(?:\bfrom\s*|\bimport\s*(?:\(\s*)?)['"]([^'"]+)['"]/g
  const visited = new Set()
  function visit(file, stack) {
    assert.ok(!stack.includes(file), 'Cycle : ' + [...stack, file].join(' → '))
    if (visited.has(file)) return
    visited.add(file)
    const source = readFileSync('web/' + file, 'utf8')
    const [layer, page] = file.split('/')
    for (const [, specifier] of source.matchAll(imports)) {
      const imported = paths.join(paths.dirname(file), specifier)
      const [target, other, entry] = imported.split('/')
      const edge = file + ' → ' + imported
      assert.ok(specifier.startsWith('.') && files.has(imported), edge)
      if (layer === 'shared') assert.equal(target, 'shared', edge)
      if (layer === 'pages')
        assert.ok(target === 'shared' || (target === 'pages' && page === other), edge)
      if (layer === 'app' && target === 'pages') assert.equal(entry, 'index.js', edge)
      visit(imported, [...stack, file])
    }
  }
  visit('app/main.js', [])
  assert.deepEqual(
    [...files].filter((f) => !visited.has(f)),
    [],
    'Modules orphelins',
  )
})

test('Un nouvel onglet gère ses commandes et sa sortie sans modifier le routeur', () => {
  const events = []
  const demo = {
    open: () => events.push('open'),
    action: (key, arg) => events.push(key, arg),
    leave: () => events.push('leave'),
    space: () => events.push('space'),
  }
  const nav = createNavigation([
    { id: 'demo', page: demo },
    { id: 'library', page: { open() {} } },
  ])
  nav.open('demo')
  nav.dispatch('local:5')
  nav.shortcut('Space')
  nav.dispatch('library')
  nav.dispatch('demo:toggle:2')
  nav.shortcut('Space')
  assert.deepEqual(events, ['open', 'local', '5', 'space', 'leave', 'toggle', '2'])
})
test('Les identifiants de navigation ambigus sont refusés', () => {
  const tab = { id: 'duplicate', page: { open() {} } }
  assert.throws(() => createNavigation([tab, tab]))
  assert.throws(() => createNavigation([{ ...tab, id: 'a:b' }]))
})
test('Le stockage conserve le préfixe existant et isole une valeur corrompue', () => {
  const map = new Map([
    ['tp2.active', '{"offset":40}'],
    ['tp2.options', '{'],
  ])
  const errors = []
  const store = createStorage(
    { getItem: (key) => map.get(key), setItem: (k, v) => map.set(k, v) },
    (m) => errors.push(m),
  )
  assert.equal(store.read('active', null).offset, 40)
  assert.deepEqual(store.read('options', {}), {})
  assert.equal(errors.length, 1)
  store.save('library', [1])
  assert.equal(map.get('tp2.library'), '[1]')
})
