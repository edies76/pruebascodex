import { gameplay } from '../src/motion.js'
import { createHero } from '../src/hero.js'
import { createWorld } from '../src/world.js'
import { press } from '../src/input.js'
import assert from 'node:assert/strict'
const w = createWorld()
w.update = () => {}
const g = gameplay(w, createHero(), () => {}),
  u = g.input
let seed = 6191
const rnd = () => (seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296
import { gap } from '../src/spatial.js'
import { Vector3 } from 'three'
let stuckCount = 0,
  worst = 0,
  together = 0
const probe = new Vector3()
let top = 0,
  maxError = 0,
  penetration = 0,
  stuck = 0
for (let i = 0; i < 9000; i++) {
  if (i % 400 === 0) {
    g.reset(i % 800 === 0)
    u.keys = {}
    u.hold = u.aim = false
  }
  if (i % 10 === 0) {
    for (const key of [
      'KeyW',
      'ShiftLeft',
      'KeyD',
      'KeyA',
      'Mouse0',
      'Mouse2',
      'KeyE',
      'KeyQ',
      'KeyF',
      'Space',
      'ControlLeft',
    ])
      press(
        u,
        key,
        rnd() <
          ({ KeyW: 0.7, ShiftLeft: 0.39, Mouse0: 0.48, KeyA: 0.2, Space: 0.23, KeyD: 0.2 }[key] ?? 0.1),
      )
    u.mx = rnd() * 110 - 55
    u.my = rnd() * 60 - 30
  }
  g.tick(1 / 30)
  const s = g.state
  assert(g.v.toArray().every(Number.isFinite) && g.p.toArray().every(Number.isFinite))
  if (s.swing && !s.pull && !s.takeoff) {
    const pt = s.pivot || s.anchor
    const e = pt.distanceTo(g.p) + pt.distanceTo(s.anchor) - s.rope
    if (e > maxError) maxError = e
  }
  const body = w.buildings.find(
    (b) => g.p.x > b.x0 && g.p.x < b.x1 && g.p.z > b.z0 && g.p.z < b.z1 && g.p.y > b.base && g.p.y < b.y,
  )
  if (body) penetration++
  for (const b of s.contacts) {
    const sep = gap(g.p, b, probe, s.crouch)
    if (sep < -0.001) {
      stuckCount++
      if (sep < worst) {
        worst = sep
        console.log(i, s.mode, g.p, b.kind, sep)
      }
    }
    if (s.anchor && s.tension > 0 && sep <= 0.001) together++
  }
  if (g.v.length() > top) top = g.v.length()
  if (s.pull && s.anchor === null) stuck++
}
assert.equal(penetration, 0)
assert.equal(stuck, 0)
assert(maxError < 0.01)
assert(top < 100)
console.log('OK · 9000 pasos con entradas mixtas y cámara libre.')

assert.equal(stuckCount, 0)
assert(together > 0)
console.log('Contactos con tensión', together, '· Error máximo de longitud', maxError.toFixed(6), 'm')
