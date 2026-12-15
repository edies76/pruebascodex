import { sprint, routes } from '../src/sprint.js'
import { createWorld } from '../src/world.js'
import { gameplay } from '../src/motion.js'
import { createHero, V } from '../src/hero.js'
import { press } from '../src/input.js'
import { gap, sweep, slide, architectureIndex } from '../src/spatial.js'
import { cast } from '../src/traversal.js'
import { drive, green } from '../src/traffic.js'
import assert from 'node:assert/strict'
import * as T from 'three'
const wall = { x0: 0, x1: 0.008, z0: -2, z1: 2, base: 0, y: 3 }
const n = V(),
  start = V(-20, 1.2, 0),
  displacement = V(40, 0, 0)
const thin = sweep(start, displacement, wall, n)
assert(Math.abs(thin * 40 - 19.682) < 0.00001 && n.x === -1)
const corner = V(-1, 1.2, 2.28)
assert(sweep(corner, displacement, wall, n) < 0.025 && n.z > 0.87)
assert.equal(sweep(V(-1, 1.2, 2.32), displacement, wall, n), Infinity)
const beam = { ...wall, base: 1.53 }
assert(sweep(start, displacement, beam, n) < 0.5)
assert.equal(sweep(start, displacement, beam, n, true), Infinity)
assert(sweep(start, displacement, { ...wall, y: 0.23 }, n) < 0.5)
const end = V(20, 1.2, 1.5)
slide(start, end, [wall], false, () => {})
assert(gap(end, wall, n) >= 0 && end.z === 1.5)
console.log(
  'OK · Cápsula, pies, cabeza, paso agachado, esquinas redondeadas y barrido de 40 m contra 8 mm.',
)
const part = [1, 4, -8, 4, 2, 1, 0, Math.PI * 0.23]
const pick = architectureIndex([[[part], 100, () => true]])
const mesh = new T.Mesh(new T.BoxGeometry(...part.slice(3, 6)))
mesh.position.set(...part.slice(0, 3))
mesh.rotation.y = part[7]
mesh.updateMatrixWorld()
for (const x of [-0.6, 0, 1, 2]) {
  const eye = V(x, 4, 1),
    dir = V(0, 0, -1)
  const ray = new T.Raycaster(eye, dir)
  const intersection = ray.intersectObject(mesh)[0]
  const anchor = pick(eye, dir.clone().multiplyScalar(12), eye)
  assert(anchor.point.distanceTo(intersection.point) < 1e-5)
}
console.log('OK · Cuatro rayos contra moldura girada comparados con triángulos Three.js.')
const w = createWorld()
w.update = () => {}
const hero = createHero()
let g = gameplay(w, hero, () => {}),
  u = g.input
const frames = (n) => {
  while (n--) g.tick(1 / 60)
}
function reset() {
  u.keys = {}
  u.hold = u.aim = false
  u.auto = false
  g.reset()
}
press(u, 'Space', true)
g.tick(1 / 120)
assert(!g.state.ground && g.v.y > 12 && u.keys.Space)
frames(6)
let up = g.v.y
press(u, 'Space', false)
frames(1)
assert(g.v.y < up)
u.keys.KeyX = true
frames(44)
assert(g.state.glide)
const energy = () => g.v.lengthSq() / 2 + 25 * g.p.y
const e0 = energy()
frames(70)
assert(g.v.y < 0 && energy() <= e0 + 0.001)
u.keys.ControlLeft = true
frames(2)
assert(!g.state.glide && g.state.diving)
reset()
press(u, 'KeyC', true)
frames(57)
press(u, 'KeyC', false)
frames(5)
assert(g.state.ground && g.state.charge === 0)
press(u, 'KeyB', true)
frames(1)
const h1 = g.state.locked
press(u, 'KeyB', false)
press(u, 'KeyB', true)
frames(1)
assert(g.state.locked.point.x * h1.point.x < 0)
reset()
u.aim = true
u.mx = 326
u.my = -382
frames(10)
press(u, 'Space', true)
press(u, 'Mouse0', true)
frames(1)
assert(g.state.anchor && g.v.y > 10 && g.state.aim)
reset()
g.visit(11, 1.215, 30, Math.PI / 2)
u.keys.KeyW = true
frames(79)
assert(g.p.x > 17 && g.state.ground)
for (let j = 0; j < 125; j++) {
  u.mx = 17
  g.tick(1 / 60)
  const focus = g.p.clone()
  focus.y += 0.22
  const back = g.camera.position.clone().sub(focus)
  assert(g.camera.position.toArray().every(Number.isFinite))
  for (const b of g.state.contacts) assert(cast(focus, back, b) >= 0.999)
}
reset()
g.visit(170, 1.215, 46, 0)
u.keys.ShiftLeft = u.keys.KeyW = true
frames(41)
u.keys.KeyC = true
frames(19)
assert(g.p.z < 34 && g.state.sliding)
u.keys.KeyC = false
frames(6)
assert(!g.state.crouch)
reset()
g.visit(0, 1.01, 24, 0)
g.p.y = 1.55
g.v.y = -7
frames(1)
assert(!g.state.ground)
g.tick(0.11)
assert(g.state.ground)
const results = []
for (const hz of [12, 30, 60, 90, 144]) {
  reset()
  u.hold = true
  for (let i = 0; i < 2 * hz; i++) g.tick(1 / hz)
  results.push(g.p.clone())
}
assert(results.every((x) => x.distanceTo(results[0]) < 0.001))
console.log(
  'OK · Salto en la primera actualización, planeo, picado, entradas combinadas, cafetería, cámara, barrera y 12–144 Hz.',
)
reset()
u.hold = true
let count = 0,
  tension = false,
  delay = 0,
  last,
  lowest = Infinity
