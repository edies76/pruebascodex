const { chromium } = require('playwright'),
  fs = require('fs')
const { build } = require('esbuild')
// Instrument an in-memory bundle, with no debug hooks in the shipped HTML.
;(async () => {
  const patch = (f, a, b) => {
    if (!f.includes(a)) throw Error(a)
    return f.replace(a, b)
  }
  let file = fs.readFileSync('src/game.js', 'utf8')
  file = patch(
    file,
    '        preferences()\n        game.tick',
    '        preferences()\n        window.inspect={game,world,renderer,hero,trial,instrumentsUpdate,draw}\n        game.tick',
  )
  file = patch(file, 'if (paused) return', 'if (playing) return')
  file = patch(file, 'alpha: true', 'alpha:true,preserveDrawingBuffer:true')
  const code = (
    await build({
      stdin: { contents: file, resolveDir: process.cwd() + '/src' },
      bundle: true,
      write: false,
    })
  ).outputFiles[0].text
  const html = fs.readFileSync('dist/index.html', 'utf8')
  const instrumented =
    html.slice(0, html.indexOf('};', html.indexOf('const CITY_ASSETS=')) + 2) +
    code +
    '</script></body></html>'

  const b = await chromium.launch({
    executablePath: process.env.CHROME || '/usr/bin/chromium',
    args: ['--no-sandbox', '--enable-unsafe-swiftshader'],
  })
  const p = await b.newPage({ viewport: { width: 1200, height: 720 } })
  p.on('pageerror', (e) => console.error(e))
  p.on('console', (m) => {
    if (m.type() === 'error') console.error(m.text())
  })
  await p.route('http://localhost:3000/', (r) =>
    r.fulfill({ body: instrumented, contentType: 'text/html' }),
  )
  await p.goto('http://localhost:3000/')
  await p.click('#start')
  await p.waitForSelector('#hud', { state: 'visible' })
  console.log(
    JSON.stringify(
      await p.evaluate(async () => {
        const { game: g, world: w, renderer: r, draw } = window.inspect,
          res = {}
        const update = w.update
        let elapsed = 0
        w.update = (...args) => {
          let a = performance.now()
          update(...args)
          elapsed += performance.now() - a
        }
        for (const key of ['arc', 'street']) {
          g.reset(key === 'street')
          g.input.keys.KeyW = true
          g.input.hold = key === 'arc'
          for (let i = 0; i < 9; i++) g.tick(1 / 60)
          draw()
          let a = performance.now(),
            calls = 0,
            tri = 0
          elapsed = 0
          for (let i = 0; i < 75; i++) {
            g.tick(1 / 60)
            if (i % 15 === 0) {
              draw()
              calls += r.info.render.calls
              tri += r.info.render.triangles
            }
          }
          res[key] = {
            calls: calls / 5,
            tri: tri / 5,
            worldMs: elapsed / 75,
            total: (performance.now() - a) / 75,
          }
        }
        return res
      }),
      null,
      2,
    ),
  )
  await b.close()
})().catch((e) => {
  console.log(e)
  process.exit(1)
})
