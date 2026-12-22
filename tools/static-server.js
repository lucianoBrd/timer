import { createServer } from 'node:http'
import { readFile, readdir } from 'node:fs/promises'
import { extname } from 'node:path'

const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.png': 'image/png',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
  '.ttf': 'font/ttf',
  '.wav': 'audio/wav',
  '.mp3': 'audio/mpeg',
}

export async function serveBuild(port, scope = '/') {
  const root = new URL('../dist/', import.meta.url)
  const files = new Set(
    (await readdir(root, { recursive: true })).map((file) => file.replaceAll('\\', '/')),
  )
  const server = createServer(async (req, res) => {
    try {
      const path = new URL(req.url, 'http://localhost').pathname
      const file = path.slice(scope.length) || 'index.html'
      const type = types[extname(file)]
      if (!path.startsWith(scope) || !type || !files.has(file)) return res.writeHead(404).end()
      const bytes = await readFile(new URL(file, root))
      res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-cache' })
      res.end(bytes)
    } catch {
      res.writeHead(404).end()
    }
  })
  await new Promise((resolve, reject) => server.once('error', reject).listen(port, '127.0.0.1', resolve))
  return { server, url: 'http://127.0.0.1:' + server.address().port + scope }
}
