import {test} from 'node:test'
import {strict as assert} from 'node:assert'
import {assign,LiveFingering,type Contact} from '../src/hands/assignment.ts'
import {keyAt,keyboardView,windows} from '../src/hands/keyboard.ts'

const L = (note:number,finger:number):Contact => ({note,left:true,finger})
const R = (note:number,finger:number):Contact => ({note,left:false,finger})

function keyboard() {
  const fingering=new LiveFingering()
  let ids=new Map<number,number>()
  return (at:number,notes:number[],hints:Contact[]=[])=>{
    ids=new Map(notes.map(n=>[n,ids.get(n)??at]))
    return fingering.update(notes,ids,hints,windows.full,at)
  }
}

function roll(notes:number[]) {
  let previous:Contact[] = []
  for (let i=0; i<notes.length; i++) {
    previous = assign(notes.slice(0,i+1),previous,[],new Set(notes.slice(0,i)))
  }
  return previous
}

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

test('a transposed keyboard can use both hands, with written fingering taking priority',()=>{
  for(const [low,high] of [[0,24],[24,48],[60,84],[103,127]]){
    const bounds=keyboardView({low,high})
    assert.deepEqual(assign([low],[],[],undefined,bounds),[L(low,5)])
    assert.deepEqual(assign([high],[],[],undefined,bounds),[R(high,5)])
    const written=R(low,1)
    assert.deepEqual(assign([low],[],[written],undefined,bounds),[written])
  }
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

test('a one-octave natural scale passes under and back over the thumb in either hand',()=>{
  for (const left of [false,true]) {
    const fingers = left ? [5,4,3,2,1,3,2,1] : [1,2,3,1,2,3,4,5]
    const scale = [60,62,64,65,67,69,71,72].map((n,i)=>({note:left?n-12:n,left,finger:fingers[i]}))
    let previous:Contact[] = []
    for (const c of [...scale,...scale.slice(0,-1).reverse()]) {
      previous = assign([c.note],previous,[],new Set())
      assert.deepEqual(previous,[c])
    }
  }
  assert.deepEqual(assign([65],[R(64,3)],[R(65,4)],new Set()),[R(65,4)])
})

test('overlapping runs keep the old pad through the thumb pass and preserve held bass notes',()=>{
  const notes=[60,62,64,65,67,69,71,72]
  const right=[1,2,3,1,2,3,4,5]
  const left=[5,4,3,2,1,3,2,1]
  for (const mode of ['right','left','parallel','bass']) {
    const play=keyboard()
    const bass=mode==='bass' ? [L(48,5),L(55,1)] : []
    const keys=(contacts:Contact[])=>contacts.map(c=>c.note)
    play(0,keys(bass))
    let held:Contact[]=[]
    let at=100
    for (const i of [0,1,2,3,4,5,6,7,6,5,4,3,2,1,0]) {
      const arriving:Contact[]=[]
      if (mode==='left'||mode==='parallel') arriving.push(L(notes[i]-12,left[i]))
      if (mode!=='left') arriving.push(R(notes[i],right[i]))
      const overlap=[...bass,...held,...arriving]
      assert.deepEqual(play(at,keys(overlap)),overlap)
      const remaining=[...bass,...arriving]
      assert.deepEqual(play(at+20,keys(remaining)),remaining)
      held=arriving
      at+=80
    }
  }
})

test('chromatic overlaps and separated notes share a fingering',()=>{
  const legato=keyboard(), detached=keyboard()
  const up=Array.from({length:13},(_,i)=>60+i)
  let previous:Contact[]=[]
  let at=0
  for (const n of [...up,...up.slice(0,-1).reverse()]) {
    const one=detached(at,[n])
    const both=[...previous,...one]
    assert.deepEqual(legato(at,both.map(c=>c.note)),both)
    assert.deepEqual(legato(at+14,[n]),one)
    detached(at+45,[])
    previous=one
    at+=65
  }
})

test('a fast line can pass the keyboard split and continue beyond the first octave',()=>{
  const play=keyboard()
  let at=0
  let prev:Contact[]=[]
  for (const contact of [L(53,2),L(55,1),L(57,3),L(59,2),L(60,1),R(62,1),R(64,2)]) {
    const both=[...prev,contact]
    assert.deepEqual(play(at,both.map(c=>c.note)),both)
    prev=play(at+20,[contact.note])
    at+=80
  }
  const long=keyboard()
  const notes=[60,62,64,65,67,69,71,72,74,76,77,79,81,83,84]
  const fingers=notes.map((n,i)=>{
    const contacts=long(i*80,i ? [notes[i-1],n] : [n])
    assert.equal(contacts.at(-1)?.left,false)
    long(i*80+15,[n])
    return contacts.at(-1)?.finger
  })
  assert.deepEqual(fingers,[1,2,3,1,2,3,4,5,2,3,1,2,3,4,5])
})

test('a new chord supersedes an apparent scale step and repeats the same six-note spread',()=>{
  const play=keyboard()
  for(const [i,n] of [60,62,64].entries()) {
    play(i*85,[n])
    play(i*85+60,[])
  }
  const notes=[48,55,60,64,67,72]
  const grip=[L(48,5),L(55,2),L(60,1),R(64,1),R(67,2),R(72,5)]
  for(const at of [255,405,555]) {
    const order=[64,67,72,60,55,48]
    for(let i=1;i<=order.length;i++) play(at+3*i,order.slice(0,i))
    assert.deepEqual(play(at+28,notes),grip)
    play(at+110,[])
  }
})

test('slow adjacent chord tones and written fingering have priority over a past run',()=>{
  for (const [delay,hints] of [[500,[]],[80,[R(65,4)]]] as [number,Contact[]][]) {
    const play=keyboard()
    play(0,[60])
    play(80,[62])
    play(160,[64])
    assert.deepEqual(play(160+delay,[64,65],hints),[R(64,3),R(65,4)])
  }
})

test('a chromatic run changes finger on each step and favors long fingers on raised keys',()=>{
  const notes = Array.from({length:13},(_,i)=>60+i)
  let previous:Contact[] = []
  for (const note of [...notes,...notes.slice(0,-1).reverse()]) {
    const next = assign([note],previous,[],new Set())
    assert.equal(next[0].left,false)
    assert.notEqual(next[0].finger,previous[0]?.finger)
    if (keyAt(note).black) assert.ok([2,3,4].includes(next[0].finger))
    previous = next
  }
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
  // The guide now normally leaves space for both thumbs. A written
  // fingering can still call for this close grip before the top C lifts.
  const previous = assign(notes,[],[R(60,1),R(72,5),L(59,3),L(58,4)])
  assert.deepEqual(previous,[R(60,1),R(72,5),L(59,3),L(58,4)])
  const survivors = [60,59,58]
  const kept = assign(survivors,previous,[],new Set(survivors))
  assert.deepEqual(kept,[R(60,1),L(59,3),L(58,4)])
  assert.deepEqual(assign(survivors,kept,[],new Set(survivors)),kept)
})

test('rolled thirds and octaves stay in a single hand in either direction',()=>{
  for (const grip of [
    [R(60,1),R(67,3),R(72,5)], [R(60,1),R(72,5)],
    [R(62,1),R(66,3),R(69,5)], [R(65,1),R(69,3),R(72,5)],
    [R(60,1),R(65,3),R(69,5)], [L(48,5),L(52,3),L(55,1)]
  ]) {
    const notes=grip.map(c=>c.note)
    assert.deepEqual(assign(notes,[]),grip)
    assert.deepEqual(roll(notes),grip)
    assert.deepEqual(roll([...notes].reverse()),[...grip].reverse())
  }
})

test('a spare hand shares full octave chords and keeps held notes through releases',()=>{
  for (const chord of [[60,64,67,72],[72,76,79,84],[48,52,55,60],[62,66,69,74],[60,64,67,69,72]]) {
    for (const notes of [chord,[...chord].reverse()]) {
      for (const grip of [assign(notes,[]),roll(notes)]) {
        assert.equal(grip.length,notes.length)
        feasible(notes,grip)
        for (const left of [true,false]) {
          const hand = grip.filter(c=>c.left===left)
          assert.ok(hand.length)
          const x = hand.map(c=>keyAt(c.note).x)
          assert.ok(Math.max(...x)-Math.min(...x) <= 5.5)
        }
        const remaining = notes.slice(0,-1)
        const kept = assign(remaining,grip,[],new Set(remaining))
        assert.deepEqual(kept,grip.slice(0,-1))
        const again = assign(notes,kept,[],new Set(remaining))
        assert.deepEqual(again.slice(0,-1),kept)
      }
    }
  }
})

test('a two-octave chord shares the voices unless the player is already holding the bass',()=>{
  for(const root of [36,41,43,48,53,55,60]){
    const notes = [0,7,12,16,19,24].map(interval=>root+interval)
    const shared = [L(root,5),L(root+7,2),L(root+12,1),R(root+16,1),R(root+19,2),R(root+24,5)]
    assert.deepEqual(assign(notes,[]),shared)
    assert.deepEqual(assign([...notes].reverse(),[]),[...shared].reverse())
    feasible(notes,shared)
  }
  const rolled=roll([48,55,60,64,67,72])
  assert.deepEqual(rolled.slice(0,3),[L(48,5),L(55,1),R(60,1)])
})

test('a written thumb or a bass accompaniment still allows one hand to play the whole chord',()=>{
  const right = [R(60,1),R(64,2),R(67,3),R(72,5)]
  const notes = right.map(c=>c.note)
  assert.deepEqual(assign(notes,[],[right[0]]),right)
  const bass = [L(36,5),L(43,1)]
  const both = [36,43,...notes]
  assert.deepEqual(assign(both,bass,[],new Set([36,43])),[...bass,...right])
  assert.deepEqual(roll(both),[...bass,...right])
})

test('repeated notes keep a comfortable finger until a score cue overrides it',()=>{
  const first = assign([64],[R(62,3)],[],new Set())
  assert.deepEqual(first,[R(64,4)])
  assert.deepEqual(assign([64],first,[],new Set()),first)
  assert.deepEqual(assign([64],first,[R(64,2)],new Set()),[R(64,2)])
  assert.deepEqual(assign([50],[L(50,2)],[],new Set()),[L(50,2)])
})

test('a released wide grip leaves the next chromatic cluster free to use one hand',()=>{
  const previous = assign([61,65,68,73],[])
  const notes = [60,61,62,63,64]
  const expected = notes.map((n,i)=>R(n,i+1))
  assert.deepEqual(assign(notes,previous,[],new Set()),expected)
  assert.deepEqual(roll(notes),expected)
  assert.deepEqual(roll([...notes].reverse()),[...expected].reverse())
})

test('two-hand grips leave space for unused fingers between the innermost played notes',()=>{
  for (const notes of [[60,61,63,66,68,70,71],[60,61,62,63,64,66,68],[60,72,59,58],[65,66,70,71,75]]) {
    for (const order of [notes,[...notes].reverse()]) {
      for (const pose of [assign(order,[]),roll(order)]) {
        assert.equal(pose.length,notes.length)
        feasible(order,pose)
        const sorted = [...pose].sort((a,b)=>a.note-b.note)
        const l = sorted.filter(c=>c.left).at(-1)!
        const r = sorted.find(c=>!c.left)!
        const free = l.finger+r.finger-2
        // Two active thumbs can be staggered on black and white keys.
        if (free) assert.ok(keyAt(r.note).x-keyAt(l.note).x >= .75*(1+free))
      }
    }
  }
})

test('a wide outer semitone can split between hands to avoid a crossed ring and little finger',()=>{
  for (const notes of [[63,72,73],[61,66,69,70],[60,69,70]]) {
    for (const order of [notes,[...notes].reverse()]) {
      for (const pose of [assign(order,[]),roll(order)]) {
        assert.equal(pose.length,notes.length)
        feasible(order,pose)
        assert.ok(pose.some(c=>c.left)&&pose.some(c=>!c.left))
      }
    }
  }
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
  for (const notes of [[60,61,62,63,64],[72,76,79,82],[48,52,55],[59,60,62]]) {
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
  assert.deepEqual(assign([-1,60,60,128,NaN],[]),[R(60,1)])
})
