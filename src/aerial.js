import { MathUtils } from 'three'
const { clamp, lerp } = MathUtils
// Hip flexion L/R relative to casting hand, knee L/R, free arm X,Y,Z,
// thoracic twist, pitch and lateral bank. Times follow the arc, not a timer.
const arc = [
  [1.48, 0.05, -0.23, -0.64, 0.28, 0.25, 0.37, 0.55, -0.24, 0.29],
  [1.26, -0.24, -0.48, -0.72, 0.35, -0.08, 0.34, 0.52, -0.16, 0.23],
  [0.15, 0.78, -0.64, -0.41, 0.45, -0.16, 0.25, 0.36, -0.08, 0.11],
  [-0.39, 1.08, -0.86, -0.72, 0.34, -0.34, 0.23, 0.19, 0.06, 0.03],
  [-0.47, 0.65, -0.7, -0.94, 0.29, -0.41, 0.17, 0.07, 0.12, -0.08],
  [-0.2, 0.33, -0.57, -0.78, 0.46, -0.29, -0.07, -0.12, 0.18, -0.16],
  [0.41, 1.33, -0.38, -0.49, 0.49, 0.08, -0.17, -0.32, 0.26, -0.23],
  [1.54, 1.12, 0.11, -0.36, 0.35, 0.36, -0.07, -0.47, 0.44, -0.38],
  [1.97, 0.28, 0.42, -0.19, 0.24, 0.48, 0.09, -0.28, 0.61, -0.31],
]
const casts = [
  [
    [0.2, 0.23, -0.31, 0.53],
    [0.46, 0.23, -0.18, 0.42],
    [0.23, 0.48, -0.19, 0.26],
    [0, 0.55, 0, 0],
  ],
  [
    [-0.32, 0.09, -0.36, -0.52],
    [-0.04, 0.36, -0.38, -0.38],
    [0.12, 0.51, -0.16, 0.13],
    [0, 0.55, 0, 0],
  ],
  [
    [0.16, -0.39, 0.23, 0.38],
    [0.43, 0.04, 0.27, 0.67],
    [0.39, 0.28, -0.22, 0.54],
    [0, 0.55, 0, 0],
  ],
]
const exits = [
  [
    [-0.1, 0.85, -0.72, -0.39, 0.29, 0.5, 0.08, 0.15, 0.07, 0],
    [0.1, 1.5, -0.69, -0.15, 0.48, 0.18, 0.08, -0.44, -0.26, 0.26],
    [1.67, 1.84, -0.24, -0.16, 0.27, -0.29, -0.36, -0.7, -0.63, 0.42],
    [1.16, 0.04, -0.4, -0.77, 0.53, 0.04, 0.12, -0.4, -0.32, 0.19],
    [0.12, 1.32, -0.36, -0.52, 0.48, 0.06, 0.23, 0.13, 0, 0],
  ],
  [
    [0.41, 0.52, -0.36, -0.61, 0.22, 0.42, 0.28, 0.12, 0.16, 0],
    [1.41, 0.2, -0.28, -0.6, 0.41, 0.27, -0.25, 0.56, 0.26, -0.35],
    [1.45, -0.21, -0.73, -0.48, 0.3, -0.06, -0.42, 0.81, 0.13, -0.61],
    [0.88, 0.61, -0.56, -0.94, 0.4, -0.17, -0.21, 0.47, -0.19, -0.39],
    [0.2, 1.2, -0.65, -0.46, 0.5, 0.06, 0.12, 0.18, 0, 0],
  ],
]
function curve(track, t) {
  const s = clamp(t, 0, 1) * (track.length - 1),
    i = Math.floor(s),
    u = s - i
  const a = track[Math.max(0, i - 1)],
    b = track[i],
    c = track[i + 1] || b,
    d = track[i + 2] || c
  return b.map(
    (x, j) =>
      x +
      0.5 *
        u *
        (c[j] - a[j] + u * (2 * a[j] - 5 * x + 4 * c[j] - d[j] + u * (3 * (x - c[j]) + d[j] - a[j]))),
  )
}
export function flight() {
  let throwTrack,
    exit,
    old,
    velocity = 0
  return (s, dt, reach, forward, reset) => {
    if (reset) {
      velocity = 0
      old = null
      exit = null
    }
    const speed = s.v.length(),
      fall = s.v.y < -9
    if (s.anchor && old !== s.anchor) throwTrack = casts[fall ? 2 : reach.dot(forward) > 0.39 ? 1 : 0]
    if (!s.anchor && old) exit = exits[s.perfect > 0 || s.v.y > 6 ? 0 : 1]
    old = s.anchor
    const accel = (speed - velocity) / Math.max(dt, 0.01)
    velocity = speed
    const arcPhase =
      0.5 + 0.43 * clamp(s.v.y / Math.max(13, speed * 0.76), -1, 1) - 0.14 * reach.dot(forward)
    const bow = curve(arc, arcPhase)
    const cast = curve(throwTrack || casts[0], s.age / 0.165)
    const flare = curve(exit || exits[0], 1 - s.release / 0.46)
    const flex = Math.sin(Math.PI * clamp(s.catchPulse / 0.38, 0, 1))
    const low = 1 - clamp((s.nearGround + Math.min(0, s.v.y * 0.12) - 1.4) / 6, 0, 1)
    bow[0] += low * 0.86 + flex * 0.36
    bow[1] += low * 0.48
    bow[2] -= clamp(accel * 0.009, -0.15, 0.25)
    bow[3] -= flex * 0.56
    bow[7] += cast[3] * (1 - clamp(s.age / 0.17, 0, 1))
    const invert =
      clamp((s.v.y - 10) / 14, 0, 1) *
      clamp((speed - 22) / 9, 0, 1) *
      clamp(s.tension / 18, 0, 1) *
      (s.both ? 1 : 0.18)
    bow[8] += invert * 1.36
    bow[0] = lerp(bow[0], 1.9, invert)
    return { bow, cast, flare, low, flex }
  }
}
