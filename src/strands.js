import * as T from 'three'
import { V } from './hero.js'
const up = V(0, 1, 0),
  across = V(1, 0, 0)
// One continuous tapered ribbon per web with a cylindrical cross section.
// The midpoint bows with unused length, then straightens under tension.
function line(scene) {
  const n = 28,
    k = 5
  const geo = new T.BufferGeometry()
  const pos = new T.BufferAttribute(new Float32Array((n + 1) * k * 3), 3).setUsage(T.DynamicDrawUsage)
  const index = []
  for (let i = 0; i < n; i++)
    for (let j = 0; j < k; j++) {
      const a = i * k + j,
        b = i * k + ((j + 1) % k)
      index.push(a, b, a + k, b, b + k, a + k)
    }
  geo.setAttribute('position', pos)
  geo.setIndex(index)
  const mesh = new T.Mesh(geo, new T.MeshBasicMaterial({ color: 0xfffafa, side: T.DoubleSide }))
  mesh.frustumCulled = false
  scene.add(mesh)
  const axis = V(),
    lateral = V(),
    normal = V(),
    point = V(),
    curve = V()
  const current = Array.from({ length: n + 1 }, () => V()),
    past = current.map(() => V())
  const delta = V(),
    old = V()
  let stamp = -1
  return (a, b, slack = 0, time = 0, tension = 0, contacts) => {
    mesh.visible = !!(a && b)
    if (!mesh.visible) {
      stamp = -1
      return
    }
    axis.subVectors(b, a).normalize()
    lateral.crossVectors(axis, Math.abs(axis.y) > 0.96 ? across : up).normalize()
    normal.crossVectors(lateral, axis).normalize()
    const sag = Math.min(4.6, Math.sqrt(Math.max(0, slack) * a.distanceTo(b) * 0.22))
    curve
      .copy(normal)
      .multiplyScalar(-sag)
      .addScaledVector(lateral, sag * 0.25 * Math.sin(time * 5))
    // The exact pendulum endpoints stay pinned. Each half of a wrap is a
    // separate strand. A sudden change of anchor discards the old inertia.
    const dt = Math.min(0.045, time - stamp),
      length = a.distanceTo(b)
    const reset =
      stamp < 0 || time <= stamp || time - stamp > 0.22 || current[n].distanceToSquared(b) > 9
    stamp = time
    const step = (length + Math.min(2.6, Math.max(0, slack))) / n
    for (let i = 0; i <= n; i++) {
      const t = i / n,
        wave = Math.sin(Math.PI * t),
        pt = current[i]
      point.lerpVectors(a, b, t).addScaledVector(curve, 4 * t * (1 - t))
      point.addScaledVector(
        lateral,
        wave *
          (0.034 + 0.098 * Math.min(1, Math.max(0, slack)) + 0.023 * Math.min(1, tension / 90)) *
          Math.sin(33 * t - time * 24),
      )
      if (reset || !i || i === n) {
        pt.copy(point)
        past[i].copy(pt)
        continue
      }
      old.copy(pt)
      delta.subVectors(pt, past[i]).multiplyScalar(Math.exp(-9 * dt))
      pt.add(delta)
      pt.y -= 9.81 * dt * dt
      past[i].copy(old)
      const dev = delta.subVectors(pt, point)
      dev.clampLength(0, 0.22 + Math.min(1, sag * 0.27))
      pt.copy(point).addScaledVector(dev, Math.exp(-dt * (6 + Math.min(60, tension))))
    }
    for (let pass = 0; pass < 4; pass++)
      for (let j = 0; j < n; j++) {
        const i = pass % 2 ? j : n - 1 - j
        delta.subVectors(current[i + 1], current[i])
        const d = delta.length()
        if (d <= step || !d) continue
        delta.multiplyScalar((1 - step / d) * (i === 0 || i === n - 1 ? 1 : 0.5))
        if (i) current[i].add(delta)
        if (i < n - 1) current[i + 1].sub(delta)
      }
    // Reject deflection into solid surfaces in the neighbourhood of the wrist.
    if (contacts)
      for (let i = 1; i < n; i++) {
        const p = current[i]
        if (p.distanceToSquared(a) > 18 ** 2) break
        for (const b of contacts)
          if (p.x > b.x0 && p.x < b.x1 && p.y > b.base && p.y < b.y && p.z > b.z0 && p.z < b.z1) {
            const depth = Math.min(
              p.x - b.x0,
              b.x1 - p.x,
              p.y - b.base,
              b.y - p.y,
              p.z - b.z0,
              b.z1 - p.z,
            )
            if (depth === p.x - b.x0) p.x = b.x0 - 0.02
            else if (depth === b.x1 - p.x) p.x = b.x1 + 0.02
            else if (depth === p.y - b.base) p.y = b.base - 0.02
            else if (depth === b.y - p.y) p.y = b.y + 0.02
            else if (depth === p.z - b.z0) p.z = b.z0 - 0.02
            else p.z = b.z1 + 0.02
          }
      }
    for (let i = 0; i <= n; i++) {
      const t = i / n
      point.copy(current[i])
      const width = (0.009 + t * 0.014 + 0.006 * Math.cos(38 * t + time * 2)) * (1 + 0.002 * tension)
      for (let j = 0; j < k; j++) {
        const x = Math.sin((j * Math.PI * 2) / k) * width,
          y = Math.cos((j * Math.PI * 2) / k) * width
        pos.setXYZ(
          i * k + j,
          point.x + x * lateral.x + y * normal.x,
          point.y + x * lateral.y + y * normal.y,
          point.z + x * lateral.z + y * normal.z,
        )
      }
    }
    pos.needsUpdate = true
  }
}
export function webs(scene, hero) {
  const first = line(scene),
    second = line(scene),
    tail = line(scene),
    strand = line(scene)
  let previous, loose
  return (s, reset) => {
    if (reset) previous = loose = null
    if (previous && previous.anchor !== s.anchor) loose = { ...previous, t: s.time }
    previous = null
    if (loose && s.time - loose.t < 0.29) {
      const u = (s.time - loose.t) / 0.29
      tail(loose.origin.clone().lerp(loose.end, u), loose.end, 1.3 * (1 - u), s.time)
    } else tail()
    if (!s.anchor) strand()
    const hand = (side) => hero.limbs[side < 0 ? 0 : 1].palm.localToWorld(V(0, 0.048, 0))
    if (s.slings) {
      first(hand(-1), s.slings[0], 0, s.time, 40 * s.load)
      second(hand(1), s.slings[1], 0, s.time, 40 * s.load)
    } else if (s.anchor) {
      const end = s.pivot || s.anchor
      const slack = s.rope - s.p.distanceTo(end) - end.distanceTo(s.anchor)
      const origin = hand(s.hand)
      const arrival = s.pull ? 1 : s.takeoff ? 1 - s.takeoff / 0.4 : Math.min(1, s.age / 0.098)
      const point = origin.clone().lerp(end, arrival)
      previous = { origin, end: point, anchor: s.anchor }
      strand(origin, point, slack + 0.008, s.time + 0.15, s.tension * 0.42, s.contacts)
      first(origin, point, slack, s.time, s.tension, s.contacts)
      second(s.pivot, s.anchor, 0, s.time, s.tension)
    } else {
      first()
      second()
    }
  }
}
