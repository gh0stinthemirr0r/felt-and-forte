import {test} from 'node:test'
import {strict as assert} from 'node:assert'
import {HandSurface} from '../src/hands/anatomy.ts'
import {SLOPE, keyScale, padRadius, surfaceY} from '../src/hands/action.ts'
import {keyAt,BLACK_LENGTH,WHITE_LENGTH,BLACK_WIDTH} from '../src/hands/keyboard.ts'
import {assign} from '../src/hands/assignment.ts'
import {HandMotion} from '../src/hands/motion.ts'
import {plan, joints, type Pose} from '../src/hands/pose.ts'

function checkPad(mesh:HandSurface,hand:Pose,i:number,note:number){
  const p=mesh.getAttribute('position')
  const tip=hand.digits[i],key=keyAt(note)
  const {vertices}=mesh.patches[i]
  let count=0,x=0,z=0
  for(const v of vertices){
    const gap=p.getY(v)-surfaceY(key.black,p.getZ(v),tip.pressure)
    assert.ok(gap>-.0001,'a vertex passed through the sloping key')
    if(gap>.003)continue
    x+=p.getX(v)
    z+=p.getZ(v)-SLOPE*p.getY(v)
    count++
  }
  assert.ok(count>0,'a pad floated above the key')
  x/=count
  z/=count
  const extent=(key.black?BLACK_LENGTH:WHITE_LENGTH)*keyScale(key.black,tip.pressure)
  assert.ok(Math.abs(x-key.x)<.05,'pad centre slipped sideways')
  assert.ok(Math.abs(x-key.x)<(key.black?BLACK_WIDTH:1)/2)
  assert.ok(z>(key.black?0:BLACK_LENGTH)&&z<extent-.15,'contact outside the playable face')
}

test('at rest all ten pads touch distinct white keys without pressing any',()=>{
  const hands=plan([])
  for(const [side,notes] of [[55,53,52,50,48],[60,62,64,65,67]].entries()){
    const hand=hands[side],mesh=new HandSurface(hand.left)
    mesh.update(hand)
    notes.forEach((note,i)=>{
      assert.equal(hand.digits[i].note,0)
      assert.equal(hand.digits[i].pressure,0)
      checkPad(mesh,hand,i,note)
    })
    mesh.dispose()
  }
})

test('subdivided skin contacts the key surface across all 88 pitches, accidentals and chords',()=>{
  const models=[new HandSurface(true),new HandSurface(false)]
  const cases=Array.from({length:88},(_,i)=>[21+i])
  cases.push([60,64,67],[60,72],[62,66,69],[60,61,62,63,64],[60,61],
    [60,64,67,72],[60,66,68],[61,73],[65,66,67],[60,61,62,63,64,65,66,67,68,69])
  const grips=cases.map(notes=>assign(notes,[]))
  for(let note=48;note<72;note++)for(let finger=1;finger<=5;finger++){
    grips.push([{note,left:note<60,finger}])
  }
  for(const contacts of grips){
    const pair=plan(contacts)
    for(const [index,hand] of pair.entries()){
      if(!contacts.some(c=>c.left===hand.left))continue
      const mesh=models[index]
      mesh.update(hand)
      hand.digits.forEach((tip,i)=>{if(tip.note)checkPad(mesh,hand,i,tip.note)})
    }
  }
  models.forEach(m=>m.dispose())
})

const idle=plan([])[1]
const one=(note:number,finger:number)=>plan([{note,finger,left:false}])[1]

test('fingers curl at the middle joint and lower the pad, then follow the key back before lifting',()=>{
  function bend(hand:Pose,i:number){
    const [a,b,c]=joints(hand,i)
    const u=[b.x-a.x,b.y-a.y,b.z-a.z],v=[c.x-b.x,c.y-b.y,c.z-b.z]
    return Math.acos(u.reduce((s,n,j)=>s+n*v[j],0)/(Math.hypot(...u)*Math.hypot(...v)))
  }
  for(const [i,note] of [60,62,64,65,67].entries()){
    const action=new HandMotion(idle),played=one(note,i+1)
    action.target(played,0,88)
    let last=0
    for(let t=0;t<=90;t+=5){
      const tip=action.sample(t).digits[i]
      assert.equal(tip.x,keyAt(note).x)
      assert.ok(tip.pressure>=last)
      assert.ok(Math.abs(tip.y-padRadius[i]-surfaceY(false,tip.z,tip.pressure))<.0001)
      last=tip.pressure
    }
    assert.equal(last,1)
    if(i)assert.ok(bend(action.sample(220),i)>bend(idle,i)+.12)
    action.target(idle,250,88)
    const returning=action.sample(274).digits[i]
    assert.ok(returning.pressure>0&&returning.pressure<1)
    assert.equal(returning.x,keyAt(note).x)
    assert.ok(action.sample(365).digits[i].y>idle.digits[i].y+.2)
    assert.ok(Math.abs(action.sample(460).digits[i].y-idle.digits[i].y)<.001)
    assert.equal(action.travel.size,0)
  }
})

test('faster strikes bottom sooner, held keys stay pinned and repeated pitches move again',()=>{
  const soft=new HandMotion(idle),hard=new HandMotion(idle)
  const e=one(64,3),first=new Map([[64,1]])
  soft.target(e,0,20,first)
  hard.target(e,0,120,first)
  assert.ok(hard.sample(27).digits[2].pressure>soft.sample(27).digits[2].pressure)
  const held={...hard.sample(200).digits[2]}
  const chord=plan([{note:64,finger:3,left:false},{note:66,finger:4,left:false}])[1]
  hard.target(chord,210,80,new Map([[64,1],[66,2]]))
  for(const time of [211,230,270,390])assert.deepEqual(hard.sample(time).digits[2],held)
  hard.target(e,400,104,new Map([[64,3]]))
  assert.ok(hard.sample(408).digits[2].pressure<.4)
  assert.equal(hard.sample(480).digits[2].pressure,1)
})

test('a black key lifts smoothly and reduced motion goes straight to contact',()=>{
  const action=new HandMotion(idle),sharp=one(63,3)
  action.target(sharp,0,81)
  const mesh=new HandSurface(false)
  for(const time of [0,10,20,37,80,130]){
    const hand=action.sample(time)
    mesh.update(hand)
    checkPad(mesh,hand,2,63)
  }
  action.target(idle,250,81)
  let z=action.sample(250).digits[2].z
  for(let t=251;t<460;t++){
    const tip=action.sample(t).digits[2]
    assert.ok(Math.abs(tip.z-z)<.03)
    z=tip.z
  }
  action.target(sharp,500,81,undefined,true)
  assert.deepEqual(action.sample(500).digits[2],sharp.digits[2])
  action.target(idle,520,81,undefined,true)
  assert.equal(action.sample(520).digits[2].pressure,0)
  assert.equal(action.travel.size,0)
  mesh.dispose()
})
