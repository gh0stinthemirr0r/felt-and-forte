import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { Matrix3, Quaternion, Vector3 } from 'three'
import { lessons } from '../src/course.ts'
import { assign, type Contact } from '../src/hands/assignment.ts'
import { LiveMotion, type HandFrame } from '../src/hands/motion.ts'
import { keyGeometry, MM, SLOPE } from '../src/hands/action.ts'
import { BLACK_LENGTH, BLACK_WIDTH, WHITE_LENGTH, windows } from '../src/hands/keyboard.ts'
import { handGeometry } from '../src/hands/openpiano/assets.ts'
import { surface } from '../src/hands/openpiano/action.ts'
import type { HandPose } from '../src/hands/openpiano/performer.ts'
import skeleton from '../src/hands/openpiano/data/rig.json' with { type: 'json' }
import pads from '../src/hands/openpiano/data/pads.json' with { type: 'json' }

const bind = skeleton.map(chain => chain.map(p => new Vector3(...p)))
const blackFront = (WHITE_LENGTH - BLACK_LENGTH) * MM

function overKey(key: ReturnType<typeof keyGeometry>, x: number, z: number) {
  if (z > 0 || z < -WHITE_LENGTH * MM) return false
  if (key.dark) return z <= -blackFront && Math.abs(x-key.x) < MM * BLACK_WIDTH / 2
  return z > -blackFront ? Math.abs(x-key.x) < MM / 2 : x > key.stem[0] && x < key.stem[1]
}

// OpenPiano solves both hands in the right-hand frame. Reflect the left in X
// just as the renderer does. The center of a finger is above the key, so test
// the lowest actual pad samples within that key's footprint, in millimetres.
function checkPad(hand: HandPose, { note, left, finger }: Contact) {
  const i = finger - 1, tip = hand.tips[i], pad = hand.pads[i]
  const key = keyGeometry(note), sign = left ? -1 : 1
  const label = (left ? 'L' : 'R') + finger + ' on MIDI ' + note
  assert.ok(tip.touch && tip.event?.pitch === note, label)
  assert.ok(overKey(key, sign*pad.x, pad.z), 'Wrong key for ' + label)
  const rotation = new Matrix3().setFromMatrix4(hand.bones[3 * finger])
  const point = new Vector3()
  let clearance = Infinity
  for (let k = 0; k < pads[i].length; k += 3) {
    point.fromArray(pads[i], k).applyMatrix3(rotation).add(pad)
    if (overKey(key, sign*point.x, point.z))
      clearance = Math.min(clearance, point.y - surface(key.dark, point.z, 1))
  }
  assert.ok(Math.abs(clearance) < .5, label + ' pad clearance ' + clearance + ' mm')
}

let attack = 0
function play(contacts: Contact[], motion = new LiveMotion(), cue?: Contact) {
  const frame: HandFrame = {
    contacts, cue, at: 0, still: true, bounds: windows.full, session: {},
    attacks: new Map(contacts.map(c => [c.note, ++attack])), velocities: new Map(),
  }
  const pose = motion.sample(frame, 400)
  assert.deepEqual(motion.travel, new Map(contacts.map(c => [c.note, 1])))
  const pair = [pose.left, pose.right]
  assert.equal(pair.flatMap(h => h.tips).filter(t => t.touch).length, contacts.length)
  for (const hand of pair) {
    assert.equal(hand.bones.length, 17)
    for (const bone of hand.bones) assert.ok(bone.elements.every(Number.isFinite))
    for (const [i, chain] of hand.handJoints.entries()) {
      assert.deepEqual(hand.pads[i], chain[3])
      // Every rigid segment must connect the same two joints as its matrix.
      for (let j = 0; j < 3; j++) {
        const bone = hand.bones[1 + 3*i + j]
        for (const index of [j, j+1])
          assert.ok(bind[i][index].clone().applyMatrix4(bone).distanceTo(chain[index]) < 1e-6)
        const rest = bind[i][j].distanceTo(bind[i][j+1])
        assert.ok(Math.abs(chain[j].distanceTo(chain[j+1]) - rest) < 1e-6)
      }
    }
  }
  for (const c of contacts) checkPad(c.left ? pose.left : pose.right, c)
  return pose
}

