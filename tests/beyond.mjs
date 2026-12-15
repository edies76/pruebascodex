import assert from 'node:assert/strict'
import { createHero, V } from '../src/hero.js'
import { gameplay } from '../src/motion.js'
import { createWorld } from '../src/world.js'
import { archive } from '../src/replay.js'
import { wings } from '../src/flightDynamics.js'
import { press } from '../src/input.js'
import { sprint, routes } from '../src/sprint.js'
import { shoreFloor } from '../src/landmarks.js'
import lod from '../art/lod.json' with { type: 'json' }
const w = createWorld(true),
  hero = createHero(),
  effects = []
w.update = () => {}
const g = gameplay(w, hero, (e) => effects.push(e)),
  u = g.input
const frames = (n) => {
  for (let i = 0; i < n; i++) g.tick(1 / 60)
}
const reset = () => {
  u.keys = {}
  u.aim = u.hold = false
  u.auto = false
  g.reset()
}
for (const t of Object.values(lod)) assert(t.every(Number.isInteger) && t.length % 3 === 0)
assert(lod.body.length < 12000 && lod.face.length < 3000)
for (const speed of [0, 1, 4, 8, 12, 20, 45, 58])
  for (const y of [-51, -15, 0, 6, 34])
    for (const pitch of [-1, 0, 0.3, 1.4]) {
      const v = V(speed * 0.8, y, -speed * 0.6)
      const power = wings(v, pitch, 0.8, V())
        .add(V(0, 25, 0))
        .dot(v)
      assert(power <= 0.000001)
    }
assert(wings(V(0, -3, -3), 0, 0, V()).y < -21)
assert(wings(V(0, -17, -25), 0, 0, V()).y > 0)
console.log('OK · 160 combinaciones de carga alar, pérdida y recuperación sin trabajo positivo.')
reset()
const memory = archive(hero, g)
press(u, 'Space', true)
frames(8)
press(u, 'KeyF', true)
frames(5)
press(u, 'KeyF', false)
u.keys.KeyW = u.keys.KeyD = true
press(u, 'KeyF', true)
press(u, 'KeyF', false)
frames(35)
assert.equal(g.state.completed, 1)
assert.equal(g.state.trick, 3)
u.keys = { KeyF: true, KeyS: true }
frames(39)
assert.equal(g.state.trick, 2)
assert.equal(g.state.completed, 2)
u.keys = {}
u.hold = true
frames(2)
assert(!g.state.flip && g.state.anchor)
for (let i = 0; i < 90; i++) {
  frames(1)
  memory.record(g.state)
}
const last = g.p.clone(),
  hand = hero.limbs[0].palm.position.clone(),
  pos = hero.root.position.clone()
const playback = memory.open(
  () => {},
  () => {},
)
playback.step(-12)
assert(pos.distanceTo(hero.root.position) > 1)
assert.equal(last.distanceTo(g.p), 0)
playback.play()
playback.advance(0.05)
playback.close()
assert(pos.distanceTo(hero.root.position) < 0.00001)
assert(hand.distanceTo(hero.limbs[0].palm.position) < 0.00001)
memory.clear()
for (let i = 0; i < 1500; i++) memory.record({ ...g.state, time: i / 60 })
assert(memory.count <= 601 && memory.count >= 590)
console.log(
  'OK · Encadenamiento, cancelación por red y 20 s de repetición. La pose vuelve al punto exacto.',
)
reset()
g.visit(0, 1.16, 490, Math.PI)
u.keys.KeyW = true
let maxStep = 0
for (let i = 0; i < 370; i++) {
  const y = g.p.y
  frames(1)
  maxStep = Math.max(maxStep, Math.abs(g.p.y - y))
  if (g.p.z >= 517) break
}
console.log('Escalera', g.p.toArray(), maxStep)
assert(g.p.z >= 517 && Math.abs(g.p.y - 9.16) < 0.01 && maxStep < 0.21)
assert(shoreFloor(0, 561) > 0 && shoreFloor(34, 561) < 0)
const timer = { style: {} },
  target = { style: {} }
globalThis.document = { querySelector: (s) => (s === '#timer' ? timer : target) }
const trial = sprint(g, () => {})
reset()
trial.start(routes[1])
u.keys.KeyW = u.keys.ShiftLeft = true
for (let i = 0; i < 1550 && trial.active; i++) {
  frames(1)
  trial.update(1 / 60)
}
console.log('Puente', g.p.toArray(), timer.textContent)
assert.match(timer.textContent, /récord|Meta/)
reset()
trial.start(routes[2])
u.jump = true
u.keys.KeyF = true
for (let i = 0; i < 144 && trial.active; i++) {
  u.keys.KeyD = i > 27 && i < 65
  u.keys.KeyS = i >= 65
  frames(1)
  trial.update(1 / 60)
}
assert.match(timer.textContent, /récord|Meta/)
console.log('OK · Ascenso del muelle, puente y tres figuras en juego real con controles simulados.')
for (const index of [3, 5]) {
  reset()
  u.auto = true
  trial.start(routes[index])
  u.keys.KeyW = u.keys.ShiftLeft = true
  if (index === 3) u.jump = true
  for (let i = 0; i < 680 && trial.active; i++) {
    if (index === 3) {
      u.keys.ControlLeft = i < 60
      u.keys.KeyX = i >= 60
    }
    frames(1)
    trial.update(1 / 60)
  }
  assert.match(timer.textContent, /récord|Meta/)
  console.log(routes[index].label, timer.textContent)
}
