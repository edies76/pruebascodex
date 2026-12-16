import { workshop } from './landmarks.js'
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import models from './collection.json' with { type: 'json' }

// Six contiguous blocks. Placement stays in metres even in the headless physics tests.
export function avenue(scene, buildings, solid, add, lit, ambient, greens, software) {
  const layout = new Map(),
    batches = []
  const put = (model, x, y, z, turn = 0, kind = 'solid') => {
    const [w, h, d] = models[model].size
    const angle = turn * Math.PI * 0.5
    if (kind) solid(x, z, turn % 2 ? d : w, turn % 2 ? w : d, y, y + h, kind)
    if (y < 1 && kind) ambient.push([x, y + 0.012, z, w * 1.73, 1, d * 1.54, 0xffffff, angle])
    if (!layout.has(model)) layout.set(model, [])
    layout.get(model).push(new T.Matrix4().makeRotationY(angle).setPosition(x, y, z))
  }
  const tower = buildings.find((b) => b.x === -26.15 && b.z === -29.2)
  put('crown', tower.x, tower.y, tower.z, 0, null)
  for (let i = 0; i < 5; i++)
    solid(tower.x, tower.z, 22.9 - i * 3.79, 30.9 - i * 5, tower.y + 5.3 * i, tower.y + 5.3 * i + 6.5)
  solid(tower.x, tower.z, 1.1, 1.1, tower.y + 27, tower.y + 50)
  const plazaX = -26.15
  put('atlas', plazaX, 0.207, -66.8, 0, null)
  for (let i = -3; i <= 3; i++)
    solid(
      plazaX,
      -66.8 + i * 1.29,
      2 * Math.sqrt(4.6 ** 2 - (1.29 * i) ** 2),
      1.31,
      0.2,
      0.845,
      'platform',
    )
  solid(plazaX, -66.8, 3, 3, 0.82, 6.9)
  for (let k = 0; k < 4; k++) {
    const cos = Math.cos((k * Math.PI) / 2),
      sin = Math.sin((k * Math.PI) / 2)
    for (const side of [-1, 1]) {
      const x = plazaX + cos * 8 + side * sin * 3.8,
        z = -66.8 + sin * 8 + side * cos * 3.8
      put('bench', x, 0.211, z, 3 - k, 'bench')
      add(x + cos, 0.508, z + sin, 1.3, 0.6, 1.3, 0x796763)
      greens.push([x + cos, 1.12, z + sin, 0.86, 0.62, 0.8, 0x517637, k])
    }
  }
  for (let j = -4; j <= 4; j++) {
    const b = buildings.find((b) => b.x === -26.15 && b.z === 29.2)
    put('column', b.x1 + 0.67, 0.21, b.z + j * 3.45)
    if (j % 2 === 0) put('sconce', b.x1 + 0.56, 3.98, b.z + j * 3.45, 1, null)
  }
  for (const s of [-1, 1]) {
    for (const z of [-170, -110, -85, -13, 12, 44, 79]) {
      put('hydrant', s * 8.64, 0.21, z)
      put('hatch', s * 4.35, -0.058, z + 4, 0, null)
    }
    for (const z of [-118, -80, -30, 19, 38, 69]) put('bin', s * 8.73, 0.21, z)
    for (const z of [-150, -139, -62, -39, 39, 68]) put('bench', s * 9.44, 0.21, z, -s, 'bench')
    for (const z of [24, 27, 33.4, 36.4]) put('bistro', s > 0 ? 16.1 : 19.5, 0.29, z)
    for (let i = 0; i < 3; i++) put('bistro', s * 12.81, 0.21, 19 + i * 3.2 + (s > 0 ? 14 : 0))
    put('bench', s * 7, 77.01, 60, 2, 'bench')
    put('bistro', s * 8.6, 77.01, 63)
    for (let i = 0; i < 5; i++) {
      const x = s * (4.6 + i * 1.3)
      lit.push([x, 77.67, 58.96, 1.25, 0.046, 0.03, 0xffce83])
    }
  }
  // Cantilevered roof gardens wrapping the corner of the crystal tower.
  const b = buildings.find((b) => b.x === 26.15 && b.z === -29.2)
  for (let f = 0; f < 5; f++) {
    const y = b.y - 2 - f * 8.2,
      x = b.x + 2 + f * 1.1,
      z = b.z1 + 0.87
    const w = 18 - f * 2.2
    solid(x, z, w, 2.7, y - 0.4, y, 'platform')
    add(x, y - 0.22, z, w, 0.44, 2.7, 0x314657)
    lit.push([x, y - 0.15, z + 1.365, w, 0.07, 0.04, 0x6cdbff])
    add(x, y + 0.6, z + 1.24, w, 0.08, 0.085, 0x373f48)
    for (let j = -4; j <= 4; j++) {
      add(x + j * w * 0.12, y + 0.32, z + 1.24, 0.044, 0.6, 0.055, 0x353c47)
      if (j < 0) greens.push([x + j * w * 0.12, y + 0.46, z + 0.56, w * 0.082, 0.49, 0.45, 0x639034, j])
    }
  }
  // Raised lounge and two ribbed steel pergolas framing the takeoff lane.
  const { rod, curve, turn, finish } = workshop(scene, software)
  for (const sign of [-1, 1]) {
    const x = sign * 8
    for (const i of [-1, 1])
      for (const k of [-1, 1]) {
        const u = x + 3 * i,
          v = 63 + k * 3.1
        rod([u, 77, v], [u, 80.27, v], 0.078, 0x63523e, 0.055)
        solid(u, v, 0.16, 0.16, 77, 80.27, 'pole')
        turn(
          u,
          77,
          v,
          [
            [0.16, 0],
            [0.16, 0.21],
            [0.11, 0.32],
            [0.078, 0.33],
          ],
          0xb18b51,
          12,
        )
      }
    for (let i = 0; i < 15; i++) {
      const z = 59.9 + (i * 6.2) / 14
      curve(
        [
          [x - 3.1, 80.17, z],
          [x - 1.4, 80.88, z],
          [x, 81, z],
          [x + 1.4, 80.88, z],
          [x + 3.1, 80.17, z],
        ],
        0.052,
        0x936137,
        10,
      )
    }
    for (const i of [-1, 1]) {
      const u = x + 3 * i
      rod([u, 80.21, 59.8], [u, 80.21, 66.2], 0.097, 0x554231)
      for (let k = 0; k < 8; k++) {
        const z = 59.99 + k * 0.85,
          h = 80.1 - 0.22 * Math.sin(k * 0.89) ** 2
        rod([u, h, z], [u, 80.24, z], 0.019, 0x3e4048)
        lit.push([u, h, z, 0.106, 0.13, 0.106, 0xffdb92])
      }
    }
    for (let j = 0; j < 7; j++) {
      const u = x + (j - 3) * 0.74
      rod([u, 77.58, 58.3], [u + 0.22, 78.4 + 0.33 * Math.sin(j), 58.32], 0.04, 0x665237)
    }
    for (let i = 0; i < 14; i++)
      add(x, 77.023, 58.45 + i * 0.72, 6.58, 0.043, 0.699, i % 3 === 0 ? 0x806152 : 0x906b52)
    for (let i = -4; i <= 4; i++) {
      const u = x + i * 0.764
      lit.push([u, 77.076, 59.075, 0.65, 0.022, 0.029, 0xeeb476])
    }
    const u = x - sign * 3.64
    for (const z of [60, 65.6]) {
      turn(
        u,
        77,
        z,
        [
          [0.36, 0],
          [0.44, 0.16],
          [0.58, 0.88],
          [0.61, 0.93],
          [0.56, 1],
          [0, 1],
        ],
        0x766254,
        16,
      )
      solid(u, z, 1, 1, 77, 78)
      rod([u, 77.98, z], [u, 79.53, z], 0.086, 0x513932, 0.037)
      for (let i = 0; i < 6; i++)
        greens.push([
          u + 0.37 * Math.cos(i * 2.4),
          79.15 + i * 0.129,
          z + 0.36 * Math.sin(i * 2.4),
          0.73,
          0.71,
          0.78,
          0x649852,
          i,
        ])
    }
  }
  finish(68, 'Pérgola del mirador', 0.28)
  // The eastern observatory is built around an offset, glazed elliptical drum.
  const cx = b.x + 1.6,
    cz = b.z - 2
  for (let j = 0; j < 4; j++) {
    const radius = 9 - j * 1.47,
      base = b.y + j * 4.2
    const rim = new T.CylinderGeometry(radius - 0.55, radius, 4.21, 32)
    rim.scale(1, 1, 1.32).translate(cx, base + 2.08, cz)
    const drum = new T.Mesh(
      rim,
      new T.MeshStandardMaterial({ color: 0x246582, roughness: 0.16, metalness: 0.68 }),
    )
    rim.computeBoundingSphere()
    drum.userData.range = 405
    scene.add(drum)
    for (let i = -3; i <= 3; i++) {
      const extent = Math.sqrt(1 - (i / 3.52) ** 2) * radius
      solid(cx, cz + i * radius * 0.375, extent * 2, radius * 0.388, base, base + 4.2, 'platform')
    }
    for (let i = 0; i < 32; i++) {
      const t = (i * Math.PI) / 16,
        pt = (r, y) => [cx + r * Math.cos(t), y, cz + r * 1.32 * Math.sin(t)]
      rod(pt(radius, base), pt(radius - 0.51, base + 4.2), 0.068, 0x94babf)
      const [x, y, z] = pt(radius - 0.47, base + 3.97)
      lit.push([x, y, z, 0.15, 0.27, 0.15, 0x4ecdf9])
    }
  }
  finish(380, 'Observatorio Boreal', 0.52)
  async function load() {
    if (typeof document === 'undefined') return
    const bytes = Uint8Array.from(atob(CITY_ASSETS.collection), (c) => c.charCodeAt(0))
    const gltf = await new GLTFLoader().parseAsync(bytes.buffer, '')
    for (const [name, placements] of layout) {
      const levels = [0, 1].map((lod) => {
        const parts = []
        gltf.scene.getObjectByName(name + lod).traverse((o) => {
          if (!o.isMesh) return
          const material = software
            ? new T.MeshLambertMaterial({
                map: o.material.map,
                color: o.material.color,
                emissive: o.material.emissive,
                emissiveIntensity: o.material.emissiveIntensity,
              })
            : o.material
          const mesh = new T.InstancedMesh(o.geometry, material, placements.length)
          mesh.frustumCulled = false
          mesh.castShadow = !lod
          mesh.receiveShadow = true
          mesh.count = 0
          scene.add(mesh)
          parts.push(mesh)
        })
        return parts
      })
      const [x, y, z] = models[name].size
      batches.push({ levels, placements, name, r: 0.5 * Math.hypot(x, y, z), y: y * 0.5 })
    }
  }
  const bounds = new T.Sphere()
  return {
    ready: load(),
    update(view, frustum, q) {
      for (const { levels, placements, name, r, y } of batches) {
        const far = name === 'crown' ? 590 : name === 'atlas' ? 168 : 30 + q * 24
        for (const parts of levels) for (const m of parts) m.count = 0
        for (const matrix of placements) {
          bounds.center.setFromMatrixPosition(matrix)
          bounds.center.y += y
          bounds.radius = r
          const dist = bounds.center.distanceToSquared(view)
          if (dist > (far + r) ** 2 || !frustum.intersectsSphere(bounds)) continue
          const lod = dist > (q ? 10 + q * 10 + r * 3 : 6 + r * 1.38) ** 2 ? 1 : 0
          for (const m of levels[lod]) m.setMatrixAt(m.count++, matrix)
        }
        for (const parts of levels)
          for (const m of parts) {
            m.visible = !!m.count
            if (m.count) m.instanceMatrix.needsUpdate = true
          }
      }
    },
  }
}
