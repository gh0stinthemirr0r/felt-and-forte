// Each note has an independent trip, rebound and catch. Held keys have
// already let go of the hammer, so the string is free to vibrate.
export type Strike = {
  id:number
  velocity:number
  start:number
  released:number
}
export type HammerPose = {lift:number,light:number,vibration:number,moving:boolean}
const clamp=(x:number)=>Math.max(0,Math.min(1,x))
const ease=(t:number)=>{const x=clamp(t);return x*x*(3-2*x)}

export function hammerPose(strike:Strike,time:number,reduced:boolean):HammerPose{
  const power=clamp(strike.velocity/127)
  const held=strike.released===Infinity
  const brightness=.48+.52*power
  if(reduced)return {lift:0,light:held?brightness:0,vibration:0,moving:false}

  const trip=57-30*power
  const elapsed=Math.max(0,time-strike.start)
  const sinceImpact=elapsed-trip
  const released=Math.max(0,time-Math.max(strike.released,strike.start+trip+30))
  const progress=clamp(elapsed/trip)
  const catchHeight=.31
  let lift=progress*(.31+.69*progress)
  if(sinceImpact>=0){
    // Brief contact, free recoil, then a small bounce at the backcheck.
    const t=Math.max(0,sinceImpact-8)
    const back=1-clamp(t/92)
    const bounce=Math.max(0,t-92)
    lift=catchHeight+(1-catchHeight)*back*back+
      .065*Math.sin(Math.min(Math.PI,bounce/24))*Math.exp(-bounce/50)
  }
  lift*=1-ease(released/90)
  const impact=Math.max(0,sinceImpact)
  const light=brightness*(sinceImpact<0?.32*progress:.62+.38*Math.exp(-impact/95))*(1-ease(released/190))
  const vibration=sinceImpact>0&&impact<300?
    Math.sin(impact*.13)*Math.exp(-impact/96)*power:0
  return {lift,light,vibration,moving:sinceImpact<300||(!held&&released<190)}
}

export class HammerBank{
  readonly strikes=new Map<number,Strike>()
  update(attacks:ReadonlyMap<number,number>,velocities:ReadonlyMap<number,number>,time:number){
    for(const [note,id] of attacks){
      const previous=this.strikes.get(note)
      if(previous?.id===id&&previous.released===Infinity)continue
      this.strikes.set(note,{id,velocity:velocities.get(note)??85,start:time,released:Infinity})
    }
    for(const [note,strike] of this.strikes){
      if(!attacks.has(note)&&strike.released===Infinity)strike.released=time
    }
  }
  sample(time:number,reduced:boolean){
    const poses=new Map<number,HammerPose>()
    let moving=false
    for(const [note,strike] of this.strikes){
      const pose=hammerPose(strike,time,reduced)
      if(!pose.moving&&strike.released!==Infinity)this.strikes.delete(note)
      else poses.set(note,pose)
      moving ||= pose.moving
    }
    return {poses,moving}
  }
}
