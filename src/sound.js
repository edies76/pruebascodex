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
    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    osc.type = id === 'web' || id === 'zip' ? 'triangle' : 'sine'
    osc.frequency.setValueAtTime(from, now)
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
      filter.frequency.setValueAtTime(hz, now)
      filter.frequency.exponentialRampToValueAtTime(hz * 0.23, now + duration)
      hit.connect(filter)
      envelope(filter, loudness * 2.3, duration * 1.24)
      hit.start(now, Math.random())
      hit.stop(now + duration * 1.24)
    }
  }
  function update(s) {
    if (!ctx) return
    const t = ctx.currentTime,
      level = s ? Math.min(1, s.v.length() / 59) : 0
    wind.gain.setTargetAtTime(0.014 + level * level * 0.53, t, 0.13)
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