const anchors = new Set()
// The existing 20-swing course must also satisfy both timed routes without
// modifying anchors or injecting position changes for the test.
const courses = [0, 4].map((index) => {
  const timer = { style: {} },
    indicator = { style: {} }
  globalThis.document = { querySelector: (s) => (s === '#timer' ? timer : indicator) }
  const route = sprint(g, () => {})
  delete globalThis.document
  route.start(routes[index])
  return { route, timer }
})
for (let n = 0; n < 1400; n++) {
  const s = g.state
  assert(!(n > 5 && (s.wall || s.ground)) && Math.abs(g.p.z) < 576)
  lowest = Math.min(lowest, g.p.y)
  u.keys.KeyS = -g.v.z > 35
  u.keys.ShiftLeft = s.tension > 0 && g.p.y < 31 && s.age > 0.17
  u.keys.KeyA = (g.p.x > 1.6 && g.v.x > -0.85) || g.v.x > 7
  u.keys.KeyD = (g.p.x < -1.6 && g.v.x < 0.85) || g.v.x < -7
  if (last !== s.anchor) tension = false
  last = s.anchor
  if (s.tension > 2 && s.age > 0.2) tension = true
  if (s.swing && tension && (s.age > 0.32 || g.v.y > 6)) {
    anchors.add(s.anchor)
    if (g.p.y < 29) {
      u.keys.KeyS = true
      u.jump = true
      u.hold = true
    } else u.hold = false
    count++
    tension = false
    delay = 2
  } else if (!s.swing && n > 0) {
    if (!delay && g.v.y < 2) u.hold = !u.hold
    if (delay > 0) {
      delay--
      u.hold = false
    }
  }
  frames(1)
  for (const { route } of courses) if (route.active) route.update(1 / 60)
  for (const l of hero.limbs) {
    for (const [from, to] of [
      [l.fore, l.palm],
      [l.shin, l.boot],
      [l.arm, l.fore],
      [l.thigh, l.shin],
    ]) {
      const length = from.position.distanceTo(to.position)
      const rest = from === l.fore ? 0.277 : from === l.shin ? 0.445 : from === l.arm ? 0.289 : 0.432
      assert(Math.abs(length - rest) < 0.0001)
    }
  }
  if (count === 20) break
}
assert.equal(anchors.size, 20)
for (const { route, timer } of courses) {
  assert(!route.active)
  assert.match(timer.textContent, /récord|Meta/)
  console.log('Ruta de balanceo', timer.textContent)
}
assert(!g.state.swing)
console.log(
  'OK · 20 arcos consecutivos con tensión en la avenida. Mínimo del centro',
  lowest.toFixed(2),
  'm. Final Z',
  g.p.z.toFixed(2),
)
const a = { z: true, lane: 1, axis: 0, v: 8, cruise: 11, offset: -18 }
a.line = [a]
for (let i = 0; i < 120; i++) drive([a], 12 + i / 60, 1 / 60, V(0, 3, 0))
assert(!green(12, true) && a.offset <= -12 && a.v < 1)
for (let i = 0; i < 120; i++) drive([a], 21 + i / 60, 1 / 60, V(0, 3, 0))
assert(a.offset > -10)
// Buffered landing, late jump off a roof and wall hand-off to the next face.
reset()
g.p.set(0, 5, 24)
g.v.set(0, -6, 0)
frames(19)
assert(!g.state.ground && g.v.y < -10)
press(u, 'Space', true)
frames(1)
assert(g.v.y < 0)
frames(7)
assert(g.v.y > 9 && !g.state.ground)
reset()
u.keys.KeyW = true
for (let i = 0; i < 35 && g.state.ground; i++) frames(1)
assert(!g.state.ground)
frames(2)
press(u, 'Space', true)
frames(1)
assert(g.v.y > 10)
reset()
u.auto = true
u.zip = true
frames(85)
assert(g.state.wall)
const wallNormal = g.state.wall.normal.clone()
u.keys.KeyW = u.keys.ShiftLeft = true
let turned = false
for (let j = 0; j < 74; j++) {
  frames(1)
  const s = g.state
  assert(s.wall)
  if (s.wall.normal.dot(wallNormal) < 0.01) turned = true
  for (const l of hero.limbs)
    for (const joint of [l.boot, l.palm]) {
      const pos = hero.root.localToWorld(joint.position.clone())
      assert(gap(pos, s.wall.b, n, false, 0, true) >= -0.001)
    }
}
assert(turned)
console.log('OK · Salto anticipado y tardío, esquina en carrera y articulaciones contra fachada.')
