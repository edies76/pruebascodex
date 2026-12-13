import { createHero } from '../src/hero.js'
import { createWorld } from '../src/world.js'
import { gameplay } from '../src/motion.js'
import { sprint } from '../src/sprint.js'
import assert from 'node:assert/strict'
const world = createWorld(),
  g = gameplay(world, createHero(), () => {})
world.update = () => {}
const frames = (n, dt = 1 / 60) => {
  for (let i = 0; i < n; i++) g.tick(dt)
}
assert.equal(world.indoors.length, 3)
frames(15)
assert(g.state.ground)
const init = g.p.clone()
g.input.hold = true
frames(72)
const anchored = g.state.anchor
assert(anchored)
assert(g.p.distanceTo(anchored) <= g.state.rope + 0.01)
assert(
  world.buildings.some(
    (b) =>
      anchored.y >= b.base &&
      anchored.y <= b.y &&
      anchored.x >= b.x0 - 0.001 &&
      anchored.x <= b.x1 + 0.001 &&
      anchored.z >= b.z0 - 0.001 &&
      anchored.z <= b.z1 + 0.001 &&
      Math.min(
        ...[b.x0 - anchored.x, b.x1 - anchored.x, b.z0 - anchored.z, b.z1 - anchored.z].map(Math.abs),
      ) < 0.001,
  ),
)
let speed = g.v.z
g.input.hold = false
frames(1)
assert(!g.state.swing)
assert(Math.abs(speed - g.v.z) < 0.1)
frames(18)
assert(g.v.y < 0)
g.input.keys.KeyC = true
frames(200)
assert(g.state.ground)
g.input.keys = {}
g.reset()
g.input.jump = true
frames(12)
assert(!g.state.ground && g.p.y > init.y)
g.reset()
g.p.set(12, 42, 23)
g.input.mx = Math.PI / 0.006
g.input.keys.KeyW = true
frames(36)
assert(g.state.wall)
let y = g.p.y
frames(42)
assert(g.p.y > y + 5)
g.input.jump = true
frames(1)
assert(!g.state.wall)
g.input.keys = {}
g.reset()
g.p.set(world.indoors[0].x, 1.01, world.indoors[0].z + 8)
frames(12)
assert(g.state.ground && !g.state.wall)
g.reset()
g.input.zip = true
frames(1)
assert(g.state.pull > 0 && g.state.swing)
assert(
  world.buildings.some((b) => {
    const a = g.state.anchor
    return (
      a.y >= b.base &&
      a.y <= b.y &&
      a.x >= b.x0 - 0.001 &&
      a.x <= b.x1 + 0.001 &&
      a.z >= b.z0 - 0.001 &&
      a.z <= b.z1 + 0.001
    )
  }),
)
frames(26)
assert(!g.state.swing && g.state.refresh > 0)
g.input.zip = true
frames(1)
assert(!g.state.pull)
g.street()
frames(2)
assert(g.p.y < 2 && g.state.ground)
g.input.jump = true
frames(3)
g.input.keys.KeyD = true
g.input.jump = true
frames(2)
assert(g.state.flip > 0)
g.input.keys = {}
g.reset()
g.input.hold = true
frames(84)
g.input.hold = false
frames(1)
assert(g.state.perfect > 0)
console.log('OK · Impulso de red, recarga, calle, acrobacia y salida perfecta.')
const display = { style: {} }
globalThis.document = { querySelector: () => display }
const record = {}
globalThis.localStorage = { getItem: (k) => record[k], setItem: (k, v) => (record[k] = v) }
const race = sprint(g, () => {})
for (const hz of [60, 30, 12]) {
  g.reset()
  g.input.hold = true
  race.start()
  let n = 0,
    minY = 1000
  while (race.active && n++ < hz * 20) {
    g.tick(1 / hz)
    race.update(1 / hz)
    minY = Math.min(minY, g.p.y)
    assert(g.p.toArray().every(Number.isFinite))
  }
  assert(!race.active)
  assert(minY > 4)
  assert(+record['horizonte.record'] > 0)
  console.log(hz + ' Hz: ' + (n / hz).toFixed(2) + ' s, altura mínima ' + minY.toFixed(2) + ' m')
}
console.log('OK · Anclajes, inercia, caída, salto, trepa, interiores y contrarreloj.')
