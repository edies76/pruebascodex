// Segment against the same solid volumes used for contact and camera obstruction.
// Parameter in [0,1], with 1 meaning no earlier hit.
import { Vector3 } from 'three'
const V = (...v) => new Vector3(...v)
const clamp = (n, a, b) => Math.max(a, Math.min(n, b))
export function cast(p, d, b, margin = 0, normal = null) {
  let t0 = 0,
    t1 = 1,
    axis = '',
    sign = 0
  for (const key of ['x', 'y', 'z']) {
    const lo = (key === 'y' ? b.base : b[key + '0']) - margin,
      hi = (key === 'y' ? b.y : b[key + '1']) + margin
    if (Math.abs(d[key]) < 1e-8) {
      if (p[key] < lo || p[key] > hi) return 1
      continue
    }
    const u = (lo - p[key]) / d[key],
      w = (hi - p[key]) / d[key]
    const enter = Math.min(u, w)
    if (enter > t0) {
      axis = key
      sign = -Math.sign(d[key])
      t0 = enter
    }
    t1 = Math.min(t1, Math.max(u, w))
    if (t1 < t0) return 1
  }
  if (normal && axis) {
    normal.set(0, 0, 0)
    normal[axis] = sign
  }
  return t0
}
export function visible(p, point, boxes, owner) {
  const d = point.clone().sub(p)
  return !boxes.some((b) => b !== owner && cast(p, d, b) < 0.99995)
}
function target(p, b, point, normal) {
  const roof = normal.y > 0.9
  const kind = b.kind === 'pole' ? 'Poste' : roof ? 'Azotea' : point.y > p.y + 2 ? 'Balanceo' : 'Fachada'
  return {
    b,
    point,
    normal,
    kind,
    range: p.distanceTo(point),
    swing: point.y > p.y + 1.25 && normal.y >= 0,
  }
}
export function precise(camera, p, boxes) {
  const origin = camera.position,
    ray = camera.getWorldDirection(V()).multiplyScalar(122)
  let nearest = 1,
    hit
  const normal = V()
  for (const b of boxes) {
    const distance = cast(origin, ray, b, 0, normal)
    if (distance < 0.0001 || distance >= nearest) continue
    nearest = distance
    hit = target(p, b, origin.clone().addScaledVector(ray, distance), normal.clone())
  }
  if (!hit || hit.range < 2.2 || hit.b.kind === 'tree' || !visible(p, hit.point, boxes, hit.b))
    return null
  // Parallax can put the camera and the player's hand on opposite sides of a wall.
  if (cast(p, hit.point.clone().sub(p), hit.b) < 0.9999) return null
  return hit
}
// Candidates are samples on the visible faces within the camera's forward cone.
// Each candidate must have an unobstructed path from the player.
export function assist(
  p,
  fwd,
  pitch,
  buildings,
  boxes,
  { mode = 'web', hand = 0, side = 0, speed = 0 } = {},
) {
  const right = V(-fwd.z, 0, fwd.x)
  const web = mode === 'web',
    pair = mode === 'pair',
    zip = mode === 'zip'
  const low = clamp((22 - p.y) / 18, 0, 1)
  const ahead = web ? clamp(36 - 0.28 * speed - 18 * pitch - 19 * low, 12, 51) : pair ? 32 : 34
  const aim = p.clone().addScaledVector(fwd, ahead)
  const lift = web
    ? clamp(44 - 24 * pitch + low * 12, 20, 70)
    : pair
      ? 11
      : clamp(17 - 58 * pitch, -35, 43)
  let best = Infinity,
    found
  for (const b of buildings) {
    if (web && b.y < p.y + 2) continue
    if (p.y + lift < b.base - 8) continue
    const x = clamp(aim.x, b.x0, b.x1),
      z = clamp(aim.z, b.z0, b.z1)
    function candidate(X, Y, Z, nx, ny, nz) {
      const a = V(X, Y, Z),
        d = a.clone().sub(p),
        along = d.dot(fwd),
        across = d.dot(right),
        dist = d.length()
      if (along < 5 || dist > 110 || along < 0.53 * Math.hypot(along, across)) return
      if (pair && (across * side < 6 || across * side > 42 || d.y < -24)) return
      if (web && (d.y < 1.5 || along > 86)) return
      const lateral = Math.sign(across)
      const score =
        Math.abs(along - ahead) +
        Math.abs(across) * (pair ? 0.48 : 0.97) +
        Math.abs(d.y - lift) * 0.69 +
        (web ? (hand === lateral ? 14 : 0) - lateral * side * 19 : 0) +
        (ny && zip ? -6 : 0)
      if (score >= best || cast(p, d, b) < 0.9999 || !visible(p, a, boxes, b)) return
      found = target(p, b, a, V(nx, ny, nz))
      best = score
    }
    const y = clamp(p.y + lift, b.base + 0.32, b.y - 3.17)
    if (zip && p.y > b.y + 0.04) candidate(x, b.y, z, 0, 1, 0)
    if (p.x < b.x0 || p.x > b.x1) candidate(p.x < b.x0 ? b.x0 : b.x1, y, z, Math.sign(p.x - b.x), 0, 0)
    if (p.z < b.z0 || p.z > b.z1) candidate(x, y, p.z < b.z0 ? b.z0 : b.z1, 0, 0, Math.sign(p.z - b.z))
  }
  return found
}
export function findPerch(p, fwd, boxes) {
  let result,
    score = Infinity
  for (const b of boxes) {
    if (b.kind !== 'pole') continue
    const point = V(b.x, b.y, b.z),
      delta = point.clone().sub(p),
      along = delta.dot(fwd)
    if (along < 2 || along > 31 || Math.abs(delta.y) > 14) continue
    const lateral = Math.abs(delta.z * fwd.x - delta.x * fwd.z)
    const cost = delta.length() + lateral * 2
    if (cost >= score || lateral > Math.min(8, along * 0.55) || !visible(p, point, boxes, b)) continue
    score = cost
    result = target(p, b, point, V(0, 1, 0))
  }
  return result
}
// If the line crosses the far side of its support, route it around a vertical
// edge. The two segments share the original length. No motor is involved.
export function wrapEdge(p, anchor, box, length) {
  // Unfold the roof and wall along the coping. The contact slides along
  // the edge as the player rises above the original attachment point.
  if (p.y > box.y && anchor.y < box.y) {
    for (const [axis, along] of [
      ['x', 'z'],
      ['z', 'x'],
    ]) {
      for (const side of [0, 1]) {
        const face = box[axis + side]
        if (Math.abs(anchor[axis] - face) > 0.001) continue
        const rise = box.y - anchor.y
        const span = Math.hypot(p.y - box.y, p[axis] - face)
        const edge = anchor.clone()
        edge.y = box.y
        edge[along] = clamp(
          anchor[along] + ((p[along] - anchor[along]) * rise) / (rise + span),
          box[along + '0'],
          box[along + '1'],
        )
        if (length - edge.distanceTo(anchor) > 1.2) return edge
      }
    }
  }
  let min = Infinity,
    result = null
  for (const x of [box.x0, box.x1])
    for (const z of [box.z0, box.z1]) {
      const a = Math.hypot(p.x - x, p.z - z),
        b = Math.hypot(anchor.x - x, anchor.z - z)
      if (b < 0.01 || a + b >= min) continue
      const edge = V(x, p.y + ((anchor.y - p.y) * a) / (a + b), z)
      if (edge.y < box.base || edge.y > box.y || cast(p, edge.clone().sub(p), box) < 0.9999) continue
      if (Math.abs(x - anchor.x) > 0.001 && Math.abs(z - anchor.z) > 0.001) continue
      if (length - edge.distanceTo(anchor) < 1.2) continue
      result = edge
      min = a + b
    }
  return result
}
// A taut line skirting an axis-aligned obstacle can touch one or two of its
// vertical edges. Unfold the faces in plan and interpolate the contact heights
// by travelled distance to avoid putting kinks in the vertical component.
export function wrapPair(p, target, box, rope) {
  const corners = []
  for (const x of [box.x0 - 0.032, box.x1 + 0.032])
    for (const z of [box.z0 - 0.032, box.z1 + 0.032]) corners.push(V(x, 0, z))
  const length = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
  const ray = V()
  let best = Infinity,
    route = null
  for (const a of corners)
    for (const b of corners) {
      const from = length(p, a),
        mid = length(a, b),
        to = length(b, target),
        d = from + mid + to
      if (d >= best || from < 0.07 || to < 0.02 || Math.hypot(d, p.y - target.y) > rope + 0.32) continue
      const slope = (target.y - p.y) / d
      a.y = p.y + slope * from
      b.y = target.y - slope * to
      if (Math.min(a.y, b.y) < box.base || Math.max(a.y, b.y) > box.y) continue
      if (
        cast(p, ray.subVectors(a, p), box) < 1 ||
        cast(b, ray.subVectors(target, b), box) < 0.99995 ||
        cast(a, ray.subVectors(b, a), box) < 1
      )
        continue
      best = d
      route = a === b ? [a.clone()] : [a.clone(), b.clone()]
    }
  return route
}
