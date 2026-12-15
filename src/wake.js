import * as T from 'three'
import { V } from './hero.js'
function wing(root, limb) {
  const g = new T.PlaneGeometry(1, 1, 16, 9),
    a = g.attributes.position
  const m = new T.ShaderMaterial({
    side: T.DoubleSide,
    transparent: true,
    depthWrite: false,
    vertexShader:
      'varying vec2 st; void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 st;
 void main(){
  float r=st.y*7.+.18*cos(st.x*56.55);
  vec2 seam=abs(fract(vec2(st.x*9.,r)+.5)-.5);
  float thread=1.-smoothstep(.015,.087,min(seam.x,seam.y));
  float edge=1.-smoothstep(0.,.042,min(st.y,1.-st.y));
  gl_FragColor=vec4(mix(vec3(.50,.72,.85),vec3(.96,1.,1.),thread),.34+.46*thread+.28*edge);
 }`,
  })
  const mesh = new T.Mesh(g, m)
  root.add(mesh)
  mesh.frustumCulled = false
  const v = V(),
    start = V(),
    end = V()
  return (s) => {
    mesh.visible = s.glide
    if (!s.glide) return
    const speed = s.v.length(),
      slack = 1 - Math.min(1, speed / 32)
    const air = 1 + 0.33 * s.bank * limb.s
    for (let i = 0; i < a.count; i++) {
      const u = g.attributes.uv.getX(i),
        w = g.attributes.uv.getY(i)
      start.lerpVectors(limb.arm.position, limb.palm.position, u)
      end.lerpVectors(limb.shin.position, limb.palm.position, u)
      v.lerpVectors(end, start, w)
      v.z +=
        Math.sin(w * Math.PI) * (0.05 + 0.074 * slack) * air +
        (0.01 + 0.028 * slack) * Math.sin(14 * u + s.time * (11 + 0.36 * speed) + limb.s) * (1 - w)
      v.y += (1 - w) * Math.sin(u * Math.PI) * (0.16 + 0.025 * Math.cos(u * 56.55))
      a.setXYZ(i, v.x, v.y, v.z)
    }
    a.needsUpdate = true
  }
}
export function wake(scene, hero) {
  const wings = hero.limbs.map((l) => wing(hero.root, l))
  const count = 110
  const points = new T.BufferGeometry(),
    attr = (k, n) => {
      const a = new T.BufferAttribute(new Float32Array(count * n), n)
      points.setAttribute(k, a)
      return a
    }
  const xyz = attr('position', 3),
    style = attr('style', 3)
  const dots = new T.Points(
    points,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: `attribute vec3 style;varying vec3 st;
 void main(){st=style;vec4 p=modelViewMatrix*vec4(position,1.);gl_PointSize=clamp(style.z*450./max(.05,-p.z),1.,43.);gl_Position=projectionMatrix*p;}`,
      fragmentShader: `varying vec3 st;void main(){
 vec2 d=gl_PointCoord-.5;
 vec3 c=st.x>.5?vec3(.94,.57,.16):vec3(.81,.74,.67);
 gl_FragColor=vec4(c,st.y*(1.-smoothstep(.03,.5,length(d*vec2(1.,1.+st.x)))));}`,
    }),
  )
  dots.frustumCulled = false
  scene.add(dots)
  const pool = Array.from({ length: count }, () => ({ p: V(), v: V(), t: 0 }))
  let index = 0,
    previous,
    prevTime = 0
  function spawn(s, n, leaf = false) {
    for (let i = 0; i < n; i++) {
      const a = pool[index++ % count],
        f = Math.random() * 6.28,
        r = 0.3 + Math.random() * 1.7
      a.p.copy(s.p)
      a.p.y -= s.wall ? 0.06 : 0.93
      a.p.x += 0.21 * Math.cos(f)
      a.p.z += 0.21 * Math.sin(f)
      a.v.set(r * Math.sin(f), 0.7 + Math.random() * 1.8, r * Math.cos(f)).addScaledVector(s.v, 0.08)
      a.t = a.life = leaf ? 0.69 : 0.34 + Math.random() * 0.34
      a.leaf = +leaf
    }
  }
  const paths = [[], [], [], []]
  const geo = new T.BufferGeometry(),
    positions = new T.BufferAttribute(new Float32Array(4 * 15 * 6), 3)
  geo.setAttribute('position', positions)
  const trail = new T.LineSegments(
    geo,
    new T.LineBasicMaterial({ color: 0xbdeaff, transparent: true, opacity: 0.38, depthWrite: false }),
  )
  trail.frustumCulled = false
  scene.add(trail)
  return (s, reset) => {
    const dt = Math.max(0, Math.min(0.15, s.time - prevTime))
    prevTime = s.time
    wings.forEach((fn) => fn(s))
    if (reset || !s.effects) {
      for (const a of pool) a.t = 0
      paths.forEach((path) => (path.length = 0))
      previous = null
    }
    if (s.effects && previous) {
      if ((s.ground && !previous.ground) || (s.wall && !previous.wall))
        spawn(s, 6 + Math.floor(s.impact * 43))
      if (
        s.p.y < 3 &&
        s.v.length() > 9 &&
        s.contacts.some((b) => b.kind === 'tree' && (b.x - s.p.x) ** 2 + (b.z - s.p.z) ** 2 < 9)
      )
        spawn(s, 2, true)
    }
    previous = s
    let j = 0
    for (const a of pool)
      if ((a.t -= dt) > 0) {
        a.v.y -= dt * (a.leaf ? 5 : 2.9)
        a.p.addScaledVector(a.v, dt)
        xyz.setXYZ(j, a.p.x, a.p.y, a.p.z)
        style.setXYZ(
          j++,
          a.leaf,
          (a.t / a.life) * (a.leaf ? 1 : 0.53),
          a.leaf ? 0.09 : 0.08 + 0.27 * (1 - a.t / a.life),
        )
      }
    dots.visible = j > 0
    points.setDrawRange(0, j)
    style.needsUpdate = xyz.needsUpdate = true
    j = 0
    const active =
      s.effects &&
      !s.aim &&
      (s.flip || s.spiral || s.diving || s.pull || s.glide || s.perfect > 0 || s.v.length() > 33)
    for (let k = 0; k < 4; k++) {
      const l = hero.limbs[k % 2],
        h = paths[k]
      if (active) {
        const pt = k < 2 ? l.palm.getWorldPosition(V()) : hero.root.localToWorld(l.boot.position.clone())
        h.unshift({ pt, t: s.time })
      }
      while (h.length > 16 || (h.length && h[h.length - 1].t < s.time - 0.21)) h.pop()
      for (let i = 1; i < h.length; i++) {
        positions.setXYZ(j++, ...h[i - 1].pt.toArray())
        positions.setXYZ(j++, ...h[i].pt.toArray())
      }
    }
    trail.visible = j > 0
    geo.setDrawRange(0, j)
    positions.needsUpdate = true
  }
}
