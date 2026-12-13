import * as T from 'three'
import { V } from './hero.js'
import { cast, wrapEdge, visible, precise, assist, findPerch } from './traversal.js'
import { pendulum } from './pendulum.js'
import { choreography } from './choreography.js'
const { damp, clamp } = T.MathUtils
const UP = V(0, 1, 0)
const dir = (yaw) => V(Math.sin(yaw), 0, -Math.cos(yaw))
const turn = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * (1 - Math.exp(-k))
const planar = (v) => Math.hypot(v.x, v.z)
const bearing = (v) => Math.atan2(v.x, -v.z)
export function gameplay(world, hero, fx) {
  const camera = new T.PerspectiveCamera(58, 1, 0.055, 2100)
  const p = V(),
    v = V(),
    cameraBase = V(),
    force = V(),
    integrate = pendulum()
  world.scene.add(hero.root)
  hero.play()
  const animate = choreography(hero, world.scene)
  const input = {
    keys: {},
    mx: 0,
    my: 0,
    x: 0,
    z: 0,
    hold: false,
    aim: false,
    jump: false,
    zip: false,
    trick: false,
    action: false,
    auto: true,
    sensitivity: 1,
    assist: true,
    effects: true,
    invert: false,
  }
  let boxes = [],
    near = [],
    solids = [],
    floorBoxes = [],
    aimHit,
    post
  let yaw, pitch, facing, bank, camRoll, lookTimer, ground, wall, support, wallCool, coyote
  let takeoff, pivot, anchor, owner, rope, tension, age, hand, pull, destination, refresh, pressed
  let jumpBuffer,
    jumpTime,
    charge,
    slings,
    load,
    launchDir,
    flip,
    trick,
    vault,
    roll,
    impact,
    shake,
    perched,
    landTime
  let justStarted,
    feedback,
    notice,
    perfect,
    diving,
    runWall,
    stepCycle,
    aimBlend,
    time = 0,
    mode
  function signal(message, ttl = 0.8) {
    feedback = message
    notice = ttl
  }
  function refreshArea() {
    // Broad phase once per rendered frame. All subsequent sweeps run at <= 1/120 s.
    near = world.buildings.filter((b) => Math.abs(b.x - p.x) < 163 && Math.abs(b.z - p.z) < 163)
    solids = world.obstacles.filter((b) => Math.abs(b.x - p.x) < 143 && Math.abs(b.z - p.z) < 143)
    boxes = near.concat(solids)
    floorBoxes = boxes
      .filter((b) => Math.abs(b.x - p.x) < b.w / 2 + 15 && Math.abs(b.z - p.z) < b.d / 2 + 15)
      .concat(world.traffic || [])
  }
  function reset(street = false) {
    yaw =
      facing =
      camRoll =
      bank =
      lookTimer =
      wallCool =
      age =
      rope =
      tension =
      pull =
      refresh =
      jumpBuffer =
      jumpTime =
      charge =
      load =
      flip =
      trick =
      vault =
      roll =
      impact =
      shake =
      landTime =
      notice =
      perfect =
      stepCycle =
      aimBlend =
        0
    ground = true
    justStarted = !street
    pressed = diving = runWall = perched = false
    takeoff = 0
    pivot = anchor = owner = wall = slings = support = destination = aimHit = post = null
    feedback = ''
    hand = -1
    coyote = 0.105
    pitch = street ? 0.08 : 0.157
    input.jump = input.trick = input.action = input.zip = false
    if (street) p.set(10.4, 1.215, 34)
    else p.set(0, 78.01, 57.69)
    v.set(0, 0, 0)
    mode = street ? 'idle' : 'perch'
    refreshArea()
    camera.fov = 58
    updateCamera(0, true)
    animate(state(), 0, true)
  }
  function detach(sound = true) {
    if (anchor && sound) fx('off')
    takeoff = 0
    pivot = anchor = owner = destination = null
    pull = tension = age = rope = 0
  }
  function leave() {
    ground = perched = justStarted = false
    support = wall = slings = null
    wallCool = 0.15
    charge = load = roll = vault = coyote = 0
  }
  function query(fwd, x, mode) {
    if (input.aim || !input.assist) return precise(camera, p, boxes)
    return assist(p, fwd, pitch, near, boxes, { mode, speed: planar(v), hand, side: x })
  }
  function connect(hit, zip, fwd) {
    if (!hit || (!zip && !hit.swing)) {
      signal(hit ? 'Apunta más alto' : 'Sin anclaje', 0.55)
      return
    }
    if (zip && refresh > 0) return
    const fromGround = ground,
      fromWall = wall
    leave()
    detach(false)
    flip = jumpTime = 0
    anchor = hit.point.clone()
    owner = hit.b
    const delta = anchor.clone().sub(p)
    const side = -delta.x * fwd.z + delta.z * fwd.x
    hand = Math.abs(side) < 1 ? -hand : Math.sign(side)
    rope = delta.length()
    if (zip) {
      destination = hit
      pull = 1.1 + rope / 50
      refresh = 0.72
      shake = 0.06
      fx('zip')
      signal(hit.kind === 'Poste' ? 'Al poste' : 'Tirón', 0.46)
    } else {
      // A grounded cast kicks off the surface once. An airborne cast never sets velocity.
      if (fromGround) {
        v.addScaledVector(fwd, Math.max(0, 14 - v.dot(fwd)))
        v.y = p.y < 10 ? 19 : 4
        // From pavement, spring up while the web travels to the selected point.
        // Lock its length only on contact, then leave it unchanged.
        if (p.y < 10 && delta.y > 10) {
          takeoff = 0.4
          rope = 0
        }
      } else if (fromWall) v.addScaledVector(fromWall.normal, 6)
      fx('web')
    }
  }
  function jump(move, fwd) {
    const power = clamp((charge - 0.1) / 0.8, 0, 1)
    if (wall) {
      const n = wall.normal
      v.addScaledVector(n, 14 + power * 6)
      v.y = clamp(v.y * 0.42 + 14 + power * 8, 11, 26)
    } else if (anchor) {
      detach()
      v.y += 5.4
    } else if (ground || coyote > 0) {
      const direction = move.lengthSq() > 0.01 ? move.clone().normalize() : fwd
      const edge =
        justStarted ||
        perched ||
        (support &&
          Math.min(
            support.w / 2 - Math.abs(support.x - p.x),
            support.d / 2 - Math.abs(support.z - p.z),
          ) < 1.1)
      const push = (edge ? 14 : move.lengthSq() > 0.01 ? 8 : 0) + power * 10 + (perched ? 9 : 0)
      v.addScaledVector(direction, Math.max(0, push - v.dot(direction)))
      v.y = 13 + 15 * power + (perched ? 4 : 0)
    } else return
    leave()
    wallCool = 0.26
    jumpTime = 0.52
    shake = 0.025 + power * 0.075
    fx(power > 0.5 ? 'launch' : 'jump')
  }
  function context(fwd) {
    if (wall) {
      v.copy(wall.normal).multiplyScalar(4)
      leave()
      wallCool = 0.4
      return
    }
    if (input.aim) {
      if (aimHit) connect(aimHit, true, fwd)
      else signal('Sin anclaje')
      return
    }
    if (post && !perched) {
      connect(post, true, fwd)
      return
    }
    if (!ground) {
      signal('Busca un poste o una cornisa')
      return
    }
    const points = [-1, 1].map((side) => assist(p, fwd, pitch, near, boxes, { side, mode: 'pair' }))
    if (points.some((h) => !h) || points[0].b === points[1].b) {
      signal('Busca dos fachadas opuestas')
      return
    }
    slings = points.map((h) => h.point)
    load = 0.001
    charge = 0
    launchDir = fwd.clone()
    v.set(0, 0, 0)
    fx('web')
  }
  function fire() {
    const amount = Math.min(load, 1)
    v.copy(launchDir).multiplyScalar(18 + amount * 36)
    v.y = 9 + amount * 14
    leave()
    shake = 0.18 * amount
    jumpTime = 0.34
    fx('launch')
    signal('Catapulta', 0.65)
  }
  function zipStep(dt) {
    pull -= dt
    const { normal, b, kind } = destination
    const toPost = kind === 'Poste'
    const goal = toPost
      ? V(b.x, b.y + 1.01, b.z)
      : anchor.clone().addScaledVector(normal, normal.y > 0.5 ? 1.01 : 0.325)
    const line = goal.sub(p),
      distance = line.length()
    if (pull <= 0 || !visible(p, anchor, boxes, b)) {
      detach()
      return
    }
    if (distance < 0.6) {
      p.add(line)
      detach(false)
      if (toPost || normal.y > 0.5) {
        v.set(0, 0, 0)
        ground = true
        perched = toPost
        support = b
        fx('land')
      } else if (normal.y === 0 && !b.kind) {
        wall = { b, normal }
        v.set(0, 0, 0)
        fx('wall')
      } else v.multiplyScalar(0.16)
      return
    }
    const speed = Math.min(59, Math.max(21, distance * 4))
    v.copy(line.normalize()).multiplyScalar(Math.min(distance / dt, speed))
    p.addScaledVector(v, dt)
    rope = p.distanceTo(anchor)
    tension = 60
  }
  function floorHeight() {
    if (Math.abs((((p.x % 80) + 120) % 80) - 40) < 8 || Math.abs((((p.z % 96) + 144) % 96) - 48) < 8)
      return 1.01
    return world.indoors.some((b) => Math.abs(p.x - b.x) < b.w / 2 && Math.abs(p.z - b.z) < b.d / 2)
      ? 1.29
      : 1.215
  }
  function touchDown(speed) {
    if (anchor) detach()
    flip = jumpTime = 0
    if (speed > 3) {
      landTime = 0.32
      shake = Math.min(0.205, speed * 0.0048)
      impact = clamp(speed / 31, 0.2, 1)
      if (speed > 17 && planar(v) > 7) {
        roll = 0.51
        fx('roll')
      } else fx(speed > 23 ? 'heavy' : 'land')
    }
  }
  function collide(dt, forward, move, sprint, prevY) {
    const before = ground,
      floor = floorHeight(),
      vy = v.y
    ground = false
    support = null
    if (p.y <= floor + 0.001 || (before && p.y <= 1.3 && vy <= 0)) {
      p.y = floor
      ground = true
    }
    for (const b of floorBoxes) {
      const dx = p.x - b.x,
        dz = p.z - b.z,
        ox = b.w * 0.5 + 0.318 - Math.abs(dx),
        oz = b.d * 0.5 + 0.318 - Math.abs(dz)
      const top = b.y + 1.01
      if (ox <= 0 || oz <= 0 || p.y + 0.8 < b.base || p.y > top + 0.003) continue
      if ((prevY >= top - 0.09 || (before && top - prevY <= 0.36)) && vy <= 0.01) {
        p.y = top
        ground = true
        support = b
        continue
      }
      if (p.y >= top) continue
      if (prevY + 0.8 <= b.base + 0.01 && vy > 0) {
        v.y = 0
        p.y = b.base - 0.81
        continue
      }
      const normal = ox < oz ? V(Math.sign(dx) || 1, 0, 0) : V(0, 0, Math.sign(dz) || 1)
      const approach = normal.dot(v)
      p.addScaledVector(normal, Math.min(ox, oz) + 0.0001)
      const height = top - p.y
      if (
        before &&
        !vault &&
        height > 0 &&
        height < (sprint ? 1.95 : 1.17) &&
        (move.dot(normal) < -0.2 || approach < -2)
      ) {
        vault = 0.42
        ground = false
        v.y = Math.sqrt(50 * (height + 0.18))
        fx('step')
        continue
      }
      if (vault > 0 && vy > 0 && height < 2.05) continue
      if (approach < 0) v.addScaledVector(normal, -approach)
      const face = !b.kind || (b.kind === 'solid' && b.y - b.base > 3)
      if (
        face &&
        wallCool <= 0 &&
        !wall &&
        height > 0.46 &&
        (forward.dot(normal) < -0.22 || (sprint && planar(v) > 4)) &&
        (!ground || move.lengthSq() > 0.1)
      ) {
        wall = { b, normal }
        ground = false
        perched = false
        if (approach < -13) {
          shake = 0.12
          impact = 0.55
        }
        detach()
        v.y = clamp(v.y * 0.36 - approach * 0.32, -4, 17)
        fx('wall')
        return
      }
      if (approach < -12) {
        shake = 0.1
        fx('wall')
      }
      if (b.kind === 'car') {
        const push = normal.x * b.vx + normal.z * b.vz
        if (push > 0) v.addScaledVector(normal, push)
      }
    }
    if (ground) {
      if (pull) {
        ground = false
        support = null
        v.y = 0
        return
      }
      if (!before) touchDown(-vy)
      v.y = 0
      coyote = 0.1
    } else if (before) {
      perched = false
      slings = null
    }
  }
  function climb(dt, fwd, move, x, z, sprint) {
    const { b, normal: n } = wall
    // Right on screen when the camera faces the wall.
    const tangent = V(n.z, 0, -n.x)
    const along = fwd.dot(tangent)
    const lateral = Math.abs(along) > 0.58 && sprint ? move.dot(tangent) : x
    const vertical = Math.abs(along) > 0.58 && sprint ? Math.max(0, move.dot(n) * -1) : z
    runWall = sprint && (Math.abs(lateral) > 0.1 || vertical > 0.1)
    const rate = runWall ? 17 : 5.7
    const desired = tangent.multiplyScalar(lateral * rate)
    desired.y = vertical * (runWall ? 19 : 6.8)
    v.lerp(desired, 1 - Math.exp(-dt * 15))
    p.addScaledVector(v, dt)
    if (p.y > b.y + 0.42) {
      p.y = b.y + 1.04
      p.addScaledVector(n, -0.95)
      v.addScaledVector(n, -8)
      v.y = 4
      vault = 0.38
      wall = null
      wallCool = 0.18
      fx('step')
    } else if (
      p.y <= floorHeight() ||
      Math.abs(p.x - b.x) > b.w * 0.5 + 0.35 ||
      Math.abs(p.z - b.z) > b.d * 0.5 + 0.35
    ) {
      p.y = Math.max(p.y, floorHeight())
      wall = null
      wallCool = 0.16
    }
  }
  // Resolve takeoff before the near lip. Choose a ballistic arc that clears
  // the far lip too, without teleporting or replacing horizontal momentum.
  function anticipateVault(sprint, move) {
    const speed = planar(v)
    if (!ground || roll || vault || slings || charge || speed < 3.2 || !move.lengthSq()) return
    for (const b of floorBoxes) {
      const h = b.y + 1.01 - p.y
      if (h < 0.36 || h > (sprint ? 1.95 : 1.17) || b.base > p.y || b === support) continue
      const push = Math.sqrt(50 * (h + 0.18))
      const lead = push / 25 - 0.105
      const ahead = v.clone().multiplyScalar(lead)
      const probe = p.clone()
      probe.y = b.y - 0.01
      if (cast(probe, ahead, b, 0.32) >= 1) continue
      ground = false
      perched = false
      vault = 0.44
      v.y = push
      fx('step')
      break
    }
  }
  // Resolve a taut web and a wall contact together. Pushing out of a
  // collider can otherwise stretch the web during the last substep.
  const freePosition = V()
  function constrainContact() {
    const at = pivot || anchor
    const length = rope - at.distanceTo(anchor)
    const radial = p.clone().sub(at)
    if (radial.lengthSq() <= length * length + 1e-8) return
    const normal = p.clone().sub(freePosition).normalize()
    const distance = radial.dot(normal)
    const remaining = length * length - distance * distance
    if (remaining <= 0) {
      detach()
      return
    }
    const tangent = radial.addScaledVector(normal, -distance)
    const offset = tangent.length() - Math.sqrt(remaining)
    if (offset > 0.35) {
      detach()
      return
    }
    tangent.normalize()
    p.addScaledVector(tangent, -offset)
    const excess = v.dot(tangent)
    if (excess > 0) v.addScaledVector(tangent, -excess)
  }
  function cleanRelease(fwd) {
    return !!(anchor && !pull && age > 0.33 && v.y > 4 && v.y < 22 && v.dot(fwd) > 16 && tension > 0)
  }
  function step(dt) {
    time += dt
    for (const b of world.traffic || []) {
      b.x += b.vx * dt
      b.z += b.vz * dt
      b.x0 += b.vx * dt
      b.x1 += b.vx * dt
      b.z0 += b.vz * dt
      b.z1 += b.vz * dt
    }
    notice -= dt
    perfect -= dt
    wallCool -= dt
    coyote -= dt
    lookTimer -= dt
    refresh = Math.max(0, refresh - dt)
    jumpTime = Math.max(0, jumpTime - dt)
    flip = Math.max(0, flip - dt)
    roll = Math.max(0, roll - dt)
    vault = Math.max(0, vault - dt)
    impact *= Math.exp(-dt * 9)
    landTime = Math.max(0, landTime - dt)
    shake *= Math.exp(-dt * 10)
    const k = input.keys,
      held = input.hold
    const sprint = !!(k.ShiftLeft || k.ShiftRight)
    const x = clamp(+!!k.KeyD - +!!k.KeyA + input.x, -1, 1),
      z = clamp(+!!k.KeyW - +!!k.KeyS + input.z, -1, 1)
    const fwd = dir(yaw),
      right = V(-fwd.z, 0, fwd.x),
      move = fwd.clone().multiplyScalar(z).addScaledVector(right, x).clampLength(0, 1)
    const moving = move.lengthSq() > 0.0064
    if (moving && !slings) {
      justStarted = perched = false
    }
    bank = damp(bank, x, 6, dt)
    if (input.action && !slings) context(fwd)
    input.action = false
    if (slings) {
      load = Math.min(1, load + dt / 1.1)
      if (!k.KeyE) fire()
    }
    if (!slings) {
      if (input.zip) connect(query(fwd, x, 'zip'), true, fwd)
      if (!held && anchor && !pull) {
        if (cleanRelease(fwd)) {
          perfect = 0.6
          signal('Salida perfecta')
          fx('perfect')
        }
        detach()
      }
      if (k.Space && (ground || wall)) charge = Math.min(1, charge + dt)
      if (input.jump || (!k.Space && charge > 0 && jumpBuffer <= 0)) jumpBuffer = 0.105
      if (jumpBuffer > 0) {
        if (ground || wall || coyote > 0 || anchor) {
          jump(move, fwd)
          jumpBuffer = 0
        } else {
          jumpBuffer -= dt
          if (jumpBuffer <= 0) charge = 0
        }
      }
      // A quick jump and a cast may arrive between the same two frames.
      // Apply takeoff first so the jump cannot release the newly fired web.
      if (held && !pressed && !pull) {
        connect(query(fwd, x, 'web'), false, fwd)
        if (anchor) jumpBuffer = 0
      }
      if (input.trick && !ground && !wall && !anchor && !flip && p.y > 2) {
        flip = 0.62
        trick = Math.abs(x) > 0.3 ? Math.sign(x) : z < -0.3 ? 2 : 0
        signal(trick === 2 ? 'Mortal atrás' : trick ? 'Giro lateral' : 'Mortal adelante', 0.56)
        fx('flip')
      }
    }
    input.zip = input.jump = input.trick = false
    pressed = held
    diving = !!(k.ControlLeft || k.ControlRight) && !ground && !anchor && !wall && !flip
    anticipateVault(sprint, move)
    const prevY = p.y
    if (wall) climb(dt, fwd, move, x, z, sprint)
    else if (pull) {
      zipStep(dt)
      if (!wall && !perched) collide(dt, fwd, move, sprint, prevY)
    } else {
      if (ground) {
        if (support?.kind === 'car') {
          p.x += support.vx * dt
          p.z += support.vz * dt
        }
        const target = slings ? 0 : sprint ? 15 : input.z > 0.65 ? 9 : 5.5
        const damping = roll ? 1.1 : planar(v) > 16 ? 3.4 : 15
        v.lerp(move.multiplyScalar(target), 1 - Math.exp(-dt * damping))
        p.addScaledVector(v, dt)
      } else {
        const speed = planar(v)
        const steer = x * dt * (anchor ? 0.84 : 0.7)
        if (speed > 8 && x) {
          v.applyAxisAngle(UP, -steer)
          if (input.auto && lookTimer <= 0 && !input.aim) yaw += steer * 0.68
        }
        // Deliberately leaning forward aligns travel with the camera. Rotate
        // horizontal momentum instead of adding an automatic cruise force.
        if (z > 0.1 && speed > 4 && v.dot(fwd) > 0 && Math.abs(x) < 0.1 && !input.aim) {
          const angle = Math.atan2(v.dot(right), v.dot(fwd))
          v.applyAxisAngle(UP, angle * (1 - Math.exp(-dt * z * (anchor ? 2.75 : 1.6))))
        }
        force.copy(move).multiplyScalar(anchor ? 12 : 9)
        // Cap the player's ability to pump at high speeds, never the existing momentum.
        if (speed > 40 && force.dot(v) > 0) force.multiplyScalar(clamp((56 - speed) / 16, 0, 1))
        force.y = v.y < -86 ? 0 : diving ? -57 : -25
        if (takeoff) {
          takeoff = Math.max(0, takeoff - dt)
          if (!takeoff) rope = p.distanceTo(anchor)
        }
        const old = tension
        const winch = anchor && sprint ? Math.min(10, Math.max(0, (rope - 5) / dt)) : 0
        if (anchor && !takeoff) {
          rope -= winch * dt
          age += dt
        }
        if (anchor && !takeoff) {
          const blocked = cast(p, anchor.clone().sub(p), owner) < 0.99995
          if (!blocked) pivot = null
          else if (!pivot) pivot = wrapEdge(p, anchor, owner, rope)
          if (blocked && (!pivot || cast(p, pivot.clone().sub(p), owner) < 0.9999)) detach()
        }
        const activeLength = rope - (pivot ? pivot.distanceTo(anchor) : 0)
        if (anchor && !takeoff && activeLength < 1.2) detach()
        tension = integrate(p, v, force, dt, takeoff ? null : pivot || anchor, activeLength, winch)
        if (anchor) {
          if (tension > 20 && old === 0 && age > 0.1) {
            shake = 0.055
            fx('taut')
          }
          if (!visible(p, pivot || anchor, boxes, owner)) {
            detach()
            signal('Red interrumpida', 0.45)
          }
        }
      }
      if (anchor && !takeoff) freePosition.copy(p)
      collide(dt, fwd, move, sprint, prevY)
      if (anchor && !takeoff && !freePosition.equals(p)) constrainContact()
    }
    if (Math.abs(p.x) > 481 || Math.abs(p.z) > 577) {
      detach()
      wall = null
      for (const [axis, edge] of [
        ['x', 480],
        ['z', 576],
      ])
        if (Math.abs(p[axis]) > edge + 1) {
          p[axis] = Math.sign(p[axis]) * edge
          v[axis] *= -0.72
        }
      yaw = bearing(v)
    }
    if ((ground || wall) && v.length() > 1 && !roll) {
      stepCycle += (v.length() * dt) / (sprint ? 2.7 : 1.62)
      if (stepCycle >= 1) {
        stepCycle %= 1
        fx('step')
      }
    }
    const heading = wall
      ? Math.atan2(-wall.normal.x, wall.normal.z)
      : slings
        ? bearing(launchDir)
        : input.aim
          ? yaw
          : planar(v) > 0.5
            ? bearing(v)
            : yaw
    facing = turn(facing, heading, dt * (input.aim || wall ? 23 : 12))
  }
  function updateCamera(dt, snap = false) {
    const factor = clamp(v.length() / 59, 0, 1)
    aimBlend = damp(aimBlend, input.aim ? 1 : 0, 18, dt)
    const perch =
      (justStarted || perched) && !slings ? (1 - aimBlend) * (1 - clamp(charge * 6, 0, 1)) : 0
    if (lookTimer <= 0 && input.auto && !input.aim && !ground && !wall && !slings && v.length() > 8) {
      pitch = damp(pitch, 0.185 - clamp(v.y * 0.009, -0.65, 0.35), 1.94, dt)
      if (planar(v) > 12 && Math.abs(bank) < 0.1 && !input.keys.KeyW && input.z < 0.1)
        yaw = turn(yaw, bearing(v), dt * 1.18)
    }
    const fwd = dir(yaw),
      right = V(-fwd.z, 0, fwd.x)
    const direction = fwd.clone().multiplyScalar(Math.cos(pitch))
    direction.y = -Math.sin(pitch)
    const target = p.clone()
    target.y += 0.39 - 0.68 * perch - 0.19 * impact
    target.addScaledVector(right, 0.48 * perch + 0.22 * bank * +!ground + 0.59 * aimBlend)
    const origin = p.clone()
    origin.y += 0.22
    const offset = target.clone().sub(origin)
    let max = 1
    for (const b of floorBoxes) max = Math.min(max, cast(origin, offset, b, 0.13))
    target.copy(origin).addScaledVector(offset, Math.max(0, max - 0.012))
    const dist = T.MathUtils.lerp(
      (ground || wall ? 3.85 : 3.15) + factor * 0.53 - 1.51 * perch + 0.38 * load,
      2.12,
      aimBlend,
    )
    const delta = direction
      .clone()
      .multiplyScalar(-dist)
      .addScaledVector(right, 0.66 * perch)
    delta.y += 0.35 * (1 - aimBlend)
    max = 1
    for (const b of floorBoxes) max = Math.min(max, cast(target, delta, b, 0.14))
    delta.multiplyScalar(Math.max(0.045, max - 0.018))
    const pos = target.clone().add(delta)
    pos.y = Math.max(pos.y, 0.45)
    if (snap || max < 1 || input.aim) camera.position.copy(pos)
    else
      camera.position
        .addScaledVector(cameraBase.subVectors(p, cameraBase), 0.89)
        .lerp(pos, 1 - Math.exp(-dt * 22))
    cameraBase.copy(p)
    const back = camera.position.clone().sub(target)
    for (const b of floorBoxes) {
      const t = cast(target, back, b, 0.135)
      if (t < 1) back.multiplyScalar(Math.max(0.03, t - 0.018))
    }
    camera.position.copy(target).add(back)
    const kick = input.effects && !input.aim ? shake : 0
    const wide = 57 + factor * 17 + (pull ? 9 : 0) + Math.max(0, perfect) * 7 - 7 * load - 3 * perch
    camera.fov = damp(camera.fov, input.aim ? 44 : wide, input.aim ? 15 : 6, dt)
    camera.updateProjectionMatrix()
    const focus = target.addScaledVector(fwd, 0.89)
    if (input.aim) focus.copy(camera.position).add(direction)
    camera.position.y += kick * Math.cos(time * 71)
    camera.lookAt(focus)
    camRoll = damp(
      camRoll,
      input.aim || !input.auto ? 0 : (anchor ? hand * 0.041 : 0) - bank * (ground ? 0.018 : 0.074),
      6,
      dt,
    )
    camera.rotateZ(camRoll + kick * 0.09 * Math.sin(57 * time))
    camera.updateMatrixWorld()
  }
  function state() {
    return {
      p,
      v,
      time,
      ground,
      wall,
      runWall,
      feedback: notice > 0 ? feedback : '',
      pull,
      refresh,
      perfect,
      flip,
      trick,
      swing: !!anchor,
      rope,
      anchor,
      takeoff,
      pivot,
      age,
      hand,
      tension,
      justStarted,
      canRelease: cleanRelease(dir(yaw)),
      aim: input.aim,
      aimHit,
      aimBlend,
      post,
      charge,
      load,
      slings,
      diving,
      vault,
      perched,
      impact,
      roll,
      jumpTime,
      landTime,
      bank,
      facing,
      mode,
      both: !!anchor && !pull && (!!input.keys.ShiftLeft || !!input.keys.ShiftRight || tension > 66),
      view: camera.getWorldDirection(V()),
      effects: input.effects,
    }
  }
  reset()
  return {
    camera,
    input,
    p,
    v,
    reset,
    street() {
      reset(true)
    },
    cancel() {
      input.hold = input.aim = false
      slings = null
      jumpBuffer = charge = load = 0
      pressed = false
    },
    get state() {
      return state()
    },
    tick(dt) {
      const k = input.keys
      const mult = (input.aim ? 0.56 : 1) * input.sensitivity
      const horizontal = (+!!k.ArrowRight - +!!k.ArrowLeft) * dt * 2.23
      const vertical = (+!!k.ArrowDown - +!!k.ArrowUp) * dt * 1.57
      yaw += input.mx * 0.003 * mult + horizontal
      pitch = clamp(pitch + input.my * 0.00245 * mult * (input.invert ? -1 : 1) + vertical, -1.37, 1.39)
      const manual = !!(horizontal || vertical || input.mx || input.my)
      if (manual || input.aim) lookTimer = 1.45
      input.mx = input.my = 0
      refreshArea()
      if (manual || input.aim) updateCamera(0, true)
      aimHit = input.aim ? precise(camera, p, boxes) : null
      post = findPerch(p, dir(yaw), boxes)
      const count = Math.max(1, Math.ceil(dt * 120))
      for (let i = 0; i < count; i++) step(dt / count)
      updateCamera(dt)
      if (input.aim || !input.assist) aimHit = precise(camera, p, boxes)
      mode = animate(state(), dt)
      world.update(camera, p, time)
    },
  }
}
