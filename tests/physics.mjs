import { createHero, V } from '../src/hero.js'
import { createWorld } from '../src/world.js'
import { gameplay } from '../src/motion.js'
import { sprint } from '../src/sprint.js'
import { pendulum } from '../src/pendulum.js'
import { press, controls } from '../src/input.js'
import assert from 'node:assert/strict'
const close = (a, b, epsilon = 1e-5) => assert(Math.abs(a - b) < epsilon, a + ' vs ' + b)
const integrate = pendulum(),
  a = V(),
  v = V(14, 0, 11),
  p = V(0, -30, 0),
  gravity = V(0, -25, 0)
const initial = v.lengthSq() / 2 + 25 * p.y
let slowest = 99
for (let i = 0; i < 12000; i++) {
  integrate(p, v, gravity, 1 / 120, a, 30)
  close(p.length(), 30)
  close(v.lengthSq() / 2 + 25 * p.y, initial, 0.001)
  close(v.dot(p), 0, 0.0001)
  slowest = Math.min(slowest, v.length())
}
assert(slowest < 1)
p.set(0, -10, 0)
v.set(1, 2, 3)
assert.equal(integrate(p, v, gravity, 0.01, a, 30), 0)
close(p.y, -10 + 2 * 0.01 - 0.00125)
close(v.y, 1.75)
console.log('OK · Péndulo 3D, energía durante 100 s, tangente y cuerda floja.')
const w = createWorld(),
  hero = createHero(),
  events = []
const g = gameplay(w, hero, (id) => events.push(id)),
  u = g.input
w.update = () => {}
function reset(street = false) {
  Object.assign(u, { keys: {}, hold: false, aim: false, mx: 0, my: 0, auto: true, assist: true })
  g.reset(street)
  events.length = 0
}
const frames = (n, dt = 1 / 60) => {
  for (let i = 0; i < n; i++) g.tick(dt)
}
function tap(key) {
  press(u, key, true)
  press(u, key, false)
}
assert.equal(w.indoors.length, 3)
reset()
frames(12)
const start = g.p.clone()
tap('Space')
press(u, 'Mouse0', true)
frames(1)
assert(g.state.swing && g.v.y > 11)
reset()
press(u, 'Space', true)
frames(52)
assert(g.state.charge > 0.8 && !g.state.swing && g.state.ground)
press(u, 'Space', false)
frames(1)
const charged = g.v.y
assert(!g.state.ground && charged > 24 && g.p.y > start.y)
reset()
tap('Space')
frames(1)
assert(g.v.y > 11 && g.v.y < charged && !g.state.swing)
tap('KeyF')
frames(5)
assert.equal(g.state.mode, 'trick')
press(u, 'Mouse0', true)
frames(1)
assert(g.state.swing && !g.state.flip)
assert.equal(g.state.rope > 1, true)
reset()
u.hold = true
frames(1)
const { anchor, rope } = g.state
assert(anchor && g.state.tension === 0)
frames(118)
assert.equal(g.state.anchor, anchor)
assert(g.state.tension > 5)
close(g.state.rope, rope)
close(g.p.distanceTo(anchor), rope)
assert(
  w.buildings.some(
    (b) =>
      anchor.y <= b.y &&
      anchor.y >= b.base &&
      anchor.z >= b.z0 &&
      anchor.z <= b.z1 &&
      Math.min(Math.abs(b.x0 - anchor.x), Math.abs(b.x1 - anchor.x)) < 0.00001,
  ),
)
const saved = g.v.clone()
u.hold = false
frames(1)
assert(!g.state.swing)
close(saved.x, g.v.x)
close(saved.z, g.v.z)
close(saved.y - 25 / 60, g.v.y)
reset()
u.hold = true
frames(92)
u.keys.ShiftLeft = true
frames(12)
close(g.state.rope, rope - 2)
assert(g.state.both)
reset()
u.hold = true
let wrapped = false
for (let j = 0; j < 225; j++) {
  frames(1)
  assert(!g.state.anchor || g.state.anchor === anchor || g.state.anchor.equals(anchor))
  const c = g.state.pivot
  if (c) {
    wrapped = true
    assert(g.p.distanceTo(c) + c.distanceTo(anchor) <= rope + 0.012)
  }
}
assert(wrapped)
assert.equal(events.filter((x) => x === 'web').length, 1)
console.log(
  'OK · Salto normal y cargado, interrupción de truco, tensión, liberación, recogida y esquina.',
)
function aim(x, y) {
  reset()
  Object.assign(u, { aim: true, mx: x, my: y })
  frames(33)
  const h = g.state.aimHit
  if (h) assert(Math.hypot(...h.point.clone().project(g.camera).toArray().slice(0, 2)) < 0.0001)
  return h
}
const high = aim(326, -382)
assert.equal(high.kind, 'Balanceo')
u.hold = true
frames(1)
assert(high.point.distanceTo(g.state.anchor) < 0.001)
const low = aim(326, -235)
assert(high.point.y > low.point.y + 5)
const facade = aim(310, 105)
assert.equal(facade.kind, 'Fachada')
tap('KeyQ')
frames(1)
assert(g.state.pull > 0)
frames(72)
assert(g.state.wall)
close(g.p.y, facade.point.y)
const roof = aim(-345, 220)
assert.equal(roof.kind, 'Azotea')
tap('KeyQ')
frames(96)
assert(g.state.ground)
assert(g.p.distanceTo(roof.point.clone().add(V(0, 1.01, 0))) < 0.01)
assert(!aim(0, -900))
tap('Space')
frames(46)
const falling = g.v.y
u.hold = true
frames(5)
assert(!g.state.swing && g.v.y < falling && falling < 0)
u.keys.ControlLeft = true
frames(5)
assert(g.state.diving && g.v.y < falling - 6)
reset()
u.assist = false
u.hold = true
frames(2)
assert(!g.state.anchor)
console.log(
  'OK · Punto de la retícula, elección de altura, fachada, azotea, cielo sin anclajes y picado.',
)
reset()
press(u, 'KeyE', true)
frames(70)
assert.equal(g.state.slings.length, 2)
assert(g.state.slings[0].x < 0 && g.state.slings[1].x > 0)
press(u, 'KeyE', false)
frames(2)
assert(g.v.z < -50 && g.v.y > 20)
reset(true)
u.hold = true
u.keys.KeyW = true
frames(30)
const shortLine = g.state.rope
assert(shortLine > 0 && !g.state.takeoff)
frames(51)
assert(g.state.tension > 0 && !g.state.ground && g.p.y < 12)
close(g.state.rope, shortLine)
reset(true)
frames(3)
assert(g.state.post)
tap('KeyE')
frames(50)
assert(g.state.perched && g.p.y > 6)
tap('Space')
frames(4)
assert(!g.state.perched && g.v.y > 14 && -g.v.z > 20)
reset(true)
u.keys.KeyW = u.keys.ShiftLeft = true
frames(30)
assert(g.state.vault > 0)
frames(31)
assert(g.p.z < 23)
reset()
tap('KeyQ')
frames(85)
assert(g.state.wall)
let y = g.p.y
u.keys.KeyW = true
frames(37)
assert(g.p.y > y + 2)
u.keys.ShiftLeft = true
const z = g.p.z
frames(25)
assert(g.state.runWall && Math.abs(g.p.z - z) > 4)
tap('Space')
frames(1)
assert(!g.state.wall && g.v.x < -9)
reset()
g.p.set(12, 42, 23)
u.mx = Math.PI / 0.006
u.keys.KeyW = u.keys.ShiftLeft = true
frames(42)
assert(g.state.wall)
y = g.p.y
frames(42)
assert(g.p.y > y + 8)
tap('KeyE')
frames(2)
assert(!g.state.wall)
reset(true)
g.p.set(w.indoors[0].x, 1.01, w.indoors[0].z + 8)
frames(12)
assert(g.state.ground && !g.state.wall)
reset(true)
g.p.set(0, 19, 25)
g.v.set(0, -21, -16)
frames(45)
assert(g.state.roll > 0 && g.state.ground)
tap('Space')
frames(2)
assert(!g.state.ground && !g.state.roll)
console.log('OK · Catapulta, postes, parkour, trepa, ambas carreras, salto de pared, interior y rodada.')
const display = { style: {} }
globalThis.document = { querySelector: () => display }
const record = {}
globalThis.localStorage = { getItem: (k) => record[k], setItem: (k, v) => (record[k] = v) }
const bindings = controls(),
  rows = {}
