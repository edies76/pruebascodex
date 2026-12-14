import * as T from 'three'
import { V } from './hero.js'
const up = V(0, 1, 0),
  across = V(1, 0, 0)
// One continuous tapered ribbon per web with a cylindrical cross section.
// The midpoint bows with unused length, then straightens under tension.
function line(scene) {
  const n = 52,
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
        .addScaledVector(
          lateral,
          Math.sin(Math.PI * t) *
            (0.013 + 0.048 * Math.min(1, slack) + 0.023 * Math.min(1, tension / 90)) *
            Math.sin(t * 55 - time * 26),
        )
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
    strand()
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
      strand(origin, point, slack + 0.008, s.time + 0.15, s.tension * 0.42)
      first(origin, point, slack, s.time, s.tension)
      second(s.pivot, s.anchor)
    } else {
      first()
      second()
    }
  }
}
