import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const files = fs.readdirSync('art').filter((f) => f.endsWith('.glb') && f !== 'collection.glb')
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
const reduced = JSON.parse(fs.readFileSync('art/action.json'))
assert(reduced.length > 0 && reduced.length % 3 === 0 && reduced.length < t.length)
assert(reduced.every((index) => Number.isInteger(index) && index >= 0 && index < p.length / 3))
console.log('OK · Cinco personajes animados, esqueleto del héroe y pesos de la malla.')
const catalogue = JSON.parse(fs.readFileSync('src/collection.json'))
const city = fs.readFileSync('art/collection.glb')
assert.equal(city.readUInt32LE(8), city.length)
const model = JSON.parse(city.subarray(20, 20 + city.readUInt32LE(12)))
for (const [id, { faces, size }] of Object.entries(catalogue)) {
  assert(size.every((a) => a > 0) && faces[0] > faces[1])
  for (let i = 0; i < 2; i++) {
    const n = model.nodes.find((n) => n.name === id + i)
    assert(n)
    assert(model.meshes[n.mesh].primitives.every((p) => model.accessors[p.indices].count > 0))
  }
}
for (const i of model.bufferViews)
  assert((i.byteOffset || 0) + i.byteLength <= model.buffers[0].byteLength)
console.log('OK · Modelos urbanos, distancias de detalle y límites de memoria.')
