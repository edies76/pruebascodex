import fs from 'node:fs'
import { launch, prepare, dir } from './studio.mjs'
const frames = {
  avenida: [0, 81, 52, 0, 71, -23, 61],
  panorama: [43, 168, 49, -29, 82, -81, 60],
  comercio: [-10.2, 2.05, 42, -14.3, 2.3, 18, 66],
  azotea: [-7, 78.58, 67, 1, 78.4, 56, 65],
  retrato: null,
  balanceo: null,
  acrobacia: null,
  interior: [14.36, 1.9, 28.89, 22.8, 2.03, 31.28, 71],
  peatones: [18.3, 1.88, 30.42, 16.48, 1.67, 31.61, 58],
  trafico: [-3.04, 1.34, 34.55, -5.6, 0.98, 29.3, 56],
  plaza: [-12, 2.3, -61, -27, 3.65, -67, 65],
  corona: [12, 127, 17, -25, 112, -24, 60],
}
const b = await launch()
try {
  for (const slot of process.argv.slice(2).length ? process.argv.slice(2) : ['5', '6', 'n']) {
    const p = await prepare(b, slot === '5' ? 5 : 6, 1, Number(slot === 'n'))
    const out = dir + '/foto' + slot
    fs.mkdirSync(out, { recursive: true })
    for (let [name, frame] of Object.entries(frames)) {
      if (process.env.SHOTS && !process.env.SHOTS.split(',').includes(name)) continue
      const base = dir + '/foto5/' + name + '.json'
      if (slot !== '5' && !frame && fs.existsSync(base)) frame = JSON.parse(fs.readFileSync(base))
      const result = await p.evaluate(
        ({ name, frame }) => {
          const { game: g, world: w, draw, renderer: r } = studio
          const u = g.input
          Object.assign(u, { hold: false, aim: false, keys: {} })
          g.reset()
          let n = 5
          if (name === 'balanceo') {
            u.hold = true
            n = 89
          }
          if (name === 'acrobacia') {
            u.jump = true
            n = 38
          }
          if (name === 'retrato') {
            g.street()
            n = 15
          }
          if (['peatones', 'interior'].includes(name)) g.visit(18, 1.29, 30, Math.PI / 2)
          if (['comercio', 'plaza', 'trafico'].includes(name)) g.visit(frame[0], 1.215, frame[2] + 3, 0)
          if (['panorama', 'corona'].includes(name)) g.visit(frame[0], frame[1], frame[2] + 6, 0)
          for (let i = 0; i < n; i++) {
            if (i === 18 && name === 'acrobacia') {
              u.keys.KeyD = true
              u.trick = true
            }
            g.tick(1 / 60)
          }
          const c = g.camera
          if (name === 'retrato') frame = [10.89, 1.79, 33.32, 10.4, 1.776, 34, 42]
          if (!frame)
            frame = [
              ...c.position.toArray(),
              ...c.getWorldDirection(g.p.clone()).add(c.position).toArray(),
              c.fov,
              ...c.quaternion.toArray(),
            ]
          if (frame) {
            c.position.set(...frame.slice(0, 3))
            c.lookAt(...frame.slice(3, 6))
            if (frame.length === 11) c.quaternion.fromArray(frame, 7)
            c.fov = frame[6]
            c.updateProjectionMatrix()
            c.updateMatrixWorld()
          }
          w.update(c, g.p, g.state.time)
          draw()
          return { frame, uri: r.domElement.toDataURL('image/jpeg', 0.948), pos: g.p.toArray() }
        },
        { name, frame },
      )
      fs.writeFileSync(out + '/' + name + '.jpg', Buffer.from(result.uri.split(',')[1], 'base64'))
      fs.writeFileSync(out + '/' + name + '.json', JSON.stringify(result.frame))
      console.log(slot, name, result.pos)
    }
    await p.close()
  }
} finally {
  await b.close()
}
