import { BufferAttribute, BufferGeometry, DynamicDrawUsage, Vector3 } from 'three'
import { joints, plan, type Pose } from './pose.ts'
import { keyGradient, padRadius } from './action.ts'
import { BLACK_LENGTH } from './keyboard.ts'
import { subdivide, type Quad } from './subdivision.ts'

// Distances in white-key widths, texture coordinates in the 300 × 359
// reference space shared by the three dorsal hand studies. Each section is
// [distance from knuckles, radial edge, ulnar edge, height, half-depth,
//  first texture column, last texture column, texture row].
const palm=[
  [-.5,-1.6,1.57,.01,.41,91,233,132],
  [-.17,-1.58,1.61,.01,.51,91,235,143],
  [.12,-1.54,1.64,-.01,.57,92,237,154],
  [.46,-1.43,1.66,-.05,.61,91,239,170],
  [.98,-1.29,1.61,-.1,.66,90,238,187],
  [1.5,-1.27,1.53,-.14,.7,90,236,207],
  [2.1,-1.25,1.44,-.17,.74,94,231,231],
  [2.72,-1.12,1.34,-.16,.76,105,224,253],
  [3.06,-1.055,1.28,-.15,.735,114,220,271],
  [3.35,-1,1.24,-.13,.715,120,216,285],
  [3.67,-.985,1.21,-.126,.71,124,216,300],
  [4.1,-1,1.23,-.1,.733,125,217,324],
  [4.6,-1.04,1.27,-.09,.78,125,218,341],
  [5.4,-1.13,1.33,-.065,.84,126,217,321],
  [7,-1.32,1.48,.03,.93,127,217,349],
  [10,-1.6,1.63,.19,1.1,127,217,352]
]

// At the phalanges each station is [centre column, row, half-width].
// The nail occupies only the dorsal arc, with skin around the pad.
const skin=[
  [[59,188,12],[54,179,13],[50,168,14],[46,158,14],[41,149,13],[33,137,12],[29,129,8]],
  [[102,112,16],[98,95,16],[94,76,16],[93,58,16],[94,41,15],[95,30,12],[96,22,8]],
  [[147,110,17],[147,90,16],[146,67,16],[146,49,16],[146,32,15],[147,21,12],[147,14,7]],
  [[190,115,16],[192,99,16],[194,77,16],[195,61,16],[194,42,15],[193,31,12],[192,24,8]],
  [[236,139,12],[244,126,13],[246,113,13],[246,101,13],[245,88,11],[243,79,9],[242,73,5]]
]
const radius=[.46,.38,.391,.37,.312]
const sections=[.57,.81,1,1.22,1.58,1.86,2,2.17,2.45,2.76,3,3.5,4]
const ring=Array.from({length:12},(_,i)=>{
  const angle=(i-2)*Math.PI/6
  return {across:Math.sin(angle),high:Math.cos(angle)}
})
const mix=(a:number,b:number,t:number)=>a+(b-a)*t
const bell=(x:number,w:number)=>Math.exp(-x*x/(w*w))

function profile(points:Vector3[],u:number,out:Vector3) {
  const i=Math.min(2,Math.floor(u))
  const t=u-i, a=points[Math.max(i-1,0)], b=points[i],c=points[i+1],d=points[Math.min(i+2,3)]
  const s=t*t,r=s*t
  const p=.38*(r-2*s+t),q=.38*(r-s)
  return out.copy(b).multiplyScalar(2*r-3*s+1-q).addScaledVector(a,-p)
    .addScaledVector(c,3*s-2*r+p).addScaledVector(d,q)
}

