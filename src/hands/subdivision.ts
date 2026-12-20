// One Catmull-Clark refinement of an indexed, all-quad control mesh.
// Build the weights once. Animation only evaluates a weighted sum at each
// vertex. The same weights on the UVs keep the skin attached as joints flex.
export type Quad = [number,number,number,number]

export function subdivide(count:number,faces:Quad[]){
  type Edge = {a:number,b:number,index:number,faces:number[]}
  const edges=new Map<number,Edge>()
  const incident=Array.from({length:count},()=>({edges:[] as Edge[],faces:[] as number[]}))
  const rings=faces.map((face,f)=>face.map((a,i)=>{
    const b=face[(i+1)%4]
    const key=Math.min(a,b)*count+Math.max(a,b)
    let edge=edges.get(key)
    if(!edge){
      edge={a,b,index:count+faces.length+edges.size,faces:[]}
      edges.set(key,edge)
      incident[a].edges.push(edge)
      incident[b].edges.push(edge)
    }
    edge.faces.push(f)
    incident[a].faces.push(f)
    return edge.index
  }))
  const next:Quad[]=[]
  faces.forEach((face,f)=>face.forEach((a,i)=>{
    next.push([a,rings[f][i],count+f,rings[f][(i+3)%4]])
  }))

  const indices:number[]=[],weights:number[]=[],offsets=[0]
  const add=(src:number,weight:number)=>{
    indices.push(src)
    weights.push(weight)
  }
  const end=()=>offsets.push(indices.length)
  const averageFace=(i:number,w:number)=>faces[i].forEach(a=>add(a,w/4))
  incident.forEach((fan,i)=>{
    const rim=fan.edges.filter(e=>e.faces.length===1)
    if(rim.length){
      add(i,.75)
      for(const e of rim)add(e.a===i?e.b:e.a,.125)
    }else{
      const n=fan.edges.length
      add(i,(n-2)/n)
      for(const e of fan.edges)add(e.a===i?e.b:e.a,1/(n*n))
      for(const f of fan.faces)averageFace(f,1/(n*n))
    }
    end()
  })
  faces.forEach((_,f)=>{averageFace(f,1);end()})
  for(const edge of edges.values()){
    const w=edge.faces.length===1?.5:.25
    add(edge.a,w)
    add(edge.b,w)
    if(edge.faces.length===2)for(const f of edge.faces)averageFace(f,w)
    end()
  }
  const source=Uint32Array.from(indices),weight=Float32Array.from(weights)
  const size=offsets.length-1
  function apply(input:Float32Array,out:Float32Array,stride:number){
    for(let i=0;i<size;i++){
      for(let c=0;c<stride;c++){
        let value=0
        for(let j=offsets[i];j<offsets[i+1];j++)value+=input[source[j]*stride+c]*weight[j]
        out[i*stride+c]=value
      }
    }
  }
  return {size,faces:next,apply}
}
