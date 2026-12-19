// Each call identifies a physical unit. Printed faces, screw slots and button
// legends travel with the solid they're fixed to, including during interaction.
import * as T from 'three'
import { clamp, smooth } from './transfer.js'
export function part(node, order, x, y, z = 0, spin = 1) {
  node.userData.mount = { order, x, y, z, spin }
  return node
}

// Layers in a housing share the machine's depth axis and stay parallel
// during the exploded hold. Their flight rotations are independent.
export function layer(node, order, depth) {
  part(node, order, 0, 0, depth)
  node.userData.mount.axial = true
  return node
}

export function rigParts(root, id, counter) {
  const units = []
  function visit(node) {
    if (node.userData.mount || node.isMesh) {
      const i = units.length
      const a = i * 2.39996 + id * 0.93
      const {
        order,
        x,
        y,
        z,
        spin,
        axial = false,
      } = node.userData.mount ?? {
        order: 0.28 + 0.56 * (((i * 7) % 13) / 13),
        x: 1.27 * Math.cos(a),
        y: 1.36 * Math.sin(a),
        z: 0.3,
        spin: 1,
      }
      const sign = i % 2 ? 1 : -1
      units.push({
        node,
        axial,
        order,
        x,
        y,
        z,
        spin,
        sign,
        twist: Math.sin(i * 1.73 + id),
        delay: 0.096 * order,
        position: new T.Vector3(),
        rotation: new T.Quaternion(),
        scale: new T.Vector3(),
      })
    } else node.children.forEach(visit)
  }
  visit(root)
  const guide = new T.BufferGeometry()
  const points = new T.BufferAttribute(new Float32Array(units.length * 6), 3)
  guide.setAttribute('position', points)
  const lines = new T.LineSegments(
    guide,
    new T.LineBasicMaterial({ color: 0xff601c, transparent: true, depthWrite: false }),
  )
  lines.frustumCulled = false
  lines.visible = false
  root.parent.add(lines)
  const origin = new T.Vector3(),
    offset = new T.Vector3(),
    inv = new T.Quaternion(),
    spinQ = new T.Quaternion(),
    angles = new T.Euler()
  let active = false,
    previous = -1
  function reset() {
    if (!active) return
    for (const { node, position, rotation, scale } of units) {
      node.position.copy(position)
      node.quaternion.copy(rotation)
      node.scale.copy(scale)
    }
    active = lines.visible = false
  }
  function apply(u) {
    if (u >= 1) return
    active = true
    root.updateMatrixWorld(true)
    let count = 0,
      locked = 0
    const narrow = innerWidth <= 720
    // The two wide enclosures turn almost edge-on. Keep the plate spacing
    // proportional to the housing on phones, where the whole rig scales down.
    const spacing = id === 4 || id === 7 ? 1.34 : narrow ? 0.79 : 1
    for (const part of units) {
      const { node, axial, x, y, z, order, delay, sign, twist, spin } = part
      part.position.copy(node.position)
      part.rotation.copy(node.quaternion)
      part.scale.copy(node.scale)
      // Begin at the receiving spindle. Ease the components out on short
      // paths to a held exploded pose, then seat from the chassis out.
      const flight = smooth(delay, delay + 0.32, u)
      const seat = clamp((u - 0.461 - order * 0.236) / 0.29)
      const gap = 1 - smooth(0, 1, seat)
      if (seat >= 0.975) locked++
      if (seat === 1) continue
      const far = 1 - flight
      if (axial) {
        offset.set(0, 0, z * gap * spacing).applyQuaternion(root.quaternion)
      } else {
        offset.set(x * (narrow ? 0.67 : 1) * gap, y * gap, z * gap)
      }
      const size = root.scale.x
      origin.setFromMatrixPosition(node.matrixWorld)
      offset.multiplyScalar(size * flight)
      offset.x += (root.position.x - origin.x) * far
      offset.y += (root.position.y + 1.91 * size - origin.y) * far
      offset.z += (0.12 - origin.z) * far
      if (flight > 0.1 && gap > 0.04 && Math.hypot(x, y, z) > 0.55) {
        origin.toArray(points.array, count++ * 3)
        origin.add(offset).toArray(points.array, count++ * 3)
      }
      // Convert screen-aligned offsets into each moving parent's coordinates.
      // The incoming parts may belong to rotating reels or a flipping carrier.
      inv.setFromRotationMatrix(rotation.extractRotation(node.parent.matrixWorld)).invert()
      node.position.add(offset.applyQuaternion(inv).divideScalar(size))
      angles.set(
        -0.32 * far + 0.061 * twist * gap,
        axial ? 0 : 0.09 * sign * gap,
        spin > 2 ? gap * 1.6 : sign * (0.16 * far + (axial ? 0 : 0.038 * gap)),
      )
      if (axial) angles.x = -0.32 * far
      node.quaternion.premultiply(spinQ.setFromEuler(angles))
      node.scale.multiplyScalar(flight)
    }
    if (locked !== previous) {
      previous = locked
      counter.textContent = locked
        ? 'ASSEMBLY  /  ' + String(locked).padStart(2, '0') + ' OF ' + units.length
        : 'EXPLODED VIEW  /  ' + units.length + ' PARTS'
    }
    guide.setDrawRange(0, count)
    points.needsUpdate = true
    lines.visible = count > 0
    lines.material.opacity = 0.31 * smooth(0.255, 0.412, u) * (1 - smooth(0.68, 0.91, u))
  }
  const rotation = new T.Matrix4()
  return { reset, apply }
}
