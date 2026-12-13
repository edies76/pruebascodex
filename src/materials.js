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
 uniform sampler2D stoneMap,stoneNR,brickMap,brickNR;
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
  vec3 L=normalize(vec3(.43,.6,-1.));
  float relief=dot(N-axis,L);
  float spec=pow(max(0.,dot(reflect(view,N),L)),mix(60.,8.,n.b));
  return light*a*max(.21,1.+relief*2.6)+vec3(.31,.21,.125)*(1.-n.b)*spec;
 }
 vec3 skyline(vec3 wp,vec3 N,vec3 ray,float random){
   vec3 sky=daylight(ray);
   vec2 dir=abs(N.x)>.5?ray.zy:ray.xy;
   float distanceToWall=29.+.05*length(wp.xz);
   vec2 q=vec2(abs(N.x)>.5?wp.z:wp.x,wp.y)+dir*distanceToWall/max(.21,dot(ray,N));
   q.x+=(random-.5)*.85;
   float col=floor((q.x+16.)/36.);
   float roof=26.+hash(vec2(col,15.))*83.;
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
// Single-pass glass for the low preset. No dependent lookups for normals or skyline.
export function fastFacade() {
  const m = new T.ShaderMaterial({
    uniforms: {},
    vertexShader: `
 attribute float design;
 varying vec3 gridCoord,shade,normalW,worldP;
 varying float type;
 void main(){
  vec3 size=vec3(instanceMatrix[0].x,instanceMatrix[1].y,instanceMatrix[2].z);
  vec3 p=(instanceMatrix*vec4(position,1.)).xyz;
  float width=abs(normal.x)>.5?size.z:size.x;
  float x=abs(normal.x)>.5?position.z:position.x;
  gridCoord=vec3((x+.5)*floor(width/(design>2.5?2.1:3.1)+.5),(position.y+.5)*floor(size.y/3.65+.5),size.x);
  shade=instanceColor*(vec3(.27,.32,.43)+vec3(1.,.62,.32)*max(0.,dot(normal,normalize(vec3(.45,.61,-1.)))));
  normalW=normal;worldP=p;type=design;
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 }`,
    fragmentShader: `
 varying vec3 gridCoord,shade,normalW,worldP;
 varying float type;
 float hash(vec2 p){
  vec3 a=fract(p.xyx*vec3(.1031,.11369,.13787));
  a+=dot(a,a.yzx+19.19);return fract((a.x+a.y)*a.z);
 }
 void main(){
  vec3 D=worldP-cameraPosition;
  vec3 C=shade;
  if(abs(normalW.y)<.5){
   vec2 t=gridCoord.xy,u=fract(t);
   float id=hash(floor(t)+floor(gridCoord.z*10.));
   vec2 m=type>2.5?vec2(.031,.046):type<.5?vec2(.2,.14):vec2(.12,.103);
   vec2 d=min(u,1.-u)-m;
   vec2 aa=smoothstep(vec2(-.021),vec2(.021),d);
   vec3 n=normalize(D);
   float band=hash(vec2(floor(n.x*16.+n.z*28.),floor(gridCoord.z)));
   float sky=smoothstep(-.14,.28,n.y+.19*band);
   vec3 g=mix(vec3(.019,.033,.064),vec3(.29,.44,.63),sky);
   g+=vec3(.47,.22,.08)*max(0.,-n.z-.68)*sky;
   g*=.43+id*.57;
   if(id>.949)g=vec3(.62,.36,.14);
   g*=1.-.61*step(.976,u.x*2.)*step(u.x,.519)*step(type,2.5);
   g*=1.-.42*step(.624,u.y)*step(u.y,.669);
   C*=.48+.52*smoothstep(.0,.093,abs(d.y));
   C=mix(C,g,aa.x*aa.y)*mix(.51,1.,smoothstep(.0,28.,worldP.y));
  }else{
   C=mix(C,vec3(.099,.105,.138),.67)*(.86+.25*hash(floor(worldP.xz*22.)));
  }
  gl_FragColor=vec4(C,1.);
  #include <colorspace_fragment>
  gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(.73,.76,.812),1.-exp(-dot(D,D)*.00000273));
 }`,
  })
  return m
}
