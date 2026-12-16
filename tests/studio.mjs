import fs from 'node:fs'
import { execFileSync } from 'node:child_process'
import { resolve } from 'node:path'
import { build } from 'esbuild'
import { createRequire } from 'node:module'
const { chromium } = createRequire(import.meta.url)('playwright')
export const dir = 'work/v6'
fs.mkdirSync(dir + '/base', { recursive: true })
if (!fs.existsSync(dir + '/base/src/game.js')) {
  const a = execFileSync('git', ['archive', '5e227b5', 'src', 'art'], { maxBuffer: 48e6 })
  execFileSync('tar', ['-xf', '-', '-C', dir + '/base'], { input: a })
}
if (!fs.existsSync(dir + '/v5.html'))
  fs.writeFileSync(
    dir + '/v5.html',
    execFileSync('git', ['show', '5e227b5:dist/index.html'], { maxBuffer: 48e6 }),
  )
export const launch = () =>
  chromium.launch({
    executablePath: process.env.CHROME || '/usr/bin/chromium',
    args: ['--no-sandbox', '--enable-unsafe-swiftshader'],
  })
export async function prepare(b, version, quality = 0, night = 0) {
  const folder = version === 5 ? dir + '/base/src' : 'src'
  const source = fs
    .readFileSync(folder + '/game.js', 'utf8')
    .replace(
      'preferences()\n        game.tick',
      'preferences()\n        window.studio={game,world,renderer,hero,historyBuffer,instrumentsUpdate,draw}\n        game.tick',
    )
    .replace('if (paused) return', 'if (playing) return')
    .replace('const software = detectSoftware()', 'const software=' + !quality)
    .replace('alpha: true', 'alpha:true,preserveDrawingBuffer:true')
  const code = (
    await build({ stdin: { contents: source, resolveDir: resolve(folder) }, bundle: true, write: false })
  ).outputFiles[0].text
  const html = fs.readFileSync(version === 5 ? dir + '/v5.html' : 'dist/index.html', 'utf8')
  const payload =
    html.slice(0, html.indexOf('};', html.indexOf('const CITY_ASSETS=')) + 2) +
    code +
    '</script></body></html>'
  const p = await b.newPage({
    viewport: quality ? { width: 1280, height: 720 } : { width: 1200, height: 720 },
  })
  p.on('pageerror', (e) => {
    throw e
  })
  p.on('console', (m) => {
    if (m.type() === 'error') throw new Error(m.text())
  })
  await p.addInitScript((v) => localStorage.setItem('horizonte.options.3', JSON.stringify(v)), {
    quality,
    night,
  })
  await p.route('http://localhost:3000/', (r) => r.fulfill({ body: payload, contentType: 'text/html' }))
  await p.goto('http://localhost:3000/')
  await p.click('#start')
  await p.waitForSelector('#hud', { state: 'visible' })
  return p
}
