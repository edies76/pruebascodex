import { surfaceMaps } from './materials.js'
import { workshop } from './landmarks.js'
import * as T from 'three'
// All signs are typeset locally, including the large paintings on the avenue.
function sign(scene, x, y, z, w, h, text, sub, fg, bg, angle = -Math.PI / 2, poster = false) {
  if (typeof document === 'undefined') return
  const c = document.createElement('canvas')
  c.width = poster ? 512 : 1024
  c.height = poster ? 1024 : 256
  const g = c.getContext('2d')
  g.fillStyle = bg
  g.fillRect(0, 0, c.width, c.height)
  g.strokeStyle = fg
  g.lineWidth = 3
  g.strokeRect(12, 12, c.width - 24, c.height - 24)
  g.fillStyle = fg
  g.textAlign = 'center'
  if (poster) {
    g.beginPath()
    g.arc(256, 380, 196, 0, Math.PI * 2)
    g.fill()
    for (let i = 0; i < 14; i++) {
      g.fillStyle = i % 2 ? bg : fg
      g.beginPath()
      g.moveTo(14, 582 + i * 15)
      g.lineTo(498, 289 + i * 27)
      g.lineTo(498, 240 + i * 27)
      g.closePath()
      g.fill()
    }
    g.fillStyle = fg
    g.font = '800 106px sans-serif'
    g.fillText(text, 256, 862, 470)
    g.font = 'bold 34px sans-serif'
    g.fillText(sub, 256, 941, 452)
  } else {
    g.font = 'bold 125px Georgia,serif'
    g.fillText(text, 512, 142, 945)
    g.font = 'bold 38px sans-serif'
    g.fillText(sub, 512, 208, 935)
  }
  const tex = new T.CanvasTexture(c)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 4
  const mesh = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: tex }))
  mesh.rotation.y = angle
  mesh.position.set(x, y, z)
  scene.add(mesh)
}
export function districts(scene, buildings, add, solid, lit, greens, ambient, wood, software) {
  const { turn, curve, rod, part, finish } = workshop(scene, software)
  const metal = 0x213036,
    oak = 0xa5653a,
    brass = 0xd09850,
    light = 0xffd898
  function block(x, y, z, w, h, d, color) {
    add(x, y, z, w, h, d, color)
    solid(x, z, w, d, y - h / 2, y + h / 2)
  }
  const b = buildings.find((o) => o.x === 26.15 && o.z === 29.2),
    X = b.x0
  const room = { x: (X + 25) / 2, z: 30, d: 16, w: 25 - X }
  block(25.2, 2.55, 30, 0.4, 5.1, 16, 0x714633)
  for (const z of [22, 38]) block(room.x, 2.48, z, room.w, 5, 0.24, 0x878076)
  add(room.x, 0.236, 30, room.w, 0.088, 16, 0x986c51)
  for (let j = 0; j < 28; j++) add(X + 0.21 + j * 0.4, 0.282, 30, 0.016, 0.005, 16, 0x49382a)
  add(room.x, 4.78, 30, room.w, 0.18, 16, 0x4b3930)
  for (const [l, r] of [
    [b.z0, 22],
    [38, b.z1],
  ])
    block(b.x, 2.47, (l + r) / 2, b.w, 4.94, r - l, 0x584643)
  block((25 + b.x1) / 2, 2.47, 30, b.x1 - 25, 4.94, 16, 0x4c4248)
  block(X, 4.12, 30, 0.5, 1.63, 16, metal)
  for (let i = 0; i < 16; i++) {
    const z = 22.5 + i
    add(X - 0.96, 3.44, z, 2.35, 0.14, 1, i % 2 ? 0x225758 : 0xdfcfaa)
    add(X - 2.11, 3.31, z, 0.085, 0.27, 1, i % 2 ? 0x234747 : 0xe3d7bd)
  }
  sign(
    scene,
    X - 0.261,
    4.11,
    30,
    6.4,
    1.39,
    'P O R T I C O',
    'C O F F E E     &     B A K E S',
    '#ffe0a1',
    '#122a30',
  )
  sign(
    scene,
    X - 0.03,
    2.7,
    20,
    2.22,
    4.13,
    'JAZZ',
    'FRIDAYS   /   8 PM',
    '#f4ae5a',
    '#3e2136',
    -Math.PI / 2,
    true,
  )
  sign(scene, X - 1.32, 2.68, 24.2, 1.26, 1.39, 'CAFÉ', 'P O R T I C O', '#342120', '#ffdb95', 0)
  for (let z = 22; z <= 38; z += 2) {
    if (z !== 30) block(X, 1.89, z, 0.21, 3.4, 0.19, metal)
    if (z < 38 && z !== 28 && z !== 30) {
      block(X, 0.58, z + 1, 0.23, 0.69, 2, 0x1f4849)
      add(X, 2.92, z + 1, 0.19, 0.07, 2, brass)
    }
  }
  if (typeof document !== 'undefined') {
    const pane = new T.MeshPhysicalMaterial({
      color: 0x89becb,
      roughness: 0.23,
      opacity: 0.19,
      transparent: true,
      side: T.DoubleSide,
      depthWrite: false,
    })
    for (const z of [25, 35]) {
      const window = new T.Mesh(new T.PlaneGeometry(6, 2.43), pane)
      window.rotation.y = -Math.PI / 2
      window.position.set(X, 2.12, z)
      scene.add(window)
      solid(X, z, 0.06, 6, 0.89, 3.36)
    }
    const glow = new T.PointLight(0xffb862, 36, 10, 1.8)
    glow.name = 'pendants'
    glow.position.set(21, 3.65, 30)
    scene.add(glow)
  }
  block(22.1, 0.775, 30, 1.12, 1.03, 10, 0x29524c)
  add(22.1, 1.292, 30, 1.27, 0.09, 10.22, 0xcbb08a)
  for (let i = 0; i < 40; i++) add(21.52, 0.78, 25.14 + 0.25 * i, 0.055, 0.88, 0.037, brass)
  // Backlit joinery panels share a sheet. Fixtures and counters sit in front.
  if (typeof document !== 'undefined') {
    const m = new T.MeshBasicMaterial({ map: surfaceMaps().cafeArt.value, color: 0xffe7d0 })
    function panel(x, z, width, dir, back) {
      const g = new T.PlaneGeometry(width, 4.42),
        uv = g.attributes.uv
      for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * 0.485 + (back ? 0.511 : 0.006))
      const mesh = new T.Mesh(g, m)
      mesh.rotation.y = dir
      mesh.position.set(x, 2.49, z)
      scene.add(mesh)
    }
    for (const side of [-1, 1]) {
      panel(24.96, 30 + side * 3.96, 7.95, -Math.PI / 2, true)
      panel(room.x, 30 + side * 7.85, room.w, side === 1 ? Math.PI : 0, false)
      for (const x of [15.3, 23.6])
        for (const r of [0, 0.17]) {
          add(x + r, 2.41, 30 + side * 7.71, 0.1, 4.28, 0.09, brass)
        }
    }
    const tile = new T.MeshStandardMaterial({
      color: 0x86604e,
      map: surfaceMaps().stoneMap.value,
      metalness: 0.16,
      roughness: 0.32,
    })
    const floor = new T.Mesh(new T.PlaneGeometry(room.w, 15.6), tile)
    const uv = floor.geometry.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 4, uv.getY(i) * 5)
    floor.rotation.x = -Math.PI * 0.5
    floor.position.set(room.x, 0.288, 30)
    floor.receiveShadow = true
    scene.add(floor)
  }
  for (const z of [22.55, 37.45]) {
    block(18.71, 0.59, z, 7.41, 0.55, 0.66, 0x803020)
    block(18.7, 1.05, z + Math.sign(z - 30) * 0.2, 7.41, 0.87, 0.23, 0x773929)
    lit.push([19.43, 4.33, z, 10.4, 0.047, 0.067, 0xffd78b])
  }
  for (let i = 0; i < 11; i++) {
    const z = 22.72 + i * 1.44
    add(24.69, 4.01, z, 0.39, 1.35, 0.115, brass)
    add(24.74, 0.75, z, 0.32, 0.93, 0.13, metal)
  }
  for (const z of [24.9, 29.8, 34.45])
    for (const x of [21.92, 22.2]) {
      turn(
        x,
        1.343,
        z,
        [
          [0, 0],
          [0.11, 0],
          [0.12, 0.044],
          [0.106, 0.056],
          [0.07, 0.08],
          [0.09, 0.19],
          [0, 0.19],
        ],
        0xe6d6bf,
      )
    }
  for (const z of [27, 31.8]) {
    // Rolled steel shell and an overhanging group head, two espresso stations.
    const body = new T.Shape()
    body.moveTo(-0.32, 0)
    body.lineTo(0.32, 0)
    body.lineTo(0.32, 0.52)
    body.quadraticCurveTo(0.32, 0.69, 0.18, 0.69)
    body.lineTo(-0.23, 0.69)
    body.quadraticCurveTo(-0.32, 0.69, -0.32, 0.54)
    body.lineTo(-0.32, 0)
    part(
      new T.ExtrudeGeometry(body, {
        depth: 1.34,
        bevelSegments: 2,
        bevelThickness: 0.04,
        bevelSize: 0.035,
        curveSegments: 5,
      }).translate(22.14, 1.35, z - 0.67),
      0x203d3c,
    )
    add(21.68, 1.862, z, 0.31, 0.22, 1.42, 0xada9a2)
    add(21.63, 1.38, z, 0.41, 0.066, 1.42, metal)
    for (let i = -1; i <= 1; i++) {
      const a = z + i * 0.43
      turn(
        21.61,
        1.71,
        a,
        [
          [0, 0],
          [0.041, 0],
          [0.046, 0.054],
          [0.102, 0.064],
          [0.102, 0.125],
        ],
        brass,
        10,
      )
      rod([21.6, 1.773, a], [21.37, 1.74, a + 0.11], 0.021, metal, 0.026)
      turn(
        21.6,
        1.417,
        a,
        [
          [0.047, 0],
          [0.076, 0.044],
          [0.083, 0.13],
          [0.067, 0.13],
          [0.056, 0.033],
        ],
        0xeee2ca,
        12,
      )
      part(
        new T.TorusGeometry(0.053, 0.012, 4, 10).rotateY(Math.PI / 2).translate(21.591, 1.49, a + 0.081),
        0xeee2ca,
      )
      lit.push([21.517, 1.91, a, 0.011, 0.022, 0.042, 0x79ffb1])
      for (let j = 0; j < 2; j++)
        turn(
          22.05,
          2.08 + j * 0.085,
          a,
          [
            [0.053, 0],
            [0.081, 0.097],
            [0.062, 0.097],
            [0.041, 0.024],
          ],
          0xffeac7,
          10,
        )
    }
    turn(
      22.13,
      1.34,
      z + 1.11,
      [
        [0.17, 0],
        [0.21, 0.07],
        [0.13, 0.15],
        [0.11, 0.54],
        [0.19, 0.62],
        [0.12, 0.71],
        [0.2, 0.99],
        [0, 1.03],
      ],
      brass,
      12,
    )
  }
  for (const z of [24, 27, 33.4, 36.4])
    for (const x of [16.1, 19.5]) {
      turn(
        x,
        1.05,
        z,
        [
          [0, 0],
          [0.074, 0],
          [0.089, 0.117],
          [0.071, 0.117],
          [0.065, 0.021],
          [0, 0.021],
        ],
        0xffe6bb,
      )
      curve(
        [
          [x + 0.08, 1.14, z],
          [x + 0.133, 1.11, z],
          [x + 0.08, 1.07, z],
        ],
        0.012,
        0xffe6bb,
        7,
      )
      ambient.push([x, 0.292, z, 3, 1, 3.67, 0xffffff])
      rod([x, 4.76, z], [x, 3.67, z], 0.017, metal)
      for (let k = 0; k < 8; k++) {
        const r = (k * Math.PI) / 4
        rod(
          [x + 0.316 * Math.cos(r), 3.23, z + 0.316 * Math.sin(r)],
          [x + 0.122 * Math.cos(r), 3.58, z + 0.122 * Math.sin(r)],
          0.012,
          brass,
        )
      }
      lit.push([x, 3.22, z, 0.285, 0.083, 0.285, 0xffe7a7])
      turn(
        x,
        3.25,
        z,
        [
          [0.351, 0.0],
          [0.36, 0.04],
          [0.29, 0.15],
          [0.12, 0.24],
          [0.082, 0.4],
          [0.074, 0.48],
          [0, 0.48],
        ],
        brass,
      )
      turn(
        x,
        3.23,
        z,
        [
          [0, 0.006],
          [0.346, 0.006],
          [0.349, 0.021],
          [0, 0.021],
        ],
        0xffe398,
      )
      add(x + 0.222, 1.074, z - 0.129, 0.29, 0.019, 0.22, 0x694038, 0.36)
      add(x + 0.222, 1.086, z - 0.129, 0.269, 0.008, 0.201, 0xe8d1b5, 0.36)
    }
  finish(35, 'Pórtico · ebanistería y cafeteras', 0.22)
  for (const k of [-1, 1]) {
    const z = k > 0 ? 22.158 : 37.842
    sign(
      scene,
      18.14,
      2.97,
      z,
      2.03,
      2.91,
      k > 0 ? 'GRANO' : 'CAFÉ',
      'D E   O R I G E N',
      '#ffd49c',
      '#17433f',
      k > 0 ? 0 : Math.PI,
      true,
    )
    if (k === 1)
      for (let n = -3; n <= 3; n++) add(18.14 + n * 1.25, 4.54, 30, 0.114, 0.34, 15.88, 0x70472e)
  }
  for (const z of [22.8, 37.2]) {
    const x = 14.6
    block(x, 0.58, z, 0.78, 0.6, 0.72, 0xb06546)
    for (let i = 0; i < 7; i++)
      greens.push([
        x + 0.28 * Math.cos(i),
        1.15 + i * 0.11,
        z + 0.29 * Math.sin(i),
        0.29,
        0.38,
        0.31,
        0x557532,
        i,
      ])
  }
  // Loading bays with a one-metre passage below the striped barrier.
  for (const side of [-1, 1]) block(170 + 1.84 * side, 0.91, 34, 0.18, 1.42, 0.23, metal)
  block(170, 1.54, 34, 3.82, 0.27, 0.18, 0xeabc51)
  for (let i = -4; i <= 4; i++) add(170 + 0.4 * i, 1.54, 34, 0.2, 0.28, 0.19, metal)
  // Towers in the west have sawtooth parapets, the east has stepped fins
  // and suspended lights. Each playable terrace has a supporting collider.
  for (const [i, o] of buildings.entries()) {
    if (o.base || o.y < 25) continue
    const { x, y, z, w, d, x0, z1 } = o
    if (x < -90 && i % 2) {
      for (let k = 0; k < 5; k++) {
        const a = x - w * 0.41 + k * w * 0.205,
          h = 1.3 + (k % 2) * 1.86
        block(a, y + h / 2, z1 - 0.7, w * 0.151, h, 1.42, 0x7b4436)
        add(a, y + h, z1 - 0.71, w * 0.16, 0.19, 1.61, 0xaaa59a)
      }
    }
    if (x > 120 && i % 3 === 1) {
      for (let k = -2; k <= 2; k++) {
        const top = y + 15 - Math.abs(k) * 5
        const zz = z + k * d * 0.184
        block(x0 - 0.37, (top + 7) / 2, zz, 1.15, top - 7, 1.34, 0x3e5864)
        lit.push([x0 - 0.96, top - 12, zz, 0.077, 24, 0.3, 0x93edfc])
      }
    }
    if (i % 6 === 0 && o.y > 40) {
      block(x0 - 1.41, y - 8, z, 2.82, 0.34, 9, 0x484649)
      for (const k of [-1, 1]) {
        block(x0 - 1.45, y - 7.51, z + k * 4.05, 2.8, 0.72, 0.72, 0x984933)
        greens.push([x0 - 1.48, y - 6.86, z + k * 4.05, 1.32, 0.72, 0.61, 0x547539, k])
      }
    }
  }
  // Pavilion and seating around the park crossing
  for (const [x, z] of [
    [-40, -144],
    [200, 48],
  ]) {
    solid(x, z, 55, 69, 0.2, 0.38, 'lawn')
    for (const s of [-1, 1])
      for (const k of [-1, 1]) {
        block(x + 8 * s, 0.72, z + 7 * k, 4, 0.71, 1.32, 0xc3b297)
        for (let j = -1; j <= 1; j++)
          greens.push([x + 8 * s + j, 1.37, z + 7 * k, 0.72, 0.89, 0.7, 0x667e35, j])
      }
    for (let k = 0; k < 7; k++) {
      const y = 8 + 3 * Math.sin(k * 0.5236)
      block(x + 12 + k * 1.53, y * 0.5, z - 17, 0.41, y, 0.36, brass)
      block(x + 12 + k * 1.53, y * 0.5, z - 9, 0.41, y, 0.36, brass)
      block(x + 12 + k * 1.53, y, z - 13, 0.49, 0.38, 8.42, brass)
    }
  }
  return room
}
