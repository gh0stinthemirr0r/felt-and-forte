import {DirectionalLight, DoubleSide, HemisphereLight, Mesh, MeshStandardMaterial, PlaneGeometry, ShaderMaterial,
  OrthographicCamera, Scene, SRGBColorSpace, TextureLoader, WebGLRenderer} from 'three'
import {HandSurface} from './anatomy.ts'
import {BLACK_RISE, SLOPE, keyScale, padRadius} from './action.ts'
import {BLACK_LENGTH,keyAt} from './keyboard.ts'
import {HandMotion} from './motion.ts'
import type {Pair,Tip} from './pose.ts'

export function createView(canvas:HTMLCanvasElement,skin:string,failed:()=>void){
  const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'})
  if(!gl)throw Error('3D graphics unavailable')
  const renderer=new WebGLRenderer({canvas,context:gl,alpha:true,antialias:true})
  renderer.setClearColor(0,0)
  const camera=new OrthographicCamera(0,29,0,-10,.1,80)
  camera.position.set(0,36,36*SLOPE)
  camera.up.set(0,0,-1)
  camera.lookAt(0,0,0)
  const scene=new Scene()
  const key=new DirectionalLight(0xfff1e7,1.69)
  key.position.set(-4,7,-5)
  const fill=new DirectionalLight(0xffe1cc,.58)
  fill.position.set(4,2,1)
  scene.add(key,fill,new HemisphereLight(0xfffaf7,0xf0d1cc,2.06))
  const material=new MeshStandardMaterial({side:DoubleSide,roughness:.61,metalness:0})
  const shapes=[true,false].map(left=>{
    const surface=new HandSurface(left)
    const mesh=new Mesh(surface,material)
    mesh.frustumCulled=false
    scene.add(mesh)
    return surface
  })
  // Local shadows tighten beneath a loaded pad. They are drawn behind
  // the skin so the keyboard buttons keep their full hit area.
  const stamp=new PlaneGeometry()
  const shadows=Array.from({length:10},()=>{
    const material=new ShaderMaterial({
      transparent:true,depthWrite:false,uniforms:{strength:{value:0}},
      vertexShader:`
        varying vec2 offset;
        void main(){
          offset=uv*2.0-1.0;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
        }`,
      fragmentShader:`
        varying vec2 offset;
        uniform float strength;
        void main(){
          float amount=1.0-smoothstep(0.2,1.0,length(offset));
          gl_FragColor=vec4(.08,.025,.02,amount*strength);
        }`
    })
    const mesh=new Mesh(stamp,material)
    mesh.rotation.x=-Math.PI/2
    scene.add(mesh)
    return mesh
  })
  function shade(index:number,tip:Tip){
    const mesh=shadows[index]
    const plane=tip.z<BLACK_LENGTH?BLACK_RISE:0
    const clearance=Math.max(0,tip.y-padRadius[index%5]-plane)
    const width=padRadius[index%5]*3.22+clearance*.74
    mesh.position.set(tip.x+.045,-.6,tip.z-(tip.y-padRadius[index%5]+.6)*SLOPE+.035+clearance*.12)
    mesh.scale.set(width,width*1.07,1)
    mesh.material.uniforms.strength.value=(.36+.14*tip.pressure)/(1+clearance*4)
  }
  const moving=new Map<number,HTMLElement>()
  function releaseKey(button:HTMLElement){
    button.removeAttribute('data-dip')
    button.style.removeProperty('--key-scale')
  }
  function depressKeys(hands:HandMotion[]){
    for(const [pitch,button] of moving){
      if(!button.isConnected||!hands.some(h=>h.travel.has(pitch))){
        releaseKey(button)
        moving.delete(pitch)
      }
    }
    for(const hand of hands)for(const [pitch,pressure] of hand.travel){
      const button=moving.get(pitch)??canvas.parentElement?.querySelector<HTMLElement>('[data-midi="'+pitch+'"]')
      if(!button)continue
      if(!moving.has(pitch)){
        moving.set(pitch,button)
        button.setAttribute('data-dip','')
      }
      const depth=Math.max(...hands.map(h=>h.travel.get(pitch)??pressure))
      button.style.setProperty('--key-scale',String(keyScale(keyAt(pitch).black,depth)))
    }
  }
  let disposed=false, ready=false,frame=0,end=0
  let motion:HandMotion[]|undefined
  function draw(time:number){
    frame=0
    if(!ready||!motion||disposed)return
    for(let i=0;i<2;i++){
      const hand=motion[i].sample(time)
      shapes[i].update(hand)
      hand.digits.forEach((tip,j)=>shade(i*5+j,tip))
    }
    depressKeys(motion)
    renderer.render(scene,camera)
    canvas.dataset.rendered='true'
    if(time<end)frame=requestAnimationFrame(draw)
  }
  function schedule(){
    if(!frame&&!disposed&&ready&&motion)frame=requestAnimationFrame(draw)
  }
  const map=new TextureLoader().load('/art/'+skin+'.png',()=>{
    if(disposed)return
    map.colorSpace=SRGBColorSpace
    map.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy())
    material.map=map
    material.needsUpdate=true
    ready=true
    schedule()
  },undefined,()=>{if(!disposed)failed()})
  const lost=(e:Event)=>{e.preventDefault();if(!disposed)failed()}
  canvas.addEventListener('webglcontextlost',lost)
  return {
    resize(start:number,span:number,depth:number){
      camera.left=start;camera.right=start+span;camera.bottom=-depth/Math.hypot(1,SLOPE)
      camera.updateProjectionMatrix()
      const ratio=Math.min(window.devicePixelRatio*1.25,2)
      renderer.setSize(Math.max(1,Math.round(canvas.clientWidth*ratio)),Math.max(1,Math.round(canvas.clientHeight*ratio)),false)
      schedule()
    },
    target(next:Pair,still:boolean,value:number,attacks?:ReadonlyMap<number,number>){
      const now=performance.now()
      motion??=next.map(hand=>new HandMotion(hand))
      motion.forEach((hand,i)=>hand.target(next[i],now,value,attacks,still))
      end=still?0:now+210
      schedule()
    },
    dispose(){
      disposed=true
      canvas.removeEventListener('webglcontextlost',lost)
      cancelAnimationFrame(frame)
      for(const button of moving.values())releaseKey(button)
      for(const s of shadows)s.material.dispose()
      stamp.dispose()
      for(const s of shapes)s.dispose()
      material.dispose()
      map.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
    }
  }
}
