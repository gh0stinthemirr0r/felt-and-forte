import { keyAt, BLACK_LENGTH } from './keyboard.ts'
import { BLACK_RISE, SLOPE, padRadius, surfaceY } from './action.ts'
import type { Contact } from './assignment.ts'

export type Point={x:number,y:number,z:number}
export type Tip=Point & { note:number, pressure:number }
export type Pose=Point & {left:boolean, digits:Tip[]}
export type Pair=[Pose,Pose]

// X runs from the bass to the treble. Y is elevation, Z runs down the
// keyboard towards the pianist. One unit is one white-key width.
const rootX=[-.81,-1.19,-.36,.45,1.2]
const rootZ=[2.31,0,-.13,.04,.3]
const rootY=[-.48,-.02,.055,0,-.19]
const restZ=[5.26,4.18,4.04,4.22,4.59]
const whiteZ=[4.98,4.51,4.36,4.55,4.82]
const blackZ=[3.18,2.94,2.78,2.91,3.06]
const lengths=[4.65,3.26,3.50,3.31,2.99]
const clamp=(v:number,a:number,b:number)=>Math.min(b,Math.max(a,v))
const direction=(left:boolean)=>left?-1:1
const bias=.46
const offsets=[-2-bias,-1-bias,-bias,1-bias,2-bias]

export function root(p:Pose,i:number):Point {
  // A playing knuckle rolls down a little. Most of the movement is
  // independent of the palm, especially for a single repeated note.
  const dip=p.digits[i].pressure
  return {x:p.x+direction(p.left)*rootX[i],y:p.y+rootY[i]-.11*dip,z:p.z+rootZ[i]-.055*dip}
}

function center(held:Contact[],fallback:number){
  if(!held.length)return fallback
  const sign=direction(held[0].left)
  const anchors=held.map(c=>keyAt(c.note).x-sign*(c.finger-3))
  const x=anchors.reduce((a,b)=>a+b)/anchors.length
  const thumb=held.find(c=>c.finger===1)
  const shift=thumb&&keyAt(thumb.note).black?clamp(2.5-Math.abs(x-keyAt(thumb.note).x),0,bias):bias
  return x+sign*shift
}

// Choose a five-white-key home position on release, including at A0 and
// C8. The neutral left and right hands cover C3–G3 and C4–G4 respectively.
function home(x:number,left:boolean){
  const off=direction(left)*bias
  return clamp(Math.floor(x-off)+.5,2.5,49.5)+off
}

function shape(left:boolean,x:number,sounding:Contact[],cue?:Contact):Pose {
  const sign=direction(left)
  const grips=sounding.filter(c=>c.left===left)
  const aim=grips.length?grips:cue?.left===left
    &&Math.abs(center([cue],x)-x)<.8?[cue]:[]
  const extended=aim.some(c=>keyAt(c.note).black)
  const anchor=aim.map(c=>({i:c.finger-1,u:(keyAt(c.note).x-x)*sign})).sort((a,b)=>a.i-b.i)
  const spread=anchor.length>1?Math.max(0,anchor.at(-1)!.u-anchor[0].u-4):0
  const z=6.91-(extended?1.06:0)-spread*.115-(grips.length?.09:0)
  const y=1.83+(extended?.17:0)-spread*.124-(grips.length?.11:0)
  const digits:Tip[]=offsets.map((o,i)=>{
    const c=aim.find(c=>c.finger===i+1)
    const key=c?keyAt(c.note):undefined
    const down=!!key&&!!grips.length
    const lo=anchor.findLast(a=>a.i<i),hi=anchor.find(a=>a.i>i)
    let u=o
    if(lo&&hi){
      const fraction=(i-lo.i)/(hi.i-lo.i)
      u=lo.u+(hi.u-lo.u)*fraction
      if(lo.i===0)u+=Math.max(0,hi.u-lo.u-hi.i)*.69*(1-fraction)
      if(hi.u-lo.u>hi.i-lo.i){
        u=clamp(.48*u+.52*o,lo.u+.81*(i-lo.i),hi.u-.81*(hi.i-i))
      }
    }
    else if(lo)u=Math.max(o,lo.u+.73*(i-lo.i))
    else if(hi)u=Math.min(o,hi.u-.73*(hi.i-i))
    let tx=key?.x??x+sign*u
    if(!key){
      // A lifted finger can hover in a tight interval. When there is
      // space, let it settle over a real key rather than over the seam.
      const white=Math.floor(tx)+.5,local=(white-x)*sign
      if(Math.abs(white-tx)<.42&&(!lo||local-lo.u>=.7*(i-lo.i))&&(!hi||hi.u-local>=.7*(hi.i-i))){
        tx=white
      }
    }
    const pressure=down?1:0
    const black=!!key?.black
    const tz=black?blackZ[i]+BLACK_RISE*SLOPE
      :key?whiteZ[i]-(extended?(i===0?.32:i===4?.59:.23):0)
      :restZ[i]-(extended?(i===0?.56:.85):0)
    // The ring and little finger tend to follow each other. Index and
    // middle fingers can hover a little higher over an adjacent key.
    const coupled=(i===3&&grips.some(g=>g.finger===5))||(i===4&&grips.some(g=>g.finger===4))
    const freeLift=grips.length?(coupled?.13:[.18,.39,.33,.24,.27][i]):0
    const height=key?surfaceY(black,tz,pressure):freeLift
    return {note:down?key!.note:0,x:tx,z:tz,y:height+padRadius[i],pressure}
  })
  const p:Pose={left,x,y,z,digits}
  // Advance the wrist on deeper keys and large spans. Keep a reserve of
  // flexion instead of straightening the PIP/DIP chain at full reach.
  for(const {i} of anchor){
    const b=root(p,i),tip=digits[i]
    const reach=lengths[i]*(i===0?.99:.96)
    const dz=Math.sqrt(Math.max(.04,reach**2-(b.x-tip.x)**2-(b.y-tip.y)**2))
    p.z=Math.min(p.z,Math.max(4.78,tip.z+dz-rootZ[i]))
  }
  for(let i=0;i<5;i++){
    if(anchor.some(a=>a.i===i))continue
    const tip=digits[i]
    if(i>0)tip.z=Math.min(tip.z,p.z+rootZ[i]-lengths[i]*.74)
    if(tip.z<BLACK_LENGTH+.3)tip.y=Math.max(tip.y,BLACK_RISE+padRadius[i]+.18)
  }
  return p
}

