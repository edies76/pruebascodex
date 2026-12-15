import * as T from 'three'
const maps = {}
const textures = []
export function loadedMaps() {
  return Promise.all(textures)
}
function bundledTexture(asset) {
  if (typeof document === 'undefined') return new T.Texture()
  let texture
  textures.push(
    new Promise((resolve, reject) => {
      texture = new T.TextureLoader().load(CITY_ASSETS[asset], resolve, undefined, () =>
        reject(new Error('Textura ' + asset)),
      )
    }),
  )
  return texture
}
// The bundle contains the same resources when opened directly from disk.
export function surfaceMaps() {
  if (!maps.skyMap) {
    for (const [name, asset] of Object.entries({
      skyMap: 'sky',
      stoneMap: 'concrete',
      brickMap: 'brick',
      stoneNR: 'concreteN',
      brickNR: 'brickN',
      roadMap: 'asphalt',
      roadNR: 'asphaltN',
    })) {
      const texture = bundledTexture(asset)
      texture.wrapS = texture.wrapT = T.RepeatWrapping
      if (!name.endsWith('NR')) texture.colorSpace = T.SRGBColorSpace
      texture.anisotropy = 4
      maps[name] = { value: texture }
    }
  }
  return maps
}
export const skyGLSL = `
 uniform sampler2D skyMap;
 vec3 daylight(vec3 direction){
  vec3 d=normalize(direction);
  float y=clamp(d.y,0.,1.);
  vec2 uv=vec2(.51+atan(d.x,-d.z)*.159155,.508+asin(y)*.31831);
  vec3 cloud=texture2D(skyMap,uv).rgb;
  float w=pow(max(dot(d,normalize(vec3(-.052,.212,-1.))),0.),8.);
  vec3 haze=mix(vec3(.56,.69,.81),vec3(.96,.544,.23),w);
  vec3 base=cloud*vec3(.48,.613,.81)+vec3(.027,.059,.13);
  return mix(haze,base,smoothstep(0.,.23,y))+w*vec3(.16,.075,.022);
 }
`
// Paired albedo and tangent normal textures. Blue stores roughness.
export const facadeGLSL =
  skyGLSL +
  `
 uniform sampler2D stoneMap,stoneNR,brickMap,brickNR,roofMap;
 vec3 detailStone(vec2 uv,vec3 light,float brick,vec3 axis,vec3 view){
  vec3 a,n;
  if(brick>.5){
   a=texture2D(brickMap,uv*.19).rgb;
   n=texture2D(brickNR,uv*.19).rgb;
   a=vec3(.54)+a*3.;
  }else{
   a=texture2D(stoneMap,uv*.155).rgb;
   n=texture2D(stoneNR,uv*.155).rgb;
   a=vec3(.41)+a*1.78;
  }
  vec3 N=normalize(axis+(n.r-.5)*cross(axis,vec3(0.,1.,0.))+(n.g-.5)*vec3(0.,1.,0.));
  vec3 L=normalize(vec3(-.052,.212,-1.));
  float relief=dot(N-axis,L);
  float spec=pow(max(0.,dot(reflect(view,N),L)),mix(60.,8.,n.b));
  return light*a*max(.21,1.+relief*2.6)+vec3(.31,.21,.125)*(1.-n.b)*spec;
 }
 vec3 skyline(vec3 wp,vec3 N,vec3 ray,float random){
   vec3 sky=daylight(ray);
   vec2 dir=abs(N.x)>.5?ray.zy:ray.xy;
   float distanceToWall=28.;
   vec2 offset=ray.xz/max(.21,dot(ray,N));
   float roof=texture2D(roofMap,.5+(wp.xz+offset*distanceToWall)/1280.).r*255.;
   if(roof<1.){
      distanceToWall=45.;
      roof=texture2D(roofMap,.5+(wp.xz+offset*distanceToWall)/1280.).r*255.;
   }
   vec2 q=vec2(abs(N.x)>.5?wp.z:wp.x,wp.y)+dir*distanceToWall/max(.21,dot(ray,N));
   q.x+=(random-.5)*.85;
   float col=floor((q.x+16.)/36.);
   if(roof<1.)roof=16.+hash(vec2(col,15.))*38.;
   float tower=1.-smoothstep(roof-1.,roof+.5,q.y);
   vec2 local=fract(q/vec2(2.8,3.8));
   vec2 dist=min(local,1.-local);
   float window=smoothstep(.047,.102,min(dist.x,dist.y));
   vec3 glass=vec3(.063,.108,.157)*(.35+.86*hash(floor(q/vec2(2.8,3.8))));
   vec3 reflected=mix(vec3(.19,.16,.147),glass,window);
   reflected+=vec3(.62,.39,.2)*step(.959,hash(floor(q/vec2(2.8,3.8))))*window;
   return mix(sky,reflected,tower*.94);
 }
`
export const streetGLSL =
  skyGLSL +
  `
 uniform sampler2D roadMap,roadNR;
 vec3 asphalt(vec3 wp,vec3 light,float lane){
  vec2 uv=wp.xz/5.;
  vec3 col=texture2D(roadMap,uv).rgb;
  vec3 nr=texture2D(roadNR,uv).rgb;
  vec3 N=normalize(vec3((nr.r-.5)*.52,1.,(nr.g-.5)*.52));
  vec3 V=normalize(cameraPosition-wp);
  float wet=smoothstep(.40,.73,noise(wp.xz*.29+noise(wp.xz*1.28)*.21));
  float rough=clamp(nr.b*.93-wet*.46,.09,1.);
  vec3 R=reflect(-V,N);
  float fres=pow(1.-max(0.,dot(V,N)),4.);
  vec3 refl=daylight(R);
  refl*=.42+.58*smoothstep(.6,1.,abs(R.z));
  float ao=1.-.60*smoothstep(6.85,8.4,lane);
  return (light*(.51+col*3.1)*(.94-.32*wet)+refl*(1.-rough)*(.015+.38*fres))*ao;
 }
`
// A single mipmapped lookup replaces per-fragment hashes, trim, blinds,
// arch outlines, room lighting and edge AA in the economical preset.
// R masonry, G reflection strength, B room lights. Four 8x12 modular sheets.
function sheets() {
  const n = 512,
    pixels = new Uint8Array(n * n * 4)
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const style = (i >> 8) + 2 * (j >> 8)
      const x = (i % 256) / 32,
        y = ((j % 256) / 256) * 12,
        u = x % 1,
        v = y % 1
      const seed = Math.sin(431 * Math.floor(x) + 17 * Math.floor(y) + style * 724) * 543.31
      const r = seed - Math.floor(seed)
      const glass = style === 3
      const a = Math.min(u, 1 - u) - [0.19, 0.144, 0.105, 0.032][style]
      const b = Math.min(v, 1 - v) - [0.14, 0.075, 0.106, 0.047][style]
      const edge = Math.min(
        a,
        b,
        style === 0 ? 0.289 - Math.hypot(u - 0.5, Math.max(0, v - 0.61) * 1.34) : 1,
      )
      const pane = edge > 0
      let frame = glass ? 0.73 : 0.98
      if (edge > -0.053) frame *= 0.55
      if (style === 0 && Math.floor(y * 8) % 2) frame *= 0.92
      if (v > 0.95 && !glass) frame = 1.25
      let shine = (0.49 + 0.49 * r) * (edge < 0.048 ? 0.71 : 1)
      if ((!glass && Math.abs(u - 0.5) < 0.031) || Math.abs(v - 0.654) < 0.026) shine *= 0.34
      if (v > 0.73 && r > 0.7) shine *= 0.76
      const k = (j * n + i) * 4
      pixels[k] = pane ? 0 : Math.min(255, frame * 203)
      pixels[k + 1] = pane ? shine * 255 : 0
      pixels[k + 2] = pane && r > 0.945 ? shine * 183 : 0
      pixels[k + 3] = 255
    }
  const t = new T.DataTexture(pixels, n, n)
  t.generateMipmaps = true
  t.magFilter = T.LinearFilter
  t.minFilter = T.LinearMipmapLinearFilter
  t.needsUpdate = true
  return t
}
export function fastFacade() {
  return new T.ShaderMaterial({
    uniforms: { sheet: { value: sheets() } },
    vertexShader: `
 attribute float design;
 varying vec2 grid,offset;
 varying vec3 surface,wp;
 void main(){
   vec3 sz=vec3(instanceMatrix[0].x,instanceMatrix[1].y,instanceMatrix[2].z);
   wp=(instanceMatrix*vec4(position,1.)).xyz;
   vec2 face=abs(normal.x)>.5?vec2(position.z,sz.z):vec2(position.x,sz.x);
   vec2 cells=floor(vec2(face.y/(design>2.5?2.04:3.12),sz.y/3.65)+.5);
   grid=((vec2(face.x,position.y)+.5)*cells+floor(sz.xz*3.))/vec2(8.,12.);
   float k=min(3.,design);
   offset=vec2(mod(k,2.),floor(k*.5))*.5;
   surface=sqrt(instanceColor)*(vec3(.62,.69,.82)+max(0.,dot(normal,vec3(-.06,.212,-.97)))*vec3(.65,.48,.22));
   if(abs(normal.y)>.5){offset.x=-1.;surface=surface*.46+vec3(.17,.18,.21);}
   gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
 }`,
    fragmentShader: `
 varying vec2 grid,offset;
 varying vec3 surface,wp;
 uniform sampler2D sheet;
 void main(){
    vec3 D=wp-cameraPosition, C=surface;
    if(offset.x>=0.){
      vec3 data=textureGrad(sheet,offset+fract(grid)*.5,dFdx(grid)*.5,dFdy(grid)*.5).rgb;
      vec3 n=normalize(D);
      float horizon=smoothstep(-.13,.235,n.y+.066*sin(n.x*28.+n.z*9.));
      vec3 reflection=mix(vec3(.171,.234,.322),vec3(.595,.74,.88),horizon);
      reflection+=vec3(.32,.14,.048)*max(0.,-n.z-.57);
      C=surface*data.r+reflection*data.g+data.b*vec3(.92,.55,.206);
      C*=.73+.27*smoothstep(.0,32.,wp.y);
    }
    gl_FragColor=vec4(mix(C,vec3(.755,.784,.856),1.-exp(-dot(D,D)*.00000273)),1.);
 }`,
  })
}
// Orthographic roof heights of the actual city, sampled by reflected rays.
export function roofMap(buildings) {
  const side = 640,
    data = new Uint8Array(side * side)
  for (const b of buildings)
    for (let j = Math.floor(320 + b.z0 * 0.5); j <= 320 + b.z1 * 0.5; j++)
      for (let i = Math.floor(320 + b.x0 * 0.5); i <= 320 + b.x1 * 0.5; i++)
        data[j * side + i] = Math.max(data[j * side + i], Math.min(b.y, 255))
  const tex = new T.DataTexture(data, side, side, T.RedFormat)
  tex.minFilter = tex.magFilter = T.LinearFilter
  tex.needsUpdate = true
  return tex
}

