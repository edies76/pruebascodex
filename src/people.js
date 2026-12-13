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
  const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.82 })
  async function load(name, i) {
    const bytes = Uint8Array.from(atob(CITY_ASSETS[name]), (c) => c.charCodeAt(0))
    const asset = await gltf.parseAsync(bytes.buffer, '')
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
      actors.push({ node, mixer, actions, owner: null, kind: i })
    }
  }
  const ready =
    typeof CITY_ASSETS === 'undefined'
      ? Promise.resolve()
      : Promise.all(
          ['Casual_Female', 'Casual2_Male', 'Suit_Male', 'Casual3_Female', 'Worker_Male'].map(load),
        )
  let last = 0
  function update(rows, p, t) {
    const dt = Math.min(0.15, t - last)
    last = t
    const close = rows
      .filter((a) => a.dist < 42 * 42)
      .sort((a, b) => a.dist - b.dist)
      .slice(0, software ? Math.min(8, actors.length) : actors.length)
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
      const passing = Math.abs(a.z - p.z) < 3.7 && Math.abs(a.x - p.x) < 0.94 && p.y < 2.8
      if (passing && !a.yieldTo) {
        const toward = Math.sign(a.x - p.x) || side
        const candidate = a.x + toward * 1.03
        a.yieldTo =
          Math.abs(candidate - lane) < 8.6 || Math.abs(candidate - lane) > 12.25
            ? a.x - toward * 1.03
            : candidate
      }
      if (!passing && a.dist > 18) a.yieldTo = null
      const targetX = a.yieldTo ?? a.x
      a.footX = T.MathUtils.damp(a.footX ?? a.x, targetX, passing ? 7 : 3, dt)
      const stepping = Math.abs(a.footX - targetX) > 0.1
      node.position.set(a.footX, 0.226, a.z)
      const watch = a.dist < 36,
        angle = stepping
          ? (Math.sign(targetX - a.footX) * Math.PI) / 2
          : watch
            ? Math.atan2(p.x - a.footX, p.z - a.z)
            : a.heading
      const delta = angle - node.rotation.y
      node.rotation.y += Math.atan2(Math.sin(delta), Math.cos(delta)) * (1 - Math.exp(-dt * 8))
      const action = stepping
        ? 'Walk'
        : watch
          ? a.kind % 2
            ? 'Victory'
            : 'Idle'
          : a.running
            ? 'Run'
            : a.idle
              ? 'Idle'
              : 'Walk'
      if (actor.current !== actions[action]) {
        actor.current?.fadeOut(0.23)
        const next = actions[action]
        next.reset().fadeIn(0.22).play()
        next.time = a.offset % next.getClip().duration
        next.timeScale = action === 'Walk' ? 1.13 : action === 'Run' ? 1.32 : 1
        actor.current = next
      }
      mixer.update(dt)
    }
    return lookup
  }
  return { ready, update }
}
