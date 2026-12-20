import {test} from 'node:test'
import {strict as assert} from 'node:assert'
import {assign,type Contact} from '../src/hands/assignment.ts'
import {keyAt} from '../src/hands/keyboard.ts'

const L = (note:number,finger:number):Contact => ({note,left:true,finger})
const R = (note:number,finger:number):Contact => ({note,left:false,finger})

function feasible(notes:number[], pose:Contact[]) {
  assert.deepEqual(pose.map(c => c.note),notes.filter(n => pose.some(c => c.note === n)))
  assert.ok(pose.length <= 10)
  const centers:number[] = []
  for (const left of [true,false]) {
    const hand = pose.filter(c => c.left === left).sort((a,b) => a.note-b.note)
    if (!hand.length) continue
    assert.ok(hand.at(-1)!.note - hand[0].note <= 12)
    const direction = left ? -1 : 1
    let sum = 0
    hand.forEach(({note,finger},i) => {
      assert.ok(Number.isInteger(finger) && finger >= 1 && finger <= 5)
      if (i) assert.ok(direction*(finger-hand[i-1].finger) > 0)
      sum += keyAt(note).x + direction*(3-finger)
    })
    centers.push(sum/hand.length)
  }
  if (centers.length === 2) {
    assert.ok(centers[1]-centers[0] >= 2.75)
    assert.ok(Math.max(...pose.filter(c => c.left).map(c => c.note)) <
      Math.min(...pose.filter(c => !c.left).map(c => c.note)))
  }
}

test('bass, treble, black keys and keyboard edges cover all 88 notes',()=>{
  for (let n=21; n<=108; n++) {
    const [c] = assign([n],[])
    assert.equal(c.note,n)
    assert.equal(c.left,n<60)
    if (keyAt(n).black) assert.ok([2,3,4].includes(c.finger))
  }
  assert.deepEqual(assign([108,21],[]),[R(108,5),L(21,5)])
})

test('serial arrivals preserve both hands on a broken chord and on release',()=>{
  const expected = [R(60,1),L(48,5),R(64,3),L(52,3),R(67,5),L(55,1)]
  const held:number[] = []
  let pose:Contact[] = []
  for (const c of expected) {
    held.push(c.note)
    pose = assign(held,pose)
    assert.deepEqual(pose,expected.slice(0,held.length))
  }
  assert.deepEqual(assign([64,52],pose),[R(64,3),L(52,3)])
  assert.deepEqual(assign([],pose),[])
})

test('released contacts inform the next note and allow a thumb pass',()=>{
  assert.deepEqual(assign([62],[R(60,2)]),[R(62,3)])
  assert.deepEqual(assign([69],[R(67,5)]),[R(69,1)])
  assert.deepEqual(assign([58],[L(57,3)]),[L(58,2)])
})

test('fresh attacks on the same pitch do not inherit a released chord’s grip',()=>{
  const chord = assign([59,60],assign([59],[]),[],new Set([59]))
  const heldC = assign([60],chord,[],new Set([60]))
  assert.deepEqual(heldC,[L(60,2)])
  assert.deepEqual(assign([],heldC,[],new Set()),[])
  // These IDs changed even if release and restrike fit inside a single frame.
  const fresh = assign([60],heldC,[],new Set())
  assert.deepEqual(fresh,[R(60,1)])
  assert.deepEqual(assign([60,64,67],heldC,[],new Set()),[R(60,1),R(64,3),R(67,5)])
  assert.deepEqual(assign([69],[R(67,5)],[],new Set()),[R(69,1)])
})

test('a pure release keeps the surviving fingers even when the palm centers move closer',()=>{
  const notes = [60,72,59,58]
  let previous:Contact[] = []
  for (let i=0; i<notes.length; i++) {
    previous = assign(notes.slice(0,i+1),previous,[],new Set(notes.slice(0,i)))
  }
  assert.deepEqual(previous,[R(60,1),R(72,5),L(59,3),L(58,4)])
  const survivors = [60,59,58]
  const kept = assign(survivors,previous,[],new Set(survivors))
  assert.deepEqual(kept,[R(60,1),L(59,3),L(58,4)])
  assert.deepEqual(assign(survivors,kept,[],new Set(survivors)),kept)
})

