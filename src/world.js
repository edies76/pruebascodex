import { wheelGeometry } from './coachwork.js'
import { occluders } from './visibility.js'
import {
  rainMirror,
  headlights,
  economical,
  night,
  indirectMap,
  elevations,
  vitrines,
  spill,
} from './evening.js'
import { avenue } from './avenue.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { landmarks } from './landmarks.js'
import { drive, fleet, green, coaches } from './traffic.js'
import { districts } from './quarters.js'
import { architectureIndex } from './spatial.js'
import { branches, canopy } from './foliage.js'
import { citizens } from './people.js'
import { dressCity } from './architecture.js'
import { lowTrim, roofMap, loadedMaps, surfaceMaps, skyGLSL } from './materials.js'
import * as T from 'three'
import { V } from './hero.js'
let seed = 22787
function rand() {
  seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
  return seed / 4294967296
}
const choose = (arr) => arr[Math.floor(rand() * arr.length)]
const sun = V(-0.052, 0.212, -1).normalize()
const noise = `
float hash(vec2 x){
 vec3 v=fract(vec3(x.xyx)*.1031);
 v+=dot(v,v.yzx+33.33);
 return fract((v.x+v.y)*v.z);
}
float noise(vec2 p){
 vec2 a=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(a),hash(a+vec2(1,0)),f.x),mix(hash(a+vec2(0,1)),hash(a+vec2(1)),f.x),f.y);
}
float cloud(vec2 p){
 return noise(p)*.53+noise(p*2.1)*.26+noise(p*4.3)*.135+noise(p*9.7)*.07;
}
`
function makeSky(scene) {
  const sky = new T.Mesh(
    new T.SphereGeometry(1610, 32, 16),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: { ...surfaceMaps(), sun: { value: sun }, time: { value: 0 } },
      vertexShader: `varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:
        skyGLSL +
        `
   varying vec3 v;uniform vec3 sun;uniform float time;
   void main(){
    vec3 d=normalize(v);float a=max(0.,dot(d,sun));
    vec3 sky=daylight(d)*vec3(.89,.86,.85);
    if(night<.5){sky+=vec3(.53,.135,.031)*pow(a,90.)+vec3(.55,.38,.12)*pow(a,1100.);
    sky=mix(sky,vec3(1.,1.,.93),smoothstep(.99969,.99972,a));}
    gl_FragColor=vec4(sky,1.);
    #include <colorspace_fragment>
   }`,
    }),
  )
  scene.add(sky)
  sky.renderOrder = 10
  return sky
}
const box = new T.BoxGeometry(),
  obj = new T.Object3D(),
  color = new T.Color()
function setInstance(mesh, i, x, y, z, w, h, d, c, rot = 0) {
  obj.position.set(x, y, z)
  obj.scale.set(w, h, d)
  obj.rotation.set(0, rot, 0)
  obj.updateMatrix()
  mesh.setMatrixAt(i, obj.matrix)
  if (c != null) mesh.setColorAt(i, color.set(c))
}
function batch(scene, arr, material, geometry = box, cast = true) {
  const mesh = new T.InstancedMesh(geometry, material, arr.length)
  arr.forEach((a, i) => setInstance(mesh, i, ...a))
  mesh.castShadow = cast
  mesh.receiveShadow = true
  scene.add(mesh)
  return mesh
}
export function createWorld(software = false) {
  seed = 22787
  if (software)
    for (const x of Object.values(surfaceMaps())) if (x.value?.isTexture) x.value.anisotropy = 1
  const scene = new T.Scene(),
    sky = makeSky(scene)
  scene.background = new T.Color(0xffd6b3)
  scene.fog = new T.FogExp2(0xbabfcb, 0.00165)
  const hemi = new T.HemisphereLight(0xd1e2ff, 0x9293a7, 1.56),
    light = new T.DirectionalLight(0xffcca1, 4.6)
  scene.add(hemi, light, light.target)
  light.castShadow = true
  light.shadow.mapSize.set(2048, 2048)
  Object.assign(light.shadow.camera, {
    left: -127,
    right: 127,
    bottom: -127,
    top: 127,
    near: 1,
    far: 570,
  })
  light.shadow.normalBias = 0.1
  light.shadow.bias = -0.00019
  const ground = new T.Mesh(
    new T.PlaneGeometry(976, 1118).rotateX(-Math.PI / 2).translate(0, 0, -25),
    null,
  )

  const quickRoad = new T.ShaderMaterial({
    uniforms: { ...surfaceMaps() },
    vertexShader:
      'varying vec3 wp;void main(){wp=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 wp; uniform sampler2D roadMap,roadNR,indirectMap,windows;uniform float night,wet;uniform sampler2D mirror;uniform mat4 mirrorVP;
    void main(){
      vec2 a=abs(mod(wp.xz+vec2(40.,48.),vec2(80.,96.))-vec2(40.,48.));
      float u=min(a.x,a.y),v=max(a.x,a.y);
      vec3 grain=texture2D(roadMap,wp.xz*.24).rgb;
      vec3 c=(vec3(.045,.047,.062)+grain*.41)*(1.-.52*smoothstep(6.9,8.4,u));
      if(u<7.6){
       if(v>12.){
        if(abs(u-.14)<.063)c+=vec3(.46,.26,.038);
        if((abs(u-3.55)<.078&&fract(v/6.)<.46)||abs(u-7.3)<.106)c+=.21;
       }else if(v>8.&&fract(u*.84)>.48)c+=.28;
       if(abs(v-12.8)<.2)c+=.22;
      }
      vec3 delta=wp-cameraPosition;
      vec4 gi=texture2D(indirectMap,.5+wp.xz/1024.);
      if(night>.5){
       vec3 rough=texture2D(roadNR,wp.xz*.24).rgb;
       vec3 d=normalize(delta);
       vec2 p=wp.xz+vec2(3.1,2.8)*d.xz/max(.09,-d.y);
       vec3 lamp=texture2D(indirectMap,.5+(p+rough.rg*1.13)/1024.).rgb;
       vec3 reflection=texture2D(windows,p*.061+(rough.rg-.5)*.11).rgb;
       c=c*(vec3(.096,.16,.298)+gi.rgb*1.67);
       float fres=.13+.81*pow(1.-max(.0,-d.y),3.);
       float film=clamp(1.13-.81*rough.b,.18,.87);
       vec3 reflected=vec3(.036,.086,.186)+lamp*(.48+2.54*reflection);
       if(wet>.001){
         vec4 clip=mirrorVP*vec4(wp,1.);
         vec2 uv=.5+.5*clip.xy/clip.w;
         uv+=(rough.rg-.5)*vec2(.024,.148);
         vec3 sampleColor=texture2D(mirror,clamp(uv,.002,.998)).rgb;
         reflected=mix(reflected,2.1*sampleColor+lamp*.18,wet);
       }
       c+=fres*film*reflected;

      }
      gl_FragColor=vec4(mix(c*gi.a,mix(vec3(.49,.53,.6),vec3(.038,.088,.167),night),1.-exp(-dot(delta,delta)*.000006)),1.);
      #include <colorspace_fragment>
    }`,
  })
  const lowRoad = new T.ShaderMaterial({
    uniforms: quickRoad.uniforms,
    vertexShader: quickRoad.vertexShader,
    fragmentShader: quickRoad.fragmentShader
      .replace(
        'vec3 rough=texture2D(roadNR,wp.xz*.24).rgb;',
        'vec3 rough=vec3(grain.r*2.1,grain.b*2.7,.83);',
      )
      .replace(
        'vec3 reflection=texture2D(windows,p*.061+(rough.rg-.5)*.11).rgb;',
        'vec3 reflection=.46*grain;',
      )
      .replace('if(wet>.001)', 'if(false)'),
  })
  ground.material = quickRoad
  ground.receiveShadow = true
  scene.add(ground)
  const sea = new T.Shape()
  sea.moveTo(-1600, -1600)
  sea.lineTo(-1600, 1600)
  sea.lineTo(1600, 1600)
  sea.lineTo(1600, -1600)
  sea.closePath()
  const land = new T.Path()
  land.moveTo(-487, -533)
  land.lineTo(487, -533)
  land.lineTo(487, 583)
  land.lineTo(-487, 583)
  land.closePath()
  sea.holes.push(land)
  const water = new T.Mesh(
    new T.ShapeGeometry(sea).rotateX(-Math.PI / 2),
    new T.ShaderMaterial({
      uniforms: { ...surfaceMaps(), wind: { value: 0 } },
      vertexShader:
        'varying vec3 wp;void main(){wp=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:
        noise +
        skyGLSL +
        `
     varying vec3 wp;uniform float wind;
     void main(){
      vec2 q=wp.xz*vec2(.61,3.4)+vec2(.38,-.77)*wind;
      vec3 N=normalize(vec3(noise(q)-.5,4.,noise(q*1.84+wind)-.5));
      vec3 D=normalize(wp-cameraPosition),R=reflect(D,N);
      vec3 C=mix(vec3(.012,.113,.137),daylight(R),.16+.56*pow(1.-abs(dot(D,N)),4.));
      C=mix(C,C*vec3(.35,.51,.67),night);C+=vec3(1.,.68,.34)*pow(max(dot(R,normalize(vec3(-.052,.212,-1.))),0.),190.);
      gl_FragColor=vec4(mix(C,mix(vec3(.53,.61,.71),vec3(.04,.087,.157),night),smoothstep(230.,1100.,length(wp-cameraPosition))),1.);
      #include <colorspace_fragment>
     }`,
    }),
  )
  water.position.y = -1
  scene.add(water)
  const obstacles = [],
    buildings = [],
    blocks = [],
    styles = [],
    decor = [],
    fine = [],
    wood = [],
    crowns = [],
    lit = [],
    indoors = []
  const retail = [],
    greens = [],
    ambient = [],
    streetSigns = []
  const stone = [0xac9282, 0xc3a989, 0x887c79, 0x9f9389],
    brick = [0x9e5440, 0x8d5346, 0x724039, 0x915645],
    steel = [0x334156, 0x50627a, 0x607787, 0x414754]
  const add = (x, y, z, w, h, d, c, r = 0) => decor.push([x, y, z, w, h, d, c, r])
  const detail = (...args) => fine.push(args)
  const solid = (x, z, w, d, base, y, kind = 'solid') =>
    obstacles.push({
      x,
      z,
      w,
      d,
      base,
      y,
      kind,
      x0: x - w / 2,
      x1: x + w / 2,
      z0: z - d / 2,
      z1: z + d / 2,
    })
  const shrub = (x, z, h) => {
    solid(x, z, 0.25, 0.25, 0, h * 0.68, 'tree')
    wood.push([x, h * 0.34, z, 0.25, h * 0.68, 0.25, 0x524336])
    ambient.push([x, 0.219, z, 3.25, 1, 3.72, 0xffffff])
    const hue = choose([0x7aae45, 0x9eac42, 0x597e42, 0xc69834, 0xc46524])
    for (let k = 0; k < 4; k++)
      crowns.push([
        x + rand() * 2.52 - 1.26,
        h * (0.58 + rand() * 0.31),
        z + rand() * 2.52 - 1.26,
        h * (0.21 + 0.05 * (k % 2)),
        h * (0.184 + rand() * 0.15),
        h * (0.29 - 0.035 * (k % 3)),
        hue,
        rand() * 6,
      ])
  }
  function tower(x, z, w, d, base, h, style, c, far = false) {
    const cafe = x === 26.15 && z === 29.2 && !far
    if (cafe) {
      blocks.push([x, (h + 4.94) / 2, z, w, h - 4.94, d, c])
      styles.push(style)
    }
    if (!far && !base && x < -90) {
      c = [0x904d3e, 0x765444, 0x874234, 0xba8563][Math.abs(Math.floor(z + x)) % 4]
    }
    if (!far && !base && x > 125) {
      c = [0x467681, 0x375675, 0x556979][Math.abs(Math.floor(z * x)) % 3]
    }
    if (!far && !base && x > 80 && z < 0)
      c = [0x234057, 0x204967, 0x256368, 0x416573][Math.floor(Math.abs(x + z)) % 4]
    if (!far && !base && x > 80 && z > 96)
      c = [0xc39477, 0xbd9977, 0x92584a, 0xbfb5a6][Math.floor(Math.abs(x + z)) % 4]
    const y = base + h
    if (!cafe) blocks.push([x, base + h / 2, z, w, h, d, c])
    if (!cafe) styles.push(style)
    if (far) return
    buildings.push({
      x,
      z,
      w,
      d,
      base: cafe ? 4.94 : base,
      y,
      x0: x - w / 2,
      x1: x + w / 2,
      z0: z - d / 2,
      z1: z + d / 2,
    })
    const trim = style > 2 ? 0x39465a : style === 0 ? 0x885e4c : 0xa99c8c
    add(x, y - 0.53, z, w + 0.56, 0.76, d + 0.56, trim)
    for (const s of [-1, 1]) {
      add(x + s * (w / 2 - 0.14), y + 0.29, z, 0.32, 0.65, d, trim)
      if (base !== 72 || s !== -1) add(x, y + 0.29, z + s * (d / 2 - 0.14), w, 0.65, 0.32, trim)
    }
    if (style === 1 || style === 4) {
      for (let k = -1; k <= 1; k += 2) {
        for (let j = 0; j < 5; j++) {
          const xx = (j - 2) * (w / 4 - 0.15),
            zz = (j - 2) * (d / 4 - 0.15)
          add(x + xx, base + h * 0.5, z + k * (d / 2), 0.53, h + 1, 0.65, trim)
          add(x + k * (w / 2), base + h * 0.5, z + zz, 0.65, h + 1, 0.53, trim)
        }
      }
    }
    if (style === 0 || style === 2) {
      for (let k = 9; k < h - 2; k += 14) add(x, base + k, z, w + 0.41, 0.39, d + 0.41, trim)
      if (rand() > 0.48) {
        let side = choose([-1, 1]),
          sx = x + side * (w / 2 + 0.7)
        for (let k = 6; k < h - 4; k += 7) {
          detail(sx, base + k, z, 1.46, 0.16, 5.6, 0x39373c)
          detail(sx + side * 0.68, base + k + 0.9, z, 0.08, 0.1, 5.6, 0x302932)
          for (let j = -2; j <= 2; j++)
            detail(sx + side * 0.68, base + k + 0.45, z + j * 1.29, 0.08, 1, 0.08, 0x363340)
        }
      }
    }
    if (cafe) {
      rand()
      rand()
    }
    if (!base && !cafe) {
      retail.push([x, 2.19, z, w + 0.24, 4.4, d + 0.24, 0x475367])
      add(x, 0.45, z, w + 0.46, 0.54, d + 0.46, 0x242938)
      add(x, 3.99, z, w + 0.62, 0.94, d + 0.62, 0x233040)
      for (let k of [-1, 1]) {
        streetSigns.push([x + k * (w / 2 + 0.333), 4.01, z, 6.8, 0.78, 1, 0xffffff, (k * Math.PI) / 2])
        streetSigns.push([x, 4.01, z + k * (d / 2 + 0.333), 6.8, 0.78, 1, 0xffffff, k > 0 ? 0 : Math.PI])
      }
      add(x, 4.61, z, w + 1, 0.42, d + 1, trim)
      for (let k = -1; k <= 1; k += 2) {
        const shop = choose([0xaa2533, 0x256057, 0xb28449, 0x272d40])
        detail(x + k * (w / 2 + 0.92), 3.54, z, 2, 0.28, d * 0.62, shop)
        for (let j = -2; j <= 2; j++) {
          detail(x + k * (w / 2 + 0.18), 2.1, z + d * j * 0.205, 0.28, 4.22, 0.39, trim)
          detail(x + w * j * 0.204, 2.1, z + k * (d / 2 + 0.18), 0.39, 4.22, 0.28, trim)
        }
        lit.push([x + k * (w / 2 + 0.22), 3.08, z, 0.12, 0.15, d * 0.59, 0xffcc85])
      }
    }
  }
  function roof(x, z, w, d, y) {
    const n = 1 + Math.floor(rand() * 4)
    for (let k = 0; k < n; k++) {
      let a = x + (rand() - 0.5) * w * 0.64,
        b = z + (rand() - 0.5) * d * 0.64
      solid(a, b, 3.7, 2.68, y, y + 1.46)
      add(a, y + 0.68, b, 3.7, 1.35, 2.68, 0x898689)
      detail(a, y + 1.38, b, 2.84, 0.08, 2.12, 0x303441)
      for (let j = 0; j < 5; j++) detail(a + j * 0.51 - 1.02, y + 1.46, b, 0.11, 0.06, 2, 0x636269)
    }
    if (rand() < 0.25) {
      const a = x + w * 0.25,
        b = z + d * 0.22
      solid(a, b, 4.4, 4.4, y, y + 7.92)
      for (const j of [-1, 1])
        for (const k of [-1, 1]) detail(a + j * 1.42, y + 1.7, b + k * 1.42, 0.23, 3.5, 0.23, 0x423632)
      wood.push([a, y + 5.3, b, 2.42, 4.6, 2.42, 0x875945])
      for (let k = 0; k < 4; k++) wood.push([a, y + 3.3 + k * 1.33, b, 2.5, 0.13, 2.5, 0x352a2a])
      wood.push([a, y + 7.72, b, 2.73, 0.36, 2.73, 0x384354])
    }
  }
  function park(x, z) {
    add(x, 0.23, z, 55, 0.3, 69, 0x617d47)
    add(x, 0.43, z, 5, 0.1, 69, 0xbfac91)
    add(x, 0.43, z, 55, 0.1, 5, 0xbfac91)
    for (let j = 0; j < 30; j++)
      shrub(
        x + choose([-1, 1]) * (4 + rand() * 21),
        z + choose([-1, 1]) * (4 + rand() * 28),
        4 + rand() * 7,
      )
  }
  function lobby(x, z, w, d, h, style, c) {
    tower(x, z, w, d, 6.1, h - 6.1, style, c)
    indoors.push({ x, z, w, d })
    solid(x, z, 3.8, 3.8, 0, 5.95)
    add(x, 0.19, z, w, 0.18, d, 0x92816c)
    for (let i = -5; i <= 5; i++) {
      detail(x + (w * i) / 11, 0.283, z, 0.026, 0.012, d, 0x4f4742)
      detail(x, 0.283, z + (d * i) / 11, w, 0.012, 0.029, 0x4f4742)
    }
    for (let s of [-1, 1]) {
      for (let side of [-1, 1]) {
        let px = x + s * w * 0.335,
          pz = z + side * d * 0.38
        solid(px, pz, 1.68, 1.68, 0, 1.09)
        add(px, 0.65, pz, 1.68, 0.74, 1.68, 0xdfc69e)
        add(px, 1.03, pz, 1.6, 0.11, 1.6, 0x362d32)
        for (let i = 0; i < 5; i++)
          greens.push([
            px + 0.41 * Math.sin(i * 4),
            1.66,
            pz + 0.41 * Math.cos(i * 4),
            0.44,
            0.71 + 0.12 * (i % 3),
            0.43,
            0x447036,
            i,
          ])
        ambient.push([px, 0.3, pz, 3.86, 1, 3.86, 0xffffff])
      }
      for (let k = -2; k <= 2; k++) {
        const a = x + s * (w / 2 - 1),
          b = z + k * (d / 5)
        solid(a, b, 0.84, 1, 0, 5.7)
        add(a, 0.61, b, 1.16, 0.79, 1.31, 0x453e42)
        detail(a, 5.25, b, 1.06, 0.23, 1.24, 0xbf914e)
        lit.push([a - 0.402 * s, 3.07, b, 0.03, 3.8, 0.076, 0xffcb72])
      }
      for (const k of [-1, 1]) {
        add(x, 4.87, z + k * (d / 2 - 0.24), 9, 1.21, 0.49, 0x242834)
        streetSigns.push([x, 4.87, z + k * (d / 2 + 0.025), 7, 0.82, 1, 0xffdc9a, k > 0 ? 0 : Math.PI])
      }
    }
    add(x, 5.9, z, w, 0.36, d, 0x78695b)
    for (let k = -2; k <= 2; k++) {
      for (let s of [-1, 1]) {
        add(x + s * (w / 2 - 1), 3, z + k * (d / 5), 0.78, 5.6, 1, 0xb5a276)
        solid(x + k * (w / 5), z + s * (d / 2 - 1), 1, 0.78, 0, 5.8)
        add(x + k * (w / 5), 3, z + s * (d / 2 - 1), 1, 5.6, 0.78, 0xb5a276)
        if (k !== 0) {
          const a = x + s * w * 0.28,
            b = z + 5 * k
          solid(a, b, 4.21, 1.26, 0, 1.14)
          add(a, 0.46, b, 3.78, 0.25, 1.16, 0x302836)
          add(a, 0.73, b, 4.25, 0.34, 1.34, 0x995343)
          add(a, 1.03, b + 0.54 * Math.sign(k), 4.25, 0.71, 0.28, 0x753e33)
          for (let j of [-1, 1]) add(a + 1.98 * j, 0.96, b, 0.28, 0.44, 1.34, 0x824031)
          ambient.push([a, 0.305, b, 6, 1, 2.6, 0xffffff])
        }
      }
      lit.push([x, 5.66, z + k * 5, w * 0.88, 0.15, 0.38, 0xffe4b2])
    }
    add(x, 0.43, z, 5.1, 0.27, 5.1, 0x32313d, 0.78)
    add(x, 3, z, 1.27, 5.65, 1.27, 0x23374d, 0.78)
    for (let k = 0; k < 6; k++) lit.push([x, 1.02 + k * 0.55, z, 3.24, 0.042, 3.24, 0xffd693, k * 0.31])
    for (let i of [-1, 1])
      for (let j of [-1, 1])
        lit.push([x + w * 0.31 * i, 5.69, z + d * 0.31 * j, 0.12, 0.14, 8, 0xffda92])
    for (let k = 0; k < 6; k++) add(x, 1 + k * 0.55, z, 3.2, 0.17, 3.2, 0xbe884c, k * 0.31)
  }
  // Keep the original random stream for landmarks and traffic. Roll back
  // the complete parcel, including its roof furniture and collision shapes.
  const parcel = [
    blocks,
    styles,
    buildings,
    decor,
    fine,
    obstacles,
    retail,
    streetSigns,
    lit,
    ambient,
    wood,
    greens,
    crowns,
  ]
  const gardens = []
  for (let i = -6; i < 6; i++)
    for (let j = -6; j < 6; j++) {
      const x = i * 80 + 40,
        z = j * 96 + 48
      add(x, 0.1, z, 64, 0.21, 80, 0x9e9694)
      for (const s of [-1, 1])
        for (let k = -1; k <= 1; k++) {
          if (rand() > 0.22) shrub(x + s * 29, z + k * 24, 5 + rand() * 3)
          const a = x + s * 31,
            b = z + k * 31 + 4
          if (k === 0) {
            solid(a, b + 5, 1.12, 0.81, 0, 2.1)
            solid(a, b + 8, 0.82, 0.91, 0, 2.49)
            add(a, 1.1, b + 5, 1.1, 1.76, 0.79, 0x3c5455)
            detail(a, 2.02, b + 5, 1.19, 0.17, 0.97, 0x303c44)
            add(a, 1.25, b + 8, 0.79, 2.2, 0.89, 0x902c28)
            detail(a, 2.4, b + 8, 0.93, 0.17, 1.01, 0xc04c36)
          }
          if (k === -1 && (i + j) % 2 === 0) {
            const cx = a - s * 1.54,
              cz = b + 6
            solid(cx, cz, 2.34, 0.87, 0.2, 1.16, 'bench')
            for (const side of [-1, 1]) add(cx + side * 0.91, 0.45, cz, 0.15, 0.5, 0.8, 0x293442)
            for (let n = -2; n <= 2; n++) add(cx, 0.69, cz + 0.17 * n, 2.34, 0.14, 0.146, 0xa8643c)
            for (let n = 0; n < 2; n++) add(cx, 0.88 + n * 0.19, cz - 0.38, 2.34, 0.16, 0.12, 0x884936)
          }
          if (k === -1) {
            detail(a, 4.72, b - 7, 0.37, 0.99, 0.48, 0x1f2225)
            solid(a, b - 7, 0.16, 0.16, 0.2, 6.02, 'pole')
            add(a, 3.02, b - 7, 0.14, 6, 0.14, 0x3e4449)
            lit.push([a, 4.98, b - 6.74, 0.2, 0.2, 0.065, 0xff3a1f])
            detail(a, 3.75, b - 7, 0.18, 0.4, 1.9, 0x166545)
          }
          solid(a, b, 0.16, 0.16, 0.21, 6.53, 'pole')
          add(a, 3.23, b, 0.14, 6.48, 0.14, 0x353a40)
          detail(a + s * 0.89, 6.47, b, 1.92, 0.12, 0.23, 0x414753)
          lit.push([a + s * 1.61, 6.4, b, 1, 0.12, 0.39, 0xffdd99])
        }
      if ((i === -1 && j === -2) || (i === 2 && j === 0) || (rand() < 0.041 && Math.abs(i) > 1)) {
        park(x, z)
        continue
      }
      const special = (i === 0 && j === -3) || (i === -2 && j === 1) || (i === 2 && j === -2)
      const split = !special && (rand() < 0.47 || Math.abs(x) < 50)
      const count = split ? 4 : 2
      for (let k = 0; k < count; k++) {
        let a = x + (split ? (k % 2 ? 1 : -1) * 13.85 : 0),
          b = z + (k < count / 2 ? -1 : 1) * 18.8
        let w = (split ? 25 : 51) - rand() * 2,
          d = 34 - rand() * 3
        let style = choose([0, 0, 1, 2, 2, 3, 4]),
          c = choose([brick, stone, stone, steel, steel][style])
        let h = Math.round(
          (22 + rand() ** 1.65 * 94 + (style >= 3 ? 21 : 0)) * (Math.abs(i) > 3 ? 0.7 : 1),
        )
        if (j >= 1 && i >= 1 && !special) h = 14 + Math.round(h * 0.28)
        if (j >= 0 && i < -1 && !special) h = 19 + Math.round(h * 0.42)
        if (j < 0 && i >= 1 && !special) h = Math.round(h * 1.3 + 18)
        if (i === -1 && j === 0 && k === 1) {
          h = 61
          style = 1
        }
        if (i === 0 && j === 0 && k === 0) h = 112
        if (i === 0 && j === -1 && k === 2) h = 118
        if (i === -1 && j === -1 && k === 3) h = 96
        if (i === 0 && j === -2 && k === 0) {
          for (let t = 0; t < 5; t++)
            tower(
              a,
              b,
              25 - t * 4,
              32 - t * 5,
              t === 0 ? 0 : 108 + (t - 1) * 11,
              t === 0 ? 108 : 11,
              1,
              0xcaa766,
            )
          solid(a, b, 0.72, 0.72, 152, 174)
          add(a, 163, b, 0.72, 22, 0.72, 0xd2a563)
          lit.push([a, 174, b, 0.95, 0.85, 0.95, 0xff6d33])
          continue
        }
        if (i === -2 && j === 1 && k === 0) {
          tower(a, b, 49, 34, 0, 38, 0, 0x9d5036)
          continue
        }
        if (special && k === 0) {
          for (let t = 0; t < 5; t++)
            tower(
              a,
              b,
              49 - t * 8,
              34 - t * 5,
              t === 0 ? 0 : 112 + (t - 1) * 14,
              t === 0 ? 112 : 14,
              1,
              0xc2ad8b,
            )
          solid(a, b, 0.94, 0.94, 168, 198)
          add(a, 183, b, 0.94, 30, 0.94, 0xb69263)
          lit.push([a, 198, b, 1.3, 1, 1.3, 0xff253d])
          continue
        }
        const central = Math.abs(x) < 50
        const keep =
          special ||
          (central && Math.abs(b) < 40) ||
          (i === 1 && j === 1 && k === 0) ||
          (i === -1 && j === 0 && k === 3)
        const vacant =
          !keep &&
          (central
            ? Math.abs(a) > 30 && (b < 0 || Math.abs(b) < 80 || k < 2)
            : (k + 3 * i + 5 * j + 100) % count === 0)
        const mark = vacant && parcel.map((list) => list.length)
        if (
          (i === 0 && j === -1 && k === 2) ||
          (i === -1 && j === 0 && k === 3) ||
          (i === 1 && j === 1 && k === 0)
        )
          lobby(a, b, w, d, h, style, c)
        else tower(a, b, w, d, 0, h, style, c)
        roof(a, b, w, d, h)
        if (vacant) {
          parcel.forEach((list, n) => (list.length = mark[n]))
          gardens.push([a, b, w, d])
        }
      }
    }
  const citySeed = seed
  for (const [x, z, w, d] of gardens) {
    add(x, 0.213, z, w, 0.02, d, 0x78994d)
    add(x, 0.231, z, w, 0.02, 3.8, 0xcbb999)
    add(x, 0.231, z, 3.8, 0.02, d, 0xcbb999)
    for (const sign of [-1, 1])
      for (const side of [-1, 1]) {
        shrub(x + sign * (w * 0.5 - 4), z + side * (d * 0.5 - 4), 4 + rand() * 3)
      }
  }
  seed = citySeed
  for (let i = 0; i < 700; i++) {
    const side = choose([-1, 1]),
      k = rand() < 0.5
    tower(
      k ? side * (660 + rand() * 360) : rand() * 2000 - 1000,
      k ? rand() * 2000 - 1000 : side * (760 + rand() * 330),
      22 + rand() * 25,
      24 + rand() * 26,
      0,
      26 + rand() * 117,
      choose([1, 3]),
      choose(stone),
      true,
    )
  }
  tower(0, 63, 32, 12, 72, 5, 3, 0x35485a)
  for (let k of [-1, 1]) {
    add(k * 15, 37, 63, 2, 74, 10, 0x817971)
    solid(k * 15, 63, 2, 10, 0, 72)
    solid(k * 7.3, 58.32, 5.2, 1.15, 77, 77.62)
  }
  // Reserve the entire last row for the harbour, without changing the RNG stream of the avenue.
  for (const data of [
    decor,
    fine,
    wood,
    crowns,
    lit,
    greens,
    ambient,
    retail,
    streetSigns,
    blocks,
    buildings,
    obstacles,
  ])
    for (let i = data.length - 1; i >= 0; i--) {
      const z = data[i].z ?? data[i][2]
      const x = data[i].x ?? data[i][0]
      if ((z > 484 && z < 610) || (Math.abs(x + 26.15) < 13.55 && Math.abs(z + 66.8) < 18.42)) {
        data.splice(i, 1)
        if (data === blocks) styles.splice(i, 1)
      }
    }
  for (const [i, [x, y, z]] of blocks.entries()) {
    if (Math.abs(z) > 560 || Math.abs(x) > 480) continue
    if (x > 80 && z < 0) styles[i] = 3 + Number(i % 3 === 0)
    if (x < -80 && z > 0) styles[i] = i % 3 ? 0 : 1
    if (x > 80 && z > 96) styles[i] = i % 2 ? 0 : 2
  }
  for (const [i, [x, , z]] of blocks.entries()) {
    const design = [0, 1, 3, 2, 2][styles[i]]
    styles[i] =
      x === -26.15 && z === 29.2
        ? 3
        : x === -26.15 && z === -29.2
          ? 1
          : x === 26.15 && Math.abs(z) === 29.2
            ? 2
            : design
  }
  const cafe = districts(scene, buildings, add, solid, lit, greens, ambient, wood, software)
  dressCity(buildings, add, detail, lit, greens, solid)
  // River skyline, including a distant spire in the principal avenue.
  for (let j = 0; j < 28; j++) {
    const x = 42 * (j - 14)
    tower(x, -689 - (j % 3) * 27, 38, 36, 0, 69 + ((j * 57) % 100), 2, 0x72788c, true)
  }
  for (let k = 0; k < 6; k++)
    tower(1, -657, 60 - k * 10, 57 - k * 9, k ? 164 + (k - 1) * 15 : 0, k ? 15 : 164, 1, 0x918b85, true)
  tower(1, -657, 3, 3, 239, 38, 1, 0x836552, true)
  for (const b of buildings) {
    if (b.base !== 0 || b.y > 78 || Math.floor(b.x * b.z) % 3 === 0) continue
    for (let j = 0; j < 4; j++) {
      const x = b.x - b.w * 0.34 + j * b.w * 0.225
      add(x, b.y + 0.36, b.z1 - 2, b.w * 0.213, 0.7, 1.77, 0x786f67)
      wood.push([x, b.y + 1.49, b.z1 - 2, 0.117, 2.34, 0.117, 0x68463d])
      crowns.push([x, b.y + 2.91, b.z1 - 2, 1.69, 2.04, 1.72, 0x697e39, j * 1.37])
    }
  }
  landmarks(scene, software, buildings, add, solid, lit, greens, ambient, wood)
  const exhibit = avenue(scene, buildings, solid, add, lit, ambient, greens, software)
  const sites = scene.children.filter((e) => e.userData.range)
  for (const m of sites) {
    m.matrixAutoUpdate = false
    m.updateMatrix()
  }
  const geo = box.clone()
  geo.setAttribute('design', new T.InstancedBufferAttribute(new Float32Array(styles), 1))
  surfaceMaps().roofMap = { value: roofMap(buildings) }
  surfaceMaps().indirectMap = indirectMap(buildings, lit)
  quickRoad.uniforms.indirectMap = surfaceMaps().indirectMap
  const fullFacade = elevations(surfaceMaps(), true),
    fast = economical(surfaceMaps())
  const walls = batch(scene, blocks, fullFacade, geo)
  const basic = new T.MeshLambertMaterial()
  const simple = lowTrim()
  const cladding = new T.MeshLambertMaterial()
  cladding.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, surfaceMaps())
    shader.vertexShader =
      'varying vec3 vWorld;varying vec3 vAxis;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n vWorld=(instanceMatrix*vec4(position,1.)).xyz;vAxis=normal;',
      )
    shader.fragmentShader =
      'uniform float night;uniform sampler2D stoneMap,indirectMap; varying vec3 vWorld; varying vec3 vAxis;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
    vec2 pos=vWorld.xz*abs(vAxis.y)+vWorld.xy*abs(vAxis.z)+vWorld.zy*abs(vAxis.x);
    vec3 detail=texture2D(stoneMap,pos*.192).rgb;
    outgoingLight*=.65+detail*1.15;
    outgoingLight+=vec3(.19,.065,.012)*max(0.,1.-length(vWorld-vec3(21.,3.5,30.))*.114);
    if(vAxis.y>.9&&vWorld.y<.5&&vWorld.z<485.){
      if(vWorld.y>.34) outgoingLight+=vec3(.057,.075,.031);
      else {
      vec2 a=abs(mod(vWorld.xz+vec2(40.,48.),vec2(80.,96.))-vec2(40.,48.));
      vec4 gi=texture2D(indirectMap,.5+vWorld.xz/1024.);
      outgoingLight=(outgoingLight+night*gi.rgb*(.07+detail*.28))*(.5+.5*gi.a);
      vec2 joint=abs(fract(pos*.63)-.5);
      outgoingLight*=.59+.41*smoothstep(.004,.018,min(joint.x,joint.y));
      outgoingLight*=mix(1.,.48,smoothstep(9.,14.,min(a.x,a.y)));
     }
    }
    #include <opaque_fragment>
   `,
      )
  }
  const structures = batch(scene, decor, cladding)
  const details = batch(scene, fine, basic, box, false)
  const trunks = batch(scene, wood, basic, new T.CylinderGeometry(1, 1, 1, 8))
  const branchData = wood.filter((a) => a[3] === 0.25 && a[4] > 2)
  const forks = batch(scene, branchData, basic, branches(), false)
  const tree = canopy()
  const leaves = batch(scene, crowns, tree.material, tree.geometry, true)
  const windows = batch(scene, retail, vitrines(surfaceMaps()))
  const foliage = batch(scene, greens, tree.material, tree.geometry)
  const shade = batch(
    scene,
    ambient,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader:
        'varying vec2 p;void main(){p=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',
      fragmentShader:
        'varying vec2 p;void main(){gl_FragColor=vec4(.01,.01,.023,.63*(1.-smoothstep(.19,.49,length(p))));}',
    }),
    new T.PlaneGeometry().rotateX(-Math.PI / 2),
    false,
  )
  const stores = []
  if (typeof document !== 'undefined') {
    const names = [
      'NORTH   &   CO.',
      'A T L A S',
      'CENTRAL   CAFÉ',
      'WEST   AVE',
      'M E R I D I A N',
      'UNION   MARKET',
      'HOTEL   LYRA',
      'M O N R O E',
    ]
    for (let k = 0; k < names.length; k++) {
      const c = document.createElement('canvas')
      c.width = 512
      c.height = 64
      const ctx = c.getContext('2d')
      ctx.textAlign = 'center'
      ctx.fillStyle = '#fff3d3'
      ctx.font = 'bold 44px sans-serif'
      ctx.fillText(names[k], 256, 49)
      const tex = new T.CanvasTexture(c)
      tex.colorSpace = T.SRGBColorSpace
      tex.anisotropy = 4
      const list = streetSigns.filter(
        (a) => Math.abs(Math.floor(a[0] * 32 + a[2] * 5)) % names.length === k,
      )
      stores.push([
        batch(
          scene,
          list,
          new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }),
          new T.PlaneGeometry(),
          false,
        ),
        list,
      ])
    }
  }
  const signals = []
  for (let j = lit.length - 1; j >= 0; j--)
    if (lit[j][6] === 0xff3a1f) {
      const a = lit.splice(j, 1)[0]
      signals.push(...[a, [a[0], a[1] - 0.36, a[2] - 0.53, 0.22, 0.22, 0.07, 0x21ff95]])
      add(a[0], a[1] - 0.18, a[2] - 0.26, 0.37, 0.99, 0.48, 0x1f2225)
    }
  for (const signal of signals) signal[6] = 0xffffff
  const trafficLights = batch(scene, signals, new T.MeshBasicMaterial(), box, false)
  let phase
  const lamps = batch(scene, lit, new T.MeshBasicMaterial(), box, false)
  const crowd = citizens(scene, software)
  const traffic = []
  const halos = spill(scene, lit)
  let level = 0
  const motion = population(scene, basic, crowd, software, traffic, halos)
  // Compact the visible instances before upload. Keep nearby off-screen shadow casters.
  const viewer = V(),
    frustum = new T.Frustum(),
    vp = new T.Matrix4(),
    sphere = new T.Sphere()
  const masks = occluders(buildings)
  function group(mesh, data, range) {
    const attrib = mesh.geometry.attributes.design
    const matrices = mesh.instanceMatrix.array.slice(),
      colors = mesh.instanceColor.array.slice()
    const clusters = new Map()
    for (let i = 0; i < data.length; i++) {
      const a = data[i],
        x = Math.floor(a[0] / 64),
        z = Math.floor(a[2] / 64),
        y = Math.floor(a[1] / 64),
        key = x * 4096 + z * 32 + y
      if (!clusters.has(key))
        clusters.set(key, {
          center: new T.Vector3((x + 0.5) * 64, (y + 0.5) * 64, (z + 0.5) * 64),
          items: [],
          r: 0,
        })
      const cell = clusters.get(key),
        r = Math.hypot(a[3], a[4], a[5]) * 0.5
      cell.r = Math.max(cell.r, r + 56)
      // Cull details by the second largest dimension. A thin but tall beam stays visible.
      const mid = Math.max(Math.min(a[3], a[4]), Math.min(a[4], a[5]), Math.min(a[3], a[5]))
      cell.items.push({ a, i, r, dist: 0, end: Math.max(24, mid * 134) + r })
    }
    const ordered = [],
      sortCenter = V(Infinity, 0, 0)
    let sectors = [...clusters.values()]
    const visible = []
    mesh.frustumCulled = false
    return (p, economy) => {
      if (!mesh.visible) return
      visible.length = 0
      const draw =
        range * (economy && !attrib ? (mesh === trunks ? 0.404 : mesh === leaves ? 0.47 : 0.55) : 1)
      const shadows = !economy && mesh.castShadow
      // Front to back, with a stable ordering while inside a sector.
      if (attrib && sortCenter.distanceToSquared(p) > 24 ** 2) {
        sortCenter.copy(p)
        sectors.sort((a, b) => a.center.distanceToSquared(p) - b.center.distanceToSquared(p))
      }
      for (const cell of sectors) {
        const distance = cell.center.distanceToSquared(p)
        if (distance > (draw + cell.r) ** 2) continue
        sphere.center.copy(cell.center)
        sphere.radius = cell.r
        if ((!shadows || distance > (95 + cell.r) ** 2) && !frustum.intersectsSphere(sphere)) continue
        for (const entry of cell.items) {
          let { a, r } = entry
          let dx = a[0] - p.x,
            dy = a[1] - p.y,
            dz = a[2] - p.z
          entry.dist = dx * dx + dy * dy + dz * dz
          if (
            entry.dist > (draw + r) ** 2 ||
            (economy && mesh === structures && entry.dist > entry.end ** 2)
          )
            continue
          if (
            mesh === leaves &&
            (entry.dist < 14 || viewer.distanceToSquared(sphere.center.set(a[0], a[1], a[2])) < 11)
          )
            continue
          sphere.center.set(a[0], a[1], a[2])
          sphere.radius = r
          if (
            (economy || !mesh.castShadow || entry.dist > (95 + r) ** 2) &&
            !frustum.intersectsSphere(sphere)
          )
            continue
          if (economy && (mesh === walls || mesh === structures || mesh === windows) && masks.hidden(a))
            continue
          visible.push(entry)
        }
      }
      if (attrib) {
        // A coarse key keeps full blocks near the player in front of the skyline.
        visible.sort((a, b) => (a.dist >> 10) - (b.dist >> 10))
      }
      let first = 0,
        end = visible.length
      while (first < end && ordered[first] === visible[first]) first++
      while (end > first && ordered[end - 1] === visible[end - 1]) end--
      mesh.count = visible.length
      ordered.length = mesh.count
      if (first === end) return
      for (let i = first; i < end; i++) {
        ordered[i] = visible[i]
        let e = visible[i]
        for (let j = 0; j < 16; j++) mesh.instanceMatrix.array[i * 16 + j] = matrices[e.i * 16 + j]
        for (let j = 0; j < 3; j++) mesh.instanceColor.array[i * 3 + j] = colors[e.i * 3 + j]
        if (attrib) attrib.setX(i, styles[e.i])
      }

      for (const buffer of [mesh.instanceMatrix, mesh.instanceColor, attrib]) {
        if (!buffer) continue
        buffer.addUpdateRange(first * buffer.itemSize, (end - first) * buffer.itemSize)
        buffer.needsUpdate = true
      }
    }
  }
  const groups = [
    ...stores.map(([m, list]) => group(m, list, 79)),
    group(windows, retail, software ? 155 : 247),
    group(foliage, greens, software ? 108 : 161),
    group(shade, ambient, 60),
    group(trafficLights, signals, 146),
    group(walls, blocks, software ? 640 : 925),
    group(structures, decor, software ? 158 : 216),
    group(details, fine, 116),
    group(leaves, crowns, software ? 134 : 217),
    group(trunks, wood, 181),
    group(forks, branchData, 68),
    group(lamps, lit, 136),
  ]
  // Three.js converts the panorama to a filtered PMREM lazily for standard materials.
  const env = surfaceMaps().skyMap.value.clone()
  env.mapping = T.EquirectangularReflectionMapping
  scene.environmentIntensity = 0.72
  scene.environmentRotation.y = 1.51
  walls.renderOrder = -4
  structures.renderOrder = -3
  ground.renderOrder = 1
  water.renderOrder = 2
  return {
    scene,
    reflect: rainMirror(ground),
    pick: architectureIndex([
      [decor, software ? 125 : 216, () => true],
      [fine, software ? 67 : 116, () => details.visible],
      [retail, 140, () => true],
      [lit, 78, () => true],
    ]),
    ready: Promise.all([exhibit.ready, crowd.ready, loadedMaps()]).then(() => {
      env.needsUpdate = true
    }),
    quality(q) {
      level = q
      scene.fog.color.set(night.value ? 0x385576 : 0xbabfcb)
      scene.fog.density = night.value ? 0.00234 : 0.00165
      hemi.color.set(night.value ? 0x92bcff : 0xd1e2ff)
      hemi.groundColor.set(night.value ? 0xb68879 : 0x9293a7)
      hemi.intensity = night.value ? 1.09 : 1.56
      light.color.set(night.value ? 0x9acfff : 0xffcca1)
      light.intensity = night.value ? 1.72 : 4.6
      scene.environmentIntensity = night.value ? 0.235 : 0.72
      tree.material.emissive.set(night.value ? 0x061007 : 0x141d06)
      scene.environment = q === 0 ? null : env
      const lamp = scene.getObjectByName('pendants')
      if (lamp) lamp.visible = q !== 0
      ground.material = q === 0 ? lowRoad : quickRoad
      walls.material = q === 0 ? fast : fullFacade
      structures.material = q === 0 ? simple : cladding
      if (light.shadow.mapSize.x !== (q === 3 ? 4096 : 2048)) {
        light.shadow.map?.dispose()
        light.shadow.map = null
        light.shadow.mapSize.setScalar(q === 3 ? 4096 : 2048)
      }
      details.visible = q !== 0
    },
    light,
    buildings,
    indoors,
    rooms: [cafe, ...indoors],
    greet: crowd.greet,
    obstacles,
    traffic,
    details,
    remember: motion.record,
    update(cam, p, t, frozen = false, recording = null) {
      viewer.copy(cam.position)
      if (!light.castShadow) masks.update(viewer)
      cam.updateMatrixWorld()
      frustum.setFromProjectionMatrix(vp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse))
      for (const m of sites) {
        const sphere = m.geometry.boundingSphere
        m.visible =
          p.distanceToSquared(m.position.lengthSq() ? m.position : sphere.center) < m.userData.range ** 2
      }
      for (const update of groups) update(p, !light.castShadow)
      light.target.position.copy(p)
      light.position.copy(sun).multiplyScalar(285).add(p)
      water.material.uniforms.wind.value = t
      sky.position.copy(cam.position)
      sky.material.uniforms.time.value = t
      if (phase !== green(t, true)) {
        phase = green(t, true)
        trafficLights.material.color.set(phase ? 0x36ffd4 : 0xff3d23)
      }
      exhibit.update(viewer, frustum, level)
      if (!frozen || recording) {
        motion(t, p, frustum, recording)
        halos.flush()
      }
    },
  }
}
function population(scene, material, crowd, software, traffic, halos) {
  const beams = headlights(scene)
  const bodies = fleet(scene, software),
    buses = coaches(scene, mergeGeometries)
  const contacts = new T.InstancedMesh(
    new T.PlaneGeometry().rotateX(-Math.PI / 2),
    new T.ShaderMaterial({
      depthWrite: false,
      transparent: true,
      vertexShader:
        'varying vec2 st;void main(){st=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',
      fragmentShader:
        'varying vec2 st;void main(){vec2 edge=smoothstep(vec2(.21),vec2(.5),abs(st));gl_FragColor=vec4(.01,.012,.023,.72*(1.-edge.x)*(1.-edge.y));}',
    }),
    160,
  )
  contacts.frustumCulled = false
  scene.add(contacts)
  let prevTime = 0
  const vehicles = [],
    walkers = []
  for (let i = 0; i < 320; i++)
    vehicles.push({
      z: rand() > 0.5,
      lane: choose([-1, 1]),
      axis: Math.round(rand() * 10 - 5),
      v: 7 + rand() * 7,
      offset: rand() * 900,
      c: choose([0xfcb321, 0xfbba34, 0x9b2732, 0xbdb8b2, 0x203153, 0x121526, 0x556479]),
    })
  for (const [i, a] of vehicles.entries()) {
    a.line = vehicles.filter((b) => b.lane === a.lane && b.z === a.z && b.axis === a.axis)
    a.offset = -457 + ((a.line.indexOf(a) + 0.37) * 920) / a.line.length
    a.bus = i % 17 === 4
    a.van = !a.bus && i % 9 === 5
    a.cruise = a.bus ? 9 : a.v
    a.height = a.van ? 1.39 : [1, 1.09, 0.91, 1.16][i % 4]
    a.length = a.bus ? 2.24 : a.van ? 1.16 : [1, 1.01, 0.9, 1.08][i % 4]
  }
  // Parked fleet uses the same bodywork and supports as moving vehicles.
  for (let i = -5; i <= 5; i++)
    for (let j = -4; j <= 4; j++)
      for (const lane of [-1, 1]) {
        if ((i + j + lane) % 3 === 0) continue
        vehicles.push({
          parked: true,
          z: true,
          lane,
          axis: i,
          v: 0,
          offset: lane * (j * 96 + lane * 21 + 9),
          c: [0x681723, 0x285470, 0xeddfcb, 0x414843][Math.abs(i * 7 + j) % 4],
          height: 1,
          length: 1,
        })
      }
  for (let i = 0; i < 960; i++)
    walkers.push({
      kind: i % 5,
      running: i % 7 === 2,
      idle: i % 8 === 1,
      x: (Math.floor(rand() * 10) - 5) * 80 + choose([-1, 1]) * (9.2 + rand() * 2.7),
      home: Math.floor(rand() * 10 - 5) * 96 + 48,
      v: 0.033 + rand() * 0.027,
      offset: rand() * 2,
      c: choose([0xc62e45, 0x6e98af, 0x262833, 0x343b49, 0x695d73, 0x978056]),
    })
  for (let i = 0; i < 10; i++)
    walkers.push({
      x: (i % 2 ? 1 : -1) * (9.4 + (i % 3)),
      home: 48,
      kind: i % 5,
      running: i % 4 === 0,
      idle: i === 2 || i === 3,
      v: 0.021,
      offset: 0.06 + i * 0.094,
      c: 0x35426c,
    })
  for (let k = 0; k < 5; k++)
    walkers.push({
      x: [23.7, 16, 16.7, 12.18, 12.1][k],
      home: [30, 31, 31.91, 36, 37.5][k],
      kind: k,
      idle: true,
      fixed: true,
      offset: 0,
      v: 0,
      c: 0x283745,
    })
  // Cross at the zebra stripes when the north-south lights go red.
  for (let x = -320; x <= 320; x += 80)
    for (let z = -384; z <= 384; z += 96) {
      const id = Math.abs((x / 80) * 7 + z / 96)
      walkers.push({
        x: x - 10,
        home: z + 9.55,
        kind: id % 5,
        cross: { x, id },
        offset: 0.72,
        v: 0,
        c: 0x9f714b,
      })
    }
  walkers.push({ x: 11.3, home: 30, kind: 3, customer: true, offset: 0.78, v: 0, c: 0x816342 })
  for (const w of walkers) {
    w.phone = w.idle && w.kind % 2 === 0
    if (!w.fixed && !w.cross && !w.customer && Math.abs(w.x) < 13 && w.home >= -192 && w.home <= 96)
      w.x = Math.sign(w.x) * (10.24 + 0.84 * w.offset)
  }
  // A pair of visitors surveying the armillary sphere.
  for (const [i, x, z] of [
    [0, -18, -63.7],
    [1, -18.6, -62.6],
    [2, -21, -74.6],
  ])
    walkers.push({
      x,
      home: z,
      kind: i,
      idle: true,
      fixed: true,
      offset: 0.2 * i,
      v: 0,
      c: 0x484256,
      phone: i === 2,
    })

  function pool(n, mat) {
    const m = new T.InstancedMesh(n === 1500 ? new T.IcosahedronGeometry(0.62, 0) : box, mat, n)
    m.castShadow = m.receiveShadow = true
    m.frustumCulled = false
    scene.add(m)
    return m
  }
  const wheels = new T.InstancedMesh(
    wheelGeometry(),
    new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }),
    1400,
  )
  wheels.frustumCulled = false
  scene.add(wheels)
  const cars = pool(2200, material),
    lights = pool(800, new T.MeshBasicMaterial()),
    people = pool(1500, material)
  const bounds = new T.Sphere(),
    rows = []
  // Keep the simulation untouched while scrubbing. A packed frame only
  // includes traffic and pedestrians within rendering distance of the route.
  const nearby = [],
    pedestrians = [],
    ghosts = vehicles.map((a) => ({ ...a })),
    extras = walkers.map((a) => ({ ...a }))
  const vehiclesAt = [],
    peopleAt = []
  vehicles.forEach((a, i) => (a.id = i))
  walkers.forEach((a, i) => (a.id = i))
  function record(frame) {
    const n = nearby.length * 4 + pedestrians.length * 7
    if (!frame.urban || frame.urban.length < n) frame.urban = new Float32Array(n + 48)
    let i = 0
    const data = frame.urban
    for (const a of nearby) {
      data[i++] = a.id
      data[i++] = a.offset
      data[i++] = a.v
      data[i++] = a.pitch || 0
    }
    frame.cars = i
    for (const a of pedestrians) {
      data[i++] = a.id
      data[i++] = a.x
      data[i++] = a.z
      data[i++] = a.heading
      data[i++] = +!!a.idle
      data[i++] = a.footX ?? a.x
      data[i++] = a.waveUntil || 0
    }
    frame.used = i
  }
  function restore(f) {
    vehiclesAt.length = peopleAt.length = 0
    const data = f.urban
    for (let i = 0; i < f.cars; i += 4) {
      const a = ghosts[data[i]]
      a.offset = data[i + 1]
      a.v = data[i + 2]
      a.pitch = data[i + 3]
      vehiclesAt.push(a)
    }
    for (let i = f.cars; i < f.used; i += 7) {
      const a = extras[data[i]]
      a.x = data[i + 1]
      a.z = data[i + 2]
      a.heading = data[i + 3]
      a.idle = !!data[i + 4]
      a.footX = data[i + 5]
      a.waveUntil = data[i + 6]
      peopleAt.push(a)
    }
  }
  function renderPopulation(t, p, frustum, replay) {
    if (replay) restore(replay)
    else nearby.length = pedestrians.length = 0
    let n = 0,
      j = 0,
      l = 0,
      tire = 0,
      bus = 0,
      contact = 0
    const dt = Math.min(0.2, Math.max(0, t - prevTime))
    if (!replay) {
      if (dt) drive(vehicles, t, dt, p)
      prevTime = t
    }
    beams.start()
    bodies.start()
    halos.reset()
    if (!replay) traffic.length = 0
    for (const a of replay ? vehiclesAt : vehicles) {
      const u = a.offset * a.lane,
        b = a.axis * (a.z ? 80 : 96) + (a.z ? -1 : 1) * a.lane * (a.parked ? 6.02 : 2.58)
      const x = a.z ? b : u,
        z = a.z ? u : b
      if (Math.abs(x - p.x) > (software ? 125 : 185) || Math.abs(z - p.z) > (software ? 125 : 185))
        continue
      if (!replay) nearby.push(a)
      if (!replay && Math.abs(x - p.x) < 23 && Math.abs(z - p.z) < 23 && p.y < 12) {
        const w = a.z ? (a.bus ? 2.26 : 1.91) : 4.38 * a.length,
          d = a.z ? 4.38 * a.length : a.bus ? 2.26 : 1.91
        traffic.push({
          x,
          z,
          w,
          d,
          x0: x - w / 2,
          x1: x + w / 2,
          z0: z - d / 2,
          z1: z + d / 2,
          base: 0,
          y: a.bus ? 3.05 : 1.59 * a.height,
          kind: 'car',
          vx: a.z ? 0 : a.v * a.lane,
          vz: a.z ? a.v * a.lane : 0,
        })
      }
      bounds.center.set(x, 0.84, z)
      bounds.radius = a.bus ? 5.8 : 2.95
      if (!frustum.intersectsSphere(bounds)) continue
      if ((p.x - x) ** 2 + (p.z - z) ** 2 + p.y ** 2 < 72 ** 2) {
        setInstance(
          contacts,
          contact++,
          x,
          0.032,
          z,
          3.1,
          1,
          a.length * 5.87,
          0xffffff,
          a.z ? 0 : Math.PI / 2,
        )
      }
      if (Math.abs(x - p.x) + Math.abs(z - p.z) + p.y < 68) beams.add(a, x, z)
      if (night.value && !a.parked)
        for (const side of [-0.64, 0.64])
          for (const dir of [-1, 1]) {
            const forward = a.length * 2.25 * a.lane * dir
            halos.car(x + (a.z ? side : forward), 0.74 * a.height, z + (a.z ? forward : side), dir > 0)
          }
      if (a.bus)
        for (const side of [-0.79, 0.79])
          for (const dir of [-1, 1]) {
            const forward = 4.89 * a.lane * dir
            setInstance(
              lights,
              l++,
              x + (a.z ? side : forward),
              0.75,
              z + (a.z ? forward : side),
              a.z ? 0.41 : 0.055,
              0.17,
              a.z ? 0.055 : 0.41,
              dir === 1 ? 0xffefc4 : 0xf01119,
            )
          }
      if (a.bus) {
        setInstance(
          buses,
          bus++,
          x,
          0,
          z,
          1,
          1,
          1,
          0xffffff,
          a.z ? (a.lane > 0 ? 0 : Math.PI) : (a.lane * Math.PI) / 2,
        )
        continue
      }
      const car = (dx, y, dz, w, h, d, c, m = cars) =>
        setInstance(
          m,
          m === cars ? n++ : l++,
          x + (a.z ? dx : dz * a.length),
          y * a.height,
          z + (a.z ? dz * a.length : dx),
          a.z ? w : d,
          h,
          a.z ? d : w,
          c,
        )

      if ((x - p.x) ** 2 + (z - p.z) ** 2 + p.y ** 2 > (software ? 37 : 75) ** 2) {
        car(0, 0.6, 0, 1.91, 0.67, 4.34, a.c)
        car(0, 1.21, 0, 1.66, 0.56, 2.6, 0x2e3746)
        continue
      }
      const near = (p.x - x) ** 2 + (p.z - z) ** 2 + p.y ** 2 < (software ? 15 : 26) ** 2
      bodies.car(a, x, z, near)
      if (a.van) {
        car(0, 1.66, -0.81 * a.lane, 1.83, 1.06, 3.13, a.c)
        car(0, 1.72, -2.17 * a.lane, 1.51, 0.63, 0.065, 0x1e2e3a)
        for (const s of [-1, 1]) car(s * 0.918, 1.53, -0.72 * a.lane, 0.04, 0.054, 2.87, 0xc0b18c)
      }
      if (!near) car(0, 0.53, 2.18 * a.lane, 0.87, 0.21, 0.048, 0x151720)
      if (!a.van && (a.c === 0xfcb321 || a.c === 0xfbba34))
        car(0, 1.62, 0, 0.74, 0.26, 0.34, 0xfff6cb, lights)
      for (let s of [-1, 1]) {
        if (Math.hypot(x - p.x, z - p.z, p.y) < 77)
          for (let k of [-1, 1]) {
            let dx = k * 0.916,
              dz = s * 1.34 * a.length
            obj.position.set(x + (a.z ? dx : dz), 0.345, z + (a.z ? dz : dx))
            obj.scale.setScalar(1)
            obj.rotation.set(
              (a.offset * a.lane * k) / 0.342,
              (a.z ? 0 : -Math.PI / 2) + (k < 0 ? Math.PI : 0),
              0,
              'YXZ',
            )
            obj.updateMatrix()
            wheels.setMatrixAt(tire++, obj.matrix)
          }
        car(0.944 * s, 1.052, 0.66 * a.lane, 0.212, 0.114, 0.155, a.c)
        if (near) continue
        car(0, 0.393, s * 2.19, 1.87, 0.126, 0.14, 0x292a32)
        car(0, 0.584, s * 2.18, 0.55, 0.17, 0.04, 0xead594)
        car(0.83 * s, 1.16, -0.29 * a.lane, 0.052, 0.61, 0.116, 0x171c26)
        car(s * 0.64, 0.72, a.lane * 2.19, 0.46, 0.13, 0.07, 0xffefa7, lights)
        car(s * 0.66, 0.72, -a.lane * 2.19, 0.49, 0.16, 0.07, a.v < 0.6 ? 0xff4228 : 0x931221, lights)
      }
    }
    bodies.finish()
    beams.end()
    rows.length = 0
    bounds.radius = 1.45
    for (const a of replay ? peopleAt : walkers) {
      if (!replay) {
        if (Math.abs(a.x - p.x) > 126 || Math.abs(a.home - p.z) > 166) continue
        if (a.phase === undefined) a.phase = a.offset
        const elapsed = Math.min(0.15, t - (a.previous ?? t))
        a.previous = t
        if (!a.idle && !(a.dist < 36)) a.phase += elapsed * (a.running ? 0.059 : 0.022)
        a.z = a.home + (Math.abs((a.phase % 2) - 1) - 0.5) * 70
        a.heading = a.idle ? (a.x > 0 ? -1.57 : 1.57) : a.phase % 2 < 1 ? Math.PI : 0
        if (a.fixed) {
          a.z = a.home
          a.heading = a.x > 22 ? -Math.PI / 2 : a.kind % 2 ? 0 : Math.PI
        }
        if (a.cross) {
          const clock = (t + 20 * (a.cross.id % 2)) % 40,
            sign = clock < 20 ? 1 : -1
          const u = T.MathUtils.clamp(((clock % 20) - 9.1) / 9.6, 0, 1)
          a.x = a.cross.x + sign * (u * 20 - 10)
          a.idle = u === 0 || u === 1
          a.heading = (sign * Math.PI) / 2
          a.z = a.home
        }
        if (a.customer) {
          const u = t % 25
          a.x = 11.25 + Math.min(8.88, Math.min(u, 25 - u) * 1.55)
          a.z = 29.06
          a.heading = u < 18.9 ? Math.PI / 2 : -Math.PI / 2
          a.idle = u > 5.74 && u < 19.26
        }
      }
      a.dist = (a.x - p.x) ** 2 + (a.z - p.z) ** 2 + (p.y - 1.18) ** 2
      if (a.dist > (software ? 65 : 118) ** 2) continue
      if (!replay) pedestrians.push(a)
      bounds.center.set(a.x, 1.2, a.z)
      if (frustum.intersectsSphere(bounds) || a.dist < 5) rows.push(a)
    }
    const selected = crowd.update(rows, p, t, !!replay)
    for (const a of rows) {
      if (selected.has(a)) continue
      const z = a.z
      let k = Math.sin(t * 8 + a.offset * 16)
      setInstance(people, j++, a.x, 1.39, z, 0.45, 0.68, 0.31, a.c)
      setInstance(people, j++, a.x, 1.89 + 0.03 * k, z, 0.26, 0.32, 0.26, 0xa87754)
      for (let s of [-1, 1]) {
        setInstance(people, j++, a.x + 0.112 * s, 0.66, z + k * 0.134 * s, 0.158, 0.87, 0.17, 0x242231)
        setInstance(people, j++, a.x + 0.27 * s, 1.294, z - k * 0.14 * s, 0.11, 0.56, 0.12, a.c)
      }
    }
    for (const [m, c] of [
      [buses, bus],
      [contacts, contact],
      [wheels, tire],
      [cars, n],
      [people, j],
      [lights, l],
    ]) {
      m.count = c
      for (const buf of [m.instanceMatrix, m.instanceColor])
        if (buf && c) {
          buf.clearUpdateRanges()
          buf.addUpdateRange(0, c * buf.itemSize)
          buf.needsUpdate = true
        }
    }
  }
  renderPopulation.record = record
  return renderPopulation
}
