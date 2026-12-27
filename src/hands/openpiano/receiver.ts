// Keyboard shadow receiver adapted from OpenPiano packages/stage,
// © 2026 OpenPiano Contributors (MIT). The key faces remain DOM buttons.
import { BufferAttribute, BufferGeometry, Mesh, ShaderMaterial, type IUniform } from 'three'
import { keyGeometry, MM } from '../action.ts'
import { BLACK_LENGTH, BLACK_WIDTH, WHITE_LENGTH } from '../keyboard.ts'
import { BALANCE, KEY_TRAVEL } from './action.ts'
import { keyShadow } from './materials.ts'

// Split natural keys at the noses of the sharps. The receiver is a single
// draw call with no coplanar overlaps, including between adjacent black keys.
export function createReceiver(uniforms: Record<string,IUniform>) {
  const vertices: number[] = [], notes: number[] = []
  function face(n:number,l:number,r:number,y:number,back:number,front:number) {
    vertices.push(l,y,back, l,y,front, r,y,front, l,y,back, r,y,front, r,y,back)
    for(let i=0;i<6;i++)notes.push(n)
  }
  const nose = (BLACK_LENGTH-WHITE_LENGTH)*MM
  const travel = new Float32Array(128)
  for(let n=0;n<128;n++){
    const {dark,x,stem} = keyGeometry(n)
    if(dark){
      const half = BLACK_WIDTH*MM/2
      face(n,x-half,x+half,12.5,-650,nose)
    }else{
      face(n,stem[0],stem[1],0,-650,nose)
      face(n,x-MM/2,x+MM/2,0,nose,0)
    }
  }
  face(-1,-1000,1200,-16,0,500)
  const geometry = new BufferGeometry()
  geometry.setAttribute('position',new BufferAttribute(new Float32Array(vertices),3))
  geometry.setAttribute('note',new BufferAttribute(new Float32Array(notes),1))
  const material = new ShaderMaterial({
    transparent:true, depthWrite:false,
    uniforms:{...uniforms,uTravel:{value:travel},uBalance:{value:BALANCE}},
    vertexShader:`
      attribute float note;
      uniform float uTravel[128],uBalance;
      varying vec3 P;
      void main(){
        P=position;
        if(note>=0.){
          float angle=uTravel[int(note)];
          P.y=(P.y+15.-sin(angle)*max(0.,P.z+uBalance))/cos(angle)-15.;
        }
        // Project behind all of the skin. Even during a fast wrist
        // transition this surface must never hide any part of a finger.
        gl_Position=projectionMatrix*viewMatrix*vec4(P.x,0.,P.z,1.);
        gl_Position.z=.999*gl_Position.w;
      }`,
    fragmentShader:keyShadow,
  })
  const mesh = new Mesh(geometry,material)
  mesh.renderOrder=-1
  return {
    mesh,
    update(depths:ReadonlyMap<number,number>){
      travel.fill(0)
      for(const [n,depth] of depths)travel[n]=KEY_TRAVEL*depth
    },
    dispose(){geometry.dispose();material.dispose()},
  }
}
