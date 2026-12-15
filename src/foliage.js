import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
export function canopy() {
  // Crossed cutout branches use a shared atlas and write depth like solid leaves.
  let seed = 901
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  let map = null
  if (typeof document !== 'undefined') {
    const c = document.createElement('canvas')
    c.width = c.height = 512
    const ctx = c.getContext('2d')
    for (let i = 0; i < 88; i++) {
      const a = random() * Math.PI * 2,
        r = Math.sqrt(random()) * 194
      const px = 256 + r * Math.cos(a),
        py = 256 + r * Math.sin(a)
      ctx.beginPath()
      ctx.moveTo(256, 290)
      ctx.lineTo(px, py)
      ctx.strokeStyle = '#626357'
      ctx.lineWidth = 1.8
      ctx.stroke()
      for (let k = 0; k < 39; k++) {
        const u = random() * 2 * Math.PI,
          b = Math.sqrt(random()) * 45
        const x = px + Math.cos(u) * b,
          y = py + Math.sin(u) * b
        const gray = 76 + Math.floor(random() * 86 + (1 - y / 512) * 93)
        ctx.fillStyle = 'rgb(' + gray + ',' + gray + ',' + Math.round(gray * 0.87) + ')'
        ctx.beginPath()
        ctx.ellipse(x, y, 3 + random() * 7, 1.6 + random() * 3, u, 0, 2 * Math.PI)
        ctx.fill()
      }
    }
    map = new T.CanvasTexture(c)
    map.anisotropy = 2
  }
  const parts = []
  for (let i = 0; i < 4; i++) {
    const g = new T.PlaneGeometry(2.35, 2.18, 2, 2)
    g.rotateX(0.42 * (i % 2 ? 1 : -1))
    g.rotateY(i * 2.4)
    g.translate(0.12 * Math.sin(i), 0.08 * Math.cos(i), 0)
    const a = g.attributes.position,
      n = g.attributes.normal
    for (let j = 0; j < a.count; j++) {
      const v = new T.Vector3(a.getX(j), a.getY(j) + 0.62, a.getZ(j)).normalize()
      n.setXYZ(j, v.x, v.y, v.z)
    }
    parts.push(g)
  }
  const material = new T.MeshLambertMaterial({
    map,
    alphaTest: 0.36,
    side: T.DoubleSide,
    emissive: 0x141d06,
  })
  return { geometry: mergeGeometries(parts), material }
}

// The branch basis inherits a trunk's narrow XZ scale and full height.
export function branches() {
  const parts = []
  for (let i = 0; i < 5; i++) {
    const a = i * 2.4
    const g = new T.CylinderGeometry(0.12, 0.42, 1, 4, 1, true)
    const p = g.attributes.position
    for (let j = 0; j < p.count; j++) {
      const v = p.getY(j) + 0.5,
        r = (3.6 + i * 0.52) * v
      p.setXYZ(j, p.getX(j) + Math.cos(a) * r, 0.03 + 0.061 * i + v * 0.43, p.getZ(j) + Math.sin(a) * r)
    }
    g.computeVertexNormals()
    parts.push(g)
  }
  return mergeGeometries(parts)
}
