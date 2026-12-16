// Near-field trim. Each row is a sequence of inner/outer edge pairs.
// Paint, wheels and tinted glass remain shared with the medium LOD.
import * as T from 'three'
export function coachwork(scene) {
  const pos = [],
    rgb = []
  const color = new T.Color()
  function strip(shade, ...rows) {
    color.set(shade)
    for (let i = 1; i < rows.length; i++) {
      const [a, b] = rows[i - 1],
        [c, d] = rows[i]
      for (const point of [a, b, d, a, d, c]) {
        pos.push(...point)
        rgb.push(color.r, color.g, color.b)
      }
    }
  }
  const chrome = 0x9da5b0,
    shadow = 0x101522
  for (const s of [-1, 1]) {
    // Lip, housing and two bands of running lights follow the sweep into the fender.
    const face = (t, u, depth = 0) => {
      const bend = Math.max(0, t - 0.733)
      return [
        s * (0.362 + 0.578 * t - 0.009 * u),
        0.555 + 0.088 * t + (0.168 - 0.036 * t) * u,
        2.222 - 0.875 * bend - 0.008 * u + depth,
      ]
    }
    function lamp(color, lo, hi, d) {
      strip(color, ...[0, 0.4, 0.73, 1].map((t) => [face(t, lo, d), face(t, hi, d)]))
    }
    lamp(shadow, 0, 1, 0)
    lamp(0xc2d5e1, 0.35, 0.73, 0.003)
    lamp(0xfff5d8, 0.75, 0.96, 0.004)
    lamp(0xf4aa42, 0.09, 0.18, 0.004)
    for (const z of [1, -1]) {
      const lip = (x, d, y) => [
        [s * x, y, z * d],
        [s * x, y + 0.026, z * (d + 0.003)],
      ]
      strip(
        chrome,
        lip(0, 2.24, 0.366),
        lip(0.62, 2.219, 0.378),
        lip(0.845, 2.13, 0.392),
        lip(0.94, 1.87, 0.405),
      )
      strip(
        shadow,
        [
          [0, 0.241, 2.22 * z],
          [0, 0.365, 2.24 * z],
        ],
        [
          [s * 0.6, 0.245, 2.21 * z],
          [s * 0.62, 0.378, 2.219 * z],
        ],
        [
          [s * 0.82, 0.27, 2.13 * z],
          [s * 0.845, 0.392, 2.13 * z],
        ],
        [
          [s * 0.94, 0.29, 1.87 * z],
          [s * 0.94, 0.405, 1.87 * z],
        ],
      )
      // A rolled return around the tyre cutout.
      strip(
        0x242737,
        ...Array.from({ length: 11 }, (_, i) => {
          const a = (i * Math.PI) / 10
          return [0.348, 0.38].map((r) => [
            s * 0.991,
            0.34 + r * Math.sin(a),
            1.34 * z + r * Math.cos(a),
          ])
        }),
      )
      // Door pulls and a longitudinal rocker trim.
      const p = z === 1 ? -0.18 : -1.03
      strip(
        chrome,
        [
          [s * 0.984, 0.817, p],
          [s * 0.984, 0.841, p],
        ],
        [
          [s * 0.98, 0.817, p + 0.188],
          [s * 0.98, 0.841, p + 0.188],
        ],
      )
    }
    strip(
      chrome,
      [
        [s * 0.986, 0.315, -1],
        [s * 0.986, 0.35, -1],
      ],
      [
        [s * 0.973, 0.321, 1],
        [s * 0.973, 0.35, 1],
      ],
    )
    strip(
      0x616972,
      [
        [s * 0.98, 0.98, -1.51],
        [s * 0.98, 1, -1.51],
      ],
      [
        [s * 0.969, 0.923, 1.16],
        [s * 0.969, 0.944, 1.16],
      ],
    )
    strip(
      shadow,
      [
        [s * 0.895, 0.924, -0.31],
        [s * 0.897, 0.924, -0.225],
      ],
      [
        [s * 0.856, 1.45, -0.42],
        [s * 0.856, 1.45, -0.335],
      ],
    )
    strip(
      chrome,
      [
        [s * 0.865, 1.427, 0.33],
        [s * 0.85, 1.468, 0.31],
      ],
      [
        [s * 0.842, 0.93, 1.245],
        [s * 0.816, 0.966, 1.254],
      ],
    )
    strip(
      0x8e1421,
      [
        [s * 0.31, 0.658, -2.22],
        [s * 0.31, 0.793, -2.22],
      ],
      [
        [s * 0.77, 0.658, -2.219],
        [s * 0.77, 0.793, -2.219],
      ],
      [
        [s * 0.937, 0.7, -2.03],
        [s * 0.937, 0.838, -2.03],
      ],
    )
    strip(
      0xff5043,
      [
        [s * 0.31, 0.738, -2.23],
        [s * 0.31, 0.781, -2.23],
      ],
      [
        [s * 0.77, 0.738, -2.23],
        [s * 0.77, 0.781, -2.23],
      ],
      [
        [s * 0.94, 0.77, -2.03],
        [s * 0.94, 0.816, -2.03],
      ],
    )
  }
  const bar = (y, w, h, d) =>
    [
      [-w, y, d],
      [w, y, d],
    ].map(([x, y, z]) => [
      [x, y, z],
      [x, y + h, z],
    ])
  strip(
    shadow,
    [
      [-0.312, 0.357, 2.244],
      [-0.391, 0.736, 2.238],
    ],
    [
      [0.312, 0.357, 2.244],
      [0.391, 0.736, 2.238],
    ],
  )
  for (let i = 0; i < 6; i++)
    strip(i === 5 ? chrome : 0x59606d, ...bar(0.423 + i * 0.06, 0.32 + i * 0.012, 0.012, 2.247))
  for (let z of [-1, 1]) {
    strip(0xf6eabc, ...bar(0.465, 0.193, 0.098, z * 2.252))
    for (let i = -3; i <= 3; i++)
      strip(
        shadow,
        ...bar(0.479, 0.012, 0.061, z * 2.254).map((row) =>
          row.map(([x, y, t]) => [x + i * 0.045, y, t]),
        ),
      )
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
  const mesh = new T.InstancedMesh(
    geo,
    new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }),
    80,
  )
  mesh.frustumCulled = false
  mesh.count = 0
  scene.add(mesh)
  return mesh
}