test('all 128 MIDI pitches bring one pad to the correct white or raised surface', () => {
  for (let note = 0; note <= 127; note++) {
    const contacts = assign([note], [])
    assert.equal(contacts.length, 1)
    assert.equal(contacts[0].note, note)
    play(contacts)
  }
})

test('every lesson reaches each written finger, including crossings and changes of hand', () => {
  for (const lesson of lessons) {
    let prior: Contact[] = []
    const motion = new LiveMotion()
    for (const { midi, finger } of lesson.bars.flat()) {
      if (!midi) continue
      const hints = finger ? [{ note: midi, left: midi < 60, finger }] : []
      prior = assign([midi], prior, hints)
      if (finger) assert.deepEqual(prior, hints)
      play(prior, motion)
    }
  }
})

test('all six pads lift after a chord and return on the next attack', () => {
  const motion = new LiveMotion()
  const contacts = assign([48,52,55,60,64,67], [])
  assert.equal(contacts.length, 6)
  const pressed = play(contacts, motion), idle = play([], motion)
  for (const { left, finger } of contacts) {
    const side = left ? 'left' : 'right'
    assert.ok(idle[side].pads[finger-1].y > pressed[side].pads[finger-1].y)
  }
  play(contacts, motion)
})

test('wide jumps and dense grips keep contacts on their keys without pressing a cue', () => {
  let prior: Contact[] = []
  const motion = new LiveMotion()
  const jumps = [[60],[60,61,64,67],[21,25,28,32,99,104,108],[],[60,72],[60,61,62,63,64,65,66,67,68,69]]
  for (const notes of jumps) {
    prior = assign(notes, prior)
    play(prior, motion, { note: 62, left: false, finger: 2 })
  }
})

test('the two-octave six-note grip keeps the wrist aligned with the forearm', () => {
  for(const bass of [36,43,48,55,60]){
    const notes=[0,7,12,16,19,24].map(n=>bass+n)
    const pose=play(assign(notes,[]))
    for(const hand of [pose.left,pose.right]){
      const arm=hand.elbow.clone().sub(hand.origin)
      const palm=hand.origin.clone().sub(hand.handJoints[2][0])
      // Compare the two axes as seen directly from above. Ignore the
      // normal vertical rise from the wrist to the middle knuckle.
      const turn=Math.abs(Math.atan2(arm.x,arm.z)-Math.atan2(palm.x,palm.z))
      assert.ok(turn<Math.PI/12, 'Sideways wrist bend at '+bass+': '+turn)
    }
  }
})

test('a nearby cue leaves the idle thumb clear of the sounding hand', () => {
  const { left, right } = play(assign([59], []), new LiveMotion(), { note: 60, left: false, finger: 1 })
  assert.ok(!right.tips[0].touch)
  // The wrist origin is behind the palm. Measure lateral reach from the
  // thumb's actual root and clearance in 3D, including staggered hands.
  const thumb = right.pads[0], opposite = left.pads[0].clone()
  opposite.x *= -1
  assert.ok(right.handJoints[0][0].x - thumb.x < 3 * MM)
  assert.ok(thumb.x > opposite.x && thumb.distanceTo(opposite) > 2 * 9.22)
})

test('both thumbs pivot below the index knuckle and open sideways for an octave', () => {
  const idle = play([])
  for (const left of [true, false]) {
    const side = left ? 'left' : 'right'
    const [base, mcp, , tip] = idle[side].handJoints[0]
    const [knuckle] = idle[side].handJoints[1]
    assert.ok(base.z > knuckle.z + 2*MM && base.y < knuckle.y)
    assert.ok(mcp.z > knuckle.z && knuckle.x - mcp.x > .6*MM)
    assert.ok(tip.z > idle[side].pads[1].z + MM)
    const octave = [{ note: 60, left, finger: 1 }, { note: left ? 48 : 72, left, finger: 5 }]
    const [a, b, , t] = play(octave)[side].handJoints[0]
    assert.ok(a.x - b.x > base.x - mcp.x)
    assert.ok(a.x - t.x > base.x - tip.x + MM)
  }
})

