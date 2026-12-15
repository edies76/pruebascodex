// Alternate identical recordings of both builds, without screen capture.
const { execFileSync } = require('node:child_process')
const fs = require('node:fs')
const assert = require('node:assert/strict')
const out = 'work/comparativa'
fs.mkdirSync(out, { recursive: true })
fs.writeFileSync(
  out + '/base.html',
  execFileSync('git', ['show', 'f9692b3:dist/index.html'], { maxBuffer: 30 * 1024 * 1024 }),
)
const stats = {}
for (const tag of ['4', '5', '4', '5', '4', '5']) {
  const name = 'comparativa/' + tag + '-' + (stats[tag] || []).length
  execFileSync(process.execPath, ['tests/browser.cjs', name, 'bench'], {
    env: { ...process.env, BENCH_HTML: tag === '4' ? out + '/base.html' : 'dist/index.html' },
  })
  const r = JSON.parse(fs.readFileSync('work/' + name + '/frames.json'))
  console.log(name, r.arc.fps.toFixed(2), r.street.fps.toFixed(2))
  ;(stats[tag] ??= []).push(r)
}
const first = stats['4'][0]
for (const run of Object.values(stats).flat())
  for (const k of ['width', 'height', 'renderer', 'agent']) assert.equal(run[k], first[k])
for (const tag of ['4', '5'])
  for (const k of ['arc', 'street']) {
    const d = stats[tag].flatMap((r) => r[k].d).sort((a, b) => a - b)
    const fps = (d.length * 1000) / d.reduce((a, b) => a + b, 0)
    console.log(tag, k, 'fps', fps.toFixed(2), 'p95', d[Math.ceil(d.length * 0.95) - 1])
  }
fs.writeFileSync(out + '/resultados.json', JSON.stringify(stats, null, 2) + '\n')
