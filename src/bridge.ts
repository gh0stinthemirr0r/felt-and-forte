import {initial,toneDefaults,validStudio,type Studio} from './model.ts'
import {portNames} from './instruments.ts'

type Snapshot = {data:string|null, revision:number, recovered?:boolean}
interface Host {
  core:{invoke<T>(name:string,args?:object):Promise<T>}
  event:{listen<T>(name:string,fn:(event:{payload:T})=>void):Promise<()=>void>}
}
const host=(window as Window & {__TAURI__?:Host}).__TAURI__
export const desktop=!!host
export async function pianoFullscreen(enabled:boolean){
  if(host)return host.core.invoke<void>('piano_fullscreen',{enabled})
  if(enabled)await document.documentElement.requestFullscreen()
  else if(document.fullscreenElement)await document.exitFullscreen()
}
const key='felt-and-forte.studio.1'
let revision=0
let pending:string|undefined
let saving=false, conflict=false
function local(): Snapshot {
  const value=localStorage.getItem(key)
  return value?JSON.parse(value):{revision:0,data:null}
}
export async function loadStudio(){
  const x=host?await host.core.invoke<Snapshot>('read_studio'):local()
  const state=x.data===null ? initial():JSON.parse(x.data)
  if (!validStudio(state)) throw Error('Unrecognized studio data')
  // Earlier v1 snapshots predate saved keyboards and tone controls. Loading alone
  // must not write a new revision or touch the recovery snapshot.
  for (const profile of state.profiles) profile.hammers ??= false
  state.hammerNoise ??= toneDefaults.hammerNoise
  state.sustainResonance ??= toneDefaults.sustainResonance
  state.instruments ??= []
  revision=x.revision
  return {state,recovered:x.recovered}
}
// Coalesce only writes that have not started. Each snapshot includes every prior visit.
export async function save(state:Studio,status:(s:string)=>void) {
  if(conflict)return
  pending=JSON.stringify(state)
  if(saving)return
  saving=true
  status('Saving')
  try{
    while(pending!==undefined) {
      const data:string=pending
      pending=undefined
      if (host) revision=await host.core.invoke<number>('write_studio',{data,expected:revision})
      else {
        if(local().revision!==revision) throw Error('Studio conflict')
        localStorage.setItem(key,JSON.stringify({data,revision:revision+1}))
        revision++
      }
    }
    status('Saved')
  }catch(error) {
    conflict=String(error).includes('conflict')
    status(conflict?'Changed in another window. Reopen to load the latest copy.':'Unable to save')
  }finally{saving=false}
}

export async function watchStudio(reset:()=>void,warn:()=>void){
  if(!host)return ()=>{}
  const listeners=await Promise.allSettled([
    host.event.listen('midi-reset',reset),
    host.event.listen('studio-backup-failed',warn)
  ])
  return ()=>{ for (const l of listeners)if(l.status==='fulfilled')l.value() }
}

export type Input = {name:string, raw:string, index:number, web?:MIDIInput}
type PortsChanged = (lost?:string)=>void
let browser: MIDIAccess|undefined, port:MIDIInput|undefined, unlisten:(()=>void)|undefined
let changed:PortsChanged|undefined

export async function watchInputs(update:PortsChanged) {
  if(host) return host.event.listen<{disconnected:boolean,name:string|null}>('midi-ports-changed',
    ({payload})=>update(payload.disconnected ? payload.name??'' : undefined))
  changed=update
  return ()=>{changed=undefined}
}

export async function inputs(interactive:boolean):Promise<Input[]|undefined>{
  let names:string[], devices:MIDIInput[]=[]
  if(host) names=await host.core.invoke<string[]>('midi_ports')
  else {
    if(!navigator.requestMIDIAccess) throw Error('MIDI unavailable')
    if(!browser){
      // Only an explicit visit to MIDI controls may prompt for access.
      if(!interactive && (await navigator.permissions.query({name:'midi' as PermissionName})).state!=='granted')return
      browser=await navigator.requestMIDIAccess()
      browser.onstatechange=e=>{
        if(e.port?.type==='output')return
        const lost=port && e.port===port && port.state==='disconnected'
        changed?.(lost ? port?.name??'' : undefined)
      }
    }
    devices=[...browser.inputs.values()].filter(p=>p.state!=='disconnected')
    names=devices.map(p=>p.name??'')
  }
  return portNames(names).map((name,index)=>({name,raw:names[index],index,web:devices[index]}))
}

export async function disconnect(){
  unlisten?.()
  unlisten=undefined
  if(host) return host.core.invoke<void>('midi_connect',{index:-1})
  if(port){
    const old=port
    port=undefined
    old.onmidimessage=null
    await old.close().catch(()=>{}) // A physically removed port may already be closed.
  }
}

export async function connect(input:Input, receive:(bytes:number[])=>void){
  if(host) {
    const off=await host.event.listen<number[]>('midi',e=>receive(e.payload))
    try {
      await host.core.invoke('midi_connect',{index:input.index,expected:input.raw})
      unlisten=off
    } catch(error) {off();throw error}
  }else{
    const chosen=input.web
    if(!chosen || !browser || ![...browser.inputs.values()].includes(chosen) ||
       chosen.state==='disconnected')throw Error('Device not found')
    await chosen.open()
    if(![...browser.inputs.values()].includes(chosen)){
      await chosen.close()
      throw Error('Device disconnected')
    }
    port=chosen
    chosen.onmidimessage=e=>{if(e.data)receive(Array.from(e.data))}
  }
}
