// Additional architectural profiles, mounted on the collision volumes of the skyline.
export function dressCity(buildings, add, detail, lit, greens, solid) {
  const bronze = 0xac7d46,
    limestone = 0xb5b1a4,
    graphite = 0x222d3c
  const glow = (...args) => lit.push(args)
  const planter = (x, y, z, w) => {
    add(x, y + 0.31, z, w, 0.62, 1.15, 0x847369)
    for (let j = 0; j < 5; j++)
      greens.push([
        x + (w * (j - 2)) / 5,
        y + 0.86,
        z,
        w * 0.186,
        0.68 + 0.31 * Math.sin(x + j) ** 2,
        0.72,
        0x557535,
        j,
      ])
  }
  for (const [id, b] of buildings.entries()) {
    const { x, y, z, w, d, x0, x1, z0, z1, base } = b
    if (base > 7) continue
    const side = x > 0 ? -1 : 1,
      X = x + (side * w) / 2
    if ((id % 7 === 2 && w > 19) || (x < 0 && x > -35 && z > 12 && z < 40)) {
      // Planted terraces, darkened soffits, handrails and end panels
      for (let f = y - 4; f > 10; f -= 7.25) {
        const end = z1 + 0.96
        for (let k of [-1, 1]) {
          const mid = x + k * w * 0.255
          add(mid, f, end, w * 0.38, 0.32, 2.08, limestone)
          add(mid, f - 0.22, end, w * 0.37, 0.19, 1.97, graphite)
          detail(mid, f + 1.14, end + 0.92, w * 0.38, 0.065, 0.083, graphite)
          for (let j = -3; j <= 3; j++)
            detail(mid + j * w * 0.06, f + 0.61, end + 0.92, 0.061, 1.1, 0.07, graphite)
          detail(mid + k * w * 0.18, f + 0.62, end, 0.19, 1.08, 1.95, limestone)
        }
      }
      for (let j of [-1, 1]) planter(x + w * 0.24 * j, y, z1 - 1.17, w * 0.4)
    }
    if (id % 5 === 1 && y > 42) {
      for (const s of [-1, 1]) {
        add(x + s * (w / 2 - 1.13), y - 3, z, 2.4, 8.1, d + 0.64, graphite)
        glow(x + s * (w / 2 - 1.13), y + 0.33, z1 + 0.34, 2.45, 0.11, 0.16, 0xffdb91)
      }
      add(x, y + 0.83, z, w * 0.64, 1.66, d * 0.45, 0x526170)
      add(x, y + 1.75, z, w * 0.64 + 0.6, 0.22, d * 0.45 + 0.6, graphite)
      for (let j = 0; j < 4; j++) detail(x + w * 0.21, y + 3 + j * 1.25, z, 0.11, 2.9, 0.11, 0x443941)
    }
    if ((y > 77 && Math.abs(x) < 145) || id % 14 === 0) {
      const h = y - base - 5
      const n = Math.max(5, Math.floor(w / 3) + 1)
      for (let j = 0; j < n; j++) {
        const a = x + (j / (n - 1) - 0.5) * (w - 1)
        for (const face of [-1, 1]) {
          const c = z + face * d * 0.5
          add(a, y - h / 2, c, 0.31, h + 0.46, 0.55, graphite)
          detail(a, y - h / 2, c + face * 0.295, 0.113, h + 0.5, 0.065, bronze)
        }
      }
      add(x, y - 2.3, z, w + 0.92, 0.28, d + 0.92, graphite)
      add(x, y - 2.03, z, w + 0.87, 0.17, d + 0.87, bronze)
      for (let j = -2; j <= 2; j++) {
        const a = z + (j * (d - 2)) / 4
        add(X, y - h / 2, a, 0.83, h, 0.57, graphite)
        add(X + side * 0.48, y - h / 2, a, 0.16, h, 0.16, bronze)
      }
      for (let j = 7; j < y - 8; j += 22) {
        add(x, j, z, w + 0.57, 0.22, d + 0.56, graphite)
        detail(x, j - 0.43, z, w + 0.79, 0.14, d + 0.79, limestone)
      }
    }
    if (Math.abs(x + 26) < 1 && Math.abs(z + 29) < 1) {
      // Crown of the landmark above the first park
      for (let j = 0; j < 5; j++) {
        const width = w - 2 - j * 4,
          depth = d - 3 - j * 5,
          H = y + 3.1 + j * 5.8
        solid(x, z, width, depth, H - 3.1, H + 3.1)
        add(x, H, z, width, 6.2, depth, 0x404958)
        add(x, H + 2.63, z, width + 0.65, 0.48, depth + 0.57, bronze)
        for (let s of [-1, 1]) {
          for (let k = -2; k <= 2; k++) {
            add(x + (k * (width - 0.66)) / 4, H, z + s * depth * 0.5, 0.32, 7, 0.63, bronze)
            glow(
              x + (k * (width - 0.66)) / 4,
              H,
              z + s * (depth * 0.5 + 0.35),
              0.108,
              5.02,
              0.12,
              0xffda84,
            )
            add(x + (s * width) / 2, H, z + (k * (depth - 0.66)) / 4, 0.63, 6.71, 0.38, bronze)
          }
        }
      }
      solid(x, z, 0.68, 0.68, y + 27.5, y + 50.5)
      add(x, y + 39, z, 0.68, 23, 0.68, bronze)
      glow(x, y + 50.5, z, 0.76, 0.7, 0.76, 0xff5138)
    }
  }
  // Mirador deck, stainless rim, expansion joints
  for (let s of [-1, 1]) {
    planter(s * 7.3, 77, 58.32, 5.2)
    for (let i = 0; i < 6; i++) add(s * (0.45 + i * 0.68), 77.013, 63, 0.027, 0.026, 11.91, 0x282532)
  }
  add(0, 77.044, 57.18, 31, 0.078, 0.36, 0x9c805b)
  add(0, 77.048, 57.47, 31, 0.061, 0.073, 0x2f3440)
}
