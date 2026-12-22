import test from 'node:test'
import assert from 'node:assert/strict'
import { createDraft, changeBlocks, draftError } from '../web/pages/workouts/draft.js'

test('Une modification conserve le modèle source et alterne effort et repos', () => {
  const timer = createDraft()
  changeBlocks(timer.blocks, 'round')
  const draft = createDraft(timer)
  changeBlocks(draft.blocks, 'append', 0)
  assert.deepEqual(
    draft.blocks[0].steps.map((s) => s.role),
    ['work', 'rest', 'work'],
  )
  assert.equal(timer.blocks[0].steps.length, 2)
})
test('Réorganisation des blocs et suppression du dernier intervalle', () => {
  const { blocks } = createDraft()
  changeBlocks(blocks, 'round')
  changeBlocks(blocks, 'block')
  changeBlocks(blocks, 'up', 1)
  assert.equal(blocks[0].steps.length, 1)
  changeBlocks(blocks, 'delete', 0, 0)
  assert.equal(blocks.length, 1)
  assert.equal(blocks[0].repeat, 3)
})
test('Validation du nombre de phases avant la planification', () => {
  const draft = createDraft()
  assert.ok(draftError(draft))
  changeBlocks(draft.blocks, 'round')
  assert.equal(draftError(draft), null)
  draft.cycles = 99
  draft.blocks[0].repeat = 99
  changeBlocks(draft.blocks, 'append', 0)
  assert.ok(draftError(draft))
  assert.equal(draftError({ mode: 'stopwatch', blocks: [] }), null)
})