test('crossing the split preserves the order of both sets of fingertips', () => {
  for (const notes of [[107,95,101],[60,61,63,66,68,70,71],[60,72,59,58]]) {
    const { left, right } = play(assign(notes, []))
    assert.ok(left.pads[0].x + right.pads[0].x > 0)
    for (const h of [left, right]) for (let i = 1; i < 5; i++) assert.ok(h.pads[i].x > h.pads[i-1].x)
  }
})

// Mirror about D so the black-key geometry and fingering are comparable.
const grips: [number[], number[]][] = [
  [[60,64,67],[1,3,5]], [[60,72],[1,5]], [[60,67,72],[1,3,5]],
  [[60,64,67,72],[1,2,3,5]], [[62,66,69],[1,3,5]], [[61,65,68],[1,3,4]],
  [[60,64,67,70],[1,2,4,5]], [[61,73],[1,5]], [[60,61,62,63,64],[1,2,3,4,5]],
]
function grip(notes: number[], fingers: number[], left: boolean) {
  return notes.map((note, i) => ({ note: left ? 124-note : note, finger: fingers[i], left }))
}

test('each finger curls in one plane without reversing the last joint on wide and mixed grips', () => {
  for (const [notes, fingers] of grips) for (const left of [false, true]) {
    const pose = play(grip(notes, fingers, left))[left ? 'left' : 'right']
    for (const [a,b,c,d] of pose.handJoints.slice(1)) {
      const upper = b.clone().sub(a), middle = c.clone().sub(b), lower = d.clone().sub(c)
      const bend = upper.angleTo(middle), curl = middle.angleTo(lower)
      assert.ok(lower.y < 0 && bend < Math.PI * 2/3)
      assert.ok(curl > 0 && curl < bend)
      const normal = upper.clone().cross(middle).normalize()
      assert.ok(normal.dot(middle.clone().cross(lower).normalize()) > .999)
    }
  }
})

