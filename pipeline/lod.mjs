import { MeshoptSimplifier } from 'meshoptimizer'
import fs from 'node:fs'
await MeshoptSimplifier.ready
const { p, t } = JSON.parse(fs.readFileSync('art/athlete.json'))
const [indices] = MeshoptSimplifier.simplify(new Uint32Array(t), new Float32Array(p), 3, 28140, 0.008)
console.log(t.length / 3, indices.length / 3)
fs.writeFileSync('art/action.json', JSON.stringify([...indices]) + '\n')
