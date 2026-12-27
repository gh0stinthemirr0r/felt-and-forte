import { PerspectiveCamera, Scene, WebGLRenderer } from 'three'
import { keyScale, MM, worldX } from './action.ts'
import { keyAt, WHITE_LENGTH } from './keyboard.ts'
import { LiveMotion, type HandFrame } from './motion.ts'
import { createFigure } from './openpiano/figure.ts'

export function createView(canvas:HTMLCanvasElement,skin:string,failed:()=>void) {
  const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:true})
  if(!gl)throw Error('3D graphics unavailable')
  const renderer=new WebGLRenderer({canvas,context:gl,alpha:true,antialias:true})
  let shaderFailed=false
  renderer.debug.onShaderError=()=>{shaderFailed=true}
  renderer.setClearColor(0,0)
  // OpenPiano's overhead eye position in millimetres. Shift the frustum
  // to match the flat key faces, including an off-centre magnifier crop.
  const eye=1260, near=10, plane=near/eye
  const camera=new PerspectiveCamera(34.5,1,near,6000)
  camera.position.set(0,eye,-10)
  camera.up.set(0,0,-1)
  camera.lookAt(0,0,-10)
  let left=-611,right=611,top=136,bottom=-120
  function project(center:number){
    camera.position.x=center
    camera.projectionMatrix.makePerspective(
      (left-center)*plane,(right-center)*plane,(top-10)*plane,(bottom-10)*plane,near,camera.far)
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
  }
  const scene=new Scene()
  let figure:Awaited<ReturnType<typeof createFigure>>|undefined
  let target:HandFrame|undefined
  let disposed=false,frame=0

  const moving=new Map<number,HTMLElement>()
  function releaseKey(button:HTMLElement){
    button.removeAttribute('data-dip')
    button.style.removeProperty('--key-scale')
  }
  function depressKeys(travel:ReadonlyMap<number,number>){
    for(const [pitch,button] of moving){
      if(!button.isConnected||!travel.has(pitch)){
        releaseKey(button)
        moving.delete(pitch)
      }
    }
    for(const [pitch,depth] of travel){
      const button=moving.get(pitch)??canvas.parentElement?.querySelector<HTMLElement>('[data-midi="'+pitch+'"]')
      if(!button)continue
      if(!moving.has(pitch)){
        moving.set(pitch,button)
        button.setAttribute('data-dip','')
      }
      button.style.setProperty('--key-scale',String(keyScale(keyAt(pitch).black,depth)))
    }
  }
  function draw(now:number){
    frame=0
    if(!figure||disposed||!target)return
    const center=worldX(target.bounds.start+target.bounds.width/2)
    if(center!==camera.position.x)project(center)
    const motion=target.session.motion??=new LiveMotion()
    const player=motion.sample(target,now)
    figure.receiver.update(motion.travel)
    depressKeys(motion.travel)
    try {
      figure.update(player,motion.time,renderer)
      renderer.render(scene,camera)
    }catch(error){
      console.warn('The hand guide could not render.',error)
      failed()
      return
    }
    if(shaderFailed||renderer.getContext().isContextLost()){
      failed()
      return
    }
    canvas.dataset.engine='openpiano'
    canvas.dataset.rendered='true'
    if(motion.moving)schedule()
  }
  function schedule(){
    if(!frame&&!disposed&&figure&&target)frame=requestAnimationFrame(draw)
  }
  createFigure(skin).then(model=>{
    if(disposed){model.dispose();return}
    figure=model
    scene.add(model.scene, model.receiver.mesh)
    schedule()
  }).catch(()=>{if(!disposed)failed()})
  const lost=(e:Event)=>{e.preventDefault();if(!disposed)failed()}
  canvas.addEventListener('webglcontextlost',lost)
  document.addEventListener('visibilitychange',schedule)
  window.addEventListener('focus',schedule)
  return {
    resize(start:number,span:number,depth:number,back=0){
      left=worldX(start)
      right=worldX(start+span)
      top=(back+WHITE_LENGTH)*MM
      bottom=top-depth*MM
      project(camera.position.x)
      const ratio=Math.min(window.devicePixelRatio*1.25,2)
      renderer.setSize(Math.max(1,Math.round(canvas.clientWidth*ratio)),Math.max(1,Math.round(canvas.clientHeight*ratio)),false)
      schedule()
    },
    target(next:HandFrame){
      target=next
      schedule()
    },
    dispose(){
      disposed=true
      canvas.removeEventListener('webglcontextlost',lost)
      document.removeEventListener('visibilitychange',schedule)
      window.removeEventListener('focus',schedule)
      cancelAnimationFrame(frame)
      for(const button of moving.values())releaseKey(button)
      figure?.dispose()
      renderer.dispose()
      if(!gl.isContextLost())renderer.forceContextLoss()
    }
  }
}
