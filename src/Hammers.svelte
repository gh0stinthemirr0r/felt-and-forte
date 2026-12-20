<script lang="ts">
  import type {Key} from './hands/keyboard.ts'
  import {createRail} from './hammers/render.ts'
  import {HammerBank} from './hammers/strike.ts'

  let {visible,start,span,attacks,velocities,still}:{
    visible:Key[],start:number,span:number,attacks:ReadonlyMap<number,number>,
    velocities:ReadonlyMap<number,number>,still:boolean
  }=$props()

  let canvas:HTMLCanvasElement
  const bank=new HammerBank()
  let rail:ReturnType<typeof createRail>
  let frame=0
  let reduced=false
  function draw(){
    frame=0
    const {poses,moving}=bank.sample(performance.now(),reduced)
    rail.draw(poses)
    if(moving)frame=requestAnimationFrame(draw)
  }
  function schedule(){
    if(!frame)frame=requestAnimationFrame(draw)
  }
  $effect(()=>{
    const keys=visible,offset=start,width=span
    rail=createRail(canvas)
    function resize(){
      rail.resize(keys,offset,width)
      schedule()
    }
    const observer=new ResizeObserver(resize)
    observer.observe(canvas)
    resize()
    return ()=>{
      observer.disconnect()
      cancelAnimationFrame(frame)
      frame=0
    }
  })
  $effect(()=>{
    reduced=still
    bank.update(attacks,velocities,performance.now())
    schedule()
  })
</script>

<canvas class="hammers" bind:this={canvas} aria-hidden="true"
  data-lit={visible.filter(key=>attacks.has(key.note)).map(key=>key.note).join(',')}></canvas>

<style>
  .hammers{display:block;width:100%;height:var(--rail-height);background:#251512;pointer-events:none}
</style>
