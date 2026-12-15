import lod from '../art/lod.json' with { type: 'json' }
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import profile from '../art/profile.json' with { type: 'json' }
import { suit } from './athlete.js'
import { stridePose } from './locomotion.js'
const V = (...a) => new T.Vector3(...a)
const { clamp, smoothstep, damp } = T.MathUtils
const cloth = new T.MeshLambertMaterial({ vertexColors: true })
function tint(g, c) {
  const data = new T.BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3)
  for (let i = 0; i < data.count; i++) data.setXYZ(i, c.r, c.g, c.b)
  g.setAttribute('color', data)
  g.deleteAttribute('uv')
  return g
}
function portrait(kind, skin, hair) {
  const face = new T.BufferGeometry()
  face.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      profile.p.map((x) => x * 0.0001),
      3,
    ),
  )
  face.setIndex(profile.t)
  face.computeVertexNormals()
  face.setIndex(lod.face)
  const parts = [tint(face, skin)]
  const p = face.attributes.position,
    colors = face.attributes.color
  for (let i = 0; i < p.count; i++) {
    const x = Math.abs(p.getX(i)),
      y = p.getY(i),
      z = p.getZ(i)
    const lips = y > 0.594 && y < 0.612 && z < -0.162 && x < 0.026
    const beard = kind === 1 && y < 0.629 && z < -0.118
    const brows = y > 0.7 && y < 0.711 && x > 0.012 && x < 0.054 && z < -0.139
    const shade = brows ? 0.13 : beard ? 0.28 : lips ? 0.58 : 0.76 + 0.24 * smoothstep(y, 0.56, 0.76)
    colors.setXYZ(i, skin.r * (lips ? 1 : shade), skin.g * shade, skin.b * shade)
  }
  function ellipsoid(x, y, z, w, h, d, c, tilt = 0) {
    const g = new T.SphereGeometry(1, 8, 6).scale(w, h, d).rotateZ(tilt).translate(x, y, z)
    parts.push(tint(g, new T.Color(c)))
  }
  for (const s of [-1, 1]) {
    ellipsoid(0.032 * s, 0.683, -0.148, 0.014, 0.0075, 0.011, 0x97877c)
    ellipsoid(0.032 * s, 0.683, -0.158, 0.006, 0.006, 0.004, 0x251915)
    ellipsoid(0.068 * s, 0.731, -0.053, 0.019, 0.057, 0.083, hair)
  }
  ellipsoid(0, 0.736, -0.061, 0.085, 0.072, 0.12, hair)
  ellipsoid(0, 0.685, 0.011, 0.071, 0.071, 0.046, hair)
  ellipsoid(-0.022, 0.76, -0.133, 0.061, 0.038, 0.048, hair, 0.29)
  if (kind === 0 || kind === 3) {
    ellipsoid(0, 0.718, 0.059, 0.053, 0.055, 0.063, hair)
    ellipsoid(0, 0.642, 0.091, 0.049, 0.09, 0.036, hair, 0.23)
  }
  if (kind === 4) {
    ellipsoid(0, 0.76, -0.056, 0.099, 0.068, 0.133, 0x354658)
    ellipsoid(0, 0.736, -0.164, 0.091, 0.01, 0.091, 0x273544)
  }
  const g = mergeGeometries(parts)
  parts.forEach((g) => g.dispose())
  return new T.Mesh(g, cloth)
}
// A close-up actor uses the same joint convention as the player. Dress the
// rest mesh before binding so sleeves and trousers follow the sampled gait.
export function commuter(kind) {
  const root = new T.Group(),
    body = new T.Group(),
    hips = new T.Group()
  const skin = new T.Color([0xc28360, 0x834a34, 0xd9a07c, 0xa45b40, 0xb87a5d][kind])
  const hair = [0x361e19, 0x1d1718, 0x53443e, 0x702e1e, 0x2b2120][kind]
  const coat = new T.Color([0xa93629, 0x22655b, 0x21314a, 0xce882f, 0x445572][kind])
  const pants = new T.Color([0x272833, 0x31313c, 0x1b2333, 0x26384c, 0x333132][kind])
  const shoe = new T.Color(kind % 2 ? 0xd1ccbb : 0x161417)
  const jacket = kind === 2 || kind === 4
  const head = portrait(kind, skin, hair)
  const collar = new T.Mesh(
    new T.CylinderGeometry(0.077, 0.103, 0.047, 18),
    new T.MeshLambertMaterial({ color: coat }),
  )
  collar.position.set(0, 0.507, -0.03)
  body.add(collar)
  body.add(head)
  const phone = new T.Mesh(
    new T.BoxGeometry(0.078, 0.138, 0.019),
    new T.MeshStandardMaterial({ color: 0x182232, roughness: 0.26 }),
  )
  root.add(body, hips, phone)
  root.rotation.y = Math.PI
  root.position.y = 1.012
  const animate = suit(root, cloth, (g) => {
    tint(g, skin)
    const { position: p, color: c, skinIndex: b } = g.attributes
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i),
        k = b.getX(i)
      const sign = Math.sign(x),
        abs = Math.abs(x)
      const arm = (k >= 2 && k <= 5) || (k >= 9 && k <= 12)
      const hand = arm && [4, 5, 11, 12].includes(k)
      const exposed = arm ? hand || (!jacket && y < 0.302) : y > 0.514 && abs < 0.091
      const lower = !arm && y < -0.017,
        boots = lower && y < -0.842
      const fabric = exposed ? skin : boots ? shoe : lower ? pants : coat
      let light = 1
      if (!exposed && !boots) {
        const fold = 0.003 * Math.cos(y * 54 + abs * 18 + z * 8)
        if (!arm && !lower) {
          const waist = 1 - smoothstep(y, 0.02, 0.334)
          p.setXYZ(i, x * (1.04 + 0.16 * waist), y, z * (1.05 + 0.26 * waist) + fold)
          if (jacket && z < 0) light = abs < 0.011 ? 0.29 : abs < 0.036 ? 1.46 : 1
        } else {
          const center = arm ? sign * (0.56 - 0.74 * y) : sign * (0.113 - y * 0.098)
          const extra = arm ? 0.07 : 0.186
          p.setXYZ(i, x + (x - center) * extra, y, z * (1 + extra) + fold * 0.5)
        }
        light *= 0.88 + 8 * fold
      }
      if (hand) {
        const wrist = sign * 0.508
        p.setXYZ(i, wrist + (x - wrist) * 0.84, 0.11 + (y - 0.11) * 0.84, -0.223 + (z + 0.223) * 0.84)
      }
      if (!arm && y > -0.036 && y < -0.003) light *= 0.45
      if (boots && y < -0.985) light *= 1.7
      c.setXYZ(i, fabric.r * light, fabric.g * light, fabric.b * light)
    }
  })
  const limbs = [-1, 1].map((s) => ({
    s,
    grip: 0.35,
    fore: new T.Object3D(),
    palm: new T.Object3D(),
    shin: new T.Object3D(),
    boot: new T.Object3D(),
  }))
  let amount = 0,
    hello = 0,
    phase = 0
  return {
    root,
    update(t, dt, a, action, watch, p) {
      phone.visible = a.phone && !watch
      const run = action === 'Run'
      amount = damp(amount, action === 'Walk' || run ? 1 : 0, 14, dt)
      hello = damp(hello, action === 'Victory' ? 1 : 0, 9, dt)
      phase = (phase + amount * dt * (run ? 1.53 : 0.965)) % 1
      body.rotation.set(
        -0.027 - amount * (run ? 0.23 : 0.065),
        Math.sin(phase * 6.28) * amount * 0.13,
        0,
      )
      hips.rotation.y = -body.rotation.y * 0.5
      head.rotation.set(watch ? 0.015 * clamp(p.y, -1, 5) : 0, Math.cos(t * 1.15 + a.x) * 0.085, 0)
      if (phone.visible) head.rotation.x = -0.36
      root.position.y = 1.006 + amount * 0.029 * Math.cos(phase * Math.PI * 4)
      for (const l of limbs) {
        const s = l.s,
          sh = V(s * 0.196, 0.438, -0.023).applyQuaternion(body.quaternion),
          hip = V(s * 0.114, -0.042, 0.004)
        const [e, w, k, ankle, foot] = stridePose(
          s,
          sh,
          hip,
          t + a.offset,
          phase,
          run ? 9 : 3,
          amount,
          0,
          0,
        )
        if (phone.visible && s === 1) {
          e.copy(sh).add(V(0.061, -0.276, -0.061))
          w.copy(e).add(V(-0.142, 0.168, -0.178))
          phone.position.copy(w).add(V(-0.038, 0.072, -0.019))
          phone.rotation.set(-0.42, 0.21, 0.09)
        } else if (a.fixed && a.idle && !watch && s === -1) {
          const beat = 0.5 + 0.5 * Math.sin(3 * t + a.kind)
          e.copy(sh).add(V(-0.087, -0.243, -0.108))
          w.copy(e).add(V(0.17, 0.16 * beat, -0.143))
        }
        if (s === 1 && hello > 0) {
          e.lerp(sh.clone().add(V(0.213, 0.075, -0.148)), hello)
          w.lerp(e.clone().add(V(0.11 * Math.sin(17 * t), 0.257, -0.038)), hello)
        }
        l.fore.position.copy(e)
        l.palm.position.copy(w)
        l.shin.position.copy(k)
        l.boot.position.copy(ankle)
        l.boot.rotation.set(...foot)
      }
      animate(body, hips, limbs)
    },
  }
}
