// Each nearby opaque face forms a cone whose tip is the camera. Test the
// support point of the candidate box against all four planes. Anything
// crossing an edge stays visible, even behind very narrow gaps.
export function occluders(buildings) {
  const pool = []
  let count = 0,
    eye
  function face(lateral, sign, d, u0, u1, v0, v1) {
    if (d < 0.4 || d > 69) return
    const plane = (pool[count] ??= {})
    count++
    plane.lateral = lateral
    plane.sign = sign
    plane.d = d
    plane.l = u0 / d
    plane.r = u1 / d
    plane.b = v0 / d
    plane.t = v1 / d
  }
  return {
    update(p) {
      count = 0
      eye = p
      for (const b of buildings) {
        if (Math.abs(b.x - p.x) > 81 || Math.abs(b.z - p.z) > 85) continue
        const sx = b.x > p.x ? 1 : -1,
          sz = b.z > p.z ? 1 : -1
        face(true, sx, (b.x - p.x) * sx - b.w * 0.5, b.z0 - p.z, b.z1 - p.z, b.base - p.y, b.y - p.y)
        face(false, sz, (b.z - p.z) * sz - b.d * 0.5, b.x0 - p.x, b.x1 - p.x, b.base - p.y, b.y - p.y)
      }
    },
    hidden(a) {
      if (a[7]) return false
      const x = a[0] - eye.x,
        y = a[1] - eye.y,
        z = a[2] - eye.z
      const w = a[3] * 0.5,
        h = a[4] * 0.5,
        d = a[5] * 0.5
      for (let i = 0; i < count; i++) {
        const f = pool[i],
          depth = (f.lateral ? x : z) * f.sign,
          r = f.lateral ? w : d
        if (depth - r <= f.d + 0.03) continue
        const u = f.lateral ? z : x,
          e = f.lateral ? d : w
        if (u - e <= f.l * depth + Math.abs(f.l) * r || u + e >= f.r * depth - Math.abs(f.r) * r)
          continue
        if (y - h > f.b * depth + Math.abs(f.b) * r && y + h < f.t * depth - Math.abs(f.t) * r)
          return true
      }
      return false
    },
  }
}
