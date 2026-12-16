import { launch, prepare, dir } from './studio.mjs'
import fs from 'node:fs'
// Same 3 s script in all builds, 20 evenly spaced poses/s. Read one pixel
// per submitted frame to include GPU completion without the browser compositor.
const b = await launch()
const report = { platform: await b.version(), rounds: [] }
const times = Number(process.argv[2] || 3)
try {
  for (let i = 0; i < times; i++) {
    for (const id of [
      ['5', '6', 'n'],
      ['n', '5', '6'],
      ['6', 'n', '5'],
    ][i % 3]) {
      const p = await prepare(b, id === '5' ? 5 : 6, 0, Number(id === 'n'))
      const stats = await p.evaluate(async () => {
        const {
          game: g,
          renderer: r,
          draw,
          historyBuffer: h,
          trial,
          instrumentsUpdate: ui,
        } = window.studio
        const gl = r.getContext(),
          pixel = new Uint8Array(4)
        const vendor = gl.getExtension('WEBGL_debug_renderer_info')
        const out = {
          gpu: vendor && gl.getParameter(vendor.UNMASKED_RENDERER_WEBGL),
          width: gl.drawingBufferWidth,
          height: gl.drawingBufferHeight,
        }
        const run = (street, count) => {
          const u = g.input
          u.hold = false
          u.keys = {}
          g.reset()
          if (street) g.street()
          else u.hold = true
          u.keys.KeyW = true
          h.clear()
          const ms = [],
            tris = [],
            calls = [],
            positions = []
          for (let j = 0; j < count; j++) {
            const start = performance.now()
            if (j === 42 && !street) u.hold = false
            g.tick(0.05)
            h.record(g.state)
            ui(g, false, j * 0.05)
            draw()
            gl.readPixels(1, 1, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel)
            ms.push(+(performance.now() - start).toFixed(2))
            tris.push(r.info.render.triangles)
            calls.push(r.info.render.calls)
            if (j % 10 === 9) positions.push(g.p.toArray().map((v) => +v.toFixed(3)))
          }
          return { ms, tris, calls, positions }
        }
        for (const name of ['arc', 'street']) {
          run(name === 'street', 12)
          await new Promise(requestAnimationFrame)
          out[name] = run(name === 'street', 60)
        }
        return out
      })
      report.rounds.push({ id, i, ...stats })
      console.log(i, id, stats.gpu, stats.width, stats.height)
      for (const zone of ['arc', 'street']) {
        const d = stats[zone],
          avg = (arr) => arr.reduce((x, y) => x + y, 0) / arr.length
        console.log(
          zone,
          (1000 / avg(d.ms)).toFixed(2),
          'fps',
          avg(d.tris).toFixed(),
          'tri',
          avg(d.calls).toFixed(),
          'calls',
          d.positions.at(-1),
        )
      }
      fs.writeFileSync(dir + '/rondas.json', JSON.stringify(report))
      await p.close()
    }
  }
} finally {
  await b.close()
}
