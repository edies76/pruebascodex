import * as T from 'three'
import { V } from './hero.js'
const up = V(0, 1, 0),
  across = V(1, 0, 0)
// One continuous tapered ribbon per web with a cylindrical cross section.
// The midpoint bows with unused length, then straightens under tension.
function line(scene) {
  const n = 24,
    k = 6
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
  return (a, b, slack = 0, time = 0, tension = 0) => {
    mesh.visible = !!(a && b)
    if (!mesh.visible) return
    axis.subVectors(b, a).normalize()
    lateral.crossVectors(axis, Math.abs(axis.y) > 0.96 ? across : up).normalize()
    normal.crossVectors(lateral, axis).normalize()
    const sag = Math.min(4.6, Math.sqrt(Math.max(0, slack) * a.distanceTo(b) * 0.22))
    curve
      .copy(normal)
      .multiplyScalar(-sag)
      .addScaledVector(lateral, sag * 0.25 * Math.sin(time * 5))
    for (let i = 0; i <= n; i++) {
      const t = i / n
      point
        .lerpVectors(a, b, t)
        .addScaledVector(curve, 4 * t * (1 - t))
        .addScaledVector(lateral, 0.018 * Math.sin(t * 38 - time * 24) * Math.min(1, slack))
      const width = (0.013 + t * 0.021 + 0.006 * Math.cos(38 * t + time * 2)) * (1 + 0.002 * tension)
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
    second = line(scene)
  return (s) => {
    const hand = (side) => hero.limbs[side < 0 ? 0 : 1].palm.localToWorld(V(0, 0.048, 0))
    if (s.slings) {
      first(hand(-1), s.slings[0], 0, s.time, 40 * s.load)
      second(hand(1), s.slings[1], 0, s.time, 40 * s.load)
    } else if (s.anchor) {
      const end = s.pivot || s.anchor
      const slack = s.rope - s.p.distanceTo(end) - end.distanceTo(s.anchor)
      const origin = hand(s.hand)
      first(
        origin,
        s.takeoff ? origin.clone().lerp(end, 1 - s.takeoff / 0.4) : end,
        slack,
        s.time,
        s.tension,
      )
      second(s.pivot, s.anchor)
    } else {
      first()
      second()
    }
  }
}
