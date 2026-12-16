import { coachwork } from './coachwork.js'
import * as T from 'three'
// Cross-sections in local coordinates. The ends taper inward at both bumpers.
function shell(sections) {
  const points = [],
    idx = []
  for (const [z, w, lo, hi, top] of sections) {
    const start = points.length / 3
    const ring = [
      [-w * 0.9, lo],
      [-w, lo + 0.096],
      [-w, hi - 0.092],
      [-top, hi],
      [0, hi + 0.035],
      [top, hi],
      [w, hi - 0.092],
      [w, lo + 0.096],
      [w * 0.9, lo],
    ]
    for (const [x, y] of ring) points.push(x, y, z)
    const n = ring.length
    if (start)
      for (let i = 0; i < n; i++) {
        const j = start + i,
          k = start + ((i + 1) % n)
        idx.push(j - n, k - n, k, j - n, k, j)
      }
    if (!start || sections.at(-1)[0] === z)
      for (let i = 1; i < n - 1; i++) idx.push(start, start + i, start + i + 1)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}
export function fleet(scene, software) {
  const trim = coachwork(scene)
  const body = shell([
    [-2.21, 0.79, 0.36, 0.82, 0.68],
    [-2.08, 0.93, 0.26, 0.95, 0.82],
    [-1.46, 0.98, 0.24, 1, 0.88],
    [0.91, 0.96, 0.24, 0.94, 0.84],
    [1.94, 0.91, 0.29, 0.84, 0.74],
    [2.19, 0.77, 0.34, 0.72, 0.69],
  ])
  const glass = shell([
    [-1.85, 0.8, 0.86, 1.018, 0.71],
    [-1.04, 0.85, 0.91, 1.462, 0.72],
    [-0.51, 0.87, 0.9, 1.53, 0.72],
    [0.36, 0.85, 0.86, 1.47, 0.7],
    [1.24, 0.79, 0.8, 0.96, 0.74],
  ])
  const roof = shell([
    [-1.17, 0.735, 1.406, 1.473, 0.67],
    [-0.61, 0.75, 1.45, 1.557, 0.71],
    [0.33, 0.71, 1.42, 1.508, 0.65],
    [0.54, 0.69, 1.36, 1.427, 0.62],
  ])
  const paint = !software
    ? new T.MeshStandardMaterial({ metalness: 0.47, roughness: 0.24, side: T.DoubleSide })
    : new T.MeshPhongMaterial({ specular: 0x778599, shininess: 35, side: T.DoubleSide })
  const shaders = [
    paint,
    !software
      ? new T.MeshStandardMaterial({
          color: 0x425169,
          metalness: 0.74,
          roughness: 0.13,
          side: T.DoubleSide,
        })
      : new T.MeshPhongMaterial({
          color: 0x273545,
          specular: 0xd6f4ff,
          shininess: 62,
          side: T.DoubleSide,
        }),
    paint,
  ]
  const parts = [body, glass, roof].map((g, i) => {
    const mesh = new T.InstancedMesh(g, shaders[i], 340)
    mesh.frustumCulled = false
    mesh.castShadow = true
    mesh.receiveShadow = true
    scene.add(mesh)
    return mesh
  })
  const transform = new T.Object3D(),
    c = new T.Color()
  let count = 0
  return {
    car(a, x, z, near) {
      transform.position.set(x, 0, z)
      transform.rotation.order = 'YXZ'
      transform.rotation.x = a.pitch || 0
      transform.rotation.y = a.z ? (a.lane > 0 ? 0 : Math.PI) : (a.lane * Math.PI) / 2
      transform.scale.set(1, a.height, a.length)
      transform.updateMatrix()
      for (const m of parts) {
        m.setMatrixAt(count, transform.matrix)
        if (m !== parts[1]) m.setColorAt(count, c.set(a.c))
      }
      if (near && trim.count < 80) trim.setMatrixAt(trim.count++, transform.matrix)
      count++
    },
    start() {
      trim.count = 0
    },
    finish() {
      if (trim.count) trim.instanceMatrix.needsUpdate = true
      for (const m of parts) {
        m.count = count
        m.instanceMatrix.needsUpdate = true
        if (m.instanceColor) m.instanceColor.needsUpdate = true
      }
      count = 0
    },
  }
}
export const green = (t, z) => (t + (z ? 0 : 10)) % 20 < 8
export function drive(vehicles, t, dt, p) {
  for (const a of vehicles) {
    if (a.parked) continue
    const period = a.z ? 96 : 80
    const next = period - T.MathUtils.euclideanModulo(a.offset, period)
    let clearance = !green(t, a.z) && next > 10 ? next - (a.bus ? 15 : 12) : Infinity
    const cross = a.axis * (a.z ? 80 : 96) + (a.z ? -1 : 1) * a.lane * 2.58
    if (p.y < 2.1 && Math.abs((a.z ? p.x : p.z) - cross) < 1.44) {
      const ahead = (a.z ? p.z : p.x) * a.lane - a.offset
      if (ahead > 0) clearance = Math.min(clearance, ahead - (a.bus ? 5.98 : 3.3))
    }
    for (const car of a.line) {
      const d = car.offset - a.offset
      if (d > 0) clearance = Math.min(clearance, d - 5.65 - (a.bus ? 2.69 : 0) - (car.bus ? 2.69 : 0))
    }
    const limit = Math.min(
      a.cruise,
      Math.sqrt(8.6 * Math.max(0, clearance)),
      Math.max(0, clearance * 1.64),
    )
    const previous = a.v
    a.v = T.MathUtils.clamp(limit, a.v - dt * 8.7, a.v + dt * (a.bus ? 1.65 : 3.04))
    a.v = Math.max(0, Math.min(a.v, Math.max(0, clearance) / Math.max(dt, 0.0001)))
    a.pitch = T.MathUtils.damp(
      a.pitch || 0,
      T.MathUtils.clamp(((previous - a.v) * 0.0038) / Math.max(dt, 0.001), -0.012, 0.032),
      6,
      dt,
    )
    a.offset += a.v * dt
    if (a.offset > 460) a.offset -= 920
  }
}

// Low-floor city coach. Cross sections taper around both ends and the roof.
// The wheel wells, rubber, hubs and window pillars share a single instanced draw.
export function coaches(scene, merge) {
  const sections = [],
    colors = []
  function add(g, c) {
    if (g.index) g = g.toNonIndexed()
    g.deleteAttribute('uv')
    sections.push(g)
    const rgb = new T.Color(c)
    for (let i = 0; i < g.attributes.position.count; i++) colors.push(rgb.r, rgb.g, rgb.b)
  }
  function strip(bottom, top, c, r = 1.126) {
    add(
      shell([
        [-4.89, r * 0.85, bottom, top, r * 0.8],
        [-4.58, r, bottom, top, r - 0.03],
        [4.54, r, bottom, top, r - 0.03],
        [4.89, r * 0.88, bottom, top, r * 0.84],
      ]),
      c,
    )
  }
  strip(0.26, 1.31, 0xe0dbbf)
  strip(0.56, 0.9, 0x277c9d, 1.147)
  strip(1.3, 2.56, 0x18344c)
  strip(2.52, 2.94, 0xe4e1ce)
  add(new T.BoxGeometry(1.8, 0.27, 3.42).translate(0, 3, -0.92), 0x70808f)
  for (const s of [-1, 1]) {
    for (let k = -3; k <= 3; k++)
      add(new T.BoxGeometry(0.052, 1.31, 0.087).translate(1.134 * s, 1.94, k * 1.32), 0x25313e)
    for (const z of [-2.94, 2.94]) {
      add(
        new T.CylinderGeometry(0.487, 0.487, 0.26, 12)
          .rotateZ(Math.PI / 2)
          .translate(1.09 * s, 0.495, z),
        0x17171b,
      )
      add(
        new T.CylinderGeometry(0.274, 0.274, 0.28, 12).rotateZ(Math.PI / 2).translate(1.1 * s, 0.495, z),
        0x9c9da3,
      )
    }
    add(new T.BoxGeometry(0.39, 0.17, 0.06).translate(0.68 * s, 0.79, 4.9), 0xffebbc)
    add(new T.BoxGeometry(0.175, 0.425, 0.06).translate(0.772 * s, 0.9, -4.89), 0xe42d1b)
    add(new T.BoxGeometry(0.18, 0.38, 0.18).translate(s * 1.16, 2.24, 4.5), 0x14202b)
  }
  for (let i = -4; i <= 4; i++)
    add(new T.BoxGeometry(0.108, 0.12, 0.07).translate(i * 0.135, 2.68, 4.895), 0xffac45)
  const geometry = merge(sections)
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  const vehicles = new T.InstancedMesh(
    geometry,
    new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }),
    48,
  )
  vehicles.castShadow = vehicles.receiveShadow = true
  vehicles.frustumCulled = false
  scene.add(vehicles)
  return vehicles
}
