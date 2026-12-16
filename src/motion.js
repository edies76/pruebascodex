import { wings, figure, moves } from './flightDynamics.js'
import { shoreFloor } from './landmarks.js'
import { gap, slide, indexOfSolids } from './spatial.js'
import * as T from 'three'
import { V } from './hero.js'
import { cast, wrapPair, wrapEdge, visible, precise, assist, findPerch } from './traversal.js'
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
    distance: 1,
    intensity: 1,
    assist: true,
    effects: true,
    invert: false,
  }
  let boxes = [],
    near = [],
    floorBoxes = [],
    aimHit,
    post
  let queued = null,
    completed = 0,
    variety = 0,
    spool = false,
    clearance = 0,
    spiral = 0,
    spinHand = 1
  let swingFrame = 0,
    yaw,
    pitch,
    facing,
    bank,
    camRoll,
    lookTimer,
    ground,
    wall,
    support,
    wallCool,
    coyote
  let elbow2 = null,
    fixedLength = 0
  let retryAt = 0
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
  const grid = indexOfSolids(world.buildings.concat(world.obstacles))
  const wallOut = V(),
    beforeStep = V(),
    renderPrev = V(),
    visual = V(),
    wallCheck = V()
  const H = 1 / 120
  let carry,
    glide,
    crouch,
    sliding,
    release,
    catchPulse,
    launchWindow,
    chain,
    lastMove,
    wave,
    gait,
    cycle,
    locked,
    boom,
    preview,
    previewTime,
    nearGround,
    brake
  function score(label) {
    if (time - lastMove > 3.5) chain = 0
    chain++
    lastMove = time
    signal(label, 0.62)
  }
  function refreshArea() {
    grid(p.x - 145, p.x + 145, p.z - 145, p.z + 145, boxes)
    near = boxes.filter((b) => !b.kind)
    grid(p.x - 18, p.x + 18, p.z - 18, p.z + 18, floorBoxes)
    if (world.traffic) floorBoxes.push(...world.traffic)
  }
  function reset(street = false) {
    queued = null
    completed = variety = clearance = spiral = 0
    spool = false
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
    glide = crouch = sliding = false
    carry = release = catchPulse = launchWindow = chain = wave = gait = cycle = previewTime = brake = 0
    nearGround = 100
    wallOut.set(0, 0, 0)
    boom = 1
    locked = preview = null
    lastMove = -10
    input.fire = input.wave = input.cycle = false
    ground = true
    justStarted = !street
    retryAt = 0
    pressed = diving = runWall = perched = false
    takeoff = 0
    elbow2 = null
    fixedLength = 0
    pivot = anchor = owner = wall = slings = support = destination = aimHit = post = null
    feedback = ''
    hand = -1
    coyote = 0.105
    pitch = street ? 0.08 : 0.157
    input.jump = input.trick = input.action = input.zip = false
    if (street) p.set(10.4, 1.215, 34)
    else p.set(0, 78.01, 57.69)
    renderPrev.copy(p)
    visual.copy(p)
    v.set(0, 0, 0)
    mode = street ? 'idle' : 'perch'
    refreshArea()
    swingFrame = 0
    camera.fov = 58
    updateCamera(0, true)
    animate(state(), 0, true)
  }
  function detach(sound = true) {
    spool = false
    if (anchor && sound) {
      fx('off')
      release = 0.46
    }
    takeoff = 0
    elbow2 = null
    fixedLength = 0
    pivot = anchor = owner = destination = null
    pull = tension = age = rope = 0
  }
  function leave() {
    ground = perched = justStarted = false
    support = wall = slings = null
    wallCool = 0.15
    charge = load = roll = vault = coyote = 0
  }
  function detail(hit, origin, direction) {
    if (!world.pick) return hit
    const end = hit ? hit.point.clone().sub(origin) : direction.clone().multiplyScalar(122)
    const trim = world.pick(origin, end, p)
    if (!trim) return hit
    const { point, normal } = trim
    const range = p.distanceTo(point)
    if (range < 2.2 || !visible(p, point, boxes, hit?.b)) return null
    // Preserve traversal of structural faces directly behind a pilaster.
    const parent =
      hit && hit.point.distanceTo(point) < 1.3 && normal.dot(hit.normal) > 0.95 ? hit.b : null
    if (parent && Math.abs(hit.point.clone().sub(point).dot(normal)) < 0.1) return hit
    return {
      ...trim,
      b: parent || trim.b,
      range,
      kind: normal.y > 0.8 ? 'Cornisa' : point.y > p.y + 2 ? 'Balanceo' : 'Fachada',
      swing: point.y > p.y + 1.25,
    }
  }
  function exact() {
    return detail(precise(camera, p, boxes), camera.position, camera.getWorldDirection(V()))
  }
  function query(fwd, x, mode, select = false) {
    if (locked && !select) return locked
    if ((input.aim || !input.assist) && !select) return exact()
    const predicted = fwd.clone()
    if (mode === 'web' && !select && !x && v.dot(fwd) > 18) {
      predicted.lerp(V(v.x, 0, v.z).normalize(), 0.22).normalize()
    }
    const target = assist(p, predicted, pitch, near, boxes, { mode, speed: planar(v), hand, side: x })
    return target ? detail(target, p, fwd) : null
  }
  function connect(hit, zip, fwd) {
    if (!hit || (!zip && !hit.swing)) {
      signal(hit ? 'Apunta más alto' : 'Sin anclaje', 0.55)
      return
    }
    if (zip && refresh > 0) return
    locked = null
    previewTime = 0
    wave = 0
    const fromGround = ground,
      fromWall = wall
    leave()
    detach(false)
    queued = null
    spiral = 0
    flip = jumpTime = 0
    anchor = hit.point.clone()
    owner = hit.b
    const delta = anchor.clone().sub(p)
    const side = -delta.x * fwd.z + delta.z * fwd.x
    hand = Math.abs(side) < 1 ? -hand : Math.sign(side)
    rope = delta.length()
    if (!zip && !fromGround && v.y < -18) {
      // Roll part of a diving catch into the tangent. Keep the component
      // along the web if approaching its anchor, so the line can go slack.
      const axis = delta.clone().normalize()
      const speed = v.length(),
        out = -v.dot(axis)
      if (out > 0) {
        v.addScaledVector(axis, out)
        if (v.length() < 1) v.copy(fwd).addScaledVector(axis, -axis.dot(fwd))
        v.setLength(
          Math.min(
            speed,
            Math.hypot(
              v.length(),
              out *
                (input.assist === 'expert'
                  ? 0.33 + 0.63 * clamp(v.clone().normalize().dot(fwd), 0, 1)
                  : 0.86),
            ),
          ),
        )
        catchPulse = 0.38
        score('Recuperación')
        fx('taut')
      }
    }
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
      const clean = cleanRelease(fwd)
      const snap = pull && anchor.distanceTo(p) < 6
      const high = move.dot(fwd) < -0.2
      const boost = snap ? 18 : clean ? 11 : 5
      detach()
      retryAt = time + 0.36
      v.addScaledVector(fwd, high ? 1 : boost)
      v.y = Math.max(snap ? 17 : -Infinity, v.y + (high ? boost + 6 : 5.4))
      if (snap || clean) score(snap ? 'Rebote' : 'Impulso perfecto')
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
    if (launchWindow > 0) {
      v.y += 7
      if (!wall) v.addScaledVector(fwd, 11)
      score('Rebote')
      launchWindow = 0
    }
    wave = 0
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
    const lift = clamp(0.157 - pitch, -0.48, 0.75)
    v.y = 9 + amount * (14 + lift * 23)
    v.multiplyScalar(Math.hypot(18 + amount * 36, 9 + amount * 14) / v.length())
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
    if (distance < Math.max(0.038, dt * 21)) {
      launchWindow = 0.28
      p.add(line)
      detach(false)
      if (toPost || normal.y > 0.5) {
        v.set(0, 0, 0)
        ground = true
        perched = toPost
        support = b
        fx('land')
      } else if (normal.y === 0 && (!b.kind || (b.kind === 'solid' && b.y - b.base > 3))) {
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
    const pier = shoreFloor(p.x, p.z)
    if (pier !== null) return pier + 1.01
    if (Math.abs((((p.x % 80) + 120) % 80) - 40) < 8 || Math.abs((((p.z % 96) + 144) % 96) - 48) < 8)
      return 1.01
    return (world.rooms || world.indoors).some(
      (b) => Math.abs(p.x - b.x) < b.w / 2 && Math.abs(p.z - b.z) < b.d / 2,
    )
      ? 1.29
      : 1.215
  }
  function touchDown(speed) {
    if (anchor && !input.hold) detach()
    queued = null
    spiral = 0
    flip = jumpTime = 0
    if (speed > 3) {
      landTime = 0.32
      shake = Math.min(0.205, speed * 0.0048)
      impact = clamp(speed / 31, 0.2, 1)
      if (speed > 17 && planar(v) > 7) {
        roll = 0.51
        fx('roll')
      } else fx(speed > 23 ? 'heavy' : p.z > 488 ? 'wood' : p.y > 4 ? 'roof' : 'land')
    }
  }
  function collide(move, sprint) {
    const before = ground,
      floor = floorHeight(),
      vy = v.y
    ground = false
    support = null
    if (p.y <= floor + 0.001 || (before && p.y - floor < 0.23 && vy <= 0)) {
      p.y = floor
      ground = true
    }
    slide(beforeStep, p, floorBoxes, crouch, (b, n) => {
      const approach = n.dot(v)
      const top = b.y + 1.01,
        height = top - p.y
      if (n.y > 0.62 && vy <= 0.01) {
        ground = true
        support = b
        if (Math.abs(n.y - 1) < 0.001) p.y = top
        return
      }
      if (approach < 0) v.addScaledVector(n, -approach)
      if (Math.abs(n.y) > 0.1) return
      if (
        before &&
        !vault &&
        !crouch &&
        height > 0 &&
        height < (sprint ? 1.95 : 1.17) &&
        move.dot(n) < -0.2
      ) {
        clearance = clamp(height * 0.63, 0, 1)
        vault = 0.42
        ground = false
        v.y = Math.sqrt(50 * (height + 0.18))
        fx('step')
        return
      }
      const face = !b.kind || (b.kind === 'solid' && b.y - b.base > 3)
      const intentional = move.dot(n) < -0.48 && (sprint || (!anchor && approach < -1.2))
      if (face && !anchor && wallCool <= 0 && !wall && height > 0.46 && intentional && !pull) {
        wall = { b, normal: n }
        ground = perched = false
        if (approach < -13) {
          shake = 0.12
          impact = 0.55
        }
        detach()
        v.y = clamp(v.y * 0.46 - approach * 0.32, -4, 17)
        fx('wall')
        return false
      }
      if (approach < -12) {
        shake = Math.min(0.16, -approach * 0.005)
        catchPulse = 0.21
        fx('wall')
      }
      if (b.kind === 'car') {
        const push = n.x * b.vx + n.z * b.vz
        if (push > 0) v.addScaledVector(n, push)
      }
    })
    if (p.y < floor) {
      p.y = floor
      ground = true
    }
    if (wall) return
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
    if (wall.corner) {
      const c = wall.corner
      c.u = Math.min(1, c.u + dt / 0.105)
      const angle = c.u * Math.PI * 0.5
      wall.normal.copy(c.a).multiplyScalar(Math.cos(angle)).addScaledVector(c.b, Math.sin(angle))
      p.copy(c.center).addScaledVector(wall.normal, 0.321)
      v.copy(c.b)
        .multiplyScalar(Math.cos(angle))
        .addScaledVector(c.a, -Math.sin(angle))
        .multiplyScalar(c.speed)
      // Let a low ceiling or another wall override the ideal corner arc.
      slide(beforeStep, p, floorBoxes, false, (_, normal) => {
        v.addScaledVector(normal, -Math.min(0, v.dot(normal)))
      })
      c.center.y = p.y
      if (c.u === 1) {
        wall.corner = null
        if (input.auto && lookTimer <= 0 && !input.aim) yaw += c.turn
      }
      return
    }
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
    const axis = Math.abs(n.x) > 0.5 ? 'z' : 'x'
    const sign = Math.sign(p[axis] - b[axis])
    const edge = sign > 0 ? b[axis + '1'] : b[axis + '0']
    if (p.y > b.y + 1.012) {
      v.addScaledVector(n, -8)
      v.y = Math.max(4, v.y * 0.35)
      vault = 0.38
      wall = null
      wallCool = 0.18
      fx('step')
    } else if (p.y <= floorHeight()) {
      p.y = floorHeight()
      wall = null
      wallCool = 0.16
    } else if ((p[axis] - edge) * sign > 0) {
      if (Math.abs(lateral) > 0.2) {
        const next = V()
        next[axis] = sign
        p[axis] = edge
        const center = p.clone().addScaledVector(n, -0.318)
        wall.corner = {
          center,
          a: n.clone(),
          b: next,
          speed: planar(v),
          turn: Math.atan2(next.z * n.x - next.x * n.z, n.dot(next)),
          u: 0,
        }
      } else {
        wall = null
        wallCool = 0.16
      }
    }
    if (wall)
      slide(beforeStep, p, floorBoxes, false, (ob, normal) => {
        const a = normal.dot(v)
        if (a < 0) v.addScaledVector(normal, -a)
        if (ob !== b && normal.y > 0.6) {
          wall = null
          wallCool = 0.15
          ground = true
          support = ob
        }
      })
    if (wall?.corner) wall.corner.center.y = p.y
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
      clearance = clamp(h * 0.55 + Math.min(b.w, b.d) * 0.07, 0, 1)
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
    const length = rope - fixedLength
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
    beforeStep.copy(p)
    renderPrev.copy(p)
    time += dt
    if (time - lastMove > 3.5) chain = 0
    wave = Math.max(0, wave - dt)
    release = Math.max(0, release - dt)
    catchPulse = Math.max(0, catchPulse - dt)
    launchWindow = Math.max(0, launchWindow - dt)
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
    if (flip > 0 && flip <= dt + 1e-8) {
      const id = 1 << (trick + 4)
      const fresh = !(variety & id)
      variety |= id
      completed++
      score(moves[Math.abs(trick)] + (fresh && completed > 1 ? ' · enlace' : ''))
      flip = 0
    }
    spiral = Math.max(0, spiral - dt)
    flip = Math.max(0, flip - dt)
    roll = Math.max(0, roll - dt)
    vault = Math.max(0, vault - dt)
    impact *= Math.exp(-dt * 9)
    landTime = Math.max(0, landTime - dt)
    shake *= Math.exp(-dt * 10)
    const k = input.keys,
      held = input.hold || input.fire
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
    if (input.wave && ground && !moving && !slings) {
      wave = 1.5
      justStarted = false
      fx('flip')
      world.greet?.(p, time)
    }
    if (moving) wave = 0
    input.wave = false
    if (
      locked &&
      (p.distanceTo(locked.point) < 2.2 ||
        p.distanceTo(locked.point) > 118 ||
        !visible(p, locked.point, boxes, locked.b) ||
        locked.until < time)
    )
      locked = null
    if (input.cycle) {
      cycle = cycle === 1 ? -1 : 1
      const pick = query(fwd, cycle * 2, 'web', true)
      if (pick) locked = { ...pick, until: time + 1.4 }
      input.cycle = false
    }
    const overhead = ground && floorBoxes.some((b) => b.base > p.y && gap(p, b, wallCheck) < 0)
    const low = ground && !slings && !!k.KeyC
    crouch = low || overhead
    sliding = crouch && planar(v) > 6
    bank = damp(bank, x, 6, dt)
    if (input.action && !slings && !overhead) context(fwd)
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
          score('Salida perfecta')
          fx('perfect')
        }
        detach()
      }
      if (k.KeyC && (ground || wall)) charge = Math.min(1, charge + dt)
      else if (!input.jump) charge = 0
      if (input.jump) jumpBuffer = 0.125
      if (jumpBuffer > 0) {
        if ((ground || wall || coyote > 0 || anchor) && !overhead) {
          jump(move, fwd)
          jumpBuffer = 0
        } else {
          jumpBuffer -= dt
          if (jumpBuffer <= 0) charge = 0
        }
      }
      // A quick jump and a cast may arrive between the same two frames.
      // Apply takeoff first so the jump cannot release the newly fired web.
      // Retain a valid grip indefinitely. If an obstacle cuts the line or
      // a cast misses, keep seeking a visible surface until button-up.
      const fresh = !pressed || input.fire
      if (held && !anchor && !overhead && (fresh || time >= retryAt)) {
        const target = query(fwd, x, 'web')
        if (fresh || target?.swing) connect(target, false, fwd)
        retryAt = time + 0.09
        if (anchor) jumpBuffer = 0
      }
      if (ground || wall) {
        queued = null
        variety = 0
        spiral = 0
      }
      if (input.trick && anchor && !pull && !spiral && tension > 1 && p.y > 4) {
        spinHand = Math.sign(x) || hand
        spiral = 0.74
        fx('flip')
      }
      if (!ground && !wall && !anchor && p.y > 2) {
        // Keep one directed input during a figure. Holding F samples the next direction on exit.
        if (input.trick) queued = figure(x, z)
        if (!flip && (queued !== null || k.KeyF) && !k.ControlLeft && !k.ControlRight) {
          trick = queued ?? figure(x, z)
          queued = null
          flip = 0.62
          fx('flip')
        }
      }
      if (k.ControlLeft || k.ControlRight) {
        flip = 0
        queued = null
      }
    }
    input.zip = input.jump = input.trick = false
    pressed = !!input.hold
    input.fire = false
    diving = !!(k.ControlLeft || k.ControlRight) && !ground && !anchor && !wall && !flip
    const soaring = !!k.KeyX && !diving && !anchor && !ground && !wall && !flip && !vault
    if (soaring && !glide) fx('wings')
    glide = soaring
    if (!crouch) anticipateVault(sprint, move)
    if (wall) climb(dt, fwd, move, x, z, sprint)
    else if (pull) {
      zipStep(dt)
      if (!wall && !perched) collide(move, sprint)
    } else {
      if (ground && !anchor) {
        if (support?.kind === 'car') {
          p.x += support.vx * dt
          p.z += support.vz * dt
        }
        const target = slings ? 0 : crouch ? 2.2 : sprint ? 15 : input.z > 0.65 ? 9 : 5.5
        const opposite = move.dot(v) < -1
        const damping = sliding
          ? 1.04
          : roll
            ? 1.1
            : planar(v) > 16
              ? 3.4
              : opposite
                ? 22
                : !moving
                  ? 16
                  : sprint
                    ? 8.5
                    : 18
        brake = damp(brake, !moving || opposite ? clamp(planar(v) / 6, 0, 1) : 0, 14, dt)
        v.lerp(move.clone().multiplyScalar(target), 1 - Math.exp(-dt * damping))
        p.addScaledVector(v, dt)
        p.y -= 0.001
      } else {
        const speed = planar(v)
        brake = 0
        // While holding the trick button, direction primarily chooses the next
        // figure. Releasing it restores full steering even before the pose finishes.
        const control = flip && k.KeyF ? 0.16 : 1
        const steer = control * x * dt * (glide ? 1.48 : anchor && sprint ? 1.39 : anchor ? 0.84 : 0.85)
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
        force.copy(move).multiplyScalar(anchor ? (input.assist === 'expert' ? 4 : 12) : 9 * control)
        // Cap the player's ability to pump at high speeds, never the existing momentum.
        if (speed > 40 && force.dot(v) > 0) force.multiplyScalar(clamp((56 - speed) / 16, 0, 1))
        force.y = (diving ? -57 : -25) + Math.max(0, -v.y - 38) ** 2 * 0.016
        if (glide) wings(v, pitch, bank, force)
        if (takeoff) {
          takeoff = Math.max(0, takeoff - dt)
          if (!takeoff) rope = p.distanceTo(anchor)
        }
        const old = tension
        const rescue =
          (input.assist === 'guided' || (held && ground)) &&
          v.y <= 0 &&
          p.y + 0.32 * v.y < 5.8 &&
          anchor?.y > p.y
        const expert = input.assist === 'expert'
        const shorten = expert ? 10.25 + 2.75 * clamp(tension / 48, 0, 1) : 10
        const winch =
          anchor && (sprint || rescue)
            ? Math.min(sprint ? shorten : 7, Math.max(0, (rope - Math.max(5, fixedLength + 1.5)) / dt))
            : anchor && expert && k.KeyC
              ? -Math.min(7, Math.max(0, (88 - rope) / dt))
              : 0
        // Shortening a loaded rope conserves angular momentum in the tangent.
        // Power is limited by how well the player faces the direction of travel.
        if (expert && winch > 0 && tension > 0 && age > 0.08 && anchor) {
          const radial = p
            .clone()
            .sub(pivot || anchor)
            .normalize()
          const tangent = v.clone().addScaledVector(radial, -v.dot(radial))
          const drive = clamp(tangent.dot(fwd) / Math.max(1, tangent.length()), 0, 1)
          const work = clamp((winch * dt) / Math.max(6, rope), 0, 0.024) * drive * drive
          v.addScaledVector(tangent, Math.min(work, Math.max(0, (64 - speed) / 64)))
        }
        if (winch && !spool) fx('windup')
        spool = !!winch
        if (anchor && !takeoff) {
          rope -= winch * dt
          age += dt
        }
        if (anchor && !takeoff) {
          const blocked = cast(p, anchor.clone().sub(p), owner) < 0.99995
          if (!blocked) pivot = elbow2 = null
          else if (!pivot || pivot.y === owner.y || cast(p, pivot.clone().sub(p), owner) < 0.9999) {
            pivot = wrapEdge(p, anchor, owner, rope)
            elbow2 = null
            if (!pivot) {
              const path = wrapPair(p, anchor, owner, rope)
              if (path) [pivot, elbow2 = null] = path
              else detach()
            }
          }
          // A second building may occlude the first before the apex of a turn.
          if (anchor) {
            const ray = (pivot || anchor).clone().sub(p)
            let hit = null,
              first = 0.99995
            for (const b of boxes) {
              if (b === owner) continue
              const t = cast(p, ray, b)
              if (t < first) {
                hit = b
                first = t
              }
            }
            if (hit && !pivot) {
              const route = wrapPair(p, anchor, hit, rope)
              if (route && visible(route.at(-1), anchor, boxes, owner)) [pivot, elbow2 = null] = route
              else detach()
            } else if (hit) detach()
          }
          fixedLength = pivot
            ? pivot.distanceTo(elbow2 || anchor) + (elbow2 ? elbow2.distanceTo(anchor) : 0)
            : 0
        }
        const activeLength = rope - fixedLength
        if (anchor && !takeoff && activeLength < 1.2) detach()
        tension = integrate(p, v, force, dt, takeoff ? null : pivot || anchor, activeLength, winch)
        if (anchor) {
          if (tension > 20 && old === 0 && age > 0.1) {
            catchPulse = 0.32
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
      collide(move, sprint)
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
      const step = (v.length() * dt) / (wall ? 1.78 : 1.42 + clamp((v.length() - 4) / 11, 0, 1) * 1.25)
      gait = (gait + step * 0.5) % 1
      stepCycle += step
      if (stepCycle >= 1) {
        stepCycle %= 1
        fx(wall ? 'scrape' : p.z > 488 ? 'wood' : p.y > 4 ? 'roof' : 'step')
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
    swingFrame = damp(
      swingFrame,
      anchor && !pull && !input.aim && input.auto && lookTimer <= 0 ? 1 : 0,
      9,
      dt,
    )
    const cinema = input.intensity * (1 - aimBlend) * (1 - perch)
    target.addScaledVector(right, cinema * clamp(v.dot(right) * 0.042, -0.6, 0.6))
    target.y += cinema * (clamp(v.y * 0.021, -0.84, 0.39) + (glide ? 0.28 : 0))
    const fall = cinema * clamp(-v.y / 43, 0, 1) * clamp(nearGround / 20, 0, 1)
    if (!input.aim && !ground && !wall && input.auto && lookTimer <= 0) {
      target.addScaledVector(fwd, cinema * Math.min(0.56, 0.012 * planar(v)))
      target.addScaledVector(
        right,
        cinema * (anchor ? -0.28 * hand * Math.min(1, age * 3) : glide ? 0.29 * bank : 0),
      )
    }
    target.y +=
      0.17 * swingFrame * cinema +
      0.39 -
      0.68 * perch -
      0.19 * impact -
      (crouch ? 0.65 : 0) -
      0.46 * fall
    target.addScaledVector(right, 0.48 * perch + 0.22 * bank * +!ground + 0.59 * aimBlend)
    const origin = p.clone()
    origin.y += crouch ? -0.32 : 0.22
    const offset = target.clone().sub(origin)
    let max = 1
    for (const b of floorBoxes) max = Math.min(max, cast(origin, offset, b, 0.13))
    target.copy(origin).addScaledVector(offset, Math.max(0, max - 0.012))
    const dist = T.MathUtils.lerp(
      ((ground ? 3.85 : wall ? 4.18 : 3.38) +
        factor * 0.66 -
        0.65 * swingFrame * cinema -
        1.51 * perch +
        0.38 * load +
        (flip ? -0.36 : 0) +
        0.63 * fall +
        (glide ? 0.9 : 0)) *
        input.distance,
      2.12,
      aimBlend,
    )
    const delta = direction
      .clone()
      .multiplyScalar(-dist)
      .addScaledVector(right, 0.66 * perch)
    const sideBoom =
      wall && input.auto && !input.aim && lookTimer <= 0
        ? wall.normal.clone().multiplyScalar(Math.max(0, 2.55 - delta.dot(wall.normal)))
        : V()
    wallOut.lerp(sideBoom, 1 - Math.exp(-dt * 12))
    if (!input.aim && lookTimer <= 0) delta.add(wallOut)
    delta.y += (crouch ? -0.22 : 0.35) * (1 - aimBlend) + 1.35 * fall - 0.83 * swingFrame * cinema
    max = 1
    for (const b of floorBoxes) max = Math.min(max, cast(target, delta, b, 0.14))
    boom = snap && dt === 0 && time === 0 ? max : Math.min(max, damp(boom, max, 4.8, dt))
    delta.multiplyScalar(Math.max(0.045, boom - 0.018))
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
    const kick = input.effects && !input.aim ? shake * cinema : 0
    const wide =
      57 +
      6 * fall +
      cinema * (factor * 15 + (pull ? 9 : 0) + Math.max(0, perfect) * 7) -
      7 * load -
      3 * perch
    camera.fov = damp(camera.fov, input.aim ? 44 : wide, input.aim ? 22 : 6, dt)
    camera.updateProjectionMatrix()
    const focus = target.addScaledVector(fwd, 0.89)
    if (input.aim) focus.copy(camera.position).add(direction)
    camera.position.y += kick * Math.cos(time * 71)
    camera.lookAt(focus)
    camRoll = damp(
      camRoll,
      input.aim || !input.auto
        ? 0
        : (anchor ? hand * (0.023 + 0.075 * Math.min(1, tension / 77)) : 0) -
            bank * (ground ? 0.018 : 0.074),
      6,
      dt,
    )
    camera.rotateZ(camRoll * cinema + kick * 0.09 * Math.sin(57 * time))
    camera.updateMatrixWorld()
  }
  function state() {
    return {
      p,
      v,
      time,
      ground,
      glide,
      sliding,
      crouch,
      release,
      catchPulse,
      chain,
      gait,
      brake,
      wave,
      launchWindow,
      nearGround,
      contacts: floorBoxes,
      preview: locked || preview,
      locked,
      wall,
      runWall,
      feedback: notice > 0 ? feedback : '',
      pull,
      refresh,
      perfect,
      flip,
      completed,
      variety,
      clearance,
      spiral,
      spinHand,
      spool,
      trick,
      swing: !!anchor,
      rope,
      anchor,
      takeoff,
      pivot,
      elbow2,
      fixedLength,
      webContacts: boxes,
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
      both:
        !!anchor &&
        !pull &&
        (!!input.keys.ShiftLeft ||
          !!input.keys.ShiftRight ||
          tension > 66 ||
          (rope > 43 && age > 0.35 && v.y < -5)),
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
    reconstruct(frame) {
      animate({ ...frame, replay: true, effects: false }, 0, true)
    },
    visit(x, y, z, angle, framing = 0.08) {
      reset(true)
      p.set(x, y, z)
      yaw = facing = angle
      pitch = framing
      renderPrev.copy(p)
      refreshArea()
      boom = 1
      updateCamera(0, true)
    },
    street() {
      reset(true)
    },
    cancel() {
      input.hold = input.fire = input.wave = input.cycle = input.aim = false
      slings = null
      jumpBuffer = charge = load = 0
      pressed = false
    },
    get state() {
      return state()
    },
    tick(dt) {
      const k = input.keys
      const mult = (input.aim ? (anchor || !ground ? 0.69 : 0.56) : 1) * input.sensitivity
      const horizontal = (+!!k.ArrowRight - +!!k.ArrowLeft) * dt * 2.23
      const vertical = (+!!k.ArrowDown - +!!k.ArrowUp) * dt * 1.57
      yaw += input.mx * 0.003 * mult + horizontal
      pitch = clamp(pitch + input.my * 0.00245 * mult * (input.invert ? -1 : 1) + vertical, -1.37, 1.39)
      const manual = !!(horizontal || vertical || input.mx || input.my)
      if (manual || input.aim) lookTimer = 1.45
      input.mx = input.my = 0
      refreshArea()
      if (manual) {
        locked = null
        previewTime = 0
      }
      if (manual || input.aim) updateCamera(0, true)
      aimHit = input.aim ? locked || exact() : null
      post = findPerch(p, dir(yaw), boxes)
      carry += Math.min(0.2, dt)
      while (carry >= H - 1e-9) {
        step(H)
        carry -= H
      }
      nearGround = p.y - floorHeight()
      for (const b of floorBoxes)
        if (b.y <= p.y && p.x >= b.x0 && p.x <= b.x1 && p.z >= b.z0 && p.z <= b.z1)
          nearGround = Math.min(nearGround, p.y - b.y - 1.01)
      updateCamera(dt)
      if (input.aim || !input.assist) aimHit = locked || exact()
      if (!anchor && !input.aim && input.assist && time >= previewTime) {
        preview = query(dir(yaw), +!!k.KeyD - +!!k.KeyA, 'web')
        previewTime = time + 0.095
      }
      const snap = ground || wall || input.aim || anchor || p.distanceToSquared(renderPrev) > 2.5
      visual.copy(p)
      if (!snap) visual.lerp(renderPrev, 1 - clamp(carry / H, 0, 1))
      if (wall && world.pick && !wall.corner) {
        const n = wall.normal
        const direction = v.clone().normalize()
        let relief = 0
        for (const lead of [-0.22, 0, 0.22, 0.48]) {
          const origin = p.clone().addScaledVector(n, 0.57).addScaledVector(direction, lead)
          const trim = world.pick(origin, n.clone().multiplyScalar(-0.92), p)
          if (trim && trim.normal.dot(n) > 0.9) {
            const depth = trim.point.clone().sub(p).dot(n) + 0.318
            relief = Math.max(relief, depth * (1 - Math.abs(lead) * 0.8))
          }
        }
        wall.relief = damp(wall.relief || 0, Math.min(relief, 0.55), 28, dt)
        visual.addScaledVector(n, wall.relief)
      }
      mode = animate({ ...state(), p: visual }, dt)
      world.update(camera, p, time)
    },
  }
}
