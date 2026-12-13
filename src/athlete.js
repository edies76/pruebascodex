import * as T from 'three'
import data from '../art/athlete.json' with { type: 'json' }

// A continuous mesh. Each branch is resolved in pelvis space so the hands and
// feet can follow either an animation clip or a world-space contact point.
export function suit(parent, material) {
  const g = new T.BufferGeometry()
  g.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      data.p.map((n) => n * 0.0001),
      3,
    ),
  )
  g.setAttribute('skinIndex', new T.Uint16BufferAttribute(data.i, 4))
  g.setAttribute(
    'skinWeight',
    new T.Float32BufferAttribute(
      data.w.map((x) => x / 255),
      4,
    ),
  )
  g.setIndex(data.t)
  g.computeVertexNormals()
  const skin = new T.SkinnedMesh(g, material)
  const rest = data.bind.map((p) => new T.Vector3(...p))
  const bones = rest.map((v, i) => {
    const b = new T.Bone()
    b.name = 'joint_' + i
    b.position.copy(v)
    skin.add(b)
    return b
  })
  // All joints are expressed in the same pelvis space. Convert their
  // bind-relative rigid transforms to real and dual quaternion pairs.
  const real = bones.map((b) => b.quaternion)
  const dual = bones.map(() => new T.Quaternion())
  const shift = new T.Vector3()
  material.uniforms.jointQ = { value: real }
  material.uniforms.jointD = { value: dual }
  const skeleton = new T.Skeleton(bones)
  skin.bind(skeleton)
  skin.normalizeSkinWeights()
  skin.frustumCulled = false
  skin.castShadow = true
  parent.add(skin)
  const dir = new T.Vector3(),
    dest = new T.Vector3(),
    align = new T.Quaternion()
  const curlAxis = new T.Vector3(1, 0, 0)
  function orient(i, a, b, rot) {
    let bone = bones[i]
    dir
      .subVectors(rest[i + 1], rest[i])
      .applyQuaternion(rot)
      .normalize()
    dest.subVectors(b, a).normalize()
    align.setFromUnitVectors(dir, dest)
    bone.quaternion.copy(align).multiply(rot)
    bone.position.copy(a)
  }
  return (body, pelvis, limbs) => {
    bones[0].quaternion.copy(pelvis.quaternion)
    bones[1].quaternion.copy(body.quaternion)
    for (const { s, grip, fore, palm, shin, boot } of limbs) {
      const i = s < 0 ? 2 : 9
      const shoulder = rest[i].clone().applyQuaternion(body.quaternion)
      orient(i, shoulder, fore.position, body.quaternion)
      orient(i + 1, fore.position, palm.position, bones[i].quaternion)
      bones[i + 2].position.copy(palm.position)
      bones[i + 2].quaternion.copy(bones[i + 1].quaternion)
      bones[i + 3].position
        .subVectors(rest[i + 3], rest[i + 2])
        .applyQuaternion(bones[i + 2].quaternion)
        .add(palm.position)
      bones[i + 3].quaternion
        .copy(bones[i + 2].quaternion)
        .multiply(align.setFromAxisAngle(curlAxis, 0.72 * grip))
      orient(
        i + 4,
        rest[i + 4].clone().applyQuaternion(pelvis.quaternion),
        shin.position,
        pelvis.quaternion,
      )
      orient(i + 5, shin.position, boot.position, bones[i + 4].quaternion)
      bones[i + 6].position.copy(boot.position)
      bones[i + 6].quaternion.copy(boot.quaternion)
    }

    for (let i = 0; i < bones.length; i++) {
      shift.copy(rest[i]).applyQuaternion(real[i]).sub(bones[i].position).multiplyScalar(-0.5)
      dual[i].set(shift.x, shift.y, shift.z, 0).multiply(real[i])
    }
  }
}
