import * as T from 'three'
import { cast } from './traversal.js'
// Linear half-float scene buffer. Blend bright neighbours before applying
// a soft shoulder and converting to the display colour space once.
export function optics(renderer) {
  const hdr = renderer.extensions.has('EXT_color_buffer_float')
  const target = new T.WebGLRenderTarget(1, 1, { type: hdr ? T.HalfFloatType : T.UnsignedByteType })
  const pass = new T.Scene(),
    lens = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const u = { frame: { value: target.texture }, pixel: { value: new T.Vector2() }, pulse: { value: 0 } }
  pass.add(
    new T.Mesh(
      new T.PlaneGeometry(2, 2),
      new T.ShaderMaterial({
        uniforms: u,
        depthWrite: false,
        depthTest: false,
        vertexShader: 'varying vec2 st; void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}',
        fragmentShader: `
 uniform sampler2D frame;uniform vec2 pixel;uniform float pulse;varying vec2 st;
 vec3 readAt(vec2 d){return texture2D(frame,st+d*pixel).rgb;}
 float Y(vec3 c){return dot(c,vec3(.22,.69,.09));}
 vec3 bright(vec2 d){vec3 c=readAt(d);return c*smoothstep(.68,1.5,Y(c));}
 void main(){
 vec3 a=readAt(vec2(-1,0)),b=readAt(vec2(1,0)),c=readAt(vec2(0,-1)),d=readAt(vec2(0,1));
 vec3 col=readAt(vec2(0));
 vec2 edge=vec2(Y(c)-Y(d),Y(b)-Y(a));
 vec2 dir=edge/(.05+max(abs(edge.x),abs(edge.y)));
 col=mix(col,(readAt(dir*.64)+readAt(-dir*.64))*.5,.68*smoothstep(.035,.23,length(edge)));
 vec3 bloom=bright(vec2(-2,2))+bright(vec2(2,2))+bright(vec2(2,-2))+bright(vec2(-2,-2));
 col+=.022*bloom;
 vec2 axis=(st-.5);
 col=mix(col,texture2D(frame,st-axis*.034*pulse).rgb,pulse*dot(axis,axis)*.63);
 col=max(vec3(0.),col*1.06-.004);
 col=(col*(1.+col*.21))/(.94+col*.59);
 col*=vec3(1.014,1.,.98);
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
 }`,
      }),
    ),
  )
  const size = new T.Vector2()
  return (scene, camera, level, acceleration = 0) => {
    if (level < 2) return renderer.render(scene, camera)
    renderer.getDrawingBufferSize(size)
    target.setSize(size.x, size.y)
    target.samples = level === 3 ? Math.min(4, renderer.capabilities.maxSamples) : 0
    u.pixel.value.set(1 / size.x, 1 / size.y)
    u.pulse.value = Math.min(1, acceleration)
    renderer.setRenderTarget(target)
    renderer.render(scene, camera)
    renderer.setRenderTarget(null)
    renderer.render(pass, lens)
  }
}
export function cameraOrbit(game, world, draw) {
  const center = game.p.clone(),
    cam = game.camera.clone()
  const offset = cam.position.clone().sub(center)
  const pose = new T.Spherical().setFromVector3(offset)
  let time = game.state.time
  let current
  function orbit(dx = 0, dy = 0, zoom = 0, fov = 0, frame) {
    if (frame) {
      current = frame
      center.copy(frame.p)
      time = frame.time
    }
    pose.theta -= dx * 0.005
    pose.phi = T.MathUtils.clamp(pose.phi - dy * 0.005, 0.09, Math.PI - 0.09)
    pose.radius = T.MathUtils.clamp(pose.radius + zoom, 0.88, 28)
    offset.setFromSpherical(pose)
    let t = 1
    for (const b of world.buildings.concat(world.obstacles))
      t = Math.min(t, cast(center, offset, b, 0.08))
    cam.position.copy(center).addScaledVector(offset, Math.max(0.04, t - 0.008))
    cam.position.y = Math.max(0.37, cam.position.y)
    cam.lookAt(center)
    cam.aspect = innerWidth / innerHeight
    cam.fov = T.MathUtils.clamp(cam.fov + fov, 18, 94)
    cam.updateProjectionMatrix()
    world.update(cam, center, time, true, current)
    draw(cam)
  }
  orbit()
  return orbit
}
