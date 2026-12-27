import {lessons, type Lesson} from './course.ts'
import {toneDefaults} from './tone.ts'
import {defaultPiano,isPianoId,type PianoId} from './pianos.ts'
import {validInstruments,type Instrument} from './instruments.ts'
export {toneDefaults}

export type Route = 'course' | 'studio' | 'retry' | 'gala'
export interface Attempt {
  id: string
  source: Route
  lesson: Lesson
  started: number
  changed: number
  cursor: number
  start: number
  end: number
  bpm: number
  hints: boolean
  complete: boolean
  hits: number
  slips: number
  lastHold?: number
  interrupted?: boolean
  parent?: string
  loop?: boolean
  loops?: number
}
export type Guide = 'deep' | 'guide' | 'light' | 'none'
export interface Player {
  id: string
  name: string
  visits: Attempt[]
  course: string
  pins: string[]
  guide: Guide
  hammers?: boolean
  keyLabels?: boolean
  goal: number
  quiet: boolean
  hints: boolean
  large: boolean
}
export interface Studio {
  version: 1
  profiles: Player[]
  instruments?: Instrument[]
  piano?: PianoId
  autoConnect?: boolean
  midiInput?: string
  dark: boolean
  volume: number
  hammerNoise?: number
  sustainResonance?: number
  still: boolean
}
export const initial = (): Studio => ({version:1,profiles:[],dark:false,volume:0.62,...toneDefaults,still:false,piano:defaultPiano,autoConnect:true})
export const player = (name:string):Player => ({id:crypto.randomUUID(),name,visits:[],course:'11',pins:[],guide:'deep',hammers:false,keyLabels:true,goal:3,quiet:false,hints:true,large:false})
export function pitch(n:number) {
  return n ? ['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B'][n%12]+(Math.floor(n/12)-1) : 'Rest'
}
export function events(lesson:Lesson) {
  let start = 0
  return lesson.bars.flatMap((bar,i)=>bar.map(note=>{
    const item = {...note,bar:i,start}
    start+=note.beats
    return item
  }))
}
export function makeAttempt(lesson:Lesson,source:Route,hints:boolean,previous?:Attempt,range?:[number,number]):Attempt {
  const notes=events(lesson)
  const start=range ? notes.findIndex(x=>x.bar===range[0]) : 0
  const end=range ? notes.findLastIndex(x=>x.bar===range[1])+1 : notes.length
  if(start<0 || end<=start) throw Error('Invalid bar range')
  const t=Date.now()
  return {id:crypto.randomUUID(),lesson:JSON.parse(JSON.stringify(lesson)),source,started:t,changed:t,
    cursor:start,start,end,bpm:previous?.bpm??lesson.bpm,hints:source==='gala'?false:hints,
    hits:0,slips:0,complete:false,parent:previous?.id}
}
export function bookmark(profile:Player) {
  return sorted(profile).find(v=>v.source==='course'&&v.lesson.id===profile.course&&!v.complete)
}
export function sorted(p:Player) {return [...p.visits].sort((a,b)=>b.changed-a.changed)}
export function finish(p:Player,v:Attempt) {
  v.changed=Date.now()
  v.complete=true
  v.cursor=v.end
  if (v.source==='course' && p.course===v.lesson.id && v.start===0 && v.end===events(v.lesson).length) {
    const next=lessons.findIndex(l=>l.id===v.lesson.id)+1
    if (next>0 && next<lessons.length) p.course=lessons[next].id
  }
}
export const barOf = (v:Attempt) => events(v.lesson)[Math.min(v.cursor,v.end-1)].bar+1
export const origin:Record<Route,string> = {course:'My Course',studio:'On Demand',retry:'Bar practice',gala:'Grand gala'}
export const dayKey = (stamp:number) => {
  const d=new Date(stamp)
  return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
}
export const stamp = (ms:number) => new Date(ms).toLocaleString(undefined,{month:'short',day:'numeric',year:'numeric',hour:'numeric',minute:'2-digit'})
export function describe(v:Attempt) {
  if(v.source==='gala' && v.interrupted) return 'Interrupted recital'
  return v.complete?'Finished':'Bar '+barOf(v)+' of '+v.lesson.bars.length
}
export function validStudio(data:unknown):data is Studio {
  const x=data as Studio
  const level=(n:number|undefined)=>n===undefined||(Number.isFinite(n)&&n>=0&&n<=1)
  return !!x && x.version===1 && Array.isArray(x.profiles) && Number.isFinite(x.volume) &&
    (x.instruments===undefined || validInstruments(x.instruments)) &&
    (x.piano===undefined || isPianoId(x.piano)) &&
    (x.autoConnect===undefined || typeof x.autoConnect==='boolean') &&
    (x.midiInput===undefined || typeof x.midiInput==='string') &&
    level(x.hammerNoise) && level(x.sustainResonance) &&
    x.profiles.every(p=>typeof p.id==='string'&&typeof p.name==='string'&&Array.isArray(p.visits)
      && (p.hammers===undefined||typeof p.hammers==='boolean')
      && (p.keyLabels===undefined||typeof p.keyLabels==='boolean')
      && Array.isArray(p.pins)&&p.visits.every(v=>v.lesson?.bars?.length && v.start>=0 && v.end<=events(v.lesson).length && v.cursor>=v.start && v.cursor<=(v.complete?v.end:v.end-1)))
}
