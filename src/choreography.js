import * as T from 'three'
import { V } from './hero.js'
import { stridePose } from './locomotion.js'
import { webs } from './strands.js'
const { lerp, damp, clamp, smoothstep } = T.MathUtils
const pi = Math.PI
function modeFor(s) {
  if (s.slings) return 'sling'
  if (s.pull) return 'zip'
  if (s.anchor) return s.tension > 1 ? 'swing' : 'cast'
  if (s.wall) return s.runWall ? 'wallRun' : 'climb'
  if (s.charge > 0.06) return 'charge'
  if (s.vault > 0) return 'vault'
  if (s.roll > 0) return 'roll'
  if (s.flip > 0) return 'trick'
  if (s.diving) return 'dive'
  if (s.justStarted || s.perched) return 'perch'
  if (s.ground) {
    if (s.landTime > 0) return s.impact > 0.36 ? 'impact' : 'land'
    return s.v.length() > 7 ? 'run' : s.v.length() > 0.6 ? 'walk' : 'idle'
  }
  return s.jumpTime > 0 ? 'jump' : s.v.y > 0 ? 'rise' : 'fall'
}
// Two-link inverse kinematics. The pole picks a stable bend plane as the
// wrist or ankle follows a world-space target, preserving segment lengths.
function solve(base, end, pole, a, b) {
  const axis = end.clone().sub(base)
  const d = clamp(axis.length(), Math.abs(a - b) + 0.015, a + b - 0.002)
  axis.normalize()
  const along = (d * d + a * a - b * b) / (2 * d)
  pole.addScaledVector(axis, -axis.dot(pole)).normalize()
  end.copy(base).addScaledVector(axis, d)
  return base
    .clone()
    .addScaledVector(axis, along)
    .addScaledVector(pole, Math.sqrt(Math.max(0, a * a - along * along)))
}
function blendLimb(points, offset, start, goal, bend, mix, a, b) {
  if (mix < 0.001) return
  const joint = solve(start, goal, bend, a, b)
  points[offset].lerp(joint, mix)
  points[offset + 1].lerp(goal, mix)
}
function leg(hip, s, out, thigh, knee) {
  const joint = V(out * s, -Math.cos(thigh), -Math.sin(thigh))
    .setLength(0.427)
    .add(hip)
  return [
    joint,
    V(0.035 * s, -Math.cos(knee), -Math.sin(knee))
      .setLength(0.442)
      .add(joint),
  ]
}
function shadow(scene) {
  const contact = new T.Mesh(
    new T.PlaneGeometry(2, 1.12).rotateX(-pi / 2),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader:
        'varying vec2 c;void main(){c=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:
        'varying vec2 c;void main(){gl_FragColor=vec4(.016,.02,.04,.66*(1.-smoothstep(.0,.47,length(c))));}',
    }),
  )
  scene.add(contact)
  return contact
}
export function choreography(hero, scene) {
  const { root } = hero,
    paintWeb = webs(scene, hero),
    contact = shadow(scene)
  const channels = {}
  let lean = 0,
    phase = 0,
    rotation = 0,
    tilt = 0,
    twist = 0,
    state,
    timeInState = 0,
    rollAxis = 0,
    turnAxis = 0,
    lastReach = V(0, 1, 0)
  return (s, dt, reset = false) => {
    const next = modeFor(s)
    if (reset || state !== next) {
      state = next
      timeInState = 0
    }
    timeInState += dt
    function weight(key, target, rate = 16) {
      return (channels[key] = reset ? +target : damp(channels[key] || 0, +target, rate, dt))
    }
    const speed = s.v.length(),
      horiz = Math.hypot(s.v.x, s.v.z)
    const aim = s.aimBlend
    const perch = weight('perch', state === 'perch' ? 1 - aim : 0, 16)
    const air = weight('air', !s.ground && !s.wall, 15)
    const wall = weight('wall', !!s.wall, 22)
    const web = weight('web', !!s.anchor, 22)
    const sling = weight('sling', !!s.slings, 22)
    const dual = weight('dual', s.both, 13)
    const dive = weight('dive', s.diving, 9)
    const move = weight('move', s.ground ? clamp(speed / 4.5, 0, 1) : 0, 13)
    const charge = weight('charge', Math.min(1, 1.7 * s.charge), 20)
    const compression = Math.max(charge, sling * (0.5 + 0.5 * s.load), s.impact)
    const vault = Math.sin(pi * clamp(s.vault / 0.42, 0, 1))
    const tuck = Math.sin(pi * clamp(s.flip / 0.62, 0, 1))
    const recovery = Math.sin(pi * clamp(s.roll / 0.51, 0, 1))
    if (reset) {
      lean = phase = rotation = tilt = twist = rollAxis = turnAxis = 0
    }
    phase = (phase + dt * clamp(speed / (s.wall ? 3.35 : 4.4), 0, 2.6)) % 1
    if (s.flip) {
      const u = smoothstep(1 - s.flip / 0.62, 0, 1)
      turnAxis = s.trick === 2 ? u * 2 * pi : s.trick === 0 ? -u * 2 * pi : 0
      rollAxis = Math.abs(s.trick) === 1 ? -s.trick * u * 2 * pi : 0
    } else if (s.roll) {
      turnAxis = -2 * pi * smoothstep(1 - s.roll / 0.51, 0, 1)
      rollAxis = 0
    } else {
      // Interrupt flips via the shortest arc so a new web always takes priority.
      const unwind = (a) => damp(Math.atan2(Math.sin(a), Math.cos(a)), 0, 26, dt)
      turnAxis = unwind(turnAxis)
      rollAxis = unwind(rollAxis)
    }
    const facing = V(Math.sin(s.facing), 0, -Math.cos(s.facing))
    if (s.anchor)
      lastReach
        .copy(s.pivot || s.anchor)
        .sub(s.p)
        .normalize()
    const swing = Math.atan2(-lastReach.dot(facing), Math.max(0.3, lastReach.y))
    const pitch = s.pull
      ? -0.94
      : s.anchor
        ? swing * 0.9
        : s.diving
          ? -2.65
          : s.wall
            ? 0
            : s.ground
              ? 0
              : s.flip
                ? 0
                : -0.36 + clamp(s.v.y * 0.016, -0.54, 0.45)
    rotation = damp(rotation, pitch, 12, dt)
    const sidePull = lastReach.x * Math.cos(s.facing) + lastReach.z * Math.sin(s.facing)
    lean = damp(lean, s.anchor ? clamp(-sidePull * 0.83, -0.48, 0.48) : 0, 11, dt)
    const yaw = -s.facing - 0.12 * perch
    root.rotation.set(
      rotation + turnAxis,
      yaw,
      rollAxis + lean - 0.22 * s.bank * air - 0.36 * vault,
      'YXZ',
    )
    root.position.copy(s.p)
    root.position.y +=
      0.027 * move * Math.cos(phase * pi * 4) - 0.68 * perch - 0.33 * compression - 0.39 * recovery
    const inv = root.quaternion.clone().invert()
    const local = (d) => d.clone().applyQuaternion(inv).normalize()
    const reach = local(lastReach),
      look = local(s.view)
    const angle = Math.atan2(-look.x, -look.z),
      up = Math.asin(clamp(look.y, -1, 1))
    const sight = aim * (1 - web) * (1 - sling)
    const baseTilt =
      -0.075 -
      0.26 * move -
      0.66 * compression -
      0.47 * recovery -
      0.28 * tuck -
      0.38 * vault -
      0.26 * air * (1 - web) * (1 - dive) +
      0.24 * sling
    tilt = damp(tilt, lerp(baseTilt, clamp(up * 0.52, -0.55, 0.48), sight), 18, dt)
    twist = damp(
      twist,
      0.17 * move * Math.sin(phase * pi * 2) +
        0.28 * s.hand * web +
        0.36 * vault +
        sight * (clamp(angle, -0.7, 0.7) * 0.47 + 0.3),
      15,
      dt,
    )
    let previous
    if (perch > 0.002) {
      hero.portrait(s.time)
      previous = hero.limbs.map((l) => [
        l.fore.position.clone(),
        l.palm.position.clone(),
        l.shin.position.clone(),
        l.boot.position.clone(),
      ])
    }
    const head = [
      lerp(clamp(-tilt * 0.73 - rotation * 0.26, -0.46, 0.63), up - tilt, sight),
      lerp(-twist * 0.52, clamp(angle - twist, -0.82, 0.82), sight),
      -0.08 * s.bank,
    ]
    head[0] = lerp(head[0], 0.46, perch)
    head[1] = lerp(head[1], 0.32, perch)
    head[2] = lerp(head[2], -0.19, perch)
    hero.pose(
      lerp(tilt, -0.67, perch),
      lerp(twist, 0.83, perch),
      lerp(-0.13 * web * s.hand, 0.19, perch),
      head,
      (side, shoulder, hip) => {
        const poses = stridePose(
          side,
          shoulder,
          hip,
          s.time,
          phase,
          speed,
          move,
          s.jumpTime / 0.52,
          s.roll / 0.51,
        )
        const leading = side === s.hand
        const elbow = () => V(0.64 * side, -0.72, 0.51),
          knee = () => V(0.45 * side, 0.02, -1)
        const arm = (goal, pole, w) => blendLimb(poses, 0, shoulder, goal, pole, w, 0.289, 0.277)
        const plant = (goal, w) => blendLimb(poses, 2, hip, goal, knee(), w, 0.432, 0.445)
        const aerial = air * (1 - (0.8 * s.jumpTime) / 0.52)
        if (aerial > 0.001) {
          // Three flight silhouettes. Shift from spread limbs to a tucked spin,
          // then streamline both legs above the head for a steep dive.
          const length = leading ? -0.12 : 1.36
          const thigh = lerp(lerp(length, 0.05, dive), 1.92, tuck)
          const shin = lerp(lerp(length - (leading ? 0.33 : 1.98), -0.14, dive), -0.49, tuck)
          const [kneecap, ankle] = leg(hip, side, lerp(0.39, 0.08, dive), thigh, shin)
          poses[2].lerp(kneecap, aerial)
          poses[3].lerp(ankle, aerial)
          const out = V(side * 0.525, side * 0.06, 0.11)
            .lerp(V(0.21 * side, -0.5, 0.13), dive)
            .lerp(V(0.19 * side, -0.35, -0.33), tuck)
          arm(out.add(shoulder), elbow(), aerial)
        }
        if (web > 0.001) {
          const extend = clamp(s.tension / 52, 0, 1)
          const bend = leading ? 0.11 : 1.13 - extend * 0.42
          const [k, a] = leg(
            hip,
            side,
            0.19,
            bend - 0.18 - extend * 0.23,
            bend - (leading ? 0.49 : 1.64),
          )
          poses[2].lerp(k, web)
          poses[3].lerp(a, web)
          const goal = shoulder.clone().addScaledVector(reach, 0.56)
          if (!leading) {
            goal.copy(shoulder).add(V(0.42 * side, -0.27, 0.22))
            goal.lerp(V(0, 0.43, 0).addScaledVector(reach, 0.51), dual)
          } else if (dual > 0.01) goal.x = lerp(goal.x, reach.x * 0.48 + 0.035 * side, dual)
          arm(goal, V(0.65 * side, -0.24, 0.66), web)
        }
        if (wall > 0.001) {
          const stride = Math.sin(phase * 2 * pi) * side * clamp(speed / 3, 0, 1)
          const across = s.v.x * Math.cos(s.facing) + s.v.z * Math.sin(s.facing)
          const shift = clamp(across / 15, -1, 1)
          arm(
            V(0.31 * side + shift * 0.15 * stride, 0.52 + 0.27 * stride + 0.1 * side, -0.295),
            V(side, -0.4, 0.27),
            wall,
          )
          plant(
            V(0.235 * side - shift * 0.18 * stride, -0.55 + 0.26 * stride - 0.11 * side, -0.24),
            wall,
          )
        }
        if (compression > 0.01 && !s.wall) {
          plant(V(0.265 * side, -0.91 + 0.33 * compression, 0.1 * side), compression)
          arm(shoulder.clone().add(V(side * 0.27, -0.33, 0.31)), elbow(), compression)
        }
        if (recovery > 0.001 || vault > 0.001) {
          const fold = Math.max(recovery, vault)
          plant(V(0.22 * side, -0.32, 0.16 + vault * 0.16), fold)
          arm(V(0.29 * side, side > 0 ? 0.25 : -0.25, -0.34), elbow(), fold)
        }
        if (s.slings) {
          const ray = local(s.slings[side === 1 ? 1 : 0].clone().sub(s.p))
          arm(shoulder.clone().addScaledVector(ray, 0.538), elbow(), sling)
        }
        if (side === 1 && sight > 0.001) {
          const aimDirection = s.aimHit ? local(s.aimHit.point.clone().sub(s.p)) : look
          arm(shoulder.clone().addScaledVector(aimDirection, 0.55), elbow(), sight)
        }
        if (previous) for (let i = 0; i < 4; i++) poses[i].lerp(previous[side < 0 ? 0 : 1][i], perch)
        poses[4][0] = lerp(poses[4][0], -0.73, air * (1 - recovery))
        poses[4][0] = lerp(poses[4][0], 0, perch)
        poses[4][1] = lerp(poses[4][1], side < 0 ? 0.98 : 1.18, perch)
        poses[6] = Math.max(poses[6] * 0.62, web * (leading ? 1.13 : dual), sling)
        return poses
      },
    )
    contact.visible = s.ground && !s.perched
    contact.position.set(s.p.x, s.p.y - 0.997, s.p.z)
    root.updateMatrixWorld()
    paintWeb(s)
    return state
  }
}
