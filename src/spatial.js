// Static footprint bins. The query stamp avoids allocating a Set per probe.
import { Vector3 } from 'three'
import { cast } from './traversal.js'
const bin = (n) => Math.floor(n / 32)
export function indexOfSolids(items) {
  const cells = new Map()
  const visit = (a, b, c, d, fn) => {
    for (let x = bin(a); x <= bin(b); x++) for (let z = bin(c); z <= bin(d); z++) fn(x * 4096 + z)
  }
  for (const b of items)
    visit(b.x0, b.x1, b.z0, b.z1, (key) => {
      if (!cells.has(key)) cells.set(key, [])
      cells.get(key).push(b)
    })
  let stamp = 0
  return (x0, x1, z0, z1, out = []) => {
    out.length = 0
    stamp++
    visit(x0, x1, z0, z1, (k) => {
      const bucket = cells.get(k)
      if (bucket)
        for (const b of bucket)
          if (b.seen !== stamp && b.x1 >= x0 && b.x0 <= x1 && b.z1 >= z0 && b.z0 <= z1) {
            b.seen = stamp
            out.push(b)
          }
    })
    return out
  }
}
// Minkowski sum with the vertical segment. The remaining sweep is a
// sphere against a box, with round edges and eight spherical corners.
const R = 0.318,
  skin = 0.00002
const delta = (a, lo, hi) => (a < lo ? a - lo : a > hi ? a - hi : 0)
export function gap(p, b, n, crouch = false, r = R, point = false) {
  const lo = b.base - (point ? 0 : crouch ? -0.216 : 0.482),
    hi = b.y + (point ? 0 : 0.692)
  n.set(delta(p.x, b.x0, b.x1), delta(p.y, lo, hi), delta(p.z, b.z0, b.z1))
  const d = n.length()
  if (d > 1e-9) {
    n.divideScalar(d)
    return d - r
  }
  const dist = Math.min(p.x - b.x0, b.x1 - p.x, p.y - lo, hi - p.y, p.z - b.z0, b.z1 - p.z)
  if (dist === p.x - b.x0) n.x = -1
  else if (dist === b.x1 - p.x) n.x = 1
  else if (dist === p.y - lo) n.y = -1
  else if (dist === hi - p.y) n.y = 1
  else n.z = dist === p.z - b.z0 ? -1 : 1
  return -dist - r
}
const q = new Vector3(),
  norm = new Vector3(),
  travel = new Vector3(),
  best = new Vector3()
export function sweep(p, d, b, n, crouch = false, limit = 1) {
  let t = 0
  for (let j = 0; j < 14; j++) {
    const separation = gap(q.copy(p).addScaledVector(d, t), b, n, crouch)
    const closing = -n.dot(d)
    if (separation < -skin || (separation <= skin && closing > 1e-9)) return t
    if (closing <= 1e-9) return Infinity
    t += separation / closing
    if (t > limit) return Infinity
  }
  return Infinity
}
export function slide(start, end, boxes, crouch, contact) {
  travel.subVectors(end, start)
  end.copy(start)
  for (let k = 0; k < 6; k++) {
    let who = null,
      t = 1
    const x = end.x,
      z = end.z,
      y = end.y
    for (const b of boxes) {
      if (
        b.x0 > Math.max(x, x + travel.x) + R ||
        b.x1 < Math.min(x, x + travel.x) - R ||
        b.z0 > Math.max(z, z + travel.z) + R ||
        b.z1 < Math.min(z, z + travel.z) - R ||
        b.y < Math.min(y, y + travel.y) - 1.011 ||
        b.base > Math.max(y, y + travel.y) + 0.801
      )
        continue
      const f = sweep(end, travel, b, norm, crouch, t)
      if (f <= t) {
        who = b
        t = f
        best.copy(norm)
      }
    }
    end.addScaledVector(travel, t)
    if (!who) break
    const sep = gap(end, who, best, crouch)
    end.addScaledVector(best, skin - sep)
    travel.multiplyScalar(1 - t)
    travel.addScaledVector(best, -Math.min(0, best.dot(travel)))
    if (contact(who, best.clone()) === false) break
  }
}
// Use the exact transforms of architectural BoxGeometry instances. Each
// ray is transformed to the object's frame before the three slab tests.
export function architectureIndex(groups) {
  const parts = []
  for (const [items, range, active] of groups)
    for (const [x, y, z, w, h, d, , angle = 0] of items) {
      if (y + h / 2 < 0.5) continue
      const c = Math.cos(angle),
        s = Math.sin(angle)
      const W = Math.abs(c) * w + Math.abs(s) * d,
        D = Math.abs(s) * w + Math.abs(c) * d
      parts.push({
        x,
        z,
        y: y + h / 2,
        base: y - h / 2,
        w: W,
        d: D,
        x0: x - W / 2,
        x1: x + W / 2,
        z0: z - D / 2,
        z1: z + D / 2,
        kind: 'trim',
        c,
        s,
        range: range + Math.hypot(w, h, d) / 2,
        active,
        local: angle
          ? { x0: -w / 2, x1: w / 2, z0: -d / 2, z1: d / 2, base: y - h / 2, y: y + h / 2 }
          : null,
      })
    }
  const query = indexOfSolids(parts),
    near = [],
    a = new Vector3(),
    v = new Vector3(),
    n = new Vector3()
  return (o, d, player) => {
    let hit,
      first = 1
    query(
      Math.min(o.x, o.x + d.x),
      Math.max(o.x, o.x + d.x),
      Math.min(o.z, o.z + d.z),
      Math.max(o.z, o.z + d.z),
      near,
    )
    for (const b of near) {
      if (!b.active() || b.base > Math.max(o.y, o.y + d.y) || b.y < Math.min(o.y, o.y + d.y)) continue
      if (
        (b.x - player.x) ** 2 + (b.z - player.z) ** 2 + ((b.y + b.base) * 0.5 - player.y) ** 2 >
        b.range ** 2
      )
        continue
      const { s, c, x, z, local } = b
      if (local) {
        a.set((o.x - x) * c - (o.z - z) * s, o.y, (o.z - z) * c + (o.x - x) * s)
        v.set(d.x * c - d.z * s, d.y, d.z * c + d.x * s)
      }
      const t = cast(local ? a : o, local ? v : d, local || b, 0, n)
      if (t < first && t > 0.0001) {
        first = t
        hit = {
          b,
          normal: new Vector3(n.x * c + n.z * s, n.y, n.z * c - n.x * s),
          point: o.clone().addScaledVector(d, t),
        }
      }
    }
    return hit
  }
}
