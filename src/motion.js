import { stridePose } from './locomotion.js'
import * as T from 'three'
import { V } from './hero.js'
const { clamp, damp, lerp } = T.MathUtils
const UP = V(0, 1, 0)
const dir = (yaw) => V(Math.sin(yaw), 0, -Math.cos(yaw))
const turn = (a, b, t) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * (1 - Math.exp(-t))
function cast(p, d, b, margin = 0) {
  let near = 0,
    far = 1
  for (let axis of ['x', 'y', 'z']) {
    const min = (axis === 'y' ? b.base : b[axis + '0']) - margin,
      max = (axis === 'y' ? b.y : b[axis + '1']) + margin
    if (Math.abs(d[axis]) < 1e-6) {
      if (p[axis] < min || p[axis] > max) return 1
      continue
    }
    let a = (min - p[axis]) / d[axis],
      c = (max - p[axis]) / d[axis]
    near = Math.max(near, Math.min(a, c))
    far = Math.min(far, Math.max(a, c))
    if (far < near) return 1
  }
  return near
}
export function gameplay(world, hero, fx) {
  const { scene, buildings } = world
  const camera = new T.PerspectiveCamera(61, 1, 0.055, 2100),
    p = V(),
    v = V()
  scene.add(hero.root)
  hero.play()
  const filament = new T.Mesh(
    new T.CylinderGeometry(0.024, 0.013, 1, 6),
    new T.MeshBasicMaterial({ color: 0xfff6e8 }),
  )
  const strand = new T.Mesh(
    new T.CylinderGeometry(0.031, 0.022, 1, 6),
    new T.MeshBasicMaterial({ color: 0x453951, transparent: true, opacity: 0.53, side: T.BackSide }),
  )
  scene.add(filament, strand)
  const contact = new T.Mesh(
    new T.PlaneGeometry(2, 1.15).rotateX(-Math.PI / 2),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec2 c;void main(){c=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 c;void main(){gl_FragColor=vec4(.016,.02,.04,.66*(1.-smoothstep(.0,.47,length(c))));}`,
    }),
  )
  scene.add(contact)
  const input = {
    keys: {},
    mx: 0,
    my: 0,
    x: 0,
    z: 0,
    hold: false,
    jump: false,
    zip: false,
    sensitivity: 1,
    auto: true,
  }
  let solids = []
  let pull = 0,
    refresh = 0,
    trick = 0,
    jumpAnim = 0,
    rollAnim = 0,
    walking = 0,
    feedback = '',
    notice = 0,
    perfect = 0,
    bank = 0,
    crouch = 1
  function signal(name, duration = 0.94) {
    feedback = name
    notice = duration
  }
  function impulse(fwd) {
    if (refresh > 0) return
    // A web zip pulls to an actual visible surface, including a lower rooftop.
    let best = Infinity,
      target = null
    for (const b of near) {
      if (p.y + 24 < b.base) continue
      const aim = p.clone().addScaledVector(fwd, 39)
      const x = clamp(aim.x, b.x0, b.x1),
        z = clamp(aim.z, b.z0, b.z1)
      const d = V(x - p.x, Math.min(b.y, p.y + 24) - p.y, z - p.z)
      if (d.y < -25 || d.dot(fwd) < 9 || d.length() > 83) continue
      const score =
        Math.abs(d.dot(fwd) - 39) +
        Math.abs(d.x * fwd.z - d.z * fwd.x) * 1.19 +
        Math.abs(14 - d.y) * 0.61
      if (score >= best) continue
      if (d.y < 24 && p.y > b.y) d.y = b.y - p.y
      const hit = cast(p, d, b)
      if (hit <= 0.02) continue
      d.multiplyScalar(hit)
      if (d.length() < 9 || near.some((o) => o !== b && cast(p, d, o) < 0.985)) continue
      best = score
      target = d.add(p)
    }
    if (!target) {
      signal('Sin anclaje a la vista')
      return
    }
    anchor = target
    age = 0
    pull = 0.37
    refresh = 1.2
    ground = false
    wall = null
    wallCool = 0.24
    const to = anchor.clone().sub(p)
    hand = to.z * fwd.x - to.x * fwd.z > 0 ? 1 : -1
    rope = to.length()
    v.lerp(to.normalize().multiplyScalar(Math.min(60, Math.max(40, v.length() + 14))), 0.77)
    v.y = Math.max(6, v.y)
    fx('zip')
    signal('Impulso de red', 0.58)
  }
  let yaw,
    pitch,
    facing,
    camY,
    ground,
    wall,
    anchor,
    rope,
    age,
    hand,
    t = 0,
    phase = 0,
    land = 0,
    cool = 0,
    wallCool = 0,
    near = [],
    running = 0,
    poseSwing = 0,
    tilt = 0,
    flight = 0,
    flip = 0,
    flipped = false,
    wasHeld = false,
    lookTimer = 0,
    justStarted = true
  function reset() {
    pull = refresh = jumpAnim = rollAnim = notice = perfect = bank = walking = 0
    crouch = 1
    flipped = false
    wasHeld = false
    lookTimer = 0
    input.zip = false
    p.set(0, 78.01, 57.69)
    v.set(0, 0, 0)
    ground = true
    wall = null
    anchor = null
    hand = -1
    cool = 0
    wallCool = 0
    age = 0
    flip = 0
    poseSwing = 0
    land = 0
    flight = 0
    running = 0
    tilt = 0
    justStarted = true
    yaw = facing = 0
    pitch = 0.157
    camY = 0
    camera.fov = 58
    camera.updateProjectionMatrix()
    near = buildings.filter((b) => Math.abs(b.x - p.x) < 185 && Math.abs(b.z - p.z) < 185)
    updateCamera(0.1, true)
  }
  function release(auto = false) {
    if (anchor) {
      if (age > 0.22 && v.y > 0) v.y += Math.min(3.1, v.y * 0.18)
      anchor = null
      pull = 0
      cool = auto ? 0.23 : 0.036
      fx('off')
    }
  }
  function attach(fwd) {
    let score = Infinity,
      point = null,
      which = 1
    const right = V(-fwd.z, 0, fwd.x),
      speed = Math.hypot(v.x, v.z),
      seek = clamp(speed * 0.88 + 10, 28, 54)
    for (const b of near) {
      if (b.y < p.y + 5 || Math.abs(b.x - p.x) > 119 || Math.abs(b.z - p.z) > 119) continue
      let ahead = clamp(seek, 19, 65)
      const x = clamp(p.x + fwd.x * ahead, b.x0, b.x1),
        z = clamp(p.z + fwd.z * ahead, b.z0, b.z1)
      const faces = []
      if (p.x < b.x0 || p.x > b.x1) faces.push([p.x < b.x0 ? b.x0 : b.x1, z])
      if (p.z < b.z0 || p.z > b.z1) faces.push([x, p.z < b.z0 ? b.z0 : b.z1])
      for (let [a, c] of faces) {
        const delta = V(a - p.x, 0, c - p.z),
          front = delta.dot(fwd),
          side = delta.dot(right)
        if (front < 6 || front > 94 || Math.abs(side) > 65) continue
        let dy = Math.min(b.y - p.y - 0.38, Math.max(39, front * 0.93) + (p.y < 14 ? 13 : 0))
        const s =
          Math.abs(front - seek) * 1.13 +
          Math.abs(Math.abs(side) - 14) * 0.94 +
          Math.max(0, 33 - dy) * 0.82 +
          (Math.sign(side) === hand ? 17 : 0) -
          Math.sign(side) * clamp(+!!input.keys.KeyD - +!!input.keys.KeyA + input.x, -1, 1) * 19
        if (s >= score) continue
        delta.y = dy
        if (near.some((o) => o !== b && cast(p, delta, o) < 0.986)) continue
        score = s
        point = p.clone().add(delta)
        which = Math.sign(side) || 1
      }
    }
    if (!point) return false
    anchor = point
    age = 0
    hand = which
    rope = p.distanceTo(anchor)
    if (ground || wall) {
      ground = false
      wall = null
      wallCool = 0.25
      v.copy(fwd).multiplyScalar(Math.max(17, speed))
      v.y = p.y < 10 ? 17 : 6
    } else if (speed < 13) v.addScaledVector(fwd, 12 - speed)
    fx('web')
    return true
  }
  function floorHeight() {
    const curb =
      Math.abs((((p.x % 80) + 120) % 80) - 40) >= 8 && Math.abs((((p.z % 96) + 144) % 96) - 48) >= 8
    if (!curb) return 1.01
    return world.indoors.some((b) => Math.abs(p.x - b.x) < b.w / 2 && Math.abs(p.z - b.z) < b.d / 2)
      ? 1.29
      : 1.215
  }
  function collide(dt, forward) {
    const original = ground
    ground = false
    const floor = floorHeight()
    if (p.y <= floor + 0.01 || (original && p.y <= 1.3 && v.y <= 0)) {
      p.y = floor
      ground = true
    }
    for (const b of near) {
      const dx = p.x - b.x,
        dz = p.z - b.z,
        ox = b.w * 0.5 + 0.32 - Math.abs(dx),
        oz = b.d * 0.5 + 0.32 - Math.abs(dz)
      if (ox <= 0 || oz <= 0 || p.y + 0.81 < b.base) continue
      let top = b.y + 1.01
      if (p.y >= top - 0.54 && v.y <= 0.1 && p.y <= top + 0.03) {
        p.y = top
        ground = true
        continue
      }
      if (p.y >= top - 0.01) continue
      if (p.y + 0.8 <= b.base + 0.57 && v.y > 0) {
        v.y = 0
        p.y = b.base - 0.82
        continue
      }
      let normal = ox < oz ? V(Math.sign(dx), 0, 0) : V(0, 0, Math.sign(dz))
      p.addScaledVector(normal, Math.min(ox, oz))
      const vn = v.dot(normal)
      if (vn < 0) v.addScaledVector(normal, -vn)
      if (
        !wall &&
        wallCool <= 0 &&
        forward.dot(normal) < -0.27 &&
        (!ground || input.keys.KeyW || input.z > 0.2)
      ) {
        wall = { b, normal }
        ground = false
        release()
        v.y = clamp(Math.max(v.y, 6), 6, 22)
        fx('wall')
      }
    }
    for (const b of solids) {
      const ox = b.w * 0.5 + 0.25 - Math.abs(p.x - b.x),
        oz = b.d * 0.5 + 0.25 - Math.abs(p.z - b.z)
      if (ox < 0 || oz < 0 || p.y + 0.78 < b.base || p.y > b.y + 1.02) continue
      if (p.y >= b.y + 0.43 && v.y <= 0) {
        p.y = b.y + 1.01
        ground = true
      } else if (ox < oz) {
        p.x += Math.sign(p.x - b.x) * ox
        v.x = 0
      } else {
        p.z += Math.sign(p.z - b.z) * oz
        v.z = 0
      }
    }
    if (ground) {
      if (!original) {
        if (anchor) release(true)
        land = clamp(-v.y / 34, 0.18, 1)
        if (v.y < -18 && Math.hypot(v.x, v.z) > 9) {
          rollAnim = 0.58
          land = 0.35
        }
        if (v.y < -3) fx('land')
      }
      v.y = 0
      flip = 0
      flipped = false
      wall = null
    }
  }
  function step(dt) {
    t += dt
    refresh = Math.max(0, refresh - dt)
    notice -= dt
    perfect -= dt
    jumpAnim = Math.max(0, jumpAnim - dt)
    rollAnim = Math.max(0, rollAnim - dt)
    if (!justStarted) crouch = Math.max(0, crouch - dt * 4.9)
    cool -= dt
    wallCool -= dt
    lookTimer -= dt
    land *= Math.exp(-dt * 8)
    const k = input.keys,
      held = input.hold || k.Space || k.KeyE
    yaw += (+!!k.ArrowRight - +!!k.ArrowLeft) * dt * 2.28
    pitch = clamp(pitch + (+!!k.ArrowDown - +!!k.ArrowUp) * dt * 1.45, -0.84, 1.19)
    let z = clamp(+!!k.KeyW - +!!k.KeyS + input.z, -1, 1),
      x = clamp(+!!k.KeyD - +!!k.KeyA + input.x, -1, 1)
    const fwd = dir(yaw),
      right = V(-fwd.z, 0, fwd.x),
      move = fwd.clone().multiplyScalar(z).addScaledVector(right, x).clampLength(0, 1)
    const moving = move.length() > 0.08,
      speed = Math.hypot(v.x, v.z)
    if (moving || held || input.jump || input.zip) justStarted = false
    bank = damp(bank, x, 6, dt)
    if (input.zip) {
      input.zip = false
      impulse(fwd)
    }
    if (pull > 0) {
      pull -= dt
      const to = anchor.clone().sub(p)
      if (pull <= 0 || to.length() < 5.2) {
        release(true)
        v.y += 3.4
      } else {
        rope = to.length() + 1.8
        v.lerp(
          to.normalize().multiplyScalar(Math.min(62, Math.max(41, v.length() + 5))),
          1 - Math.exp(-dt * 6),
        )
      }
    } else if (!held && anchor) {
      if (age > 0.47 && v.y > 6.5 && v.y < 23 && v.dot(fwd) > 18) {
        v.addScaledVector(fwd, 3.9)
        v.y += 2.4
        perfect = 0.52
        signal('Salida perfecta')
        fx('perfect')
      }
      release()
    }
    if (!held && wasHeld) cool = 0
    wasHeld = held
    if (held && !anchor && cool <= 0 && !wall) {
      if (!attach(fwd)) {
        cool = 0.13
        if (ground) {
          v.copy(fwd).multiplyScalar(17)
          v.y = 9
          ground = false
        }
      }
    }
    if (input.jump) {
      rollAnim = 0
      if (wall) {
        v.copy(wall.normal).multiplyScalar(13)
        v.y = 15
        wallCool = 0.38
        wall = null
      } else if (ground) {
        if (!moving || speed < 5) v.addScaledVector(moving ? move : fwd, 7)
        ground = false
        v.y = 12.8
        jumpAnim = 0.56
      } else if (anchor) {
        release()
        v.y += 5
        cool = 0.3
      } else if (!flipped) {
        flip = 0.62
        trick = Math.abs(x) > 0.3 ? Math.sign(x) : z < -0.3 ? 2 : 0
        signal(trick === 2 ? 'Mortal atrás' : trick ? 'Giro lateral' : 'Mortal adelante', 0.72)
        flipped = true
        fx('off')
      }
      input.jump = false
    }
    if (wall) {
      const { b, normal } = wall
      const tangent = V(normal.z, 0, -normal.x)
      v.copy(tangent).multiplyScalar(x * 9)
      v.y = z < 0 ? -8 : held || z > 0.08 ? (k.ShiftLeft ? 20 : 14) : 0
      p.addScaledVector(v, dt)
      if (p.y > b.y + 0.38) {
        p.y = b.y + 1.06
        p.addScaledVector(normal, -0.83)
        wall = null
        v.copy(normal).multiplyScalar(-7)
        v.y = 4
        wallCool = 0.2
      } else if (
        p.y <= 1.04 ||
        Math.abs(p.x - b.x) > b.w * 0.5 + 0.36 ||
        Math.abs(p.z - b.z) > b.d * 0.5 + 0.36
      ) {
        p.y = Math.max(p.y, 1.02)
        wall = null
        wallCool = 0.22
      }
    } else {
      if (ground) {
        const target =
          rollAnim > 0 ? Math.max(9, speed) : k.ShiftLeft || k.ShiftRight ? 14 : input.z > 0.65 ? 9 : 4.7
        v.x = damp(v.x, move.x * target, speed > 16 ? 3 : 11, dt)
        v.z = damp(v.z, move.z * target, speed > 16 ? 3 : 11, dt)
      } else {
        v.y = Math.max(-69, v.y - dt * (k.ControlLeft || k.KeyC ? 52 : 27))
        v.addScaledVector(move, dt * (anchor ? 13 : 11))
        const side = v.dot(right)
        if (pull <= 0 && (held || z > 0.1)) {
          if (Math.abs(x) > 0.12 && speed > 11) {
            const yawChange = -x * dt * (anchor ? 0.91 : 0.68)
            v.applyAxisAngle(UP, yawChange)
            if (input.auto && lookTimer <= 0) yaw -= yawChange * 0.72
          }
          const correction = clamp(side - x * 17, -24, 24)
          v.addScaledVector(right, -correction * dt * (held ? 2.55 : 1.45))
        }
        if (anchor && pull <= 0) {
          age += dt
          const bottom = Math.max(6.2, anchor.y - rope)
          const reel = Math.max(0, bottom - anchor.y + rope, rope - p.distanceTo(anchor) - 1.1)
          rope = Math.max(5, rope - dt * (Math.min(reel * 4, 29) + (age < 0.66 ? 11.4 : 2.8)))
          const drive = clamp((44 - v.dot(fwd)) * 0.66, 0, 18)
          v.addScaledVector(fwd, dt * drive)
          const d = anchor.clone().sub(p)
          if (d.dot(fwd) < -Math.max(15, speed * 0.54) || (age > 2.16 && speed < 8)) release(true)
        }
        const horizontal = Math.hypot(v.x, v.z)
        if (horizontal > 56) {
          v.x *= 56 / horizontal
          v.z *= 56 / horizontal
        }
      }
      p.addScaledVector(v, dt)
      if (anchor) {
        const radius = p.clone().sub(anchor),
          len = radius.length()
        radius.normalize()
        if (len >= rope) {
          p.addScaledVector(radius, rope - len)
          let outward = v.dot(radius)
          if (outward > 0) v.addScaledVector(radius, -outward)
        }
        if (age > 0.1 && near.some((b) => cast(p, anchor.clone().sub(p), b) < 0.978)) release(true)
      }
      collide(dt, fwd)
    }
    if (Math.abs(p.x) > 481 || Math.abs(p.z) > 577) {
      release()
      if (Math.abs(p.x) > 481) {
        p.x = Math.sign(p.x) * 480
        v.x = -v.x * 0.74
      }
      if (Math.abs(p.z) > 577) {
        p.z = Math.sign(p.z) * 576
        v.z = -v.z * 0.74
      }
      yaw = Math.atan2(v.x, -v.z)
    }
    if (wall) facing = turn(facing, Math.atan2(-wall.normal.x, wall.normal.z), dt * 14)
    else if (speed > 0.32) facing = turn(facing, Math.atan2(v.x, -v.z), dt * 10)
    else facing = turn(facing, yaw, dt * 4)
    if (flip > 0) flip = Math.max(0, flip - dt)
    running = damp(running, ground || wall ? clamp(v.length() / 6, 0, 1) : 0, 10, dt)
    walking = (walking + dt * Math.min(2.39, 0.48 + v.length() * 0.154)) % 1
    phase += dt * Math.min(19, 5 + v.length() * 1.03)
    flight = damp(flight, !ground && !wall ? 1 : 0, 12, dt)
    poseSwing = damp(poseSwing, anchor ? 1 : 0, 16, dt)
    const swingPitch = anchor
      ? clamp(-0.44 - anchor.clone().sub(p).dot(dir(facing)) * 0.014, -1.03, 0.18)
      : 0
    const desired = wall
      ? 0
      : ground
        ? -0.095 - 0.32 * running - 0.82 * land
        : anchor
          ? swingPitch
          : -0.54 + clamp(v.y * 0.039, -0.89, 0.71)
    tilt = damp(tilt, desired, 9, dt)
  }
  function animate() {
    const { root } = hero
    if (justStarted) {
      root.position.copy(p)
      root.position.y -= 0.691
      root.rotation.set(0, -facing - 0.12, 0, 'YXZ')
      hero.portrait(t)
      contact.visible = true
      contact.position.set(p.x, p.y - 0.994, p.z)
      filament.visible = strand.visible = false
      return
    }
    let previous
    if (crouch > 0) {
      hero.portrait(t)
      previous = hero.limbs.map((l) => [
        l.fore.position.clone(),
        l.palm.position.clone(),
        l.shin.position.clone(),
        l.boot.position.clone(),
      ])
    }
    const run = running,
      a = flight,
      sw = poseSwing
    root.position.copy(p)
    root.position.y += Math.cos(phase * 2) * 0.038 * run - 0.21 * land + 0.009 * Math.sin(t * 2)
    const spin = flip ? (1 - flip / 0.62) * Math.PI * 2 : 0
    const recovery = rollAnim / 0.58
    root.position.y -= 0.29 * Math.sin(Math.PI * recovery) + 0.69 * crouch
    root.rotation.set(
      trick === 2 ? spin : trick === 0 ? -spin : 0,
      -facing - 0.12 * crouch,
      (Math.abs(trick) === 1 ? -spin * trick : 0) - 0.2 * bank * a,
      'YXZ',
    )
    const local = anchor
      ? anchor.clone().sub(p).applyAxisAngle(UP, facing).normalize()
      : V(hand * 0.25, 1, 0)
    const lean = Math.sin(phase) * run * 0.15
    hero.pose(
      lerp(tilt, -0.67, crouch),
      lerp(lean + 0.15 * a * hand, 0.83, crouch),
      lerp(-0.34 * sw * hand, 0.19, crouch),
      [clamp(-tilt * 0.67, -0.44, 0.86), 0.16 * Math.sin(t * 1.3) * (1 - a), 0],
      (s, sh, hip) => {
        const gait = stridePose(
          s,
          sh,
          hip,
          t,
          walking,
          v.length(),
          run,
          jumpAnim / 0.56,
          rollAnim / 0.58,
        )
        if (ground && !wall && a < 0.01 && !previous) return gait
        const stride = Math.sin(phase) * s,
          cycle = Math.cos(phase) * s
        let armAngle = run * stride * 1.02 - 0.13
        const e = V(0.088 * s, -0.282 * Math.cos(armAngle), -0.282 * Math.sin(armAngle))
        const w = V(
          0.013 * s,
          -0.247 * Math.cos(armAngle + run * 1.24 + 0.22),
          -0.247 * Math.sin(armAngle + run * 1.24 + 0.22),
        )
        if (wall) {
          e.set(s * 0.11, 0.035 + stride * 0.168, -0.17)
          w.set(-s * 0.066, 0.18, -0.129)
        }
        const raised = s === hand
        const side = V(0.265 * s, 0.05 + 0.09 * s, 0.121).normalize()
        if (flip) side.set(s * 0.25, -1, -0.68).normalize()
        const reach = raised ? local : V(s * 0.65, -0.55, 0.85).normalize()
        if (!raised && anchor) {
          const both = clamp(0.45 + local.z * 1.54, 0, 0.94)
          reach.lerp(local.clone().add(V(-s * 0.65, -0.02, -0.04)), both).normalize()
        }
        const armDir = side.clone().lerp(reach, sw).normalize()
        e.lerp(armDir.clone().multiplyScalar(0.291), a)
        w.lerp(
          armDir
            .clone()
            .add(V(-s * 0.06, 0.1, -0.24 * (1 - sw)))
            .normalize()
            .multiplyScalar(0.271),
          a,
        )
        e.add(sh)
        w.add(e)
        const lift = run * Math.max(0, -cycle)
        let thigh = 0.07 + stride * 0.84 * run + lift * 0.38 + land * 0.79
        let calf = thigh - 0.14 - 0.32 * run - 1.05 * lift - land * 1.56
        if (wall) {
          thigh = 1.04 + stride * 0.55
          calf = -0.58 + stride * 0.4
        }
        const fold = (s === hand ? -0.03 : 1.54) + 0.17 * Math.sin(4 * t + s) + 0.32 * sw * local.z
        thigh = lerp(thigh, flip ? 1.99 : fold - 0.79 * sw + Math.min(0, tilt + 0.69) * 0.94, a)
        calf = lerp(calf, flip ? -0.71 : thigh - (s === hand ? 0.32 : 1.94), a)
        const knee = V(
          s * (0.035 + 0.14 * a) - hand * 0.106 * sw,
          -0.426 * Math.cos(thigh),
          -0.426 * Math.sin(thigh),
        ).add(hip)
        const foot = V(
          0.006 * s - hand * 0.102 * sw,
          -0.421 * Math.cos(calf),
          -0.421 * Math.sin(calf),
        ).add(knee)
        if (!wall) {
          const blend = Math.max(1 - a, jumpAnim / 0.56)
          for (let [i, pt] of [e, w, knee, foot].entries()) pt.lerp(gait[i], blend)
        }
        if (ground || wall) foot.y = Math.max(foot.y, -0.924 + land * 0.21)
        if (previous)
          for (let [i, pt] of [e, w, knee, foot].entries()) pt.lerp(previous[s < 0 ? 0 : 1][i], crouch)
        return [e, w, knee, foot, [-0.85 * a - 0.49 * lift, -s * 0.16, 0], null, run * 1.6 + sw * 1.22]
      },
    )
    contact.visible = ground
    contact.position.set(p.x, p.y - 1 + 0.008, p.z)
    filament.visible = strand.visible = !!anchor
    if (anchor) {
      root.updateMatrixWorld()
      const palm = hero.limbs[hand === 1 ? 1 : 0].palm,
        origin = palm.localToWorld(V(0, 0.06, 0)),
        delta = anchor.clone().sub(origin)
      for (let m of [filament, strand]) {
        m.position.lerpVectors(origin, anchor, 0.5)
        m.scale.y = delta.length()
        m.quaternion.setFromUnitVectors(UP, delta.clone().normalize())
      }
    }
  }
  function updateCamera(dt, snap = false) {
    const speed = v.length(),
      factor = clamp(speed / 53, 0, 1),
      fwd = dir(yaw)
    if (lookTimer <= 0 && input.auto && !ground && !wall && speed > 8)
      pitch = damp(pitch, 0.208 - clamp(v.y * 0.009, -0.47, 0.23), 1.57, dt)
    const target = p.clone()
    target.y += 0.385 - crouch * 0.72
    const side = V(-fwd.z, 0, fwd.x)
    target.addScaledVector(side, 0.49 * crouch + 0.26 * bank * flight)
    const dist = 4.0 - 1.69 * crouch + factor * 0.79
    const delta = fwd.clone().multiplyScalar(-dist * Math.cos(pitch))
    delta.addScaledVector(side, 0.64 * crouch)
    delta.y = dist * Math.sin(pitch) + 0.37
    let max = 1
    for (const b of near.concat(solids)) max = Math.min(max, cast(target, delta, b, 0.14))
    delta.multiplyScalar(Math.max(0.08, max - 0.015))
    let pos = target.clone().add(delta)
    pos.y = Math.max(pos.y, 0.54)
    if (snap || max < 1) camera.position.copy(pos)
    else camera.position.lerp(pos, 1 - Math.exp(-dt * 22))
    const back = camera.position.clone().sub(target)
    let fraction = 1
    for (const b of near) fraction = Math.min(fraction, cast(target, back, b, 0.12))
    if (fraction < 1) camera.position.copy(target).addScaledVector(back, Math.max(0.05, fraction - 0.02))
    camera.fov = damp(
      camera.fov,
      justStarted ? 56 : 59 + factor * 15 + 8 * (pull > 0 ? 1 : 0) + Math.max(0, perfect) * 9,
      4,
      dt,
    )
    camera.updateProjectionMatrix()

    camera.lookAt(target.addScaledVector(fwd, 0.94))
    camY = damp(camY, (anchor ? hand * 0.046 : 0) - bank * flight * 0.066, 5, dt)
    camera.rotateZ(camY)
  }
  reset()
  return {
    camera,
    input,
    p,
    v,
    reset,
    street() {
      reset()
      justStarted = false
      crouch = 0
      p.set(10.4, 1.215, 34)
      pitch = 0.096
      updateCamera(0.01, true)
    },
    get state() {
      return {
        ground,
        feedback: notice > 0 ? feedback : '',
        pull,
        refresh,
        perfect,
        flip,
        wall: !!wall,
        swing: !!anchor,
        rope,
        anchor,
        justStarted,
        age,
      }
    },
    tick(dt) {
      yaw += input.mx * 0.003 * input.sensitivity
      pitch = clamp(pitch + input.my * 0.00245 * input.sensitivity, -0.86, 1.16)
      if (input.mx || input.my || input.keys.ArrowDown || input.keys.ArrowUp) lookTimer = 1.75
      input.mx = input.my = 0
      solids = world.obstacles.filter((b) => Math.abs(b.x - p.x) < 22 && Math.abs(b.z - p.z) < 22)
      near = buildings.filter((b) => Math.abs(b.x - p.x) < 154 && Math.abs(b.z - p.z) < 154)
      const count = Math.ceil(dt * 120)
      for (let i = 0; i < count; i++) step(dt / count)
      animate()
      updateCamera(dt)
      world.update(camera, p, t)
    },
  }
}