export function plan(contacts:Contact[], previous?:Pair, hint?:Contact):Pair{
  const cue=hint && !contacts.some(c=>c.note===hint.note)?hint:undefined
  const groups=[true,false].map(left=>contacts.filter(c=>c.left===left))
  const [l,r]=groups
  let a=center(l,cue?.left?center([cue],0):home(previous?.[0].x??18.5-bias,true))
  let b=center(r,cue&&!cue.left?center([cue],0):home(previous?.[1].x??25.5+bias,false))
  if(b-a<5.82){
    if(!l.length&&(r.length||!cue?.left))a=home(b-6.12,true)
    else if(!r.length)b=home(a+6.12,false)
    else if(b-a<4.55){const middle=(a+b)/2;a=middle-2.275;b=middle+2.275}
  }
  const pair:Pair=[shape(true,a,contacts,cue),shape(false,b,contacts,cue)]
  // Tuck an unused thumb toward its wrist when the hands meet.
  const lt=pair[0].digits[0],rt=pair[1].digits[0]
  if(rt.x-lt.x<.82){
    if(!lt.note)lt.x=Math.min(lt.x,rt.x-.82)
    if(!rt.note)rt.x=Math.max(rt.x,lt.x+.82)
  }
  return pair
}

// The thumb abducts from the carpus, below and behind the index knuckle.
// Its two phalanges pivot obliquely across the keyboard. The basal joint
// opens for wide spans and the pad rolls under for a tucked thumb.
function thumbJoints(hand:Pose,base:Point,tip:Tip){
  const sign=direction(hand.left)
  const span=(hand.x-tip.x)*sign
  const reach=hand.z-tip.z
  const open=clamp((span-2.3)/1.5,0,1)
  const tuck=clamp((2.25-span)/1.25,0,1)
  const mcp={
    x:hand.x-sign*(2.035+.36*open-.38*tuck),
    y:hand.y-.46-.34*tuck-.21*tip.pressure,
    z:hand.z+.68+.19*open+.35*tuck+clamp((1.62-reach)*.36,-.34,.5)
  }
  const ip={
    x:mcp.x+(tip.x-mcp.x)*.53+sign*(.093-.17*tuck-.12*open),
    y:mcp.y+(tip.y-mcp.y)*.45+.044-.18*tuck,
    z:mcp.z+(tip.z-mcp.z)*.57-.07*open
  }
  return [base,mcp,ip,tip]
}

// Coupled three-link inverse kinematics for digits 2–5. Find PIP flexion
// by the cosine rule, then rotate the whole chain onto the target.
export function joints(hand:Pose,i:number):Point[]{
  const a=root(hand,i),t=hand.digits[i]
  if(i===0)return thumbJoints(hand,a,t)
  const x=t.x-a.x,y=t.y-a.y,z=t.z-a.z
  const plane=Math.max(.0001,Math.hypot(x,z))
  const dist=Math.hypot(plane,y)
  const span=lengths[i], ratio=clamp(dist/span,.675,1)
  const l=.474, m=.307, n=1-l-m
  const coupling=1.24
  let low=0,high=1.72
  for(let j=0;j<11;j++){
    const angle=(low+high)/2
    const sq=l*l+m*m+n*n+2*(l*m*Math.cos(angle)+l*n*Math.cos(angle*coupling)+m*n*Math.cos(angle*(coupling-1)))
    if(sq>ratio*ratio)low=angle
    else high=angle
  }
  const flex=(low+high)/2
  const base=Math.atan2(y,plane)+Math.atan2(m*Math.sin(flex)+n*Math.sin(flex*coupling),l+m*Math.cos(flex)+n*Math.cos(flex*coupling))
  function link(p:Point,scale:number,angle:number):Point{
    const len=dist/ratio*scale, h=len*Math.cos(angle)/plane
    return {x:p.x+x*h,y:p.y+len*Math.sin(angle),z:p.z+z*h}
  }
  const b=link(a,l,base),c=link(b,m,base-flex)
  // The middle joints fan slightly out from the central tendon when
  // flexed, while the pads stay centred on their individual keys.
  const bow=direction(hand.left)*[0,-.075,-.016,.05,.084][i]*Math.sin(flex)
  b.x+=bow
  c.x+=bow*.52
  return [a,b,c,t]
}
