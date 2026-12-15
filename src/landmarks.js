import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
const V = (...p) => new T.Vector3(...p)
const pi = Math.PI,
  bronze = 0xc48748,
  steel = 0x244353,
  cream = 0xf4debc,
  ink = 0x172733

// Bake profiles, spindles, arches and beams into one vertex-coloured draw per site.
// World-space vertices keep the geometry and the contact volumes on the same grid.
export function workshop(scene, software) {
  const parts = []
  function part(g, c) {
    if (g.index) g = g.toNonIndexed()
    g.deleteAttribute('uv')
    const rgb = new T.Color(c),
      a = new Float32Array(g.attributes.position.count * 3)
    for (let i = 0; i < a.length; i += 3) rgb.toArray(a, i)
    g.setAttribute('color', new T.BufferAttribute(a, 3))
    parts.push(g)
  }
  function rod(from, to, r, c, end = r, n = 6) {
    const v = V(...to).sub(V(...from)),
      q = new T.Quaternion().setFromUnitVectors(V(0, 1, 0), v.clone().normalize())
    part(
      new T.CylinderGeometry(end, r, v.length(), n, 1, true)
        .applyQuaternion(q)
        .translate(...V(...from).addScaledVector(v, 0.5)),
      c,
    )
  }
  function turn(x, y, z, profile, c, n = 16) {
    part(
      new T.LatheGeometry(
        profile.map((p) => new T.Vector2(...p)),
        n,
      ).translate(x, y, z),
      c,
    )
  }
  function curve(points, r, c, n = 18) {
    part(new T.TubeGeometry(new T.CatmullRomCurve3(points.map((p) => V(...p))), n, r, 5), c)
  }
  function finish(range, name, metalness = 0.31) {
    const g = mergeGeometries(parts)
    parts.length = 0
    const material = software
      ? new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
      : new T.MeshStandardMaterial({
          vertexColors: true,
          metalness,
          roughness: 0.46,
          side: T.DoubleSide,
        })
    const model = new T.Mesh(g, material)
    g.computeBoundingSphere()
    model.name = name
    model.userData.range = range
    model.castShadow = model.receiveShadow = true
    scene.add(model)
    return model
  }
  return { part, turn, curve, rod, finish }
}