test('the packaged OpenPiano rig has one closed, consistently wound surface and normalized weights', async t => {
  const model = readFileSync(new URL('../public/art/openpiano/hand.dat', import.meta.url))
  let bytes = gzipSync(new Uint8Array(8))
  t.mock.method(globalThis, 'fetch', async (url: string) => {
    assert.equal(url, '/art/openpiano/hand.dat')
    return new Response(new Uint8Array(bytes))
  })
  await assert.rejects(handGeometry(), /Invalid OpenPiano/)
  bytes = model
  const mesh = await handGeometry()
  t.after(() => mesh.dispose())
  const { position, normal, aWeight, aJoint, aSkin } = mesh.attributes
  const ix = mesh.index!.array, used = new Set<number>()
  assert.equal(position.count, 52770)
  assert.equal(ix.length, 316608)
  for (const attr of [position, normal, aWeight, aJoint, aSkin]) {
    assert.equal(attr.count, position.count)
    assert.ok(attr.array.every(Number.isFinite))
  }
  assert.ok(aSkin.normalized)
  for (let i = 0; i < position.count; i++) {
    let total = 0
    for (let j = 4*i; j < 4*i + 4; j++) {
      const weight = aWeight.array[j]
      assert.ok(weight >= 0 && aJoint.array[j] < 17)
      total += weight
      if (weight) used.add(aJoint.array[j])
    }
    assert.ok(Math.abs(total - 1) < 1e-6)
    assert.ok(Math.abs(new Vector3().fromBufferAttribute(normal, i).length() - 1) < 1e-6)
  }
  assert.deepEqual([...used].sort((a,b) => a-b), Array.from({ length: 17 }, (_, i) => i))
  const edges = Array.from({ length: position.count }, () => new Set<number>())
  for (let i = 0; i < ix.length; i += 3) for (let j = 0; j < 3; j++) {
    const a = ix[i+j], b = ix[i+(j+1)%3]
    assert.ok(a !== b && b < position.count && a < position.count && !edges[a].has(b))
    edges[a].add(b)
  }
  const visited = new Set([0])
  for (const a of visited) for (const b of edges[a]) {
    visited.add(b)
    assert.ok(edges[b].has(a), 'open edge')
  }
  assert.equal(visited.size, position.count)

  // Reconstruct the shader's dual-quaternion blend on the CPU. This checks
  // actual mesh vertices as well as the smaller contact samples tested above.
  function deform(hand: HandPose) {
    const bones = hand.bones.map(m => {
      const q = new Quaternion().setFromRotationMatrix(m)
      const p = new Vector3().setFromMatrixPosition(m).multiplyScalar(.5)
      return { q, d: new Quaternion(p.x,p.y,p.z,0).multiply(q) }
    })
    const rot = new Quaternion(), delta = new Quaternion(), p = new Vector3(), n = new Vector3()
    const vertices = new Float32Array(position.array.length)
    const normals = new Float32Array(normal.array.length)
    for (let i = 0; i < position.count; i++) {
      const first = bones[aJoint.array[i*4]].q
      rot.set(0,0,0,0)
      delta.set(0,0,0,0)
      for (let j = i*4; j < i*4+4; j++) {
        const { q, d } = bones[aJoint.array[j]]
        const w = aWeight.array[j] * (first.dot(q) < 0 ? -1 : 1)
        rot.set(rot.x+q.x*w, rot.y+q.y*w, rot.z+q.z*w, rot.w+q.w*w)
        delta.set(delta.x+d.x*w, delta.y+d.y*w, delta.z+d.z*w, delta.w+d.w*w)
      }
      const scale = 2 / rot.length()
      p.fromBufferAttribute(position, i).applyQuaternion(rot.normalize())
      n.fromBufferAttribute(normal, i).applyQuaternion(rot).toArray(normals, i*3)
      delta.multiply(rot.conjugate())
      p.x += delta.x * scale
      p.y += delta.y * scale
      p.z += delta.z * scale
      p.toArray(vertices, i*3)
    }
    return { vertices, normals }
  }

  function measure(vertices: ArrayLike<number>, normals: ArrayLike<number>) {
    const a = new Vector3(), b = new Vector3(), c = new Vector3()
    const mean = new Vector3(), camera = new Vector3(0, 1, SLOPE).normalize()
    let area = 0, volume = 0, folded = 0, exposed = 0
    for (let i = 0; i < ix.length; i += 3) {
      a.fromArray(vertices, ix[i]*3)
      b.fromArray(vertices, ix[i+1]*3).sub(a)
      c.fromArray(vertices, ix[i+2]*3).sub(a)
      const face = b.cross(c)
      const size = face.length() / 2
      assert.ok(size > 0, 'collapsed or non-finite triangle')
      area += size
      volume += a.dot(face)/6
      // Creases can fold into the palm. Check the dorsal surface within
      // 45 degrees of the overhead camera, plus all sides of the fingers' pads.
      mean.fromArray(normals, ix[i]*3).add(a.fromArray(normals, ix[i+1]*3))
        .add(c.fromArray(normals, ix[i+2]*3)).normalize()
      const bone = aJoint.array[4*ix[i]]
      if ((bone > 0 && bone % 3 === 0) || mean.dot(camera) > Math.SQRT1_2) {
        exposed += size
        if (face.dot(mean) < 0) folded += size
      }
    }
    assert.ok(folded < exposed * .0001, 'folded skin visible from above or at a fingertip')
    return { area, volume }
  }

  const rest = measure(position.array, normal.array)
  assert.ok(rest.volume > 0)
  for (const [notes, fingers] of grips) for (const left of [false, true]) {
    const contacts = grip(notes, fingers, left)
    const { vertices, normals } = deform(play(contacts)[left ? 'left' : 'right'])
    const { area, volume } = measure(vertices, normals)
    assert.ok(Math.abs(area/rest.area - 1) < .05)
    assert.ok(Math.abs(volume/rest.volume - 1) < .05)
    for (const { finger, note } of contacts) {
      const key = keyGeometry(note)
      let nearest = Infinity
      for (let i = 0; i < position.count; i++) {
        if (aJoint.array[i*4] !== 3*finger) continue
        const x = vertices[i*3] * (left ? -1 : 1), y = vertices[i*3+1], z = vertices[i*3+2]
        if (overKey(key, x, z)) nearest = Math.min(nearest, y - surface(key.dark, z, 1))
      }
      assert.ok(Math.abs(nearest) < .5, 'MIDI ' + note + ' skin clearance ' + nearest + ' mm')
    }
  }
})
