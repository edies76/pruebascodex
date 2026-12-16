import { commuter } from './streetwear.js'
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { clone } from 'three/addons/utils/SkeletonUtils.js'

// A small pool of fully skinned actors is reassigned as streets enter view.
// Only distant pedestrians use the very low resolution instanced silhouettes.
export function citizens(scene, software) {
  const actors = [],
    lookup = new Map()
  const gltf = new GLTFLoader()
  const shadow = new T.PlaneGeometry(1.34, 0.9).rotateX(-Math.PI / 2)
  const ambient = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader: `
 varying vec2 d;void main(){d=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `
 varying vec2 d;void main(){gl_FragColor=vec4(.032,.021,.04,.54*(1.-smoothstep(.02,.5,length(d))));}`,
  })
  const material = software
    ? new T.MeshLambertMaterial({ vertexColors: true })
    : new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.82 })
  async function load(name, i) {
    const bytes = Uint8Array.from(atob(CITY_ASSETS[name]), (c) => c.charCodeAt(0))
    const asset = await gltf.parseAsync(bytes.buffer, '')
    // Refit the oversized heads of the original low-poly meshes in bind
    // space, preserve neck attachment and average normals across UV seams.
    asset.scene.traverse((mesh) => {
      if (!mesh.isSkinnedMesh) return
      const g = mesh.geometry,
        a = g.attributes.position,
        index = g.attributes.skinIndex,
        weights = g.attributes.skinWeight
      const head = mesh.skeleton.bones.findIndex((o) => o.name === 'Head')
      const smooth = new Map(),
        keys = []
      for (let k = 0; k < a.count; k++) {
        let h = 0
        for (let j = 0; j < 4; j++)
          if (index.getComponent(k, j) === head) h += weights.getComponent(k, j)
        const x = a.getX(k),
          y = a.getY(k),
          z = a.getZ(k)
        const fist = T.MathUtils.smoothstep(Math.abs(x), 1.1, 1.32)
        const taper = 0.94 - 0.24 * h
        a.setXYZ(
          k,
          x * taper,
          y - Math.max(0, y - 2.14) * 0.28 * h + (1.98 - y) * fist * 0.24,
          z * (0.95 - 0.23 * h - 0.28 * fist),
        )
        const key = [x, y, z].map((n) => Math.round(n * 500)).join(',')
        keys[k] = key
        if (!smooth.has(key)) smooth.set(key, new T.Vector3())
      }
      g.computeVertexNormals()
      const n = g.attributes.normal,
        normal = new T.Vector3()
      for (let k = 0; k < a.count; k++) smooth.get(keys[k]).add(normal.fromBufferAttribute(n, k))
      for (let k = 0; k < a.count; k++) {
        normal.fromBufferAttribute(n, k).lerp(smooth.get(keys[k]).normalize(), 0.68).normalize()
        n.setXYZ(k, normal.x, normal.y, normal.z)
      }
      g.computeBoundingSphere()
    })
    const size = new T.Box3().setFromObject(asset.scene, true).getSize(new T.Vector3())
    for (let j = 0; j < 4; j++) {
      const model = clone(asset.scene)
      model.traverse((o) => {
        if (o.isMesh) {
          o.material = material
          o.castShadow = true
          o.frustumCulled = false
        }
      })
      model.scale.setScalar((1.67 + 0.045 * ((j + i) % 5)) / size.y)
      const node = new T.Group(),
        mixer = new T.AnimationMixer(model)
      node.add(model, new T.Mesh(shadow, ambient))
      scene.add(node)
      node.visible = false
      const actions = Object.fromEntries(asset.animations.map((c) => [c.name, mixer.clipAction(c)]))
      actors.push({ node, mixer, actions, model, owner: null, kind: i })
    }
  }
  const ready =
    typeof CITY_ASSETS === 'undefined'
      ? Promise.resolve()
      : Promise.all(
          ['Casual_Female', 'Casual2_Male', 'Suit_Male', 'Casual3_Female', 'Worker_Male'].map(load),
        )
  const detailed = []
  let last = 0
  function update(rows, p, t, replay = false) {
    const dt = replay ? 0 : Math.max(0, Math.min(0.15, t - last))
    if (!replay) last = t
    const close = rows
      .filter((a) => a.dist < (software ? 27 : 42) ** 2)
      .sort((a, b) => a.dist - b.dist)
      .slice(0, software ? Math.min(3, actors.length) : actors.length)
    for (const c of detailed) c.root.visible = false
    for (let actor of actors) {
      if (actor.owner && !close.includes(actor.owner)) {
        lookup.delete(actor.owner)
        actor.owner = null
        actor.node.visible = false
      }
    }
    for (const a of close) {
      let actor = lookup.get(a)
      if (!actor) {
        actor = actors.find((o) => !o.owner && o.kind === a.kind) || actors.find((o) => !o.owner)
        lookup.set(a, actor)
        actor.owner = a
        actor.node.rotation.y = a.heading
      }
      const { actions, node, mixer } = actor
      node.visible = true
      // Step aside within the sidewalk when the player approaches at street level.
      const lane = Math.round(a.x / 80) * 80,
        side = Math.sign(a.x - lane)
      const passing =
        !a.cross &&
        !a.customer &&
        !a.fixed &&
        Math.abs(a.z - p.z) < 3.7 &&
        Math.abs(a.x - p.x) < 0.94 &&
        p.y < 2.8
      if (passing && !a.yieldTo) {
        const toward = Math.sign(a.x - p.x) || side
        const candidate = a.x + toward * 1.03
        a.yieldTo =
          Math.abs(candidate - lane) < 8.6 || Math.abs(candidate - lane) > 12.25
            ? a.x - toward * 1.03
            : candidate
      }
      if (!passing && a.dist > 18) a.yieldTo = null
      let targetX = a.yieldTo ?? a.x
      if (!a.cross && !a.fixed && !a.customer && Math.abs(a.x) < 13 && a.z > -192 && a.z < 96)
        targetX = side * T.MathUtils.clamp(Math.abs(targetX), 10.22, 11.94)
      a.footX = T.MathUtils.damp(a.footX ?? a.x, targetX, passing ? 7 : 3, dt)
      const stepping = Math.abs(a.footX - targetX) > 0.1
      node.position.set(
        a.cross ? a.x : a.footX,
        a.cross && Math.abs(a.x - a.cross.x) < 8
          ? 0.025
          : (a.fixed || a.customer) && a.x > 13
            ? 0.3
            : 0.226,
        a.z,
      )
      const watch = !a.cross && a.dist < 36,
        angle = stepping
          ? (Math.sign(targetX - a.footX) * Math.PI) / 2
          : watch
            ? Math.atan2(p.x - a.footX, p.z - a.z)
            : a.heading
      const delta = angle - node.rotation.y
      if (replay) node.rotation.y = angle
      else node.rotation.y += Math.atan2(Math.sin(delta), Math.cos(delta)) * (1 - Math.exp(-dt * 8))
      const action = stepping
        ? 'Walk'
        : watch
          ? a.waveUntil > t
            ? 'Victory'
            : 'Idle'
          : a.running
            ? 'Run'
            : a.idle
              ? 'Idle'
              : 'Walk'
      const near = a.dist < (software ? 10 : 17) ** 2
      actor.model.visible = !near
      if (near) {
        if (!actor.person) {
          actor.person = commuter(actor.kind)
          detailed.push(actor.person)
          node.add(actor.person.root)
        }
        actor.person.root.visible = true
        actor.person.update(t, dt, a, action, watch, p, replay)
        continue
      }
      if (actor.current !== actions[action]) {
        actor.current?.fadeOut(0.23)
        const next = actions[action]
        next.reset().fadeIn(0.22).play()
        next.time = a.offset % next.getClip().duration
        next.timeScale = action === 'Walk' ? 1.13 : action === 'Run' ? 1.32 : 1
        actor.current = next
      }
      if (replay) {
        mixer.setTime(t)
        continue
      }
      actor.step = (actor.step || 0) + dt
      if (a.dist > 22 ** 2 && actor.step < 1 / 24) continue
      mixer.update(actor.step)
      actor.step = 0
      const head = node.getObjectByName('Head')
      if (head && watch) head.rotateX(-0.2 * Math.min(1, (p.y - 1) / 3))
    }
    return lookup
  }
  return {
    ready,
    update,
    greet(p, t) {
      for (const a of lookup.keys()) if (a.dist < 36) a.waveUntil = t + 1.55 + 0.15 * a.kind
    },
  }
}
