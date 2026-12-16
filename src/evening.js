import * as T from 'three'
export const night = { value: 1 }
// RGB holds bounced light from stationary shop windows, pendants and street lamps.
// Alpha encodes the occlusion around building footprints. One texel per metre.
export function indirectMap(buildings, lit) {
  const n = 1024,
    data = new Uint8Array(n * n * 4)
  for (let i = 3; i < data.length; i += 4) data[i] = 255
  function patch(x, z, w, d, range, power, r, g, b, contact = false) {
    const ix = x + 512,
      iz = z + 512
    for (let y = Math.max(0, Math.floor(iz - d - range)); y <= Math.min(1023, iz + d + range); y++)
      for (let j = Math.max(0, Math.floor(ix - w - range)); j <= Math.min(1023, ix + w + range); j++) {
        const t =
          Math.max(0, Math.abs(j + 0.5 - ix) - w) ** 2 + Math.max(0, Math.abs(y + 0.5 - iz) - d) ** 2
        if (t > range * range) continue
        const k = (y * n + j) * 4,
          v = power * (1 - Math.sqrt(t) / range) ** 2
        if (contact) data[k + 3] = Math.min(data[k + 3], 255 - v * 164)
        else {
          data[k] = Math.min(255, data[k] + v * r)
          data[k + 1] = Math.min(255, data[k + 1] + v * g)
          data[k + 2] = Math.min(255, data[k + 2] + v * b)
        }
      }
  }
  for (const b of buildings)
    if (b.base < 7) {
      patch(b.x, b.z, b.w / 2, b.d / 2, 4, 1, 0, 0, 0, true)
      patch(b.x, b.z, b.w / 2, b.d / 2, 9, 0.83, 255, 104, 40)
    }
  for (const [x, y, z, w] of lit) if (y === 6.4 && w === 1) patch(x, z, 0, 0, 13, 0.83, 246, 180, 117)
  for (const z of [24, 30, 36]) patch(19, z, 1, 1, 6, 0.9, 239, 139, 72)
  patch(-26, -67, 1, 1, 11, 1, 46, 207, 255)
  const map = new T.DataTexture(data, n, n)
  map.minFilter = map.magFilter = T.LinearFilter
  map.needsUpdate = true
  return { value: map }
}
export const fogGLSL = `
 uniform float night;
 vec3 mist(vec3 col,vec3 d){
 float depth=dot(d,d);
 vec3 haze=mix(vec3(.54,.579,.682),vec3(.038,.088,.167),night);
 return mix(col,haze,1.-exp(-depth*mix(.00000275,.0000055,night)));
 }`
const wallVertex = `
 attribute float design;
 varying vec2 grid;
 varying vec3 wp,axis,tint;
 varying float family,seed;
 void main(){
  vec3 sz=vec3(instanceMatrix[0].x,instanceMatrix[1].y,instanceMatrix[2].z);
  wp=(instanceMatrix*vec4(position,1.)).xyz;
  axis=normal;
  seed=fract(dot(instanceMatrix[3].xz,vec2(.3187,.0643)));
  family=design;
  vec2 face=abs(normal.x)>.5?vec2(-position.z*normal.x,sz.z):vec2(position.x*normal.z,sz.x);
  vec2 cells=max(vec2(1.),floor(vec2(face.y/(family==2.?2.78:3.17),sz.y/3.67)+.5));
  grid=(vec2(face.x,position.y)+.5)*cells;
  tint=mix(vec3(.77),sqrt(instanceColor),.37);
  gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
 }`
