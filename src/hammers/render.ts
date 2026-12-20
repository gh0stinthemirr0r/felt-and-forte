import type {Key} from '../hands/keyboard.ts'
import type {HammerPose} from './strike.ts'

type Brush=CanvasRenderingContext2D
type Paint=string|CanvasGradient
type Lane={note:number,cap:number,pivot:number,spacing:number}
const tau=Math.PI*2
function gradient(c:Brush,x:number,y:number,dx:number,dy:number,...colors:string[]){
  const g=c.createLinearGradient(x,y,x+dx,y+dy)
  colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color))
  return g
}
function box(c:Brush,x:number,y:number,w:number,h:number,fill:Paint,r=0){
  c.fillStyle=fill
  if(!r)c.fillRect(x,y,w,h)
  else{
    c.beginPath()
    c.roundRect(x,y,w,h,r)
    c.fill()
  }
}
function circle(c:Brush,x:number,y:number,r:number,fill:Paint){
  c.beginPath()
  c.arc(x,y,r,0,tau)
  c.fillStyle=fill
  c.fill()
}
function line(c:Brush,x:number,y:number,x2:number,y2:number,w:number,color:Paint){
  c.strokeStyle=color
  c.lineWidth=w
  c.beginPath()
  c.moveTo(x,y)
  c.lineTo(x2,y2)
  c.stroke()
}

function screw(c:Brush,x:number,y:number,r:number,angle:number){
  circle(c,x,y+r*.24,r*1.16,'#130909c9')
  circle(c,x,y,r,gradient(c,x-r*.5,y-r,r,r*2,'#fff8d6','#c99e62','#542c19','#d6975e'))
  circle(c,x,y,r*.65,gradient(c,x,y-r*.6,0,r*1.2,'#906045','#f4ce8e'))
  const dx=r*.63*Math.cos(angle),dy=r*.63*Math.sin(angle)
  line(c,x-dx,y-dy,x+dx,y+dy,r*.31,'#432214')
}

// The front of each lever lines up with its key. A slight fan opens into
// evenly spaced string groups at the back, including between E/F and B/C.
export function layout(visible:Key[],start:number,span:number,width:number):Lane[]{
  const unit=width/span
  const offset=(visible[0].x-start)*unit
  const step=(visible.at(-1)!.x-visible[0].x)*unit/Math.max(1,visible.length-1)
  return visible.map((key,i)=>{
    const pivot=(key.x-start)*unit
    return {note:key.note,cap:(offset+i*step)*.8+pivot*.2,pivot,spacing:step}
  })
}

function plate(c:Brush,lanes:Lane[],w:number,h:number){
  const rail=(y:number,height:number,...colors:string[])=>{
    box(c,0,y*h,w,height*h,gradient(c,0,y*h,0,height*h,...colors))
  }
  rail(0,1,'#1d1013','#6f4129','#44241a','#201114','#0d090a','#412317','#1a0d0e')
  // Diffuse highlights on the curved bronze frame and soundboard.
  box(c,0,0,w,h,gradient(c,0,0,w,0,'#140a0a88','#efb16121','#00000015','#ffdd921e','#18090982'))
  for(const {cap,spacing,note} of lanes){
    const bass=note<44
    const wires=note<32?1:bass?2:3
    const gauge=spacing*(note<32?.12:bass?.073:.045)
    const spread=spacing*(bass?.22:.147)
    const slope=spacing*(note<44?-.39:.14)
    const tone=bass?['#62341a','#f2b472','#ad622d','#633619']:['#80583d','#ffe8c7','#c19c72','#72503c']
    const metal=gradient(c,0,h*.12,0,h*.76,...tone)
    for(let i=0;i<wires;i++){
      const x=cap+(i-(wires-1)/2)*spread
      line(c,x+slope+1,0,x+1,h*.88,gauge*1.8,'#140900a8')
      line(c,x+slope,0,x,h*.88,gauge,metal)
      line(c,x+slope-gauge*.19,0,x-gauge*.19,h*.88,gauge*.24,'#fff1ba78')
      if(bass&&spacing>14){
        c.save()
        c.setLineDash([.6,1.05])
        line(c,x+slope,0,x,h*.88,gauge,'#3e160c64')
        c.restore()
      }
    }
  }
  rail(.115,.046,'#2d0b10','#962839','#611320','#200711')
  rail(.028,.099,'#fff1b5','#ae7342','#754120','#c18d4c','#411f15')
  rail(0,.045,'#0e0909','#412120','#201114')
  rail(.151,.157,'#230b07cc','#34180a18','#391b0800')
  rail(.776,.06,'#0d0707','#711c27','#3d0c13')
  rail(.83,.148,'#c38757','#412619','#211213','#130c0f')
  rail(.97,.03,'#613525','#e3ab78','#774132')
  for(const {note,cap,pivot,spacing:s} of lanes){
    const pin=Math.min(h*.034,s*.16)
    screw(c,cap,h*.082,pin,note*.91)
    // Recessed repetition levers and the dark cutouts between shanks.
    const width=s*.62
    box(c,pivot-width/2,h*.6,width,h*.34,'#0f090a99',s*.085)
    box(c,pivot-width*.38,h*.632,width*.76,h*.27,
      gradient(c,pivot-width*.38,0,width*.76,0,'#2e1610','#92502b','#503020','#241110'),s*.045)
    box(c,pivot-width*.28,h*.74,width*.56,h*.066,
      gradient(c,0,h*.74,0,h*.066,'#42191c','#b83d43','#612024'),s*.04)
  }
  box(c,0,0,w,h,gradient(c,0,0,w,0,'#0f0609b8','#00000000','#00000000','#00000000','#0f0609b8'))
}