// A single quad cage from the wrist to the five pads. Each digit begins
// on a ring of existing palm vertices. The only open boundary is the
// forearm, beyond the bottom of the viewport.
class Cage {
  positions:number[]=[]
  uv:number[]=[]
  faces:Quad[]=[]
  pads=Array.from({length:5},()=>[] as number[])
  private cursor=0
  private initial=true
  private point(x:number,y:number,z:number,u:number,v:number){
    const id=this.cursor++
    const p=this.positions
    p[id*3]=x
    p[id*3+1]=y
    p[id*3+2]=z
    if(this.initial)this.uv.push(u/300,1-v/359)
    return id
  }
  private join(a:number[],b:number[],socket=false){
    if(!this.initial)return
    for(let j=0;j<(socket?34:a.length);j++){
      const k=(j+1)%a.length
      this.faces.push([a[j],a[k],b[k],b[j]])
    }
  }
  pose(hand:Pose){
    this.cursor=0
    const sign=hand.left?-1:1
    const lean=sign*Math.min(.21,Math.max(-.21,(hand.x-22)*.019))
    const chains=hand.digits.map((_,i)=>joints(hand,i).map(p=>
      new Vector3((p.x-hand.x)*sign,p.y-hand.y,p.z-hand.z)))
    // 17 points across the back, 17 across the underside and two sides.
    // Leave a four-row opening on the radial edge for the thumb saddle.
    const rows:number[][]=[]
    for(let r=0;r<palm.length;r++){
      const [dz,lo,hi,level,depth,s,t,v]=palm[r]
      const row:number[]=[]
      const near=bell(dz,.96)
      const round=1-bell(dz,1.62)
      for(let j=0;j<36;j++){
        if(j===35&&r>3&&r<7)continue
        const edge=j===35||j===17
        const dorsal=j<=16
        const col=j===35?0:j===17?16:dorsal?j:34-j
        const a=col/16
        const u=mix(a,.5-.5*Math.cos(Math.PI*a),.67*round)
        const inside=col===0&&r>=3&&r<=7
        const inset=inside?0:.095+round*.065
        const side=col===0?-1:1
        const x=mix(lo,hi,u)+(edge?side*(inside?.13:inset):0)
          +.078*near*bell(u,.08)
        const arch=Math.sqrt(Math.max(.22,1-.77*(u*2-1)**4))
        const bone=.5-.5*Math.cos(col*Math.PI*.5)
        const crest=near*(.14*bone-.05)+.036*bone*bell(dz-1.38,1.2)
        const height=inside?(.42+.21*bell(dz-1.62,.94)):depth*mix(.8,arch,round)
        const relief=edge?0:dorsal?height+crest:-height
        let y=level+relief-.17*near*a**6-(inside?.14:0)
        let z=dz+near*(.36*a**5-.134*bell(x+.38,.56))
        // Follow the proximal phalanges partway out from the knuckles.
        // Neighbouring fingers share the motion at the interdigital folds.
        let shift=0
        if(r<4){
          const f=Math.max(1,Math.min(4,col/4+.5))
          const l=chains[Math.floor(f)],h=chains[Math.ceil(f)]
          const w=[.365,.214,.102,.035][r]
          const delta=(axis:'x'|'y'|'z')=>mix(l[1][axis]-l[0][axis],h[1][axis]-h[0][axis],f%1)
          shift=w*delta('x')
          const dip=mix(hand.digits[Math.floor(f)].pressure,hand.digits[Math.ceil(f)].pressure,f%1)
          y+=w*delta('y')-.11*dip*near
          z+=w*(delta('z')+1.36)+(r===0?.1*bone:0)
        }
        const textureX=mix(s,t,a)
        const textureY=v+(r<3?Math.min(1,Math.max(0,(col-10)/2))*[24,17,12][r]:0)
        row.push(this.point(x+shift-lean*Math.max(0,dz-1.3),y,z,textureX,textureY))
      }
      if(r)this.join(row,rows[r-1],r>3&&r<=7)
      rows.push(row)
    }
    const front=rows[0]
    const seams=[front[35]]
    for(const j of [4,8,12]){
      const k=front[j]*3
      seams.push(this.point(this.positions[k],this.positions[k+1]-.29,this.positions[k+2]-.18,
        this.uv[front[j]*2]*300,(1-this.uv[front[j]*2+1])*359))
    }
    seams.push(front[17])
    for(let i=0;i<4;i++){
      const j=4*i
      const base=[...front.slice(j,j+5),seams[i+1],...front.slice(30-j,35-j),seams[i]]
      this.digit(chains[i+1],i+1,base,hand.digits[i+1].pressure)
    }
    const saddle=[rows[7][0],rows[6][0],rows[5][0],rows[4][0],rows[3][0],rows[3][35],
      rows[3][34],rows[4][34],rows[5][34],rows[6][34],rows[7][34],rows[7][35]]
    this.digit(chains[0],0,saddle,hand.digits[0].pressure)
    this.initial=false
    for(let k=0;k<this.positions.length;k+=3){
      this.positions[k]=hand.x+sign*this.positions[k]
      this.positions[k+1]+=hand.y
      this.positions[k+2]+=hand.z
    }
  }
  private digit(bones:Vector3[],k:number,start:number[],pressure:number){
    const thumb=k===0
    const axis=bones[3].clone().sub(bones[thumb?1:0])
    axis.y=0
    axis.z=Math.min(-.48,axis.z)
    axis.normalize()
    const mid=new Vector3(),forward=new Vector3(),side=new Vector3(),up=new Vector3(),tmp=new Vector3()
    let last=start
    for(const station of sections){
      if(thumb&&station<1)continue
      const u=Math.min(station,3),cap=(station-u)*1.14
      profile(bones,u,mid)
      profile(bones,Math.min(3,u+.1),forward)
      forward.sub(profile(bones,Math.max(0,u-.1),tmp)).normalize()
      side.set(-axis.z,0,axis.x)
      side.addScaledVector(forward,-side.dot(forward)).normalize()
      up.crossVectors(side,forward)
      // The thumb rolls onto its side. The nail turns away from the
      // index, leaving the inside edge of the distal pad on the key.
      const roll=thumb?-.08-(.22+.18*pressure)*(u-1)/2:(k-2.4)*(.056+.035*pressure)
      side.applyAxisAngle(forward,roll)
      up.applyAxisAngle(forward,roll)
      const girth=thumb?1.015-.091*(u-1)+.23*bell(u-1,.43)+.079*bell(u-2,.24)+.06*bell(u-2.86,.28)
        :1.035-.222*u/3+.086*bell(u-1,.29)+.06*bell(u-2,.24)
      const width=girth*radius[k]
      mid.addScaledVector(forward,Math.sin(cap)*width)
      const arc=width*Math.cos(cap)
      const v=Math.min(6,Math.max(0,thumb?(u-1)*2.6:(u-.57)*2.83)+cap*.77)
      const n=Math.min(5,Math.floor(v)),a=skin[k][n],b=skin[k][n+1]
      const tx=mix(a[0],b[0],v-n),ty=mix(a[1],b[1],v-n),w=mix(a[2],b[2],v-n)
      const loop:number[]=[]
      const bridge:number[]=[]
      for(let j=0;j<12;j++){
        const {across,high}=ring[j]
        const nail=bell(u-2.86,.42)*Math.max(0,high)**3
        tmp.copy(mid).addScaledVector(side,arc*across)
          .addScaledVector(up,arc*(high*(thumb?.91:1)+nail*.038))
        const edge=across**2*bell(u-2.87,.64)
        // Inset the sidewalls into the opaque band. A small gutter keeps
        // the guide cutout's transparent edge out of filtered skin samples.
        const x=tx+across*w*(thumb?1:.865)
        const y=ty+(thumb?-across*w*.34:0)+(thumb?1:9)*edge
        if(thumb&&station===1){
          // Span the web with a shallow concave fold on the index side
          // and a full thenar eminence running smoothly toward the wrist.
          const id=start[j]
          const p=id*3
          const outer=Math.max(0,-across),inner=Math.max(0,across)
          const share=.54-.19*inner
          const bx=mix(this.positions[p],tmp.x,share)-.12*outer
          const by=mix(this.positions[p+1],tmp.y,share)+.115*high-.05*inner
          const bz=mix(this.positions[p+2],tmp.z,share)+.08*inner
          bridge.push(this.point(bx,by,bz,77+8*across,204-8*across+12*outer))
        }
        const id=this.point(tmp.x,tmp.y,tmp.z,x,y)
        loop.push(id)
        if(this.initial && station>=2.17)this.pads[k].push(id)
      }
      if(bridge.length){
        this.join(last,bridge)
        last=bridge
      }
      this.join(last,loop)
      last=loop
    }
    mid.addScaledVector(forward,radius[k]*.098)
    const [u,v]=skin[k][6]
    const pole=this.point(mid.x,mid.y,mid.z,u,v)
    if(this.initial)this.pads[k].push(pole)
    if(this.initial)for(let j=0;j<12;j+=2)this.faces.push([last[j],last[j+1],last[(j+2)%12],pole])
  }
}

