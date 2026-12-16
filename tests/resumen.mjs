import fs from 'node:fs'
import assert from 'node:assert/strict'
const dataset = JSON.parse(fs.readFileSync('work/v6/rondas.json'))
const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length
const fmt = (x) => x.toFixed(2).replace('.', ',')
const quantile = (xs, k) => xs[Math.ceil(xs.length * k) - 1]
let table =
  '| Tramo | Versión | FPS por ronda | FPS globales | Media ms | p50 ms | p95 ms | p99 ms | Triángulos | Dibujos |\n| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |\n'
for (const key of ['arc', 'street']) {
  const positions = dataset.rounds[0][key].positions
  for (const [id, label] of [
    ['5', '5.0 tarde'],
    ['6', '6.0 tarde'],
    ['n', '6.0 noche'],
  ]) {
    const rows = dataset.rounds.filter((r) => r.id === id)
    assert.equal(rows.length, 3)
    for (const row of rows) {
      assert.equal(row.width, 644)
      assert.equal(row.height, 386)
      assert.equal(row[key].ms.length, 60)
      assert.deepEqual(positions, row[key].positions)
    }
    const measures = rows.map((r) => r[key])
    const series = measures.flatMap((r) => r.ms).sort((a, b) => a - b)
    const values = [
      key === 'arc' ? 'Balanceo' : 'Calle',
      label,
      measures.map((s) => fmt(1000 / mean(s.ms))).join(' · '),
      fmt(1000 / mean(series)),
      fmt(mean(series)),
      ...[0.5, 0.95, 0.99].map((q) => fmt(quantile(series, q))),
      ...['tris', 'calls'].map((k) => Math.round(mean(measures.flatMap((r) => r[k])))),
    ]
    table += '| ' + values.join(' | ') + ' |\n'
  }
}
console.log(table)
fs.writeFileSync('work/v6/tabla.md', table)
fs.writeFileSync('docs/medicion-6.json', JSON.stringify(dataset, null, 2) + '\n')