function glow(c:Brush,x:number,y:number,r:number,amount:number,color:string){
  const shade=c.createRadialGradient(x,y,0,x,y,r)
  shade.addColorStop(0,color)
  shade.addColorStop(1,'#ed571000')
  c.globalAlpha=amount
  box(c,x-r,y-r,r*2,r*2,shade)
  c.globalAlpha=1
}

function illuminate(c:Brush,lane:Lane,h:number,pose:HammerPose){
  const {cap,spacing:s,note,pivot}=lane
  const {light,vibration}=pose
  const hot=light**.77
  const width=s*.94
  const center=cap+(note<44?-.18:.06)*s
  c.save()
  c.globalCompositeOperation='lighter'
  c.globalAlpha=.7*hot
  box(c,center-width/2,h*.13,width,h*.61,
    gradient(c,center-width/2,0,width,0,'#b3180200','#f57d26b5','#ffbf62','#f57d26b5','#b3180200'))
  for(const off of [-.13,0,.13]){
    const x=center+off*s
    c.beginPath()
    c.moveTo(x,h*.15)
    c.quadraticCurveTo(x+vibration*s*.113,h*.33,cap+off*s,h*.66)
    c.strokeStyle='#ffde82'
    c.lineWidth=Math.max(.6,s*.06)
    c.stroke()
  }
  glow(c,cap,h*.28,Math.min(2.4*s,h*.54),hot*.83,'#ff9627')
  glow(c,pivot,h*.91,1.4*s,hot*.73,'#ff6d18')
  c.restore()
}

