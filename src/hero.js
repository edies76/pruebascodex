import * as T from 'three'
function cat(t, a, b, c, d) {
  return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)))
}
export const V = (...v) => new T.Vector3(...v)
const pi = Math.PI,
  up = V(0, 1, 0),
  side = V(1, 0, 0)
function cloth(kind) {
  return new T.ShaderMaterial({
    uniforms: { kind: { value: kind }, studio: { value: 1 } },
    vertexShader: `
 varying vec3 n,p,q; varying vec2 tex;
 void main(){
  p=(modelMatrix*vec4(position,1.)).xyz;
  n=mat3(modelMatrix)*normal; tex=uv; q=position;
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 }`,
    fragmentShader: `
 varying vec3 n,p,q; varying vec2 tex; uniform float kind,studio;
 float grid(float a){return abs(fract(a+.5)-.5);}
 float hash(vec2 v){return fract(sin(dot(v,vec2(17.33,91.1)))*43758.5);}
 float leg(vec2 v,vec2 a,vec2 b,vec2 c){
  vec2 ab=b-a,bc=c-b;
  float l=clamp(dot(v-a,ab)/dot(ab,ab),0.,1.);
  float k=clamp(dot(v-b,bc)/dot(bc,bc),0.,1.);
  return min(length(v-a-ab*l)-.009+l*.003,length(v-b-bc*k)-.006+k*.006);
 }
 void main(){
 vec3 N=normalize(n),V=normalize(cameraPosition-p);
 float a=tex.x*6.2831853,h=tex.y,red=1.,belt=0.;
 vec2 web=vec2(tex.x*10.,h*6.);
 if(kind==1.){ // back and flanks
   float cut=abs(sin(a));
   float edge=mix(.75,.54,smoothstep(3.,3.3,a));
   edge=cos(a)>0.?.84+.08*cut:.36+.4*cut;
   red=max(smoothstep(edge-.005,edge,h),1.-smoothstep(.175,.18,h));
   belt=step(abs(h-.175),.007);
   web=vec2(tex.x*18.,h*10.);
 }else if(kind==2.){ // mask
   vec3 d=normalize(q/vec3(.106,.142,.12));
   float angle=atan(d.y-.035,d.x);
   web=vec2(angle*2.54648,acos(clamp(-d.z,-1.,1.))*3.45);
 }else if(kind==3.){
   red=0.;
 }else if(kind==4.){
   red=smoothstep(-.03,.0,cos(a)+.5-h*.9);
 }else if(kind==5.){
   web.x=tex.x*8.;
 }else if(kind==6.){
   web.x=tex.x*10.;red=smoothstep(.03,.05,h);
 }
 float u=grid(web.x),w=grid(web.y+.123*cos(6.283185*web.x));
 float d=min(u,w),aa=min(.16,.72*fwidth(d)+.002);
 float line=1.-smoothstep(.032-aa,.032+aa,d);
 if(kind>=7.)line=0.;
 vec2 weave=vec2(tex.x*122.,h*95.);
 if(kind==1.)weave*=2.25;
 if(kind==2.)weave*=1.28;
 float grain=hash(floor(weave*4.));
 float bump=sin(6.283*weave.x+sin(weave.y*6.28))*cos(6.283*weave.y);
 float fine=1.-smoothstep(.32,1.4,length(fwidth(weave)));
 float ridge=(1.-smoothstep(.0,.067,d))*red;
 vec3 dx=dFdx(p),dy=dFdy(p);
 vec3 R1=cross(dy,N),R2=cross(N,dx);
 float magnitude=dot(dx,R1);
 float height=(kind>=7.?0.:.00027*ridge)+.000083*fine*(bump+.8*grain);
 vec3 b=sign(magnitude)*(dFdx(height)*R1+dFdy(height)*R2);
 N=normalize(N-b/max(abs(magnitude),1.e-10));
 vec3 ink=vec3(.015,.012,.025);
 vec3 base=mix(vec3(.006,.029,.071),vec3(.66,.005,.017),red);
 base=mix(base,ink,max(line*red,belt)*.94);
 if(kind==1.){
 vec2 v=vec2(abs(q.x),q.y-.345)*(q.z>0.?1.:1.6);
 float logo=min(length(v*vec2(.62,.31)+vec2(0.,.008))-.017,length(v-vec2(0.,.026))-.021);
 logo=min(logo,leg(v,vec2(.01,.025),vec2(.065,.073),vec2(.125,.136)));
 logo=min(logo,leg(v,vec2(.01,.012),vec2(.10,.043),vec2(.174,.113)));
 logo=min(logo,leg(v,vec2(.01,-.004),vec2(.105,.004),vec2(.154,-.087)));
 logo=min(logo,leg(v,vec2(.01,-.021),vec2(.075,-.04),vec2(.116,-.147)));
 base=mix(base,q.z>0.?vec3(.97,.009,.015):ink,1.-smoothstep(-.001,.001,logo));
 }
 if(kind==7.)base=ink;
 if(kind==8.)base=vec3(.93,.96,1.);
 if(kind==9.)base=vec3(.69,.002,.014);
 if(kind==10.)base=vec3(.003,.004,.009);
 vec3 L=normalize(mix(vec3(.36,.56,-.87),vec3(-.86,.48,-.42),studio));
 float fres=pow(1.-max(0.,dot(N,V)),3.);
 float key=max(0.,dot(N,L));
 float sky=.5+.5*N.y;
 vec3 fill=mix(vec3(.062,.06,.104),vec3(.55,.62,.88),sky)*(1.-studio*.38);
 vec3 warm=vec3(1.,.49,.18);
 float spec=pow(max(dot(N,normalize(L+V)),0.),kind==8.?80.:24.);
 float rim=smoothstep(.14,.86,dot(N,L))*fres;
 vec3 col=base*(fill+key*warm*2.55)+warm*(spec*.87+rim*2.3);
 col+=vec3(.23,.44,.84)*(pow(max(0.,dot(N,normalize(vec3(.58,.79,.25)+V))),18.)*.09+fres*.14)*sky;
 if(kind==9.)col=vec3(.43,.006,.016)*(.58+key); if(kind==8.)col+=.42;
 if(kind==10.)col=vec3(.004,.003,.009);
 col*=.92+.21*grain+fine*(.13*bump+.34*(grain-.5));
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
 }`,
  })
}
function surface(pts, fn, segments = 48, rings = 32) {
  const g = new T.BufferGeometry(),
    pos = [],
    uv = [],
    indices = []
  for (let j = 0; j <= rings; j++) {
    const t = j / rings,
      s = t * (pts.length - 1),
      i = Math.floor(s)
    const [y, xr, zr, off] = pts[0].map((_, k) => {
      const f = (b) => pts[Math.min(pts.length - 1, Math.max(0, i + b))][k] || 0
      return cat(s - i, f(-1), f(0), f(1), f(2))
    })
    for (let k = 0; k <= segments; k++) {
      const u = k / segments,
        a = u * pi * 2
      const v = V(Math.sin(a) * xr, y, Math.cos(a) * zr + (off || 0))
      fn?.(v, a, t)
      pos.push(...v.toArray())
      uv.push(u, t)
      const b = j * (segments + 1) + k
      if (k < segments && j < rings)
        indices.push(b, b + 1, b + segments + 1, b + 1, b + segments + 2, b + segments + 1)
    }
  }
  g.setIndex(indices)
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.computeVertexNormals()
  const ns = g.attributes.normal
  for (let j = 0; j <= rings; j++) {
    const i = j * (segments + 1),
      n = V()
        .fromBufferAttribute(ns, i)
        .add(V().fromBufferAttribute(ns, i + segments))
        .normalize()
    for (const k of [i, i + segments]) ns.setXYZ(k, n.x, n.y, n.z)
  }
  return g
}
const oval = (profile) =>
  surface(
    profile.map(([t, r, z = r, off = 0]) => [t, r, z, off]),
    null,
    20,
    16,
  )
