import { night } from './evening.js'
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
    maps.night = night
    for (const [name, asset] of Object.entries({
      cafeArt: 'portico',
      fronts: 'fronts',
      windows: 'windows',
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
      if (!name.endsWith('NR') && name !== 'fronts') texture.colorSpace = T.SRGBColorSpace
      texture.anisotropy = 4
      maps[name] = { value: texture }
    }
  }
  return maps
}
export const skyGLSL = `
 uniform sampler2D skyMap; uniform float night;
 vec3 daylight(vec3 direction){
  vec3 d=normalize(direction);
  float y=clamp(d.y,0.,1.);
  vec2 uv=vec2(.51+atan(d.x,-d.z)*.159155,.508+asin(y)*.31831);
  vec3 cloud=texture2D(skyMap,uv).rgb;
  float w=pow(max(dot(d,normalize(vec3(-.052,.212,-1.))),0.),8.);
  vec3 haze=mix(vec3(.56,.69,.81),vec3(.96,.544,.23),w);
  vec3 base=cloud*vec3(.48,.613,.81)+vec3(.027,.059,.13);
  if(night>.5){
 float luna=max(0.,dot(d,normalize(vec3(.086,.196,-1.))));
 vec3 sky=mix(vec3(.052,.131,.264),vec3(.004,.009,.037),smoothstep(0.,.49,y));
 sky+=cloud*vec3(.026,.048,.087);
 sky+=vec3(.116,.186,.292)*pow(luna,48.)+vec3(.256,.417,.604)*pow(luna,870.);
 return sky+vec3(1.32,1.5,1.63)*smoothstep(.99982,.999848,luna);
 }
 return mix(haze,base,smoothstep(0.,.23,y))+w*vec3(.16,.075,.022);
 }
`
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
    uniforms: surfaceMaps(),
    vertexShader: `
uniform float night; varying vec3 colorV, floorTile;
 void main(){
  vec3 p=(instanceMatrix*vec4(position,1.)).xyz;
  vec3 N=normalize(mat3(instanceMatrix)*normal);
  float key=max(dot(N,vec3(-.052,.212,-.976)),0.);
  vec3 tint=vec3(.61,.66,.754)+vec3(.122,.115,.12)*N.y+vec3(.62,.402,.22)*key;
  vec3 c=sqrt(instanceColor)*tint;
  c*=mix(vec3(1.),vec3(.27,.39,.573),night);
  c+=max(0.,1.-length(p-vec3(21.,3.5,30.))*.12)*vec3(.203,.099,.031);
  vec3 d=p-cameraPosition;
  colorV=mix(c,mix(vec3(.755,.784,.856),vec3(.209,.327,.442),night),1.-exp(-dot(d,d)*.00000273));
  floorTile=vec3(p.xz*.63,(N.y>.9&&p.y<.24&&p.z<485.)?1.:0.);
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 }`,
    fragmentShader: `
uniform float night;uniform sampler2D indirectMap,stoneMap; varying vec3 colorV,floorTile;
 void main(){
  vec3 c=colorV;
  if(floorTile.z>.9){
    vec2 tile=abs(fract(floorTile.xy)-.5);
    vec2 pos=floorTile.xy/.63;
    vec4 gi=texture2D(indirectMap,pos/1024.+.5);
    c=(c*.62+gi.rgb*.55*night)*(.55+.45*gi.a)*(.71+texture2D(stoneMap,pos*.24).r);
    c*=.67+.33*smoothstep(.003,.019,min(tile.x,tile.y));
  }
  gl_FragColor=vec4(c,1.);
 }`,
  })
}
