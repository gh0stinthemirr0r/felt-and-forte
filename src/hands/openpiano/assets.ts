// Adapted from OpenPiano packages/stage, © 2026 OpenPiano Contributors (MIT).
import {
  BufferAttribute,
  BufferGeometry,
  DataTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  RepeatWrapping,
} from 'three'

// The main view, magnifier and guide picker can coexist. Share the decoded
// immutable buffers while keeping geometry lifetimes local to each context.
let decoded: Promise<ArrayBuffer> | undefined
async function unpackHand() {
  const response = await fetch('/art/openpiano/hand.dat')
  if (!response.ok || !response.body) throw Error('OpenPiano hand mesh unavailable')
  const data = await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
  const [count, size] = new Uint32Array(data, 0, 2)
  if (!count || count > 65536 || !size || data.byteLength !== 8 + count * 48 + size * 2)
    throw Error('Invalid OpenPiano hand mesh')
  return data
}

export async function handGeometry() {
  const data = await (decoded ??= unpackHand().catch(error => {
    decoded = undefined
    throw error
  }))
  const [count, size] = new Uint32Array(data, 0, 2)
  const mesh = new BufferGeometry()
  mesh.setAttribute('position', new BufferAttribute(new Float32Array(data, 8, count * 3), 3))
  mesh.setAttribute(
    'normal',
    new BufferAttribute(new Float32Array(data, 8 + 12 * count, count * 3), 3),
  )
  mesh.setAttribute(
    'aJoint',
    new BufferAttribute(new Uint8Array(data, 8 + 24 * count, count * 4), 4),
  )
  mesh.setAttribute(
    'aWeight',
    new BufferAttribute(new Float32Array(data, 8 + 28 * count, count * 4), 4),
  )
  mesh.setAttribute(
    'aSkin',
    new BufferAttribute(new Uint8Array(data, 8 + 44 * count, count * 4), 4, true),
  )
  mesh.setIndex(new BufferAttribute(new Uint16Array(data, 8 + 48 * count, size), 1))
  return mesh
}

export function grainTexture() {
  const side = 256
  const data = new Uint8Array(side * side * 4)
  let seed = 71037
  for (let i = 0; i < data.length; i++) {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    data[i] = seed >>> 24
  }
  const tex = new DataTexture(data, side, side)
  tex.wrapS = tex.wrapT = RepeatWrapping
  tex.generateMipmaps = true
  tex.minFilter = LinearMipmapLinearFilter
  tex.magFilter = LinearFilter
  tex.needsUpdate = true
  return tex
}
