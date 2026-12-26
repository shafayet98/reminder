import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { setTimeout as pause } from 'node:timers/promises'
import { watchClient } from './watch.js'

test('live updates distinguish stylesheet changes from application and static file edits', async () => {
  const cwd = process.cwd()
  const dir = mkdtempSync(join(tmpdir(), 'reminder-watch-'))
  let live
  try {
    process.chdir(dir)
    mkdirSync('src')
    writeFileSync('src/main.jsx', "import './style.css'; console.log('before')")
    writeFileSync('src/style.css', 'body { color: red }')
    writeFileSync('index.html', '<head></head>')
    const files = new Map()
    live = await watchClient(files, new Map([['/', ['text/html', 'index.html']]]))
    const events = []
    const response = Object.assign(new EventEmitter(), {
      setHeader() {},
      write: (data) => events.push(data.match(/data: (.+)/)[1]),
      end() {},
    })
    live.connect(response)
    assert.ok(live.html('<head></head>').includes(events[0]))
    async function change(path, source) {
      const count = events.length
      writeFileSync(path, source)
      for (let tries = 0; tries < 100 && events.length === count; tries++) await pause(50)
      assert.ok(events.length > count, 'No update after editing ' + path)
      return events.at(-1).split(':')[0]
    }
    const original = events[0].split(':')[0]
    assert.equal(await change('src/style.css', 'body { color: blue }'), original)
    assert.match(files.get('/main.css')[1].toString(), /blue/)
    const script = await change('src/main.jsx', "import './style.css'; console.log('after')")
    assert.notEqual(script, original)
    assert.match(files.get('/main.js')[1].toString(), /after/)
    assert.notEqual(await change('index.html', '<head></head>updated'), script)
    assert.match(files.get('/')[1].toString(), /updated/)
  } finally {
    await live?.close()
    process.chdir(cwd)
    rmSync(dir, { recursive: true, force: true })
  }
})
