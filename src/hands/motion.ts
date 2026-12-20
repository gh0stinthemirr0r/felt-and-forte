import { keyAt } from './keyboard.ts'
import { padRadius, surfaceY } from './action.ts'
import type { Pose, Tip } from './pose.ts'

const unit=(t:number)=>Math.max(0,Math.min(1,t))
const blend=(a:number,b:number,t:number)=>a+(b-a)*t
const ease=(t:number)=>{const u=unit(t);return u*u*(3-2*u)}
const arc=(t:number)=>Math.sin(Math.PI*unit(t))**2
const clone=(hand:Pose)=>({...hand,digits:hand.digits.map(t=>({...t}))})

type Stroke={
  note:number
  id:number
  start:number
  duration:number
  z:number
  roll:number
  clearance:number
}
type Release={start:number,tip:Tip}
const returnTime=53
const settle=188

// Targets arrive on input events. Evaluate the motion at display time so
// quick chords, a slow frame and a repeated pitch don't reset held keys.
export class HandMotion {
  private from:Pose
  private goal:Pose
  private start=-Infinity
  private impulse=-Infinity
  private force=0
  private returning=false
  private strokes:(Stroke|undefined)[]=[]
  private lifts:(Release|undefined)[]=[]
  private readonly current:Pose
  readonly travel=new Map<number,number>()
  constructor(hand:Pose){
    this.from=clone(hand)
    this.current=clone(hand)
    this.goal=hand
  }
  target(hand:Pose,time:number,velocity:number,ids?:ReadonlyMap<number,number>,still=false){
    const old=this.goal
    const power=unit(velocity/127)
    const now=this.sample(time)
    let hit=false,changed=old.x!==hand.x||old.y!==hand.y||old.z!==hand.z
    for(let i=0;i<5;i++){
      const aim=hand.digits[i],before=old.digits[i],tip=now.digits[i]
      const id=ids?.get(aim.note)??0
      const stroke=this.strokes[i]
      changed ||= before.x!==aim.x||before.y!==aim.y||before.z!==aim.z||before.note!==aim.note
      if(aim.note){
        this.lifts[i]=undefined
        if(stroke?.note===aim.note&&stroke.id===id&&!still)continue
        const black=keyAt(aim.note).black
        // Land on the correct key from the first frame. Roll the pad
        // under as the first two joints flex, without crossing a key edge.
        const roll=i===0?(black?.12:.23):-(black?.15:.28)
        const clearance=Math.max(0,tip.y-padRadius[i]-surfaceY(black,aim.z+roll,0))
        this.strokes[i]={note:aim.note,id,start:still?-Infinity:time,duration:77-41*power,
          z:aim.z,roll,clearance:Math.min(.38,clearance)}
        hit=true
      }else{
        if(stroke)this.lifts[i]=hand.digits.some(d=>d.note===stroke.note)?undefined:{start:time,tip:{...tip}}
        this.strokes[i]=undefined
        if(still||Math.abs(hand.x-now.x)>1.5)this.lifts[i]=undefined
      }
    }
    if(!changed&&!hit&&!still)return
    if(hit){
      this.impulse=time
      this.force=power
    }
    this.from=clone(now)
    this.returning=!hand.digits.some(d=>d.note)&&old.digits.some(d=>d.note!==0)
    this.goal=hand
    this.start=time
    if(still){
      this.start=this.impulse=-Infinity
      this.from=clone(hand)
    }
  }
  sample(time:number):Pose {
    const hand=this.current,goal=this.goal,from=this.from
    const elapsed=time-this.start
    const follow=this.returning?ease((elapsed-returnTime)/(settle-returnTime)):1-(1-unit(elapsed/145))**3
    // Move promptly across the keyboard without stranding a live pad
    // behind the wrist. Small rotations settle after the key bottoms.
    const move=(a:number,b:number,limit:number)=>this.returning?blend(a,b,follow):b+Math.max(-limit,Math.min(limit,a-b))*(1-follow)
    const nod=arc((time-this.impulse)/155)*this.force
    hand.x=move(from.x,goal.x,.38)
    hand.y=blend(from.y,goal.y,follow)-.105*nod
    hand.z=move(from.z,goal.z,.65)-.055*nod
    this.travel.clear()
    for(let i=0;i<5;i++){
      const tip=hand.digits[i],aim=goal.digits[i],start=from.digits[i]
      const stroke=this.strokes[i],lift=this.lifts[i]
      tip.note=aim.note
      if(stroke){
        const black=keyAt(stroke.note).black
        const t=unit((time-stroke.start)/stroke.duration)
        const q=ease(t)
        const touch=stroke.clearance*.74
        const depth=ease((t-touch)/(1-touch))
        tip.pressure=1-(1-depth)**2
        tip.x=aim.x
        tip.z=stroke.z+stroke.roll*(1-q)
        tip.y=surfaceY(black,tip.z,tip.pressure)+padRadius[i]+(touch?stroke.clearance*(1-ease(t/touch)):0)
        this.travel.set(stroke.note,tip.pressure)
      }else if(lift&&time-lift.start<returnTime){
        // The spring first brings the key and finger up together.
        const t=ease((time-lift.start)/returnTime)
        tip.pressure=lift.tip.pressure*(1-t)
        tip.x=lift.tip.x
        tip.z=lift.tip.z
        tip.y=blend(lift.tip.y,surfaceY(keyAt(lift.tip.note).black,tip.z,0)+padRadius[i],t)
        this.travel.set(lift.tip.note,tip.pressure)
      }else{
        // Lift clear, then return to a relaxed arch. Non-playing fingers
        // give slightly to the downstroke of the neighbouring knuckles.
        const releasing=lift&&lift.start+returnTime>=this.start
        const t=releasing?(time-lift.start-returnTime)/(settle-returnTime):elapsed/settle
        const q=ease(t)
        const base=releasing?lift.tip:start
        const height=releasing?surfaceY(keyAt(base.note).black,base.z,0)+padRadius[i]:base.y
        const arcHeight=releasing?(i===0?.26:.4):.075
        tip.pressure=0
        tip.x=releasing?blend(base.x,aim.x,q):hand.x+blend(base.x-from.x,aim.x-goal.x,q)
        tip.z=releasing?blend(base.z,aim.z,q)-.12*arc(t):hand.z+blend(base.z-from.z,aim.z-goal.z,q)
        tip.y=blend(height,aim.y,q)+arcHeight*arc(t)+.08*nod
      }
    }
    return hand
  }
}