test('a new attack can change one finger while a held neighbor and explicit score hints persist',()=>{
  const previous = [L(60,2),R(64,4)]
  assert.deepEqual(assign([60,64],previous,[],new Set([64])),[R(60,2),R(64,4)])
  assert.deepEqual(assign([60],[R(60,1)],[L(60,3)],new Set([60])),[L(60,3)])
})

test('shared register can support distinct hands without crossing or overlapping',()=>{
  const score = [R(62,1),L(60,1),R(65,3),L(58,3)]
  const notes = score.map(c => c.note)
  const pose = assign(notes,[R(60,1),R(62,2)],score)
  assert.deepEqual(pose,score)
  feasible(notes,pose)
  assert.deepEqual(assign([60,64,67],[],[L(60,5),L(64,3),L(67,1)]),[L(60,5),L(64,3),L(67,1)])
})

test('compact figures stay together and adjacent accidentals use ordered fingers',()=>{
  for (const notes of [[60,61,62,63,64],[72,76,79,84],[48,52,55],[59,60,62]]) {
    const pose = assign(notes,[])
    assert.equal(pose.length,notes.length)
    assert.ok(pose.every(c => c.left === pose[0].left))
    feasible(notes,pose)
  }
})

test('ten-note chords fit both a shared octave and separated registers',()=>{
  for (const notes of [[60,61,62,63,64,65,66,67,68,69],[108,21,107,22,106,23,105,24,104,25]]) {
    let pose:Contact[] = []
    for (let i=1; i<=notes.length; i++) pose = assign(notes.slice(0,i),pose)
    assert.equal(pose.length,10)
    feasible(notes,pose)
  }
})

test('black-key thumbs avoid off-center stretches and a cramped adjacent index on either hand',()=>{
  // Reflect around D so accidentals and their white-key neighbors stay mirrored.
  for (const shape of [[70,78,81,82],[61,67,70,73],[61,62,68,71]]) {
    for (const notes of [shape,shape.map(n => 112-n)]) {
      let serial:Contact[] = []
      for (let i=1; i<=notes.length; i++) serial = assign(notes.slice(0,i),serial)
      for (const pose of [assign(notes,[]),serial]) {
        assert.equal(pose.length,notes.length)
        feasible(notes,pose)
        for (const thumb of pose.filter(c => c.finger === 1 && keyAt(c.note).black)) {
          const hand = pose.filter(c => c.left === thumb.left)
          const x = keyAt(thumb.note).x
          const span = hand.reduce((sum,c) => sum + Math.abs(keyAt(c.note).x-x) + 3-c.finger,0)
          assert.ok(span/hand.length <= 3.65)
          const index = hand.find(c => c.finger === 2)
          if (index) assert.ok(Math.abs(keyAt(index.note).x-x) >= .7)
        }
      }
    }
  }
  const octave = [R(61,1),R(73,5)]
  assert.deepEqual(assign([61,73],[],octave),octave)
})

test('contradictory hints cannot force duplicate fingers, impossible spans or crossed wrists',()=>{
  for (const hints of [[L(60,3),R(61,3)],[R(60,2),R(61,2)],[R(60,1),L(61,1)],[R(60,0),R(61,8)]]) {
    const pose = assign([60,61],[],hints)
    assert.equal(pose.length,2)
    feasible([60,61],pose)
  }
  const octave = assign([60,72],[],[R(60,3),R(72,4)])
  assert.equal(octave.length,2)
  feasible([60,72],octave)
  assert.notDeepEqual(octave,[R(60,3),R(72,4)])
})

test('overfull or impossible input returns only reachable contacts without mutating input',()=>{
  const scattered = [21,45,69,93,108]
  const result = assign(Object.freeze(scattered),[L(21,5),R(108,5)])
  assert.deepEqual(result,[L(21,5),R(108,5)])
  const all = Array.from({length:88},(_,i) => 108-i)
  const ten = assign(all,[])
  assert.equal(ten.length,10)
  feasible(all,ten)
  assert.deepEqual(assign([20,60,60,109,NaN],[]),[R(60,1)])
})