function topology(cage:Cage) {
  const smooth=subdivide(cage.positions.length/3,cage.faces)
  const uv=new Float32Array(smooth.size*2)
  smooth.apply(Float32Array.from(cage.uv),uv,2)
  const indices=smooth.faces.flatMap(([a,b,c,d])=>[a,b,c,a,c,d])
  // Follow each pad through subdivision. Its lowest skin vertex is rarely
  // the end of the bone, particularly for a thumb resting on its side.
  const patches=cage.pads.map(ids=>{
    const mask=new Float32Array(cage.positions.length/3)
    for(const id of ids)mask[id]=1
    const influence=new Float32Array(smooth.size)
    smooth.apply(mask,influence,1)
    const vertices:number[]=[]
    influence.forEach((v,i)=>{if(v>0)vertices.push(i)})
    return {influence,vertices}
  })
  return {smooth,indices,uv,patches}
}
let shared:ReturnType<typeof topology>|undefined

export class HandSurface extends BufferGeometry {
  private cage=new Cage()
  private control:Float32Array
  private vertices:Float32Array
  private refine:ReturnType<typeof subdivide>['apply']
  readonly patches:ReturnType<typeof topology>['patches']
  constructor(left:boolean){
    super()
    this.cage.pose(plan([])[left?0:1])
    const {smooth,indices,uv,patches}=shared??=topology(this.cage)
    this.patches=patches
    this.control=new Float32Array(this.cage.positions.length)
    this.vertices=new Float32Array(smooth.size*3)
    this.refine=smooth.apply
    this.setIndex(left?indices.slice().reverse():indices)
    this.setAttribute('uv',new BufferAttribute(uv,2))
    this.setAttribute('position',new BufferAttribute(this.vertices,3).setUsage(DynamicDrawUsage))
    this.setAttribute('normal',new BufferAttribute(new Float32Array(this.vertices.length),3).setUsage(DynamicDrawUsage))
  }
  update(hand:Pose){
    this.cage.pose(hand)
    this.control.set(this.cage.positions)
    this.refine(this.control,this.vertices,3)
    this.seatPads(hand)
    this.getAttribute('position').needsUpdate=true
    this.computeVertexNormals()
  }