bindings.list(
  (label, val, click) => {
    rows[label] = click
    return { querySelector: () => display }
  },
  () => {},
)
rows['Acrobacia en vuelo']()
bindings.capture('Space')
assert.equal(controls().translate('Space'), 'KeyF')
assert.equal(controls().translate('KeyF'), 'Space')
const race = sprint(g, () => {})
// A human-like control loop. Read the current velocity, release on the
// upswing, switch sides when drifting, and throw a fresh web on the fall.
for (const hz of [60, 30, 12]) {
  reset()
  race.start()
  u.keys.KeyW = true
  u.auto = false
  let n = 0,
    minY = 1000
  while (race.active && n < hz * 20) {
    const s = g.state
    u.keys.ShiftLeft = s.ground || !!s.wall
    u.keys.KeyA = (g.p.x > 1.6 && g.v.x > -0.85) || g.v.x > 7
    u.keys.KeyD = (g.p.x < -1.6 && g.v.x < 0.85) || g.v.x < -7
    u.hold =
      !n || !!(s.swing && s.age < 1.25 && g.v.y < 7 && !s.pivot) || (!s.swing && g.v.y < -10 && !u.hold)
    g.tick(1 / hz)
    race.update(1 / hz)
    n++
    minY = Math.min(minY, g.p.y)
    assert(g.p.toArray().every(Number.isFinite))
    assert(hero.limbs.every((l) => l.palm.position.toArray().every(Number.isFinite)))
  }
  assert(!race.active && minY > 4)
  assert(events.filter((e) => e === 'web').length >= 4)
  assert(+record['horizonte.record.3'] > 0)
  console.log(hz + ' Hz · ' + (n / hz).toFixed(2) + ' s, altura mínima ' + minY.toFixed(2) + ' m')
}
