import { night } from './evening.js'
import { Vector3 } from 'three'
// Circular storage, no images. Store the evaluated pose after IK so that
// scrubbing does not depend on the previous blending state or frame rate.
export function archive(hero, game, world, applyTime) {
  const nodes = [
    hero.root,
    hero.body,
    hero.head,
    hero.pelvis,
    ...hero.limbs.flatMap((l) => [l.arm, l.fore, l.palm, l.thigh, l.shin, l.boot]),
  ]
  const frames = [],
    capacity = 630
  let first = 0,
    count = 0,
    next = 0
  const get = (i) => frames[(first + i) % capacity]
  function clear() {
    first = count = next = 0
  }
  function record(s, force = false) {
    if (count && s.time < get(count - 1).time) clear()
    if (s.time < next && !force) return
    if (force && count && s.time === get(count - 1).time) count--
    if (count === capacity) {
      first = (first + 1) % capacity
      count--
    }
    const idx = (first + count++) % capacity
    const f = (frames[idx] ??= {
      pose: new Float32Array(nodes.length * 7),
      p: new Vector3(),
      v: new Vector3(),
      a: new Vector3(),
      b: new Vector3(),
      c: new Vector3(),
      pair: [new Vector3(), new Vector3()],
    })
    world?.remember(f)
    f.night = night.value
    f.time = s.time
    next = s.time + 1 / 30 - 0.0001
    f.p.copy(s.p)
    f.v.copy(s.v)
    f.anchor = s.anchor ? f.a.copy(s.anchor) : null
    f.elbow2 = s.elbow2 ? f.c.copy(s.elbow2) : null
    f.fixedLength = s.fixedLength
    f.pivot = s.pivot ? f.b.copy(s.pivot) : null
    if (s.slings) for (let i = 0; i < 2; i++) f.pair[i].copy(s.slings[i])
    f.slings = s.slings ? f.pair : null
    f.left = hero.limbs[0].grip
    f.right = hero.limbs[1].grip
    f.squeeze = hero.head.children[0].scale.y
    for (const k of [
      'ground',
      'perched',
      'hand',
      'rope',
      'pull',
      'age',
      'tension',
      'takeoff',
      'load',
      'glide',
      'bank',
    ])
      f[k] = s[k]
    for (let i = 0; i < nodes.length; i++) {
      nodes[i].position.toArray(f.pose, i * 7)
      nodes[i].quaternion.toArray(f.pose, i * 7 + 3)
    }
    while (count > 1 && f.time - get(0).time > 20) {
      first = (first + 1) % capacity
      count--
    }
  }
  function show(i) {
    const f = get(i)
    if (f.night !== night.value) applyTime?.(f.night)
    for (let j = 0; j < nodes.length; j++) {
      nodes[j].position.fromArray(f.pose, j * 7)
      nodes[j].quaternion.fromArray(f.pose, j * 7 + 3)
    }
    hero.limbs[0].grip = f.left
    hero.limbs[1].grip = f.right
    hero.focus((1 - f.squeeze) / 0.29)
    hero.refit()
    game.reconstruct(f)
    return f
  }
  // At photo entry keep an exact final sample even between two recording ticks.
  function open(render, status) {
    record(game.state, true)
    let cursor = count - 1,
      playing = false,
      clock = get(cursor).time,
      rate = 0.5
    function refresh() {
      const f = show(cursor)
      status(
        (f.time - get(count - 1).time).toFixed(2).replace('.', ',') + ' s',
        playing,
        rate,
        cursor,
        count,
      )
      render(f)
    }
    refresh()
    return {
      advance(dt) {
        if (!playing) return
        clock += dt * rate
        const last = cursor
        while (cursor < count - 1 && get(cursor + 1).time <= clock) cursor++
        if (cursor === count - 1) playing = false
        if (cursor !== last) refresh()
      },
      play() {
        if (cursor === count - 1) cursor = 0
        clock = get(cursor).time
        playing = !playing && count > 1
        refresh()
      },
      speed() {
        rate = rate === 1 ? 0.25 : rate * 2
        refresh()
      },
      seek(index) {
        playing = false
        cursor = Math.max(0, Math.min(count - 1, index))
        refresh()
      },
      step(dir) {
        playing = false
        cursor = Math.max(0, Math.min(count - 1, cursor + dir))
        refresh()
      },
      close() {
        show(count - 1)
      },
    }
  }
  return {
    record,
    clear,
    open,
    get count() {
      return count
    },
  }
}