// A single draw per fleet, with an outward-facing alloy wheel. The steel
// spokes alternate with open dark sectors, so real rotation is visible.
export function wheelGeometry() {
  const pos = [],
    rgb = [],
    color = new T.Color()
  function tri(shade, a, b, c) {
    color.set(shade)
    for (const p of [a, b, c]) {
      pos.push(...p)
      rgb.push(color.r, color.g, color.b)
    }
  }
  const slices = 14
  for (let i = 0; i < slices; i++) {
    const ray = (k, x, r) => [
      x,
      r * Math.sin((2 * Math.PI * k) / slices),
      r * Math.cos((2 * Math.PI * k) / slices),
    ]
    function ring(x, r, u, t, shade) {
      const a = ray(i, x, r),
        b = ray(i + 1, x, r),
        c = ray(i, u, t),
        d = ray(i + 1, u, t)
      tri(shade, a, b, c)
      tri(shade, c, b, d)
    }
    ring(-0.108, 0.342, 0.076, 0.342, 0x1a1b26)
    ring(0.076, 0.342, 0.108, 0.312, 0x292b31)
    ring(0.108, 0.312, 0.109, 0.239, 0x1a1d24)
    ring(0.109, 0.239, 0.111, 0.202, 0xc7cbd2)
    ring(0.111, 0.202, 0.119, 0.062, i % 2 ? 0x343844 : 0xa9b5ba)
    tri(0xd7e2eb, ray(i, 0.119, 0.062), ray(i + 1, 0.119, 0.062), [0.123, 0, 0])
    tri(0x16171e, ray(i, -0.108, 0.342), ray(i + 1, -0.108, 0.342), [-0.108, 0, 0])
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
  g.computeVertexNormals()
  return g
}
