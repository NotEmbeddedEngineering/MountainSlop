const http = require('node:http')
const { once } = require('node:events')
const path = require('node:path')
const esbuild = require('esbuild')
const { buildOptions, renderHtml, template, style } = require('./build.cjs')

const host = '127.0.0.1'
const port = 5173
let html

// Serve just the in-memory game, never the source tree or the committed build.
const server = http.createServer((req, res) => {
  res.setHeader('Cache-Control', 'no-store')
  if (req.headers.host !== `${host}:${port}` && req.headers.host !== `localhost:${port}`) {
    res.writeHead(403).end()
    return
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { Allow: 'GET, HEAD' }).end()
    return
  }
  const route = req.url.split('?')[0]
  if (route !== '/' && route !== '/index.html') {
    res.writeHead(404).end()
    return
  }
  if (!html) {
    res.writeHead(503, { 'Content-Type': 'text/plain; charset=utf-8' })
    res.end('Gra nie jest jeszcze gotowa. Sprawdź terminal i odśwież stronę.')
    return
  }
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
  res.end(html)
})

const preview = {
  name: 'game-preview',
  setup(build) {
    // The template and stylesheet sit outside esbuild's JS import graph.
    const watchFiles = [path.resolve(template), path.resolve(style)]
    build.onLoad({ filter: /[/\\]main\.[jt]s$/ }, () => ({ watchFiles }))
    build.onEnd(({ errors, outputFiles }) => {
      html = undefined
      if (errors.length) return
      html = Buffer.from(renderHtml(outputFiles[0].text))
      console.log(`Podgląd gotowy na http://${host}:${port}/ — odśwież stronę po zmianach.`)
    })
  },
}

async function dev() {
  const ctx = await esbuild.context({ ...buildOptions, minify: false, plugins: [preview] })
  async function stop() {
    server.close()
    await ctx.dispose()
  }
  process.once('SIGINT', stop)
  process.once('SIGTERM', stop)
  try {
    server.listen(port, host)
    await once(server, 'listening')
    await ctx.watch()
  } catch (err) {
    await stop()
    throw err
  }
}

dev().catch((err) => {
  console.error(`Nie udało się uruchomić podglądu. ${err.message}`)
  process.exitCode = 1
})
