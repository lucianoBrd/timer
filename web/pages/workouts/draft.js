import { isStopwatch } from './config.js'

export function createDraft(timer) {
  if (timer) return structuredClone(timer)
  return {
    title: '',
    prepare: 10,
    cycles: 1,
    restBetweenCycles: 0,
    cooldown: 0,
    blocks: [],
    mode: 'custom',
    color: 'green',
    group: 'Personnel',
  }
}

function step(rest = false) {
  return rest
    ? { name: 'Repos', seconds: 10, role: 'rest', sound: 'beep' }
    : { name: 'Effort', seconds: 20, role: 'work', sound: 'censor' }
}

export function changeBlocks(blocks, command, index, stepIndex) {
  switch (command) {
    case 'block':
      blocks.push({ repeat: 1, steps: [step()] })
      break
    case 'round':
      blocks.push({ repeat: 3, steps: [step(), step(true)] })
      break
    case 'remove':
      blocks.splice(index, 1)
      break
    case 'up':
      if (index > 0) blocks.splice(index - 1, 0, blocks.splice(index, 1)[0])
      break
    case 'append': {
      const steps = blocks[index].steps
      steps.push(step(steps.at(-1).role === 'work'))
      break
    }
    case 'delete': {
      const steps = blocks[index].steps
      steps.splice(stepIndex, 1)
      if (!steps.length) blocks.splice(index, 1)
      break
    }
    default:
      throw new Error('Commande de bloc inconnue ' + command)
  }
}

export function draftError(draft) {
  if (isStopwatch(draft)) return null
  if (!draft.blocks.length) return 'Ajoutez un intervalle'
  const perCycle = draft.blocks.reduce((sum, block) => sum + block.repeat * block.steps.length, 0)
  return draft.cycles * perCycle > 20000 ? 'Réduisez le nombre de répétitions' : null
}
