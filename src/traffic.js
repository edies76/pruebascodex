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
export function fleet(scene) {
  const body = shell([
    [-2.21, 0.79, 0.36, 0.82, 0.68],
    [-2.08, 0.93, 0.26, 0.95, 0.82],
    [-1.46, 0.98, 0.24, 1, 0.88],
    [0.91, 0.96, 0.24, 0.94, 0.84],
    [1.94, 0.91, 0.29, 0.84, 0.74],
    [2.19, 0.77, 0.34, 0.72, 0.69],
  ])
  const glass = shell([
    [-1.82, 0.8, 0.86, 1.07, 0.71],
    [-1.08, 0.85, 0.91, 1.47, 0.72],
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
  const paint = new T.MeshPhongMaterial({ specular: 0x778599, shininess: 35, side: T.DoubleSide })
  const shaders = [
    paint,
    new T.MeshPhongMaterial({ color: 0x273545, specular: 0xd6f4ff, shininess: 62, side: T.DoubleSide }),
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
    car(a, x, z) {
      transform.position.set(x, 0, z)
      transform.rotation.y = a.z ? (a.lane > 0 ? 0 : Math.PI) : (a.lane * Math.PI) / 2
      transform.scale.set(1, a.height, a.length)
      transform.updateMatrix()
      for (const m of parts) {
        m.setMatrixAt(count, transform.matrix)
        if (m !== parts[1]) m.setColorAt(count, c.set(a.c))
      }
      count++
    },
    finish() {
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
    const period = a.z ? 96 : 80
    const next = period - T.MathUtils.euclideanModulo(a.offset, period)
    let clearance = !green(t, a.z) && next > 10 ? next - 12 : Infinity
    const cross = a.axis * (a.z ? 80 : 96) + (a.z ? -1 : 1) * a.lane * 2.58
    if (p.y < 2.1 && Math.abs((a.z ? p.x : p.z) - cross) < 1.44) {
      const ahead = (a.z ? p.z : p.x) * a.lane - a.offset
      if (ahead > 0) clearance = Math.min(clearance, ahead - 3.3)
    }
    for (const car of a.line) {
      const d = car.offset - a.offset
      if (d > 0) clearance = Math.min(clearance, d - 5.65)
    }
    const limit = Math.min(a.cruise, Math.max(0, clearance * 1.58))
    a.v = T.MathUtils.clamp(limit, a.v - dt * 13, a.v + dt * 3.3)
    a.v = Math.max(0, Math.min(a.v, Math.max(0, clearance) / Math.max(dt, 0.0001)))
    a.offset += a.v * dt
    if (a.offset > 460) a.offset -= 920
  }
}