// Avenue prints use custom vector originals. Keep the lettering legible at grazing angles.
function mural(scene, b, side, theme, y, w, h) {
  if (!b || typeof document === 'undefined') return
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 1024
  const g = c.getContext('2d')
  const [night, day, sun, title, tag] = [
    ['#151c37', '#df4139', '#ffcb71', 'SOL', 'FESTIVAL   •   05   /   18'],
    ['#0b2840', '#329eab', '#f7f2d1', 'MAREA', 'M U S E O   D E L   M A R'],
    ['#281637', '#ae3375', '#ffac82', 'RITMO', 'S E S I O N E S   E N   V I V O'],
  ][theme]
  let grad = g.createLinearGradient(0, 20, 0, 920)
  grad.addColorStop(0, day)
  grad.addColorStop(1, night)
  g.fillStyle = grad
  g.fillRect(0, 0, 512, 1024)
  g.fillStyle = sun
  g.beginPath()
  g.arc(255, 320, 193, 0, 2 * pi)
  g.fill()
  for (let i = 0; i < 20; i++) {
    g.beginPath()
    g.moveTo(-60, 440 + i * 12)
    g.bezierCurveTo(200, 170 - i * 6, 345, 600 + i * 14, 575, 198 + i * 21)
    g.lineTo(575, 1030)
    g.lineTo(-60, 1030)
    g.fillStyle = i % 2 ? night : day
    g.fill()
  }
  g.fillStyle = sun
  g.textAlign = 'center'
  g.font = '44px "Barlow Condensed", sans-serif'
  g.fillText('N  Y     /     0' + (theme + 1), 256, 83)
  g.font = 'bold 202px Anton, sans-serif'
  g.fillText(title, 256, 866, 455)
  g.font = 'bold 26px sans-serif'
  g.fillText(tag, 256, 948, 452)
  g.lineWidth = 3
  g.strokeStyle = sun
  g.strokeRect(16, 16, 480, 992)
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const mesh = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map }))
  mesh.rotation.y = (side * pi) / 2
  mesh.position.set(b.x + side * (b.w / 2 + 0.64), y, b.z + (side ? 0 : b.d / 2 + 0.74))
  mesh.userData.range = 270
  scene.add(mesh)
}
export function landmarks(scene, software, buildings, add, solid, lit, greens, ambient, wood) {
  const { turn, curve, rod, part, finish } = workshop(scene, software)
  const deck = (x, z, w, d, top, thickness, c) => {
    add(x, top - thickness / 2, z, w, thickness, d, c)
    solid(x, z, w, d, top - thickness, top, 'platform')
  }
  const find = (x, z) =>
    buildings.find((b) => Math.abs(x - b.x) < 0.1 && Math.abs(z - b.z) < 0.1 && !b.base)
  mural(scene, find(-26.15, -29.2), 0, 0, 69, 14, 29)
  mural(
    scene,
    buildings.find((b) => b.x === 26.15 && b.z === 29.2),
    -1,
    1,
    73,
    12,
    26,
  )
  mural(scene, find(-26.15, 29.2), 1, 2, 37, 10, 18)
  // The hour tower marks the historic quarter. Its clock is modelled on all four faces.
  const bell = find(-120, 125.2)
  if (bell) {
    const { x, z, y } = bell
    deck(x, z, 15, 15, y + 2, 2, cream)
    deck(x, z, 12, 12, y + 18, 16, 0x9e4b34)
    deck(x, z, 15, 15, y + 19, 1, cream)
    for (let i = 0; i < 4; i++) {
      const a = (pi * i) / 2,
        dx = Math.sin(a),
        dz = Math.cos(a),
        pos = (u, v, w) => [x + dx * w + dz * u, y + v, z + dz * w - dx * u]
      part(new T.CircleGeometry(4.78, 32).rotateY(a).translate(...pos(0, 10, 6.1)), cream)
      part(new T.TorusGeometry(4.85, 0.36, 6, 36).rotateY(a).translate(...pos(0, 10, 6.22)), bronze)
      for (let k = 0; k < 12; k++) {
        const px = Math.cos((pi * k) / 6),
          py = Math.sin((pi * k) / 6)
        rod(pos(px * 3.56, 10 + py * 3.56, 6.25), pos(px * 4.21, 10 + py * 4.21, 6.25), 0.14, ink)
      }
      for (const [u, v] of [
        [-2.5, 1],
        [1.6, 3],
      ])
        rod(pos(0, 10, 6.35), pos(u, 10 + v, 6.35), 0.22, ink, 0.11)
      for (const u of [-5, 0, 5]) rod(pos(u, 19, 5), pos(u, 28, 5), 0.48, cream)
    }
    turn(
      x,
      y + 27,
      z,
      [
        [0, 0],
        [8, 0],
        [8, 1],
        [6, 1],
        [5.9, 3],
        [5.5, 5],
        [4, 7],
        [1, 9],
        [0.24, 16],
        [0, 17],
      ],
      0x37736d,
      20,
    )
    solid(x, z, 10, 10, y + 27, y + 33)
    lit.push([x, y + 44, z, 0.83, 0.87, 0.83, 0xffc870])
    finish(550, 'Reloj de las Artes')
  }
  // Walk-through stone arcade on the east face of the block.
  const old =
    buildings.find((b) => b.x < -90 && b.x > -115 && b.z > 90 && b.z < 182 && b.base === 0) || bell
  if (old) {
    const x = old.x1 + 2.6,
      z = old.z
    for (let i = -3; i <= 3; i++) {
      const k = z + 4.6 * i
      turn(
        x,
        0,
        k,
        [
          [0.62, 0.2],
          [0.62, 0.56],
          [0.43, 0.71],
          [0.33, 1],
          [0.26, 4.84],
          [0.44, 5],
          [0.53, 5.3],
        ],
        cream,
        10,
      )
      solid(x, k, 0.85, 0.85, 0, 5.25)
      if (i !== 3)
        part(new T.TorusGeometry(2.3, 0.4, 6, 16, pi).rotateY(-pi / 2).translate(x, 5.1, k + 2.3), cream)
    }
    deck(x - 1.15, z, 4, 29, 7.96, 0.55, 0xac8672)
    finish(195, 'Pórticos del reloj')
  }
  // Two faceted sails and an elevated skywalk across the financial avenue.
  for (const [x, z, h, sign] of [
    [145.36, -114, 162, -1],
    [174.32, -114, 106, 1],
  ]) {
    for (let i = -2; i <= 2; i++) {
      const a = x + sign * 0.42,
        b = z + i * 2.8
      rod([a, 4, b], [a, h - 7 * Math.abs(i), b], 0.41, steel, 0.21)
      lit.push([a - sign * 0.31, h - 15 - 7 * Math.abs(i), b, 0.073, 30, 0.18, 0xffdea6])
    }
    rod([x, h, z], [x + sign * 18, h - 30, z], 0.38, cream)
    solid(x, z, 0.91, 12, 0, h)
  }
  deck(160, -114, 38, 5.1, 31, 0.96, steel)
  for (const s of [-1, 1]) {
    const z = -114 + s * 2.42
    for (let j = 0; j < 7; j++) {
      const x = 141 + j * 5.41
      rod([x, 30, z], [x + 2.7, 34, z], 0.12, cream)
      rod([x + 2.7, 34, z], [x + 5.41, 30, z], 0.12, cream)
    }
    lit.push([160, 31, z, 38, 0.16, 0.14, 0x92faff])
  }
  finish(420, 'Pasarela de la Bolsa', 0.6)
  // Narrow residential side streets with planted balconies and sloping canopies.
  for (const b of buildings) {
    if (b.x < 155 || b.z < 96 || b.z > 380 || b.base || b.x > 320 || b.x % 80 > 42) continue
    for (let f = 6; f < b.y - 2; f += 6.8) {
      deck(b.x0 - 1.06, b.z, 2.14, b.d * 0.58, f, 0.23, cream)
      add(b.x0 - 2, f + 0.6, b.z, 0.12, 1.08, b.d * 0.58, 0x475963)
      for (let k = -1; k <= 1; k++)
        greens.push([b.x0 - 2.22, f + 1.04, b.z + k * 5, 0.51, 0.48, 1.72, 0x637b45])
    }
  }
  // Garden bandstand with ribs, open approaches and a copper lantern.
  for (const [x, z] of [
    [200, 48],
    [-40, -144],
  ]) {
    for (let j = 0; j < 12; j++) {
      const angle = ((j + 0.5) * pi) / 6,
        pt = (r, h) => [x + r * Math.cos(angle), h, z + r * Math.sin(angle)]
      rod(pt(6, 0.4), pt(6, 5.8), 0.14, steel, 0.09)
      curve([pt(7, 5.6), pt(5, 6.4), pt(2.7, 8.3), pt(0.45, 9.2)], 0.14, bronze, 10)
      const [a, , b] = pt(6, 0)
      solid(a, b, 0.28, 0.28, 0.42, 5.73)
    }
    turn(
      x,
      0,
      z,
      [
        [6.96, 5.55],
        [6.96, 5.75],
        [5.82, 6.15],
        [5.7, 6.1],
        [5.7, 5.7],
        [6.96, 5.55],
      ],
      0x29736a,
      24,
    )
    turn(
      x,
      8.6,
      z,
      [
        [0, 0],
        [1.72, 0],
        [0.85, 0.72],
        [0.66, 2],
        [0.91, 2.3],
        [0, 3.55],
      ],
      bronze,
    )
    for (const k of [-1, 1]) add(x, 0.416, z, 2.8, 0.055, 72, 0xccaf88, k * 0.64)
    ambient.push([x, 0.497, z, 17, 1, 17, 0xffffff])
    // Curved borders with a layered mix of dark shrubs, flower heads and bronze edging.
    for (const sx of [-1, 1])
      for (const sz of [-1, 1]) {
        const hedge = []
        for (let j = 0; j <= 24; j++) {
          const a = ((0.119 + (0.762 * j) / 24) * pi) / 2
          const r = 12.8 + 1.39 * Math.sin(a * 4 + sx)
          const u = x + sx * Math.cos(a) * r,
            v = z + sz * Math.sin(a) * r
          hedge.push([u, 0.51, v])
          greens.push([
            u + 0.61 * sx,
            0.79,
            v + 0.59 * sz,
            0.79,
            0.46 + 0.15 * Math.cos(j * 3),
            0.83,
            j % 2 ? 0x446239 : 0x72873a,
          ])
          for (let i = 0; i < 3; i++) {
            const hue = [0xff9b38, 0xb84330, 0xf2c15b, 0xdf8774][(j + i) % 4]
            const px = u + Math.cos(i * 2 + j) * 0.34,
              pz = v + Math.sin(i * 2 + j) * 0.31
            part(
              new T.IcosahedronGeometry(0.106 + 0.043 * Math.cos(23 * j + i)).translate(
                px,
                0.86 + 0.139 * Math.sin(i + j),
                pz,
              ),
              hue,
            )
          }
        }
        curve(hedge, 0.13, 0xdcb899, 26)
      }
    finish(177, 'Quiosco de música')
  }
  // Harbour. Boardwalk, stepped viewing terrace and a steel suspension footbridge.
  add(0, 0.075, 511, 964, 0.15, 46, 0xaa8465)
  for (let k = 0; k < 46; k++) add(0, 0.151, 488 + k, 962, 0.012, 0.032, 0x625347)
  for (let i = -4; i <= 4; i++) {
    const x = i * 98
    add(x, 0.087, 555, 14, 0.174, 44, 0x835e42)
    for (let k = 0; k < 7; k++)
      for (let s of [-1, 1]) {
        const a = x + s * 6.85,
          b = 536 + 6.2 * k
        rod([a, -1.2, b], [a, 1.14, b], 0.29, 0x684735, 0.24)
        solid(a, b, 0.45, 0.45, 0, 1.14)
      }
    for (let j = 0; j < 2; j++) {
      const a = x + 17 + j * 13,
        b = 551 + 8 * j
      rod([a, -0.94, b], [a, 13, b], 0.095, cream, 0.054)
      const geo = new T.BufferGeometry()
      geo.setAttribute(
        'position',
        new T.Float32BufferAttribute(
          [
            a,
            0.37,
            b,
            a,
            12.9,
            b,
            a + 1,
            1,
            b + 6.6,
            a - 0.2,
            0.52,
            b - 0.3,
            a - 0.2,
            10.6,
            b - 0.3,
            a - 0.9,
            0.52,
            b - 5.6,
          ],
          3,
        ),
      )
      geo.computeVertexNormals()
      part(geo, j ? 0xf5d9b9 : 0xbf593d)
      part(new T.SphereGeometry(1, 10, 7).scale(2.4, 1.54, 7.66).translate(a, -1.04, b), cream)
    }
  }
  finish(615, 'Marina')
  const z = 518
  deck(0, z, 218, 7, 8.15, 0.8, steel)
  for (const x of [-78, 78])
    for (const s of [-1, 1]) {
      const b = z + s * 4.3
      rod([x, 0.15, b], [x, 66, b], 2.4, 0xac412c, 1.36, 8)
      solid(x, b, 3.1, 3.1, 0, 66)
      for (const y of [18, 45, 62]) rod([x, y, z - 4.3], [x, y, z + 4.3], 1.23, 0xb84529)
      lit.push([x, 66, b, 1.2, 0.72, 1.2, 0xff7757])
      rod([x, 64, b], [x * 1.68, 0, b], 0.31, ink)
    }
  for (const s of [-1, 1]) {
    const b = z + s * 3.46,
      arch = (x) => 15 + 49 * (x / 78) ** 2
    for (let x = -78; x < 78; x += 6) {
      rod([x, arch(x), b], [x + 6, arch(x + 6), b], 0.34, ink)
      rod([x, arch(x), b], [x, 8.15, b], 0.094, ink)
    }
    lit.push([0, 7.93, b, 218, 0.2, 0.12, 0xffcc8a])
  }
  // Forty 20 cm treads share their pitch with the swept walking surface.
  for (const x of [-102, 0, 102])
    for (let i = 0; i < 40; i++) {
      const h = (i + 1) * 0.2
      add(x, 0.15 + h / 2, 494.75 + i * 0.5, 4, h, 0.502, 0xc6aa8a)
      solid(x, 494.75 + i * 0.5, 4, 0.5, 0, h + 0.04, 'stairs')
    }
  finish(700, 'Puente de los Vientos')
}
export function shoreFloor(x, z) {
  if (z < 488) return null
  if (z >= 494.5 && z < 514.5 && Math.min(Math.abs(x), Math.abs(Math.abs(x) - 102)) <= 2)
    return 0.15 + Math.min(8, (z - 494.5) * 0.4 + 0.1)
  if (z > 534) return Math.abs(x - Math.round(x / 98) * 98) <= 7 ? 0.174 : -1
  return 0.15
}
