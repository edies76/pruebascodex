import { night } from './evening.js'
import { suit } from './athlete.js'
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
    uniforms: { night, kind: { value: kind }, studio: { value: 1 } },
    vertexShader: `
 varying vec3 n,p,q; varying vec2 tex;
 #include <common>
 #ifdef USE_SKINNING
 uniform vec4 jointQ[16],jointD[16];
 vec3 rotateVector(vec4 r,vec3 v){
  return v+2.*cross(r.xyz,cross(r.xyz,v)+r.w*v);
 }
 #endif
 void main(){
  vec3 objectNormal=normal,transformed=position;
  #ifdef USE_SKINNING
   // Hemisphere correction relative to the strongest joint avoids cancelling
   // opposite representations of the same rotation when an arm passes overhead.
   vec4 ref=jointQ[int(skinIndex.x)];
   vec4 rot=ref*skinWeight.x,dual=jointD[int(skinIndex.x)]*skinWeight.x;
   for(int i=1;i<4;i++){
    int j=int(skinIndex[i]);
    float w=skinWeight[i]*(dot(ref,jointQ[j])<0.?-1.:1.);
    rot+=jointQ[j]*w;dual+=jointD[j]*w;
   }
   float invLen=inversesqrt(max(1.e-8,dot(rot,rot)));
   rot*=invLen;dual*=invLen;
   vec3 translation=2.*(rot.w*dual.xyz-dual.w*rot.xyz+cross(rot.xyz,dual.xyz));
   transformed=rotateVector(rot,position)+translation;
   objectNormal=rotateVector(rot,normal);
  #endif
  p=(modelMatrix*vec4(transformed,1.)).xyz;
  n=mat3(modelMatrix)*objectNormal; tex=uv; q=position;
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 }`,
    fragmentShader: `
 varying vec3 n,p,q; varying vec2 tex; uniform float kind,studio,night;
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
   float x=abs(q.x),y=q.y,z=q.z;
   float shoulder=y+.40*x;
   float panel=abs(x-.12+.07*cos(10.*y));
   float chest=.39+.22*x-.033*cos(x*27.);
   float front=smoothstep(-.015,.05,-z);
   float edge=mix(.414-.16*x-.076*smoothstep(.107,.174,x),.18+.739*x,front);
   edge+=.012*cos(31.*x);
   float sleeve=smoothstep(.216,.26,x);
   float trim=mix(y-edge,max(y-.28,x-.32),sleeve);
   float waist=.018-abs(y-.021-.239*x);
   float boot=-.531-y-.04*cos(x*32.);
   float path=max(max(trim,waist),boot);
   red=smoothstep(-.003,.003,path);
   belt=1.-smoothstep(.002,.0045,abs(path-.004));
   float az=atan(q.x,z);
   web=vec2(az*3.18,y*17.-.54*abs(sin(az)));
   if(x>.233&&y>-.2){
    float radial=atan(z+.022+.75*max(0.,x-.36),y-.566+x*.86);
    web=vec2(radial*1.67,(x-y-z)*6.9);
   }else if(y<-.18)web=vec2(atan(x-.166,z+.018)*1.89,y*17.);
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
 if(kind==1.)weave=vec2(q.x+q.z*.63,q.y+q.z*.81)*640.;
 if(kind==2.)weave*=1.28;
 float grain=hash(floor(weave*4.));
 float bump=sin(6.283*weave.x+sin(weave.y*6.28))*cos(6.283*weave.y);
 float fine=1.-smoothstep(.32,1.4,length(fwidth(weave)));
 float ridge=(1.-smoothstep(.0,.067,d))*red;
 vec3 dx=dFdx(p),dy=dFdy(p);
 vec3 R1=cross(dy,N),R2=cross(N,dx);
 float magnitude=dot(dx,R1);
 float fold=0.;
 if(kind==1.){
    float joint=abs(q.x)>.28?abs(abs(q.x)-.406):min(abs(q.y-.031),abs(q.y+.475));
    fold=exp(-joint*41.)*sin(q.y*315.+q.z*82.+abs(q.x)*34.);
 }
 float height=(kind>=7.?0.:.00098*ridge+.00093*belt)+.000083*fine*(bump+.8*grain)+.00077*fold;
 vec3 b=sign(magnitude)*(dFdx(height)*R1+dFdy(height)*R2);
 N=normalize(N-b/max(abs(magnitude),1.e-10));
 vec3 ink=vec3(.015,.012,.025);
 vec3 base=mix(vec3(.004,.026,.066),vec3(.534,.004,.014),red);
 if(kind==1.){
   float seam=abs(abs(q.x)-.13+.044*cos(q.y*14.));
   float panel=smoothstep(.001,.006,seam);
   float stitch=step(.36,fract(q.y*116.))*(1.-smoothstep(.0004,.0017,abs(seam-.006)));
   base*=.52+.48*panel;
   base+=vec3(.049,.042,.034)*stitch;
   base*=1.-.32*(1.-red)*smoothstep(.125,.153,abs(q.x));
 }
 if(kind==1.){
  float hex=length(fract(weave*.28+vec2(.5*mod(floor(weave.y*.28),2.),0.))-.5);
  base*=1.-(.24-.13*red)*(1.-smoothstep(.19,.34,hex))*fine;
  float piping=abs(abs(q.x)-.142-.021*sin(q.y*23.)+.024*smoothstep(.17,.32,q.y));
  base+=vec3(.038,.092,.14)*(1.-smoothstep(.001,.0035,piping))*(1.-red);
 }
 base*=1.+fold*.095;
 base=mix(base,ink,max(line*red,belt)*.94);
 if(kind==1.){
 vec2 v=vec2(abs(q.x),q.y-.304)*(q.z>0.?.94:1.5);
 float logo=min(length(v*vec2(.62,.31)+vec2(0.,.008))-.017,length(v-vec2(0.,.026))-.021);
 logo=min(logo,leg(v,vec2(.01,.025),vec2(.065,.073),vec2(.125,.136)));
 logo=min(logo,leg(v,vec2(.01,.012),vec2(.10,.043),vec2(.174,.113)));
 logo=min(logo,leg(v,vec2(.01,-.004),vec2(.105,.004),vec2(.154,-.087)));
 logo=min(logo,leg(v,vec2(.01,-.021),vec2(.075,-.04),vec2(.116,-.147)));
 float feather=clamp(fwidth(logo)*.62,.0004,.003);
 float emboss=.0029*(1.-smoothstep(-.002,.003+feather,logo));
 vec3 edge=sign(magnitude)*(dFdx(emboss)*R1+dFdy(emboss)*R2);
 N=normalize(N-edge/max(abs(magnitude),1.e-9));
 base=mix(base,ink,1.-smoothstep(.001,.003+feather,logo));
 base=mix(base,q.z>0.?vec3(.94,.073,.035):vec3(.003,.009,.012),1.-smoothstep(-feather,feather,logo));
 base+=vec3(.114,.058,.031)*(1.-smoothstep(.0,.0015,abs(logo+.0015)));
 }
 if(kind==7.)base=ink;
 if(kind==8.)base=vec3(.93,.96,1.);
 if(kind==9.)base=vec3(.69,.002,.014);
 if(kind==10.)base=vec3(.003,.004,.009);
 vec3 L=normalize(mix(vec3(-.052,.212,-1.),vec3(-.86,.48,-.42),studio));
 float fres=pow(1.-clamp(dot(N,V),0.,1.),3.);
 float key=max(0.,dot(N,L));
 float sky=.5+.5*N.y;
 vec3 fill=mix(vec3(.091,.097,.145),vec3(.55,.62,.88),sky)*(1.-studio*.38);
 vec3 warm=vec3(1.,.49,.18);
 float spec=pow(max(dot(N,normalize(L+V)),0.),kind==8.?80.:24.);
 float rim=smoothstep(.14,.86,dot(N,L))*fres;
 vec3 col=base*(fill+key*warm*2.55)+warm*(spec*(.17+.31*red)+rim*1.55);
 col+=vec3(.23,.44,.84)*(pow(max(0.,dot(N,normalize(vec3(.58,.79,.25)+V))),18.)*.09+fres*.14)*sky;
 // Cool skylight, warm street bounce and a narrow thread sheen at grazing angles.
 vec3 edgeDir=normalize(vec3(.69,.51,-.56));
 float rimKey=max(dot(N,edgeDir),0.);
 float cold=pow(max(dot(N,normalize(edgeDir+V)),0.),31.);
 float satin=pow(1.-clamp(dot(N,V),0.,1.),2.3);
 float neon=night*(1.-studio*.24);
 vec3 bounce=vec3(.86,.274,.063)*clamp(1.-p.y*.076,0.,1.)*(1.-sky);
 vec3 dusk=base*(vec3(.234,.291,.456)+sky*.24+vec3(.55,.85,1.35)*key+bounce*.55);
 dusk+=vec3(.314,.719,1.1)*(.27*cold+.62*rimKey*satin+.42*rim+.008*sky);
 dusk+=vec3(.54,.141,.036)*satin*max(.0,-N.x+.22*N.y);
 col=mix(col,dusk,neon);
 col+=vec3(.31,.44,.66)*(.06+.16*(1.-red))*satin*(.42+sky);
 col+=vec3(.53,.44,.341)*ridge*max(.0, dot(N,normalize(vec3(-.8,.7,.09))))*.12;
 if(kind==9.)col=vec3(.43,.006,.016)*(.58+key); if(kind==8.){
 vec3 R=reflect(-V,N);
 col=mix(vec3(.49,.64,.71),vec3(.98,.99,1.),smoothstep(-.52,.34,R.y));
 col+=.76*spec+.26*step(.91,fract(R.x*5.))*step(.0,R.y);
 col*=.93+.07*step(.24,fract((tex.y+tex.x)*24.));
 col*=mix(vec3(1.),vec3(.65,.87,1.1),neon);
 col+=vec3(.45,.62,.8)*pow(1.-abs(dot(N,V)),2.);

 }
 if(kind<7.)col*=.79+.21*smoothstep(.0,26.,p.y+100.*studio);
 if(kind==10.)col=vec3(.004,.003,.009);
 col*=.94+.13*grain+fine*(.13*bump+.34*(grain-.5));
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
export function createHero() {
  const root = new T.Group(),
    mats = Array.from({ length: 11 }, (_, i) => cloth(i))
  function part(geo, idx, parent = root) {
    const mesh = new T.Mesh(geo, mats[idx])
    parent.add(mesh)
    mesh.castShadow = true
    return mesh
  }
  const body = new T.Group(),
    pelvis = new T.Group()
  root.add(body, pelvis)
  const updateSkin = suit(root, mats[1])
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
        if (v.z < 0) v.z -= 0.012 * Math.exp(-(v.x * v.x + (v.y + 0.034) ** 2) * 1900)
      },
      48,
      32,
    ),
    2,
    body,
  )
  head.position.set(0, 0.673, -0.028)
  head.scale.set(0.924, 0.903, 0.952)
  for (const s of [-1, 1]) {
    for (const scale of [1, 0.76]) {
      // A curved lens follows the front of the mask
      const geo = new T.PlaneGeometry(1, 1, 22, 10),
        a = geo.attributes.position
      for (let i = 0; i < a.count; i++) {
        const t = a.getX(i) + 0.5,
          j = a.getY(i) + 0.5
        const u = (t - 0.51) * scale + 0.51
        const hi = -0.034 + 0.114 * u ** 1.48,
          lo = hi - 0.081 * Math.pow(Math.sin(u * pi), 0.64)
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
  const limbs = [-1, 1].map((s) => {
    const [arm, fore, thigh, shin, palm, boot] = Array.from({ length: 6 }, () => new T.Object3D())
    root.add(palm)
    return { s, arm, fore, thigh, shin, palm, boot }
  })
  function pose(tilt, twist, roll, look, data) {
    body.rotation.set(tilt, twist, roll, 'YXZ')
    head.rotation.set(look[0], look[1], look[2] || 0, 'YXZ')
    pelvis.rotation.set(tilt * 0.126, twist * 0.237, -roll * 0.54)
    for (const l of limbs) {
      const { s, arm, fore, thigh, shin, palm, boot } = l
      const shoulder = V(0.206 * s, 0.444, 0).applyQuaternion(body.quaternion),
        hip = V(s * 0.081, -0.045, 0).applyQuaternion(pelvis.quaternion)
      const [elbow, wrist, knee, ankle, foot, hand, curl = 0] = data(s, shoulder, hip)
      fore.position.copy(elbow)
      shin.position.copy(knee)
      arm.position.copy(shoulder)
      thigh.position.copy(hip)
      fore.quaternion.setFromUnitVectors(up, wrist.clone().sub(elbow).normalize())
      l.grip = curl
      boot.position.copy(ankle)
      boot.rotation.set(...foot)
      palm.position.copy(wrist)
      if (hand) palm.rotation.set(...hand)
      else palm.quaternion.copy(fore.quaternion)
    }
    updateSkin(body, pelvis, limbs)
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
    pelvis,
    refit() {
      updateSkin(body, pelvis, limbs)
    },
    pose,
    portrait,
    limbs,
    body,
    head,
    focus(value) {
      for (const lens of head.children) {
        lens.scale.y = 1 - value * 0.29
        lens.position.z = -value * 0.004
      }
    },
    studio() {
      this.focus(0)
      mats.forEach((m) => (m.uniforms.studio.value = 1))
    },
    play() {
      mats.forEach((m) => (m.uniforms.studio.value = 0))
    },
  }
}