// The economy path shades concrete and mouldings once per vertex. Keep
// pavement joints and a baked contact gradient without sampling the full PBR set.
export function lowTrim() {
  return new T.ShaderMaterial({
    vertexShader: `
 varying vec3 colorV, floorTile;
 void main(){
  vec3 p=(instanceMatrix*vec4(position,1.)).xyz;
  vec3 N=normalize(mat3(instanceMatrix)*normal);
  float key=max(dot(N,vec3(-.052,.212,-.976)),0.);
  vec3 tint=vec3(.61,.66,.754)+vec3(.122,.115,.12)*N.y+vec3(.62,.402,.22)*key;
  vec3 c=sqrt(instanceColor)*tint;
  c+=max(0.,1.-length(p-vec3(21.,3.5,30.))*.12)*vec3(.203,.099,.031);
  vec3 d=p-cameraPosition;
  colorV=mix(c,vec3(.755,.784,.856),1.-exp(-dot(d,d)*.00000273));
  floorTile=vec3(p.xz*.63,(N.y>.9&&p.y<.24&&p.z<485.)?1.:0.);
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 }`,
    fragmentShader: `
 varying vec3 colorV,floorTile;
 void main(){
  vec3 c=colorV;
  if(floorTile.z>.9){
    vec2 tile=abs(fract(floorTile.xy)-.5);
    c*=.67+.33*smoothstep(.003,.019,min(tile.x,tile.y));
  }
  gl_FragColor=vec4(c,1.);
 }`,
  })
}