export function elevations(maps, full) {
  return new T.ShaderMaterial({
    uniforms: maps,
    defines: full ? { DETAIL: 1 } : {},
    vertexShader: wallVertex,
    fragmentShader:
      fogGLSL +
      `
 uniform sampler2D fronts,stoneMap,stoneNR,roofMap,skyMap;
 varying vec2 grid;
 varying vec3 wp,axis,tint;
 varying float family,seed;
 float hash(vec2 s){ vec3 a=fract(s.xyx*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
 void main(){
 vec3 D=wp-cameraPosition,R=reflect(normalize(D),axis);
 float a=clamp(dot(axis,vec3(-.06,.212,-.967)),0.,1.);
 vec3 C;
 if(abs(axis.y)>.5){
  C=(.13+.63*texture2D(stoneMap,wp.xz*.092).rgb)*tint*mix(vec3(1.),vec3(.084,.152,.276),night);
 }else{
  // Aligned columns, stagger each run of four storeys to break light repetition.
  bool glass=family==2.;
  vec2 period=vec2(6.,4.);
  float band=hash(vec2(floor(grid.y*.25),seed));
  vec2 g=grid/period;
  vec2 uv=fract(g+vec2(floor(6.*band)/6.,0.));
  vec2 start=vec2(.002,.005), extent=vec2(.496,.442);
  if(family==0.)start.y=.553;
  if(family==1.){start=vec2(.535,.554);extent=vec2(.466,.443);}
  if(glass){start=vec2(.002,.084);extent=vec2(.496,.414);}
  if(family==3.){start=vec2(.507,.042);extent=vec2(.49,.45);}
  vec2 delta=extent/period;
  vec3 base=textureGrad(fronts,start+uv*extent,dFdx(grid)*delta,dFdy(grid)*delta).rgb;
  base*=base;
  float lamp=smoothstep(.058,.324,base.r-base.b*1.33);
  float pane=glass?1.:smoothstep(.006,.073,base.b-base.r*.86);
  float rand=hash(floor(grid)+seed*628.);
  float warm=lamp*(.14+1.9*rand)*mix(.28,1.53,smoothstep(.16,.81,band));
  if(rand>.87&&pane>.7&&base.r>.038&&base.g>.047){
    base=mix(base,base.bgr*vec3(1.65,1.17,.71),.88);warm+=.83;
  }
  vec3 light=mix(vec3(.97,1.16,1.39)+vec3(1.39,.69,.201)*a,vec3(.136,.247,.421)+a*.069,night);
  float sky=smoothstep(-.25,.31,R.y+.08*sin(R.x*26.+R.z*18.));
  vec3 refl=mix(vec3(.085,.139,.202),vec3(.52,.68,.85),sky);
  refl=mix(refl,mix(vec3(.013,.026,.047),vec3(.044,.113,.213),sky),night);
  #ifdef DETAIL
   vec3 n=texture2D(stoneNR,wp.xy*.21+wp.zy*.12).rgb-.5;
   light*=1.+(n.r+n.g)*.42;
   float dist=30./max(.17,dot(R,axis));
   float h=texture2D(roofMap,.5+(wp.xz+R.xz*dist)/1280.).r*255.;
   float openSky=smoothstep(h-4.,h,wp.y+R.y*dist);
   vec2 pos=vec2(abs(axis.x)>.5?wp.z+dist*R.z:wp.x+dist*R.x,wp.y+dist*R.y);
   vec3 image=texture2D(fronts,vec2(.001,.089)+.39*fract(pos/21.)).rgb;
   vec2 sceneUV=vec2(.51+atan(R.x,-R.z)*.159,.508+asin(max(0.,R.y))*.318);
   vec3 horizon=texture2D(skyMap,sceneUV).rgb*mix(vec3(.65,.77,.91),vec3(.036,.087,.175),night);
   refl=mix(image*mix(.76,.38,night),refl*.67+horizon*.47,openSky);
  #endif
  C=base*tint*light*(1.22+seed*.36);
  C+=base*warm*(.85+night*.94);
  C+=refl*pane*(.12+.47*rand+.44*pow(1.-max(0.,dot(axis,R)),3.))*(1.-lamp);
  C+=glass?base*vec3(.032,.15,.22)*band:vec3(0.);
  C*=.76+.24*smoothstep(3.,42.,wp.y);
  C+=vec3(.146,.06,.018)*night*max(0.,1.-abs(wp.y-4.)*.16);
 }
 gl_FragColor=vec4(mist(C,D),1.);
 #include <colorspace_fragment>
 }`,
  })
}
export function vitrines(maps) {
  return new T.ShaderMaterial({
    uniforms: maps,
    vertexShader: `
 varying vec3 wp,st;
 void main(){
 wp=(instanceMatrix*vec4(position,1.)).xyz;
 float side=abs(normal.x);
 float width=mix(instanceMatrix[0].x,instanceMatrix[2].z,side);
 float cell=(.5+position.x*normal.z-position.z*normal.x)*floor(width/12.+.5);
 st=vec3(cell,clamp((wp.y-.52)/3.08,0.,1.),floor(dot(instanceMatrix[3].xz,vec2(.15,.47)))+normal.x+2.*normal.z);
 gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
 }`,
    fragmentShader:
      fogGLSL +
      `
 varying vec3 wp,st; uniform sampler2D windows;
 void main(){
 vec3 d=wp-cameraPosition;
 vec2 uv=vec2(fract(st.x),.25*(mod(floor(st.x)+st.z,4.)+.012+.976*st.y));
 vec3 c=textureGrad(windows,uv,dFdx(st.xy)*vec2(1.,.25),dFdy(st.xy)*vec2(1.,.25)).rgb;
 c=c*(1.18+.5*night)+vec3(.025,.045,.077)*(1.-night*.88);
 gl_FragColor=vec4(mist(c,d),1.);
 #include <colorspace_fragment>
 }`,
  })
}
// Depth-tested halos, plus a mirrored highlight stretching away from each car.
export function spill(scene, lit) {
  const dots = lit.filter((a) => a[1] === 6.4 || a[1] === 4.98 || a[1] > 115)
  const slots = dots.length + 480,
    xyz = new T.BufferAttribute(new Float32Array(slots * 3), 3),
    rgb = new T.BufferAttribute(new Float32Array(slots * 3), 3)
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', xyz)
  geo.setAttribute('hue', rgb)
  const cloud = new T.Points(
    geo,
    new T.ShaderMaterial({
      uniforms: { night },
      depthWrite: false,
      transparent: true,
      blending: T.AdditiveBlending,
      vertexShader: `attribute vec3 hue;varying vec3 c;uniform float night;void main(){vec4 p=modelViewMatrix*vec4(position,1.);float dist=-p.z; c=hue*night*(1.-smoothstep(65.,198.,dist)); gl_PointSize=clamp(1650./max(1.,dist),1.,154.);gl_Position=projectionMatrix*p; if(dist>198.||night==0.)gl_Position.w=-1.;}`,
      fragmentShader: `varying vec3 c;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(c,max(0.,1.-d)*(.24*exp(-4.*d)+.75*exp(-21.*d)));}`,
    }),
  )
  cloud.frustumCulled = false
  scene.add(cloud)
  let i = 0
  for (const [x, y, z] of dots) {
    xyz.setXYZ(i, x, y - 0.12, z)
    rgb.setXYZ(i++, 1, 0.56, 0.239)
  }
  const begin = i
  return {
    reset() {
      i = begin
    },
    car(x, y, z, front) {
      if (i >= slots) return
      xyz.setXYZ(i, x, y, z)
      rgb.setXYZ(i++, front ? 0.75 : 1, front ? 0.87 : 0.036, front ? 1 : 0.002)
    },
    flush() {
      geo.setDrawRange(0, i)
      xyz.needsUpdate = rgb.needsUpdate = true
    },
  }
}
// On integrated/CPU rendering work in display space. UV scale, face tint and
// distance extinction are interpolated from eight corners instead of recomputed
// at every sample. The glass/lighting pattern is in the local texture.
export function economical(maps) {
  return new T.ShaderMaterial({
    uniforms: maps,
    vertexShader: `
 attribute float design; uniform float night;
 varying vec2 grid,origin,width;
 varying vec3 shade;
 varying float fog;
 void main(){
  vec3 sz=vec3(instanceMatrix[0].x,instanceMatrix[1].y,instanceMatrix[2].z);
  vec3 wp=(instanceMatrix*vec4(position,1.)).xyz;
  vec2 face=abs(normal.x)>.5?vec2(-position.z*normal.x,sz.z):vec2(position.x*normal.z,sz.x);
  vec2 cells=max(vec2(1.),floor(vec2(face.y/(design==2.?2.78:3.17),sz.y/3.67)+.5));
  float seed=fract(dot(instanceMatrix[3].xz,vec2(.3187,.0643)));
  grid=((vec2(face.x,position.y)+.5)*cells+vec2(floor(seed*6.),0.))/vec2(6.,4.);
  origin=vec2(.002,.553);width=vec2(.496,.442);
  if(design==1.){origin=vec2(.535,.554);width=vec2(.466,.443);}
  if(design==2.){origin=vec2(.002,.084);width=vec2(.496,.414);}
  if(design==3.){origin=vec2(.507,.042);width=vec2(.49,.45);}
  float key=max(0.,dot(normal,vec3(-.052,.212,-.976)));
  shade=mix(vec3(1.01,1.08,1.22)+vec3(.6,.34,.18)*key,vec3(.413,.603,.878)+.085*key,night);
  shade*=.84+.19*seed+.13*smoothstep(0.,96.,wp.y);
  if(abs(normal.y)>.5){origin.x=-1.;shade*=sqrt(instanceColor)*.87;}
  vec3 d=wp-cameraPosition;
  fog=1.-exp(-dot(d,d)*mix(.000003,.0000065,night));
  gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
 }`,
    fragmentShader: `
 uniform float night;uniform sampler2D fronts;
 varying vec2 grid,origin,width;
 varying vec3 shade; varying float fog;
 void main(){
 vec3 c=shade;
 if(origin.x>=0.){
  vec2 uv=fract(grid);
  uv.x=fract(uv.x+floor(fract(floor(grid.y)*.3726)*6.)*(1./6.));
  vec3 t=textureGrad(fronts,origin+uv*width,dFdx(grid)*width,dFdy(grid)*width).rgb;
  float lamp=smoothstep(.09,.43,t.r-t.b);
  c=t*(shade+lamp*night*vec3(1.04,.78,.38));
 }
 gl_FragColor=vec4(mix(c,mix(vec3(.752,.786,.852),vec3(.206,.319,.464),night),fog),1.);
 }`,
  })
}
// High profiles only. Reflect the observer and both camera axes about y=0.
// Sample that projection in road space so banking the camera preserves alignment.
export function rainMirror(road) {
  const cam = new T.PerspectiveCamera(),
    up = new T.Vector3(),
    target = new T.Vector3()
  const vp = new T.Matrix4(),
    map = new T.WebGLRenderTarget(1, 1, { depthBuffer: true })
  const uniforms = road.material.uniforms
  uniforms.mirror = { value: map.texture }
  uniforms.mirrorVP = { value: vp }
  uniforms.wet = { value: 0 }
  return (r, scene, eye, level) => {
    const f = night.value && level >= 2 ? 1 - T.MathUtils.smoothstep(eye.position.y, 8, 23) : 0
    uniforms.wet.value = f
    if (!f) return
    map.setSize(level === 3 ? 784 : 464, level === 3 ? 448 : 256)
    cam.position.copy(eye.position)
    cam.position.y *= -1
    eye.getWorldDirection(target)
    target.y *= -1
    up.set(0, 1, 0).applyQuaternion(eye.quaternion)
    up.y *= -1
    cam.up.copy(up)
    cam.lookAt(target.add(cam.position))
    cam.projectionMatrix.copy(eye.projectionMatrix)
    cam.updateMatrixWorld()
    vp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)
    const saved = r.getRenderTarget(),
      auto = r.shadowMap.autoUpdate
    r.shadowMap.autoUpdate = false
    road.visible = false
    r.setRenderTarget(map)
    try {
      r.render(scene, cam)
    } finally {
      r.setRenderTarget(saved)
      road.visible = true
      r.shadowMap.autoUpdate = auto
    }
  }
}
// Light footprints attached to the actual bumpers. One draw for moving traffic.
export function headlights(scene) {
  const stamp = new T.InstancedMesh(
    new T.PlaneGeometry().rotateX(-Math.PI / 2),
    new T.ShaderMaterial({
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      uniforms: { night },
      vertexShader: `varying vec2 st;varying vec3 colorV;
 void main(){st=uv; colorV=instanceColor; gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 st;varying vec3 colorV;uniform float night;
 void main(){
 float t=st.y,u=abs(st.x-.5);
 float beams=exp(-pow(abs(u-.123)*mix(5.,18.,t),2.));
 gl_FragColor=vec4(colorV,night*beams*.51*smoothstep(.01,.47,t)*(1.-smoothstep(.55,1.,t)));
 }`,
    }),
    260,
  )
  stamp.setColorAt(0, new T.Color(0xffffff))
  stamp.count = 0
  stamp.frustumCulled = false
  scene.add(stamp)
  const m = new T.Object3D(),
    color = new T.Color()
  return {
    start() {
      stamp.count = 0
      stamp.visible = !!night.value
    },
    add(a, x, z) {
      if (!night.value || a.parked || stamp.count > 257) return
      for (const s of [-1, 1]) {
        const len = s > 0 ? 6.94 : 2.45
        const shift = a.lane * s * (2.21 * a.length + len * 0.38)
        m.position.set(x + (a.z ? 0 : shift), 0.023, z + (a.z ? shift : 0))
        m.scale.set(5, 1, len)
        m.rotation.y = a.z ? (a.lane * s > 0 ? 0 : Math.PI) : a.lane * s * Math.PI * 0.5
        m.updateMatrix()
        stamp.setColorAt(stamp.count, color.set(s > 0 ? 0xbadfff : a.v < 0.4 ? 0xff2411 : 0xbd1713))
        stamp.setMatrixAt(stamp.count++, m.matrix)
      }
    },
    end() {
      if (stamp.count) stamp.instanceColor.needsUpdate = stamp.instanceMatrix.needsUpdate = true
    },
  }
}
