import {inputs,connect,disconnect,watchInputs,type Input} from './bridge.ts'
import {remembered} from './instruments.ts'
import type {Studio} from './model.ts'

type State = {names:string[],current:string,message:string}
type Options = {
  studio:()=>Studio
  change:(state:State)=>void
  receive:(bytes:number[])=>void
  prefer:(name:string)=>void
}

function matches(a:Input,b:Input){
  return a.web ? a.web===b.web : a.name===b.name && a.raw===b.raw
}

// The driver reports display names, not serial numbers. Never guess which
// of two equally named ports was last used from their enumeration order.
function choose(list:Input[],studio:Studio,previous?:string) {
  const name=previous || studio.midiInput
  const wanted=list.find(p=>p.name===name)
  const known=list.filter(p=>remembered(studio,p.name))
  const candidate=wanted ?? (previous ? undefined : list.length===1 ? list[0] : known.length===1 ? known[0] : undefined)
  if(candidate && list.filter(p=>p.raw.trim()===candidate.raw.trim()).length===1)return candidate
}

// All operations on the single physical handle run in order, including
// sign-out during an unfinished open. A scan never tears down a live port.
export function midiSession(options:Options) {
  let generation=0, running=false
  let list:Input[]=[], active:Input|undefined, paused:Input|undefined
  let reconnect:string|undefined
  let pending=Promise.resolve()
  let retry:number|undefined, failures=0
  const publish=(message:string)=>options.change({
    names:list.map(p=>p.name), current:active?.name??'', message
  })
  function enqueue(work:(valid:()=>boolean)=>Promise<void>){
    const token=generation
    const valid=()=>running && token===generation
    pending=pending.then(()=>valid()?work(valid):undefined).catch(()=>{
      if(valid())publish('MIDI unavailable. You can still play the on-screen piano.')
    })
    return pending
  }
  function cancelRetry(){
    window.clearTimeout(retry)
    retry=undefined
  }
  async function open(input:Input,valid:()=>boolean,manual:boolean) {
    cancelRetry()
    if(active && matches(active,input)){
      if(manual)options.prefer(input.name)
      return publish('Connected to '+input.name)
    }
    if(active){
      active=undefined
      publish('Switching inputs…')
      await disconnect()
    }
    if(!valid())return
    paused=undefined
    publish('Connecting to '+input.name+'…')
    try {
      await connect(input,bytes=>{if(valid() && active===input)options.receive(bytes)})
    } catch {
      if(!valid())return
      publish('Could not open '+input.name+'. Check that another app isn’t using it.')
      // Some drivers appear in the port list before they accept an open.
      if(!manual && failures<3){
        retry=window.setTimeout(()=>void scan(false),750*2**failures++)
      }
      return
    }
    if(!valid())return // queued stop closes the handle
    active=input
    reconnect=undefined
    failures=0
    if(manual)options.prefer(input.name)
    publish('Connected to '+input.name)
  }
  function scan(interactive=false,lost?:string,onlyChanges=false){
    return enqueue(async valid=>{
      if(active && lost!==undefined && (!lost || active.raw===lost)){
        reconnect=active.name
        active=undefined
        publish('Keyboard disconnected.')
        await disconnect()
      }
      const next=await inputs(interactive)
      if(!valid() || !next)return
      const same=list.length===next.length && list.every((p,i)=>matches(p,next[i]))
      if(onlyChanges && same && lost===undefined)return // ignore Web MIDI open/close notifications
      if(!same || interactive){cancelRetry();failures=0}
      // After unplugging, don't redirect playing to another port that
      // was already present. A newly plugged sole input is unambiguous.
      if(next.length===1 && !list.some(p=>matches(next[0],p)))reconnect=undefined
      list=next
      if(active){
        if(list.some(p=>matches(active!,p)))return publish('Connected to '+active.name)
        reconnect=active.name
        active=undefined
        publish('Keyboard disconnected.')
        await disconnect()
        if(!valid())return
      }
      if(paused && !list.some(p=>matches(paused!,p)))paused=undefined
      const studio=options.studio()
      const auto=studio.autoConnect!==false
      if(paused)return publish('Input disconnected. Select an input to reconnect.')
      if(auto){
        const target=choose(list,studio,reconnect)
        if(target)return open(target,valid,false)
      }
      publish(list.length ? 'Choose a MIDI input.' : auto ? 'Listening for a MIDI keyboard…' : 'No MIDI inputs found.')
    })
  }
  function select(name:string){
    const chosen=list.find(p=>p.name===name)
    return enqueue(async valid=>{
      cancelRetry()
      reconnect=undefined
      failures=0
      if(!name){
        paused=active
        active=undefined
        publish('Input disconnected. Select an input to reconnect.')
        await disconnect()
      }else {
        const current=chosen && list.find(p=>matches(chosen,p))
        if(current)await open(current,valid,true)
        else publish('That input is no longer connected.')
      }
    })
  }
  const unsubscribe=watchInputs(lost=>{
    if(running)void scan(false,lost,true)
  }).catch(()=>()=>{})
  function start(){
    running=true
    void scan()
  }
  function automatic(enabled:boolean){
    cancelRetry()
    if(enabled){paused=undefined;reconnect=undefined}
    return scan(true)
  }
  function stop(){
    generation++
    running=false
    cancelRetry()
    paused=active=undefined
    reconnect=undefined
    list=[]
    failures=0
    publish('')
    pending=pending.then(disconnect).catch(()=>{})
  }
  function dispose(){
    stop()
    void unsubscribe.then(off=>off())
  }
  return {start,stop,scan,select,automatic,dispose}
}