  private seatPads(hand:Pose){
    const p=this.vertices
    for(let i=0;i<5;i++){
      const tip=hand.digits[i]
      const {vertices,influence}=this.patches[i]
      const surface=tip.y-padRadius[i]
      const slope=keyGradient(tip.z<BLACK_LENGTH,tip.pressure)
      let bottom=Infinity
      for(const v of vertices)bottom=Math.min(bottom,p[v*3+1])
      // Give under pressure at the soft contact patch, fading the
      // correction to zero before the last joint. A relaxed pad just
      // brushes its key. A raised one keeps its planned clearance.
      const compression=.042*tip.pressure
      let dx=0,dz=0,total=0
      for(const v of vertices){
        const j=v*3
        const weight=Math.max(0,.024+compression-(p[j+1]-bottom))
        dx+=(tip.x-p[j])*weight
        dz+=(tip.z-p[j+2])*weight
        total+=weight
      }
      for(const v of vertices){
        const j=v*3,h=p[j+1]-bottom,w=influence[v]
        const pad=w*Math.max(0,1-h/.32)
        const bulge=1+.05*tip.pressure*pad
        p[j]=tip.x+(p[j]-tip.x)*bulge+pad*dx/total
        p[j+2]=tip.z+(p[j+2]-tip.z)*bulge+pad*dz/total
        const plane=surface+slope*(p[j+2]-tip.z)
        p[j+1]=Math.max(plane,p[j+1]+(surface-bottom-compression)*w+(plane-surface)*pad)
      }
    }
  }
}
