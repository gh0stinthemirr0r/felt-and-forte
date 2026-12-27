import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { assign, LiveFingering } from '../src/hands/assignment.ts'
import { keyGeometry, MM, worldX } from '../src/hands/action.ts'
import { windows } from '../src/hands/keyboard.ts'
import { LiveMotion, type HandFrame } from '../src/hands/motion.ts'

// The same note number keeps its attack ID across frames unless we
// explicitly restrike it. Times below are milliseconds on the display clock.
function frame(notes: number[], at = 0, options: Partial<HandFrame> = {}): HandFrame {
  return {
    contacts: assign(notes, []), at, still: false, session: {}, bounds: windows.full,
    attacks: new Map(notes.map(n => [n, n+1])),
    velocities: new Map(notes.map(n => [n, 85])), ...options,
  }
}

function idle() {
  const motion = new LiveMotion()
  motion.sample(frame([]), 0)
  return motion
}

test('both resting wrists fit the visible keyboard on offset and transposed controllers', () => {
  for (const bounds of [windows.full, windows.studio, {start:-12,width:15}, {start:47,width:15}]) {
    const motion = new LiveMotion()
    const {left,right} = motion.sample(frame([],0,{bounds}), 0)
    assert.ok(-left.origin.x >= worldX(bounds.start+2))
    assert.ok(right.origin.x <= worldX(bounds.start+bounds.width-2))
    assert.ok(right.origin.x+left.origin.x > 5*MM)
    assert.equal(motion.travel.size,0)
    assert.ok(!motion.moving)
  }
})

test('MIDI zero is a real strike and releases independently of idle fingers', () => {
  const motion = idle()
  const attack = frame([0],100)
  motion.sample(attack,120)
  assert.ok(motion.travel.get(0)! > 0 && motion.travel.get(0)! < 1)
  motion.sample(attack,460)
  assert.deepEqual(motion.travel,new Map([[0,1]]))
  motion.sample(frame([],470),520)
  assert.equal(motion.travel.size,0)
})

test('the finger bends on approach, follows the key up, then lifts clear', () => {
  const motion = idle()
  const hit = frame([64],400)
  const hand = motion.sample(hit,400).right
  const pad = hand.pads[2]
  const before = pad.clone()
  const joint = hand.bones[8].clone()
  motion.sample(hit,416)
  assert.ok(pad.y < before.y && motion.travel.get(64)! > 0)
  assert.ok(!joint.equals(hand.bones[8]))
  motion.sample(hit,480)
  assert.equal(motion.travel.get(64),1)
  const bottom = pad.clone()
  assert.ok(before.y-bottom.y > 15)
  assert.ok(Math.abs(bottom.x-keyGeometry(64).x) < MM/2)
  const off = frame([],600)
  const rising = motion.sample(off,621).right.pads[2].clone()
  assert.ok(Math.abs(motion.travel.get(64)!-.5)<1e-6)
  assert.ok(rising.y > bottom.y && rising.y < before.y)
  assert.ok(Math.abs(rising.x-bottom.x)<.1)
  const released = motion.sample(off,920).right.pads[2]
  assert.ok(released.y > rising.y+5)
  assert.equal(motion.travel.size,0)
  assert.ok(!motion.moving)
})

test('each key responds to its own velocity and only a new attack replays a pitch', () => {
  const motion = idle()
  const hit = frame([48,64],100,{velocities:new Map([[48,25],[64,127]])})
  motion.sample(hit,130)
  assert.ok(motion.travel.get(48)! > 0 && motion.travel.get(48)! < 1)
  assert.equal(motion.travel.get(64),1)
  const settled = motion.sample(hit,520).right.pads[2].clone()
  const held = motion.sample(hit,720_000)
  assert.ok(!motion.moving)
  assert.ok(held.right.pads[2].equals(settled))
  const repeat = frame([48,64],720_010,{attacks:new Map([[48,49],[64,222]])})
  motion.sample(repeat,720_018)
  assert.equal(motion.travel.get(48),1)
  assert.equal(motion.travel.get(64),0)
  motion.sample(repeat,720_090)
  assert.equal(motion.travel.get(64),1)
})

test('holding a thumb through a changing grip keeps the contact on the key throughout the arc', () => {
  const motion = idle()
  const start = motion.sample(frame([60],300),650).right.pads[0].clone()
  const grips = [[60,64,67],[48,55,60,64,67,72],[60,72],[60]]
  let prior = assign([60],[])
  for (const [index,notes] of grips.entries()) {
    prior = assign(notes,prior,[],new Set(prior.map(c=>c.note)))
    assert.deepEqual(prior.find(c=>c.note===60),{note:60,left:false,finger:1})
    const next = frame(notes,800+index*500,{contacts:prior})
    for (const ms of [0,8,18,30,46,65,320]) {
      const hand = motion.sample(next,next.at+ms).right
      assert.equal(motion.travel.get(60),1)
      const thumb = hand.pads[0]
      assert.ok(Math.hypot(thumb.x-start.x,thumb.z-start.z)<.1)
      assert.ok(thumb.distanceTo(hand.tips[0].pos)<.1)
    }
  }
})

test('rapid packets build a chord without snapping a moving finger to the keybed', () => {
  const motion = idle()
  const first = motion.sample(frame([60],500),508).right.pads[0].clone()
  const depth = motion.travel.get(60)!
  const next = frame([60,64],508)
  const second = motion.sample(next,508).right.pads[0]
  assert.ok(second.distanceTo(first)<.001)
  assert.ok(Math.abs(motion.travel.get(60)!-depth)<1e-6)
  assert.equal(motion.travel.get(64),0)
  motion.sample(next,580)
  assert.deepEqual(motion.travel,new Map([[60,1],[64,1]]))
})

