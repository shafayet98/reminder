import { context } from 'esbuild'
import { readFileSync, watchFile, unwatchFile } from 'node:fs'
import { basename } from 'node:path'
import { randomUUID } from 'node:crypto'

export async function watchClient(files, sources) {
  const clients = new Set()
  let app = randomUUID()
  let css = 0
  const version = () => app + ':' + css
  function notify(stylesOnly = false) {
    if (stylesOnly) css++
    else app = randomUUID()
    for (const client of clients) client.write('data: ' + version() + '\n\n')
  }

  const build = await context({
    absWorkingDir: process.cwd(),
    entryPoints: ['src/main.jsx'],
    bundle: true,
    outdir: 'dist',
    external: ['/assets/*'],
    write: false,
    logLevel: 'warning',
    plugins: [
      {
        name: 'reminder-live-reload',
        setup(builder) {
          builder.onEnd(({ errors, outputFiles }) => {
            if (errors.length) return // Keep serving the last successful build.
            const changed = []
            for (const file of outputFiles) {
              const url = '/' + basename(file.path)
              const content = Buffer.from(file.contents)
              if (files.get(url)?.[1].equals(content)) continue
              files.set(url, [url.endsWith('.css') ? 'text/css' : 'text/javascript', content])
              changed.push(url)
            }
            if (changed.length) notify(changed.length === 1 && changed[0] === '/main.css')
          })
        },
      },
    ],
  })
  await build.rebuild().catch(() => {}) // Watch for fixes even if startup has a syntax error.
  await build.watch()

  const watchers = []
  for (const [url, [type, path]] of sources) {
    const update = () => {
      try {
        files.set(url, [type, readFileSync(path)])
        notify()
      } catch (error) {
        console.error(error.message)
      }
    }
    watchFile(path, { interval: 250 }, update)
    watchers.push(() => unwatchFile(path, update))
  }
  return {
    html(content) {
      const script = '<script defer src="/__reload.js" data-version="' + version() + '"></script>'
      return content.toString().replace('</head>', script + '</head>')
    },
    connect(res) {
      res.setHeader('Content-Type', 'text/event-stream')
      res.write('retry: 500\ndata: ' + version() + '\n\n')
      clients.add(res)
      res.on('close', () => clients.delete(res))
    },
    async close() {
      for (const client of clients) client.end()
      watchers.forEach((stop) => stop())
      await build.dispose()
    },
  }
}
