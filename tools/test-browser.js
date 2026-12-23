import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { serveBuild } from './static-server.js'

// A project subpath catches absolute asset URLs that would break on GitHub Pages.
const { server, url } = await serveBuild(0, '/timer/')
try {
  for (const file of [
    'browser',
    'metro-browser',
    'coherence-browser',
    'pace-browser',
    'settings-browser',
    'update-browser',
  ]) {
    const child = spawn(process.execPath, ['tests/' + file + '.cjs', url], { stdio: 'inherit' })
    const [exitCode] = await once(child, 'exit')
    if (exitCode !== 0) throw new Error('Échec du scénario ' + file)
  }
} finally {
  server.close()
}