test('a rapid release can be interrupted without reviving a stale strike', () => {
  const motion = idle()
  motion.sample(frame([48,61],100),190)
  motion.sample(frame([48],210),223)
  assert.ok(motion.travel.get(61)! < 1)
  const next = frame([48,63],224)
  motion.sample(next,235)
  assert.equal(motion.travel.get(48),1)
  assert.ok(motion.travel.get(63)! > 0 && motion.travel.get(63)! < 1)
  assert.ok(motion.travel.get(61)! > 0 && motion.travel.get(61)! < .5)
  motion.sample(next,300)
  assert.deepEqual(motion.travel,new Map([[48,1],[63,1]]))
})

test('a fast legato note lands on time even when its neighbor lifts between refreshes', () => {
  const motion = idle()
  motion.sample(frame([62],100),450)
  const attack = frame([62,64],500)
  const before = motion.sample(attack,510).right.pads[2].clone()
  const off = frame([64],520)
  const progress = motion.sample(off,520).right.pads[2].clone()
  assert.ok(progress.y < before.y)
  const hand = motion.sample(off,548).right
  assert.equal(motion.travel.get(64),1)
  assert.ok(hand.pads[2].distanceTo(hand.tips[2].pos)<.1)
})

test('a key release lifts continuously through the end of the rebound', () => {
  const motion = idle()
  motion.sample(frame([64],100),450)
  const off = frame([],500)
  let last = -Infinity
  for (let ms=0;ms<=75;ms++) {
    const y = motion.sample(off,500+ms).right.pads[2].y
    assert.ok(y >= last-.1, 'pad dropped back into the key at '+ms+' ms')
    last = y
  }
})

test('a chord change lifts the traveling pads clear while the shared thumb stays put', () => {
  const motion = idle()
  const start = motion.sample(frame([60,64,67],100),450).right
  const thumb = start.pads[0].clone()
  const notes = [60,65,69]
  const next = frame(notes,500,{contacts:notes.map((note,i)=>({note,left:false,finger:2*i+1}))})
  const middle = motion.sample(next,522).right
  assert.ok(middle.pads[0].distanceTo(thumb)<.25)
  assert.ok(middle.pads[2].y>8 && middle.pads[4].y>7)
  const end = motion.sample(next,570).right
  for (const i of [0,2,4]) assert.ok(end.pads[i].distanceTo(end.tips[i].pos)<.1)
})

test('both turns in a quick scale keep the long fingers separate and the wrist moving smoothly', () => {
  const motion = idle(), live = new LiveFingering()
  const notes = [60,62,64,65,67,69,71,72,71,69,67,65,64,62,60]
  let lastX:number|undefined
  function sample(active:number[], at:number, duration:number) {
    const next = frame([48,55,...active],at)
    const pitches = Array.from(next.attacks.keys())
    next.contacts = live.update(pitches,next.attacks,[],next.bounds,at)
    for (let dt=0;dt<duration;dt+=5) {
      const hand = motion.sample(next,at+dt).right
      if (lastX!==undefined) assert.ok(Math.abs(hand.origin.x-lastX)<9,'wrist snapped at '+(at+dt))
      lastX=hand.origin.x
      for (let i=1;i<4;i++) for (let j=1;j<=3;j++) {
        const a=hand.handJoints[i][j], b=hand.handJoints[i+1][j]
        assert.ok(a.distanceTo(b)>12, 'adjacent joints collided at '+(at+dt))
      }
    }
  }
  sample([],100,200)
  sample([notes[0]],300,100)
  for (let i=1;i<notes.length;i++) {
    const at = 300+i*100
    sample([notes[i-1],notes[i]],at,30)
    sample([notes[i]],at+30,70)
  }
})

test('reduced motion goes directly to contact, then straight to rest', () => {
  const motion = idle()
  motion.sample(frame([49,66],40,{still:true}),40)
  assert.deepEqual(motion.travel,new Map([[49,1],[66,1]]))
  assert.ok(!motion.moving)
  motion.sample(frame([],70,{still:true}),70)
  assert.equal(motion.travel.size,0)
  assert.ok(!motion.moving)
})

test('a lesson cue hovers above the raised black key without pressing it', () => {
  const motion = idle()
  const pose = motion.sample(frame([],500,{cue:{note:66,left:false,finger:3}}),950)
  const hand = pose.right
  assert.ok(Math.abs(hand.pads[2].x-keyGeometry(66).x)<MM/2)
  assert.ok(hand.pads[2].y>12 && !hand.tips[2].touch)
  assert.equal(motion.travel.size,0)
})

test('a bass jump does not delay a nearby right-hand attack', () => {
  const motion = idle()
  const hit = frame([24,64],350)
  const {left,right} = motion.sample(hit,395)
  assert.ok(right.pads[2].distanceTo(right.tips[2].pos)<.1)
  assert.ok(left.pads[4].distanceTo(left.tips[4].pos)>MM)
  motion.sample(hit,450)
  assert.ok(left.pads[4].distanceTo(left.tips[4].pos)<.1)
  assert.ok(right.pads[2].distanceTo(right.tips[2].pos)<.1)
})

test('full view and magnifier can sample the same motion without a second attack', () => {
  const motion = idle()
  const hit = frame([48,55,62,66,69],200,{session:{motion}})
  const board = motion.sample(hit,220)
  const travel = new Map(motion.travel)
  const bones = board.right.bones.map(m=>m.clone())
  const detail = hit.session.motion!.sample(hit,220)
  assert.equal(detail,board)
  assert.deepEqual(motion.travel,travel)
  assert.ok(detail.right.bones.every((m,i)=>m.equals(bones[i])))
  motion.sample(hit,260)
  assert.ok([...motion.travel.values()].every(d=>d===1))
})
