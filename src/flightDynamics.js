// Resolve the aerodynamic force into a lift perpendicular to the flight path
// and drag opposing it. Gravity is the only source of work during an unpowered glide.
export function wings(v, pitch, bank, out) {
  const speed = Math.hypot(v.x, v.z),
    airspeed = v.length()
  out.set(0, -25, 0)
  if (speed < 0.01) return out
  const incidence = Math.max(-0.19, Math.min(0.95, -Math.atan2(v.y, speed) - pitch * 0.54))
  const attached = Math.min(1, speed / 13)
  const lift =
    Math.max(0, Math.min(73, (0.023 + 0.123 * incidence) * airspeed ** 2)) *
    attached ** 2 *
    (1 - 0.31 * bank * bank)
  const drag = airspeed * (0.0042 + 0.006 * incidence ** 2 + 0.0013 * bank ** 2)
  out.y += (lift * speed) / airspeed
  const along = (-lift * v.y) / (speed * airspeed)
  out.x = v.x * along
  out.z = v.z * along
  return out.addScaledVector(v, -drag)
}
export function figure(x, z) {
  if (Math.abs(x) > 0.32) return Math.sign(x) * (z > 0.32 ? 3 : z < -0.32 ? 4 : 1)
  return z < -0.32 ? 2 : 0
}
export const moves = ['Mortal adelante', 'Giro lateral', 'Mortal atrás', 'Tirabuzón', 'Hélice']
