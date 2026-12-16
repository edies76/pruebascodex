import { createWorld } from '../src/world.js'
import { createHero, V } from '../src/hero.js'
import { gameplay } from '../src/motion.js'
import { wrapPair, cast } from '../src/traversal.js'
import { occluders } from '../src/visibility.js'
import { archive } from '../src/replay.js'
import { night } from '../src/evening.js'
import assert from 'node:assert/strict'
const a = V(-5, 3, 0),
  b = V(5, 8, 0)
const box = { x0: -1, x1: 1, z0: -1, z1: 1, base: 0, y: 12, x: 0, z: 0, w: 2, d: 2 }
const polyline = wrapPair(a, b, box, 12)
assert.equal(polyline.length, 2)
let length = 0,
  previous = a
for (const pt of [...polyline, b]) {
  assert.equal(cast(previous, pt.clone().sub(previous), box), 1)
  length += previous.distanceTo(pt)
  previous = pt
}
assert(length < 12 && length > a.distanceTo(b))
assert.equal(wrapPair(a, b, box, 8), null)
const masks = occluders([box])
masks.update(a)
assert(masks.hidden([6, 4, 0.2, 1, 1, 1]))
assert(!masks.hidden([6, 4, 2.5, 1, 1, 1]))
assert(!masks.hidden([-3, 3, 0, 1, 1, 1]))
console.log('OK · Dos aristas, longitud insuficiente y oclusión parcial.')
const world = createWorld(true)
const hero = createHero(),
  g = gameplay(world, hero, () => {}),
  u = g.input
const savedUpdate = world.update
world.update = () => {}
function run(assist, payout = false) {
  u.hold = true
  u.keys = {}
  u.assist = assist
  g.reset()
  for (let i = 0; i < 106; i++) {
    if (i === 79) u.keys[payout ? 'KeyC' : 'ShiftLeft'] = true
    g.tick(1 / 60)
  }
  assert(g.state.anchor)
  return [g.state.rope, g.v.length(), g.p.y].map((n) => +n.toFixed(3))
}
const auto = run(true),
  pro = run('expert'),
  extend = run('expert', true)
assert(pro[0] < auto[0] && pro[1] > auto[1] && extend[0] > auto[0])
console.log('Longitud, velocidad y cota en m, m/s, m', { auto, pro, extend })
world.update = savedUpdate
u.hold = false
u.keys = {}
g.street()
const rec = archive(hero, g, world, (value) => (night.value = value))
const frames = []
for (let i = 0; i < 32; i++) {
  night.value = +(i < 16)
  g.tick(1 / 30)
  rec.record(g.state)
}
const history = rec.open(
  (f) => {
    world.update(g.camera, f.p, f.time, true, f)
    frames.push(f)
  },
  () => {},
)
const live = JSON.stringify(world.traffic)
history.seek(0)
assert.equal(night.value, 1)
history.seek(31)
assert.equal(night.value, 0)
assert(frames[0].cars > 0 && frames[0].used > frames[0].cars)
assert.notDeepEqual(frames[0].urban, frames[1].urban)
assert.equal(live, JSON.stringify(world.traffic))
history.close()
console.log('OK · Repetición de coches, peatones y luz sin alterar la simulación.')

world.update = () => {}
for (const keys of [{}, { KeyW: true }, { KeyW: true, ShiftLeft: true }]) {
  g.reset()
  Object.assign(u, { hold: true, keys, assist: true })
  g.tick(1 / 60)
  const original = g.state.anchor
  assert(original)
  let edge = false
  for (let i = 1; i < 720; i++) {
    g.tick(1 / 60)
    assert.equal(g.state.anchor, original, 'El clic sostenido debe conservar el anclaje')
    if (g.state.pivot?.y === 112) edge = true
  }
  if (keys.ShiftLeft) assert(edge)
  u.hold = false
  g.tick(1 / 60)
  assert(!g.state.anchor)
}
console.log(
  'OK · 12 segundos sin soltar el mismo hilo, también al cruzar la cornisa.',
  world.buildings.length,
  'volúmenes urbanos',
)
