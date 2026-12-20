import {initial,toneDefaults,validStudio,type Studio} from './model.ts'

type Snapshot = {data:string|null, revision:number, recovered?:boolean}
interface Host {
  core:{invoke<T>(name:string,args?:object):Promise<T>}
  event:{listen<T>(name:string,fn:(event:{payload:T})=>void):Promise<()=>void>}
}
const host=(window as Window & {__TAURI__?:Host}).__TAURI__
export const desktop=!!host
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
  // Earlier v1 snapshots predate the hammer and tone controls. Loading alone
  // must not write a new revision or touch the recovery snapshot.
  for (const profile of state.profiles) profile.hammers ??= false
  state.hammerNoise ??= toneDefaults.hammerNoise
  state.sustainResonance ??= toneDefaults.sustainResonance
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

let browser: MIDIAccess|undefined, port:MIDIInput|undefined, unlisten:(()=>void)|undefined
export async function ports(){
  if(host) return host.core.invoke<string[]>('midi_ports')
  if(!navigator.requestMIDIAccess) throw Error('MIDI unavailable')
  browser??=await navigator.requestMIDIAccess()
  return [...browser.inputs.values()].map(p=>p.name||'MIDI input')
}
export async function connect(index:number,receive:(bytes:number[])=>void){
  if(host) {
    unlisten?.();unlisten=undefined
    if(index>=0)unlisten=await host.event.listen<number[]>('midi',e=>receive(e.payload))
    await host.core.invoke('midi_connect',{index})
  }else{
    if(port){port.onmidimessage=null;await port.close();port=undefined}
    if(index>=0&&browser){
      port=[...browser.inputs.values()][index]
      if(!port)throw Error('Device not found')
      port.onmidimessage=e=>{if(e.data)receive(Array.from(e.data))}
      await port.open()
    }
  }
}
