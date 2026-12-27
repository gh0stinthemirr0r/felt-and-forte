import {test} from 'node:test'
import {strict as assert} from 'node:assert'
import {initial,player,validStudio} from '../src/model.ts'

test('new players and guest sessions begin with covered hammers',()=>{
  const guest = player('Guest')
  assert.equal(guest.hammers,false)
  guest.hammers = true
  assert.equal(player('Guest').hammers,false)
  assert.equal(player('Mira').hammers,false)
})

test('older snapshots open without rewriting, then save player display choices and shared tone independently',async t=>{
  const first = player('Mira')
  delete first.hammers
  delete first.keyLabels
  first.pins.push('11')
  const second = player('Sam')
  assert.equal(second.keyLabels,true)
  const studio = {...initial(),profiles:[first,second]}
  delete studio.hammerNoise
  delete studio.sustainResonance
  assert.equal(validStudio(studio),true)
  assert.equal(validStudio({...studio,profiles:[{...first,hammers:'on'}]}),false)
  assert.equal(validStudio({...studio,profiles:[{...first,keyLabels:'off'}]}),false)
  assert.equal(validStudio({...studio,hammerNoise:-0.1}),false)
  assert.equal(validStudio({...studio,sustainResonance:1.1}),false)
  assert.equal(validStudio({...studio,hammerNoise:'0.2'}),false)

  // Exercise the actual storage bridge against a local in-memory host.
  let revision = 7, data = JSON.stringify(studio)
  const core = {
    async invoke(name:string,args?:{data:string,expected:number}){
      if (name==='read_studio') return {data,revision}
      assert.equal(name,'write_studio')
      assert.equal(args?.expected,revision)
      data = args!.data
      return ++revision
    }
  }
  const original = Object.getOwnPropertyDescriptor(globalThis,'window')
  Object.defineProperty(globalThis,'window',{value:{__TAURI__:{core}},configurable:true})
  t.after(()=>{
    if (original) Object.defineProperty(globalThis,'window',original)
    else Reflect.deleteProperty(globalThis,'window')
  })
  const {loadStudio,save} = await import('../src/bridge.ts')
  const {state} = await loadStudio()
  assert.equal(revision,7)
  assert.equal(data,JSON.stringify(studio))
  assert.equal(state.profiles[0].hammers,false)
  assert.equal(state.hammerNoise,0.24)
  assert.equal(state.sustainResonance,0.20)
  state.profiles[0].hammers = true
  state.profiles[0].keyLabels = false
  state.hammerNoise = 0
  state.sustainResonance = 0.72
  await save(state,()=>{})
  assert.equal(revision,8)
  const reopened = await loadStudio()
  assert.deepEqual(reopened.state.profiles,[{...first,hammers:true,keyLabels:false},second])
  assert.equal(reopened.state.version,1)
  assert.equal(reopened.state.hammerNoise,0)
  assert.equal(reopened.state.sustainResonance,0.72)
  reopened.state.hammerNoise = 1
  reopened.state.sustainResonance = 0
  await save(reopened.state,()=>{})
  const {state:after} = await loadStudio()
  assert.equal(after.hammerNoise,1)
  assert.equal(after.sustainResonance,0)
})