function hammer(c:Brush,lane:Lane,h:number,pose?:HammerPose){
  const {cap,pivot,spacing:s,note}=lane
  const energy=pose?.light??0
  const bass=Math.min(1,Math.max(0,(68-note)/40))
  // Project a shank rotating around its flange. The fixed length spans
  // a larger projected distance as the felt crown approaches the strings.
  const angle=.57+(pose?.lift??0)*.485
  const length=h*.704
  const rise=length*Math.sin(angle)
  const x=cap+(pivot-cap)*(.55-Math.sin(angle)*.63)
  const y=h*.904-rise
  const width=Math.min(s*(.642+bass*.066),h*.177)
  const height=Math.min(h*.303,width*1.88)*(.88+Math.sin(angle)*.2)
  const shaft=width*.255
  const top=y-height*.4
  c.save()
  c.translate(pivot,h*.904)
  c.rotate(Math.atan2(x-pivot,rise))
  const span=Math.hypot(x-pivot,rise)
  const edge=-shaft*.5
  const shadow=1+Math.cos(angle)*width*.21
  box(c,edge+shadow,-span+2,shaft*1.25,span,'#100606a6')
  box(c,edge,-span,shaft,span,gradient(c,edge,0,shaft,0,'#743717','#f2c487','#d69554','#77401e'))
  box(c,edge,-span,shaft,span,gradient(c,0,-span,0,span,'#26130be0','#59200750','#f8b5642b','#311110ac'))
  c.restore()

  // Felt wraps a carved maple core over a thin layer of red underfelt.
  // The head and its shadow turn around the same pin as the shank.
  c.save()
  c.translate(x,top)
  c.scale(width,height)
  function crown(dx:number,dy:number,a:number,b:number,fill:Paint){
    c.beginPath()
    c.moveTo(dx-a*.5,dy+b*.34)
    c.bezierCurveTo(dx-a*.51,dy+b*.08,dx-a*.31,dy,dx,dy)
    c.bezierCurveTo(dx+a*.31,dy,dx+a*.51,dy+b*.08,dx+a*.5,dy+b*.34)
    c.lineTo(dx+a*.42,dy+b*.76)
    c.bezierCurveTo(dx+a*.37,dy+b*1.05,dx-a*.37,dy+b*1.05,dx-a*.42,dy+b*.76)
    c.closePath()
    c.fillStyle=fill
    c.fill()
  }
  crown(.1,.08,1.11,1.05,'#100609a0')
  crown(0,0,1,1,gradient(c,-.5,0,1,0,'#875940','#e8c194','#ffebce','#f5dcb5','#b08260','#61361f'))
  crown(0,0,1,1,gradient(c,0,0,0,1,'#fff9e5e8','#fff3d180','#af7b4529','#2e0b098f'))
  crown(0,.31,.79,.69,gradient(c,-.38,0,.76,0,'#4f0914','#a6262f','#c94639','#8a1620','#450913'))
  crown(0,.416,.65,.59,gradient(c,-.33,0,.66,0,'#6c3319','#e9b274','#c67f49','#995229','#602a13'))
  box(c,-.15,.58,.3,.44,gradient(c,-.15,0,.3,0,'#713519','#f8c281','#965128'),.09)
  if(energy>0){
    c.globalCompositeOperation='lighter'
    c.globalAlpha=energy
    crown(0,0,1,1,gradient(c,0,0,0,1,'#fff270','#ff941b','#ff450aab','#ed550a36'))
  }
  c.restore()
  const r=Math.min(s*.245,h*.072)
  box(c,pivot-r*1.15,h*.906-r,r*2.3,r*2,gradient(c,0,h*.906-r,0,2*r,'#e0a666','#734322','#231011'),r*.37)
  screw(c,pivot,h*.91,r*.72,note*.85+.7)
  if(energy>0){
    c.save()
    c.globalCompositeOperation='lighter'
    glow(c,x,top+height*.4,width*1.43,energy*.58,'#ff923e')
    glow(c,pivot,h*.904,r*2.8,energy,'#ff981f')
    circle(c,pivot,h*.91,r*.6,'#ffefad')
    c.restore()
  }
}

export function createRail(canvas:HTMLCanvasElement){
  const ctx=canvas.getContext('2d',{alpha:false})!
  const backing=document.createElement('canvas')
  const fixed=document.createElement('canvas')
  let lanes:Lane[]=[],width=0,height=0
  let stationary:string|undefined
  function buffer(node:HTMLCanvasElement){
    node.width=canvas.width
    node.height=canvas.height
    const paint=node.getContext('2d')!
    paint.setTransform(canvas.width/width,0,0,canvas.height/height,0,0)
    return paint
  }
  return {
    resize(keys:Key[],start:number,span:number){
      const rect=canvas.getBoundingClientRect()
      width=rect.width
      height=rect.height
      if(!width||!height)return
      const ratio=Math.min(2.5,Math.max(1.5,window.devicePixelRatio*1.25))
      canvas.width=Math.round(width*ratio)
      canvas.height=Math.round(height*ratio)
      ctx.setTransform(canvas.width/width,0,0,canvas.height/height,0,0)
      lanes=layout(keys,start,span,width)
      plate(buffer(backing),lanes,width,height)
      stationary=undefined
    },
    draw(poses:Map<number,HammerPose>){
      if(!width||!height)return
      // Static metalwork and untouched hammers have separate cached layers.
      // Only re-rasterize those heads when the set of moving keys changes.
      const state=Array.from(poses.keys()).join(',')
      if(state!==stationary){
        stationary=state
        const idle=buffer(fixed)
        for(const lane of lanes)if(!poses.has(lane.note))hammer(idle,lane,height)
      }
      ctx.drawImage(backing,0,0,width,height)
      for(const lane of lanes){
        const pose=poses.get(lane.note)
        if(pose?.light)illuminate(ctx,lane,height,pose)
      }
      ctx.drawImage(fixed,0,0,width,height)
      for(const lane of lanes){
        const pose=poses.get(lane.note)
        if(pose)hammer(ctx,lane,height,pose)
      }
    }
  }
}
