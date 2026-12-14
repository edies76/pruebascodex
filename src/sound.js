// Layer a short filtered transient over the body of each sound. Sustained
// wind and loaded webbing follow physical state, independently of frame rate.
const profiles = {
  zip: [640, 128, 0.28, 0.13, 2800],
  perfect: [490, 910, 0.24, 0.06, 0],
  web: [1670, 160, 0.16, 0.115, 4800],
  off: [260, 75, 0.17, 0.045, 1600],
  wall: [150, 58, 0.135, 0.12, 530],
  land: [93, 47, 0.18, 0.16, 890],
  heavy: [102, 24, 0.51, 0.32, 410],
  step: [120, 52, 0.094, 0.065, 1170],
  jump: [115, 193, 0.22, 0.052, 940],
  flip: [360, 104, 0.31, 0.039, 1390],
  roll: [100, 43, 0.37, 0.14, 560],
  taut: [174, 85, 0.22, 0.09, 3300],
  launch: [155, 35, 0.51, 0.24, 2300],
  menu: [520, 840, 0.086, 0.055, 0],
  start: [264, 52, 0.63, 0.15, 0],
}
export function soundscape() {
  let ctx,
    master,
    noise,
    wind,
    hum,
    drone,
    air,
    engine,
    city,
    voices,
    cloth,
    panner,
    enabled = true
  function start() {
    if (ctx) {
      ctx.resume()
      return
    }
    if (!window.AudioContext) return
    ctx = new AudioContext()
    master = ctx.createGain()
    master.gain.value = enabled ? 0.61 : 0
    master.connect(ctx.destination)
    noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate)
    const data = noise.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    const breeze = ctx.createBufferSource()
    breeze.buffer = noise
    breeze.loop = true
    air = ctx.createBiquadFilter()
    air.frequency.value = 390
    wind = ctx.createGain()
    wind.gain.value = 0.024
    breeze.connect(air).connect(wind).connect(master)
    breeze.start()
    function layer(hz, type, pan = false) {
      const g = ctx.createGain(),
        f = ctx.createBiquadFilter()
      g.gain.value = 0
      f.type = type
      f.frequency.value = hz
      const source = ctx.createBufferSource()
      source.buffer = noise
      source.loop = true
      source.connect(f).connect(g)
      if (pan) {
        panner = ctx.createStereoPanner()
        g.connect(panner).connect(master)
      } else g.connect(master)
      source.start(0, Math.random() * 2)
      return { g: g.gain, f: f.frequency, rate: source.playbackRate }
    }
    engine = layer(140, 'lowpass', true)
    city = layer(510, 'lowpass')
    voices = layer(330, 'bandpass')
    cloth = layer(1760, 'bandpass')
    drone = ctx.createOscillator()
    drone.type = 'triangle'
    hum = ctx.createGain()
    hum.gain.value = 0
    drone.connect(hum).connect(master)
    drone.start()
  }
  function effect(id) {
    if (!ctx || !enabled) return
    const [from, to, duration, loudness, hz] = profiles[id]
    const bend = id === 'step' || id === 'web' ? 0.89 + 0.22 * Math.random() : 1
    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    osc.type = id === 'web' || id === 'zip' ? 'triangle' : 'sine'
    osc.frequency.setValueAtTime(from * bend, now)
    osc.frequency.exponentialRampToValueAtTime(to, now + duration)
    function envelope(source, volume, length) {
      const g = ctx.createGain()
      g.gain.setValueAtTime(0.0001, now)
      g.gain.exponentialRampToValueAtTime(volume, now + 0.01)
      g.gain.exponentialRampToValueAtTime(0.0001, now + length)
      source.connect(g).connect(master)
    }
    envelope(osc, loudness, duration)
    osc.start()
    osc.stop(now + duration)
    if (hz) {
      const hit = ctx.createBufferSource()
      hit.buffer = noise
      const filter = ctx.createBiquadFilter()
      filter.type = 'bandpass'
      filter.frequency.setValueAtTime(hz * bend, now)
      filter.frequency.exponentialRampToValueAtTime(hz * 0.23, now + duration)
      hit.connect(filter)
      envelope(filter, loudness * 2.3, duration * 1.24)
      hit.start(now, Math.random())
      hit.stop(now + duration * 1.24)
    }
  }
  function update(s, world) {
    if (!ctx) return
    const t = ctx.currentTime,
      level = s ? Math.min(1, s.v.length() / 59) : 0
    const p = s?.p
    const indoor =
      p &&
      p.y < 4.8 &&
      world.rooms.some((r) => Math.abs(p.x - r.x) < r.w / 2 && Math.abs(p.z - r.z) < r.d / 2)
    const street = p ? Math.exp(-p.y / 20) : 0
    let car,
      dist = 23
    if (p)
      for (const a of world.traffic) {
        const d = Math.hypot(a.x - p.x, a.z - p.z, p.y)
        if (d < dist) {
          car = a
          dist = d
        }
      }
    if (car) {
      const dx = (car.x - p.x) / dist,
        dz = (car.z - p.z) / dist
      const doppler = (car.vx - s.v.x) * dx + (car.vz - s.v.z) * dz
      panner.pan.setTargetAtTime(Math.max(-1, Math.min(1, s.view.x * dz - s.view.z * dx)), t, 0.059)
      engine.f.setTargetAtTime(111 + Math.hypot(car.vx, car.vz) * 14, t, 0.14)
      engine.rate.setTargetAtTime(Math.max(0.45, 1 - doppler / 100), t, 0.09)
    }
    engine.g.setTargetAtTime((1 - dist / 23) * (indoor ? 0.08 : 0.38), t, 0.145)
    city.g.setTargetAtTime(street * (indoor ? 0.025 : 0.091), t, 0.42)
    voices.g.setTargetAtTime(indoor ? 0.098 * (0.85 + 0.15 * Math.sin(t * 7)) : street * 0.018, t, 0.48)
    voices.f.setTargetAtTime(385 + 83 * Math.sin(5 * t) + 53 * Math.cos(13 * t), t, 0.08)
    cloth.g.setTargetAtTime(
      s?.glide ? 0.13 : s?.flip || s?.roll || s?.sliding ? 0.075 : 0.005 * level,
      t,
      0.06,
    )
    cloth.f.setTargetAtTime(1320 + 670 * Math.sin(t * 33), t, 0.03)
    wind.gain.setTargetAtTime(s ? (0.014 + level * level * 0.53) * (indoor ? 0.23 : 1) : 0, t, 0.13)
    air.frequency.setTargetAtTime(310 + level * 1170 + (s?.diving ? 1200 : 0), t, 0.11)
    const tension = s ? Math.max(s.load, s.charge * 0.5, Math.min(0.6, s.tension / 96)) : 0
    hum.gain.setTargetAtTime(0.068 * tension, t, 0.056)
    drone.frequency.setTargetAtTime(64 + 165 * tension, t, 0.05)
  }
  return {
    start,
    effect,
    update,
    set(value) {
      enabled = value
      if (master) master.gain.setTargetAtTime(enabled ? 0.61 : 0, ctx.currentTime, 0.02)
    },
  }
}
