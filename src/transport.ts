import {events,type Attempt} from './model.ts'
import type { Lesson } from './course.ts'
import { writtenPitch } from './practiceRange.ts'
type Endpoint = {clock:()=>number, later:(cb:()=>void,ms:number)=>number, cancel:(id:number)=>void}
const browserTime:Endpoint = {clock:()=>performance.now(),later:(fn,t)=>window.setTimeout(fn,t),cancel:id=>window.clearTimeout(id)}
export type Mode='waiting'|'demo'|'pulse'|'recital'|'paused'|'finished'
export interface Display {
  index:number
  mode: Mode
  beat:number
  count:number
  missed:boolean
}
interface Callbacks{
  render:(e:Display)=>void
  sound:(midi:number,play:boolean)=>void
  tick:(accent:boolean,force:boolean)=>void
  save:()=>void
  finish:()=>void
}
// All scheduled times are relative to one monotonic epoch. UI timers never advance musical time by accumulation.
export class Transport {
  a:Attempt
  io:Callbacks
  time:Endpoint
  notes:ReturnType<typeof events>
  d:Display
  private timers:number[]=[]
  private started=0
  private preview?:number
  private struck=false
  private releasedAt=0
  private epoch=0
  constructor(a:Attempt,io:Callbacks,time:Endpoint=browserTime) {
    this.a=a;this.io=io;this.time=time;this.notes=events(a.lesson)
    this.d={index:a.cursor,mode:a.source==='gala'?'paused':'waiting',beat:0,count:0,missed:false}
    this.render()
  }
  // Adaptation changes sounding pitches only. Keep the attempt, cursor,
  // rhythm and stored edition intact when changing keyboards.
  setScore(lesson:Lesson) {
    this.notes=events(lesson)
  }
  private render(){this.io.render({...this.d})}
  private get unit(){return 60000/this.a.bpm}
  private schedule(delay:number,fn:()=>void) {
    const epoch=this.epoch
    const timer=this.time.later(()=>{
      this.timers=this.timers.filter(id=>id!==timer)
      if(epoch===this.epoch)fn()
    },Math.max(0,delay))
    this.timers.push(timer)
  }
  private reset(){
    this.epoch++
    this.timers.forEach(id=>this.time.cancel(id));this.timers=[]
    if(this.preview!==undefined)this.io.sound(this.preview,false)
    this.preview=undefined;this.d.count=0;this.d.beat=0;this.d.missed=false
    this.struck=false
  }
  leave(){
    if(this.d.mode==='recital' && !this.d.count && !this.a.complete) this.a.interrupted=true
    this.reset()
  }
  pause(){
    this.leave()
    this.d.index=this.a.cursor
    this.d.mode=this.a.source==='gala'?'paused':'waiting'
    this.io.save()
    this.render()
  }
  private done(){
    if(this.a.loop && this.a.source!=='gala'){
      this.a.loops=(this.a.loops??0)+1;this.a.cursor=this.a.start
      this.d.index=this.a.start
      if(this.d.mode==='pulse')this.run('pulse',false)
      else{this.reset();this.render()}
      this.io.save()
      return
    }
    this.reset();this.d.mode='finished';this.render()
    this.io.finish()
  }
  press(n:number){
    if(this.d.count || this.d.mode==='demo' || this.d.mode==='finished' || this.d.mode==='paused')return
    const expected=this.notes[this.d.index]
    if(!expected)return
    if(!writtenPitch(expected)||n!==expected.midi){
      this.a.slips++
      this.d.missed=true;this.render()
      return
    }
    if(this.struck)return
    this.d.missed=false
    this.struck=true
    this.started=this.time.clock()
    this.releasedAt=0
    this.a.hits++
    if(this.d.mode!=='waiting'){this.render();return}
    this.d.beat=1;this.render()
    for(let i=1;i<expected.beats;i++)this.schedule(i*this.unit,()=>{this.d.beat=i+1;this.render()})
  }
  release(n:number) {
    if(!this.struck || this.notes[this.d.index]?.midi!==n || this.releasedAt)return
    this.releasedAt=this.time.clock()
    this.a.lastHold=(this.releasedAt-this.started)/this.unit
    if(this.d.mode==='waiting')this.nextWaiting()
    else if(this.d.index===this.a.end-1 && this.d.beat<0)this.done()
  }
  private nextWaiting(){
    this.reset()
    const next=this.a.cursor+1
    if(next>=this.a.end){this.done();return}
    this.d.index=this.a.cursor=next
    this.render();this.io.save()
    const event=this.notes[next]
    if(!writtenPitch(event))this.schedule(event.beats*this.unit,()=>this.nextWaiting())
  }
  resumeRest(){
    const event=this.notes[this.a.cursor]
    if(event && !writtenPitch(event) && this.d.mode==='waiting')this.schedule(event.beats*this.unit,()=>this.nextWaiting())
  }
  run(mode:'demo'|'pulse'|'recital',count=true){
    this.reset()
    const a=this.a, start=mode==='demo'?a.start:a.cursor
    this.d.mode=mode;this.d.index=start
    const meter=a.lesson.meter, unit=this.unit, lead=mode!=='demo' && count?meter:0
    const epoch=this.time.clock()
    this.d.count=lead?1:0
    this.render()
    const at=(beat:number,fn:()=>void)=>this.schedule(epoch+beat*unit-this.time.clock(),fn)
    for(let i=0;i<lead;i++)at(i,()=>{this.d.count=i+1;this.io.tick(!i,true);this.render()})
    const begin=this.notes[start].start
    let last=0
    for(let i=start;i<a.end;i++){
      const note=this.notes[i],offset=note.start-begin+lead
      last=offset+note.beats
      at(offset,()=>{
        this.struck=false;this.releasedAt=0
        this.d.index=i;this.d.count=0;this.d.beat=1;this.d.missed=false
        if(mode==='demo'){
          if(writtenPitch(note)){
            this.preview=note.midi
            this.io.sound(note.midi,true)
          }
        }else{
          a.cursor=i
          this.io.save()
        }
        this.render()
      })
      if(mode==='demo'&&writtenPitch(note))at(last-Math.min(.07,note.beats*.08),()=>{
        this.io.sound(note.midi,false);this.preview=undefined
      })
      for(let b=1;b<note.beats;b++)at(offset+b,()=>{this.d.beat=b+1;this.render()})
    }
    for(let b=Math.ceil(begin);b<begin+last-lead;b++)at(b-begin+lead,()=>this.io.tick(b%meter===0,false))
    at(last,()=>{
      if(mode==='demo'){this.pause();this.resumeRest();return}
      if(!this.struck && writtenPitch(this.notes[this.d.index])) {
        this.pause()
        this.d.missed=true
        this.render()
        return
      }
      if(this.struck && !this.releasedAt){this.d.beat=-1;this.render();return}
      this.done()
    })
  }
}
