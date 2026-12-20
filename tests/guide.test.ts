import {test} from 'node:test'
import {strict as assert} from 'node:assert'
import {lessons} from '../src/course.ts'
import {HandSurface} from '../src/hands/anatomy.ts'
import {assign,type Contact} from '../src/hands/assignment.ts'
import {plan,joints,type Pair} from '../src/hands/pose.ts'
import {keyAt,WHITE_LENGTH,BLACK_LENGTH} from '../src/hands/keyboard.ts'

function check(contacts:Contact[],poses:Pair){
  assert.equal(poses.flatMap(p=>p.digits).filter(d=>d.note).length,contacts.length)
  for(const c of contacts){
    const pose=poses[c.left?0:1],key=keyAt(c.note)
    const tip=pose.digits[c.finger-1]
    assert.equal(tip.note,c.note)
    assert.equal(tip.x,key.x)
    assert.equal(tip.pressure,1)
    assert.ok(tip.z>0 && tip.z<(key.black?BLACK_LENGTH:WHITE_LENGTH))
    assert.ok(key.black?tip.y>.48:tip.z>BLACK_LENGTH && tip.y<.2)
    const chain=joints(pose,c.finger-1)
    assert.equal(chain.at(-1),tip)
    for(const point of chain)assert.ok(Object.values(point).every(Number.isFinite))
  }
}
test('each written fingering reaches the correct key, including crossings and hand changes',()=>{
  for(const lesson of lessons){
    let previous:Contact[]=[], pose:Pair|undefined
    for(const {midi,finger} of lesson.bars.flat()){
      if(!midi)continue
      const hints=finger?[{note:midi,left:midi<60,finger}]:[]
      previous=assign([midi],previous,hints)
      if(finger)assert.deepEqual(previous,hints)
      pose=plan(previous,pose)
      check(previous,pose)
    }
  }
})
test('all 88 pitches have a finite mesh and a single contact at the correct depth',()=>{
  const models=[new HandSurface(true),new HandSurface(false)]
  for(let note=21;note<=108;note++){
    const contacts=assign([note],[])
    const pair=plan(contacts)
    check(contacts,pair)
    const i=contacts[0].left?0:1,model=models[i]
    model.update(pair[i])
    for(const name of ['position','normal','uv']){
      const attribute=model.getAttribute(name)
      assert.ok(attribute.count>3000)
      assert.ok(attribute.array.every(Number.isFinite))
    }
  }
  for(const model of models)model.dispose()
})
test('releasing the fingers moves the surface up while the same key can be played again',()=>{
  const pressed=assign([48,52,55,60,64,67],[])
  const pair=plan(pressed), idle=plan([],pair)
  check(pressed,pair)
  check([],idle)
  for(const c of pressed){
    const side=c.left?0:1
    assert.ok(idle[side].digits[c.finger-1].y>pair[side].digits[c.finger-1].y)
    const shape=new HandSurface(c.left)
    shape.update(idle[side])
    const rested=shape.getAttribute('position').array.slice()
    shape.update(pair[side])
    assert.notDeepEqual(shape.getAttribute('position').array,rested)
    shape.dispose()
  }
  check(pressed,plan(pressed,idle))
})
test('hand anchors follow wide changes and never produce a ghost press on a score cue',()=>{
  const chord=[21,25,28,32,99,104,108]
  let old:Contact[]=[], hands=plan([])
  for(const notes of [[60],[60,61,64,67],chord,[],[60,72],[60,61,62,63,64,65,66,67,68,69]]){
    const contacts=assign(notes,old)
    old=contacts
    hands=plan(contacts,hands,{note:62,left:false,finger:2})
    check(contacts,hands)
  }
})

test('both thumbs pivot below the index knuckle and open sideways for an octave',()=>{
  for(const left of [true,false]){
    const index=left?0:1, sign=left?-1:1
    const rest=plan([])[index]
    const [base,mcp,ip,tip]=joints(rest,0)
    const [knuckle]=joints(rest,1)
    assert.ok(base.z>knuckle.z+2 && base.y<knuckle.y)
    assert.ok(mcp.z>knuckle.z && (knuckle.x-mcp.x)*sign>.6)
    assert.ok((mcp.x-ip.x)*sign>0 && (ip.x-tip.x)*sign>0)
    assert.ok(tip.z>rest.digits[1].z+1)
    const octave=[{note:60,left,finger:1},{note:60+sign*12,left,finger:5}]
    const wide=plan(octave)
    check(octave,wide)
    const [a,b,,t]=joints(wide[index],0)
    assert.ok((a.x-b.x)*sign>(base.x-mcp.x)*sign)
    assert.ok((b.x-t.x)*sign>1.4)
  }
})

test('the skin is connected and has no open or misoriented edges above the forearm',()=>{
  for(const hand of plan(assign([48,55,60,64,67,72],[]))){
    const mesh=new HandSurface(hand.left)
    mesh.update(hand)
    const ix=mesh.getIndex()!.array
    const p=mesh.getAttribute('position')
    const adjacent=Array.from({length:p.count},()=>[] as number[])
    const edges=new Set<number>()
    for(let i=0;i<ix.length;i+=3)for(let j=0;j<3;j++){
      const a=ix[i+j],b=ix[i+(j+1)%3]
      adjacent[a].push(b)
      const directed=a*p.count+b
      assert.ok(!edges.has(directed),'each oriented edge must be unique')
      edges.add(directed)
    }
    const visited=new Set([0])
    for(const a of visited)for(const b of adjacent[a]){
      visited.add(b)
      if(!edges.has(b*p.count+a))assert.ok(p.getZ(a)>hand.z+8,'opening above the cuff')
    }
    assert.equal(visited.size,p.count)
    mesh.dispose()
  }
})

test('a nearby score cue cannot stretch an idle thumb across a sounding hand',()=>{
  const held=assign([59],[])
  const [left,right]=plan(held,undefined,{note:60,left:false,finger:1})
  assert.equal(right.digits[0].note,0)
  assert.ok(right.x-right.digits[0].x<3)
  assert.ok(right.digits[0].x-left.digits[0].x>.8)
})
