import * as T from 'three'
import keys from '../art/locomotion.json' with { type: 'json' }
const { clamp, lerp } = T.MathUtils
// Unit vectors sampled in armature space, retargeted to the suit's limb lengths.
export function sample(name, t, offset) {
  const k = keys[name],
    f = (t % 1) * k.length,
    i = Math.floor(f)
  return new T.Vector3()
    .fromArray(k[i], offset)
    .lerp(new T.Vector3().fromArray(k[(i + 1) % k.length], offset), f - i)
    .normalize()
}
export function stridePose(s, sh, hip, time, phase, speed, moving, jump, roll) {
  const index = s < 0 ? 0 : 12
  const gait = clamp((speed - 3.8) / 4.4, 0, 1)
  function bone(offset, length) {
    const start = index + offset
    const walk = sample('Walk', phase, start)
    const run = sample('Run', phase, start)
    const axis = sample('Idle', time / 4.166, start).lerp(walk.lerp(run, gait), moving)
    if (jump > 0)
      axis.lerp(sample('Jump', 0.19 + (1 - jump) * 0.46, start), Math.sin(Math.PI * 0.91 * jump))
    if (roll > 0) axis.lerp(sample('Roll', 1 - roll, start), Math.sin(Math.PI * roll))
    return axis.normalize().multiplyScalar(length)
  }
  const elbow = bone(0, 0.286).add(sh),
    hand = bone(3, 0.265).add(elbow)
  const knee = bone(6, 0.427).add(hip),
    ankle = bone(9, 0.438).add(knee)
  ankle.y = Math.max(-0.925, ankle.y)
  return [
    elbow,
    hand,
    knee,
    ankle,
    [-clamp((ankle.y + 0.87) * 1.64, 0, 1.02), -s * 0.12, 0],
    null,
    lerp(0.33, 1.52, moving),
  ]
}
