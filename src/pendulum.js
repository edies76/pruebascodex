import { Vector3 } from 'three'
// A unilateral distance constraint. Slack webbing cannot push the player.
// On the first catch, absorb only outward radial speed. On subsequent
// constrained steps restore the integration loss using actual external work.
export function pendulum() {
  const radius = new Vector3(),
    prev = new Vector3()
  return function integrate(p, v, force, dt, anchor, length, winch = 0) {
    const startSpeed = v.lengthSq(),
      wasTaut =
        anchor &&
        Math.abs(p.distanceTo(anchor) - length - winch * dt) < 1e-5 &&
        Math.abs(radius.subVectors(p, anchor).dot(v)) < 0.00001
    prev.copy(p)
    p.addScaledVector(v, dt).addScaledVector(force, 0.5 * dt * dt)
    v.addScaledVector(force, dt)
    if (!anchor) return 0
    radius.subVectors(p, anchor)
    const r = radius.length()
    if (r < length || r < 0.00001) return 0
    radius.divideScalar(r)
    p.addScaledVector(radius, length - r)
    const outgoing = v.dot(radius)
    if (outgoing < -winch) return 0
    v.addScaledVector(radius, -outgoing)
    if (wasTaut && !winch && v.lengthSq() > 1e-8) {
      const energy = startSpeed + 2 * force.dot(prev.subVectors(p, prev))
      // An outward component at the instant of attachment is not tangential energy.
      v.setLength(Math.sqrt(Math.max(0, energy)))
    }
    if (winch) v.addScaledVector(radius, -winch)
    return Math.min(170, (outgoing + winch) / dt)
  }
}
