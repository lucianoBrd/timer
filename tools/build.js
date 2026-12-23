import { cpSync, readFileSync, readdirSync, writeFileSync, rmSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'
process.chdir(fileURLToPath(new URL('../', import.meta.url)))
const files = readdirSync('web', { recursive: true, withFileTypes: true })
  .filter((x) => x.isFile())
  .map((x) => (x.parentPath + '/' + x.name).replaceAll('\\', '/').slice(4))
  .sort()
const digest = createHash('sha256')
for (const file of files) digest.update(file).update(readFileSync('web/' + file))
const worker = readFileSync('tools/worker.js', 'utf8')
const version = digest.update(worker).digest('hex').slice(0, 16)
rmSync('dist', { recursive: true, force: true })
cpSync('web', 'dist', { recursive: true })
// Report the version of the document on screen, even during a worker update.
const html = readFileSync('web/index.html', 'utf8')
writeFileSync('dist/index.html', html.replace('<html ', `<html data-version="${version}" `))
writeFileSync('dist/sw.js', `const version='${version}', files=${JSON.stringify(files)};\n${worker}`)
console.log(files.length + ' fichiers, version ' + version)
