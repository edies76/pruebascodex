import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const files = fs.readdirSync('art').filter((f) => f.endsWith('.glb'))
assert.equal(files.length, 5)
const loader = new GLTFLoader()
for (const file of files) {
  const data = Uint8Array.from(fs.readFileSync('art/' + file))
  const { scene, animations } = await loader.parseAsync(data.buffer, '')
  assert(scene.getObjectByProperty('isSkinnedMesh', true))
  for (const name of ['Idle', 'Walk', 'Run', 'Victory', 'Jump', 'Roll']) {
    assert(
      animations.some((clip) => clip.name === name && clip.duration > 0 && clip.validate()),
      file + ' ' + name,
    )
  }
}
const { bind, p, i, w, t } = JSON.parse(fs.readFileSync('art/athlete.json'))
assert.equal(bind.length, 16)
assert.equal(w.length, (p.length / 3) * 4)
assert.equal(i.length, w.length)
assert(i.every((index) => index >= 0 && index < bind.length))
assert(t.every((index) => index >= 0 && index < p.length / 3))
for (let j = 0; j < w.length; j += 4) assert.equal(w[j] + w[j + 1] + w[j + 2] + w[j + 3], 255)
console.log('OK · Cinco personajes animados, esqueleto del héroe y pesos de la malla.')