export function createHero() {
  const root = new T.Group(),
    mats = Array.from({ length: 11 }, (_, i) => cloth(i))
  function part(geo, idx, parent = root) {
    const mesh = new T.Mesh(geo, mats[idx])
    parent.add(mesh)
    mesh.castShadow = true
    return mesh
  }
  const body = part(
    surface(
      [
        [0, 0.11, 0.095, 0],
        [0.045, 0.143, 0.11, 0],
        [0.12, 0.137, 0.098, 0],
        [0.205, 0.142, 0.098, 0],
        [0.298, 0.168, 0.113, 0],
        [0.39, 0.203, 0.131, 0],
        [0.455, 0.222, 0.12, 0],
        [0.5, 0.191, 0.096, 0],
        [0.54, 0.117, 0.079, 0],
        [0.55, 0.06, 0.058, 0],
      ],
      (v, a, t) => {
        let x = Math.abs(v.x),
          y = v.y
        if (v.z > 0) {
          v.z += Math.sin(a * 2) ** 2 * 0.018 * Math.sin(t * pi) - 0.014 * Math.exp(-x * x * 1650)
          v.z += 0.012 * Math.exp(-((x - 0.09) ** 2 + (y - 0.41) ** 2) * 360)
        } else v.z -= 0.012 * Math.sin(2 * a) ** 2 + 0.008 * Math.cos(y * 73) ** 2 * (y < 0.3 ? 1 : 0)
      },
      52,
      36,
    ),
    1,
  )
  const pelvis = part(
    oval([
      [-0.114, 0.04, 0.045],
      [-0.07, 0.141, 0.102],
      [0.01, 0.158, 0.119],
      [0.064, 0.136, 0.101],
      [0.08, 0.118, 0.09],
    ]),
    3,
  )
  const neck = part(
    oval([
      [0, 0.09],
      [0.054, 0.074],
      [0.16, 0.064],
      [0.2, 0.06],
    ]),
    0,
    body,
  )
  neck.position.set(0, 0.476, 0)
  const head = part(
    surface(
      [
        [-0.143, 0.006, 0.008, -0.069],
        [-0.135, 0.045, 0.048, -0.068],
        [-0.108, 0.074, 0.081, -0.045],
        [-0.062, 0.091, 0.104, -0.022],
        [-0.02, 0.1, 0.118, -0.011],
        [0.032, 0.106, 0.124, 0],
        [0.083, 0.096, 0.112, 0.005],
        [0.121, 0.072, 0.079, 0.007],
        [0.14, 0.044, 0.048, 0.007],
        [0.146, 0.001, 0.001, 0.007],
      ],
      (v, a) => {
        if (v.z < 0) v.z -= 0.009 * Math.exp(-(v.x * v.x + (v.y + 0.034) ** 2) * 1900)
      },
      48,
      32,
    ),
    2,
    body,
  )
  head.position.set(0, 0.672, -0.027)
  for (const s of [-1, 1]) {
    for (const scale of [1, 0.76]) {
      // A curved lens follows the front of the mask
      const geo = new T.PlaneGeometry(1, 1, 22, 10),
        a = geo.attributes.position
      for (let i = 0; i < a.count; i++) {
        const t = a.getX(i) + 0.5,
          j = a.getY(i) + 0.5
        const u = (t - 0.51) * scale + 0.51
        const hi = -0.034 + 0.107 * u ** 1.4,
          lo = hi - 0.069 * Math.pow(Math.sin(u * pi), 0.64)
        const y = (hi + lo) * 0.5 + (hi - lo) * (j - 0.5) * scale
        const angle = 0.127 + 1.08 * u
        const radius = Math.sqrt(1 - ((y - 0.012) / 0.166) ** 2)
        a.setXYZ(
          i,
          s * 0.109 * Math.sin(angle) * radius,
          y,
          -0.009 + 0.2 * y - (scale == 1 ? 0.126 : 0.129) * Math.cos(angle) * radius,
        )
      }
      geo.computeVertexNormals()
      if (s < 0) {
        const idx = geo.index.array
        for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]]
        geo.computeVertexNormals()
      }
      mats[7].side = mats[8].side = T.DoubleSide
      part(geo, scale == 1 ? 7 : 8, head)
    }
  }
  const shapes = [
    oval([
      [-0.047, 0.005],
      [-0.028, 0.056],
      [0.014, 0.081, 0.082],
      [0.074, 0.082, 0.078],
      [0.137, 0.066, 0.072],
      [0.185, 0.066, 0.074],
      [0.25, 0.051, 0.056],
      [0.287, 0.043],
      [0.31, 0.006],
    ]),
    oval([
      [-0.033, 0.006],
      [0, 0.05],
      [0.063, 0.062],
      [0.11, 0.057],
      [0.175, 0.044],
      [0.24, 0.034],
      [0.265, 0.033],
      [0.277, 0.008],
    ]),
    oval([
      [-0.068, 0.01],
      [-0.033, 0.08, 0.084],
      [0.037, 0.095, 0.108],
      [0.126, 0.093, 0.113, -0.009],
      [0.207, 0.086, 0.101, -0.009],
      [0.3, 0.072, 0.084],
      [0.366, 0.059, 0.066],
      [0.414, 0.057],
      [0.45, 0.006],
    ]),
    oval([
      [-0.041, 0.006],
      [0, 0.061, 0.062],
      [0.063, 0.061, 0.07],
      [0.142, 0.066, 0.076, 0.015],
      [0.22, 0.058, 0.067, 0.018],
      [0.284, 0.043, 0.052, 0.014],
      [0.361, 0.036, 0.042],
      [0.42, 0.038],
      [0.44, 0.007],
    ]),
  ]
  const limbs = [-1, 1].map((s) => {
    let arm = part(shapes[0], 4),
      fore = part(shapes[1], 5),
      thigh = part(shapes[2], 3),
      shin = part(shapes[3], 6)
    const boot = part(
      oval([
        [-0.078, 0.01, 0.04, -0.068],
        [-0.067, 0.048, 0.133, -0.068],
        [-0.042, 0.051, 0.138, -0.068],
        [-0.017, 0.048, 0.121, -0.057],
        [0.011, 0.043, 0.076, -0.018],
        [0.047, 0.036, 0.044, 0],
      ]),
      5,
    )
    let palm = part(
      oval([
        [-0.016, 0.028, 0.022],
        [0.036, 0.045, 0.027],
        [0.083, 0.041, 0.025],
        [0.099, 0.02, 0.017],
      ]),
      5,
    )
    const fingers = []
    for (let k = 0; k < 5; k++) {
      const finger = part(
        oval([
          [-0.008, 0.006],
          [0, 0.011],
          [0.033, 0.009, 0.01, -0.004],
          [0.067, 0.008, 0.009, -0.013],
          [0.079, 0.001, 0.001, -0.018],
        ]),
        0,
        palm,
      )
      finger.position.set(s * (k - 1.5) * 0.021, k == 4 ? 0.022 : 0.08, 0)
      finger.rotation.z = s * (k == 4 ? -0.68 : (1.5 - k) * 0.12)
      finger.scale.y = [0.85, 1, 0.94, 0.73, 0.8][k]
      fingers.push(finger)
    }
    return { s, arm, fore, thigh, shin, palm, boot, fingers }
  })
  function span(obj, start, end, len, rot = 0) {
    const y = end.clone().sub(start),
      l = y.length()
    y.normalize()
    const x = V(Math.cos(rot), 0, -Math.sin(rot)),
      z = V().crossVectors(x, y).normalize()
    x.crossVectors(y, z)
    obj.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, z))
    obj.position.copy(start)
    obj.scale.y = l / len
  }
  function pose(tilt, twist, roll, look, data) {
    body.rotation.set(tilt, twist, roll, 'YXZ')
    head.rotation.set(look[0], look[1], look[2] || 0, 'YXZ')
    pelvis.rotation.y = twist * 0.44
    for (const l of limbs) {
      const { s, arm, fore, thigh, shin, palm, boot, fingers } = l
      const shoulder = V(0.206 * s, 0.444, 0).applyQuaternion(body.quaternion),
        hip = V(s * 0.081, -0.045, 0).applyQuaternion(pelvis.quaternion)
      const [elbow, wrist, knee, ankle, foot, hand, curl = 0] = data(s, shoulder, hip)
      span(arm, shoulder, elbow, 0.283, twist)
      span(fore, elbow, wrist, 0.256, twist)
      span(thigh, hip, knee, 0.403)
      span(shin, knee, ankle, 0.407)
      boot.position.copy(ankle)
      boot.rotation.set(...foot)
      palm.position.copy(wrist)
      if (hand) palm.rotation.set(...hand)
      else palm.quaternion.copy(fore.quaternion)
      fingers.forEach((f, i) => (f.rotation.x = i == 4 ? -0.45 : -curl))
    }
  }
  function portrait(t) {
    pose(
      -0.67 + 0.009 * Math.sin(t * 1.6),
      0.83,
      0.19,
      [0.46 + 0.024 * Math.sin(t * 1.2), 0.32 + 0.055 * Math.sin(t * 0.73), -0.19],
      (s) =>
        s < 0
          ? [
              V(-0.544, 0.119, 0.007),
              V(-0.635, -0.182, 0.012),
              V(-0.356, 0.129, -0.051),
              V(-0.321, -0.24, 0.076),
              [0, 0.98, 0],
              [3.15, 0.05, -0.32],
              0.31,
            ]
          : [
              V(-0.015, 0.031, -0.56),
              V(-0.262, -0.222, -0.5),
              V(0.146, -0.188, -0.365),
              V(0.495, -0.248, -0.217),
              [0, 1.18, 0],
              [3.2, 0, -0.6],
              0.46,
            ],
    )
  }
  return {
    root,
    pose,
    portrait,
    limbs,
    body,
    head,
    studio() {
      mats.forEach((m) => (m.uniforms.studio.value = 1))
    },
    play() {
      mats.forEach((m) => (m.uniforms.studio.value = 0))
    },
  }
}
