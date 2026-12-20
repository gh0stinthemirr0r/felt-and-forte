<script lang="ts">
  import {untrack} from 'svelte'
  import Hammers from './Hammers.svelte'
  import {pitch,type Guide} from './model.ts'
  import {keys,windows,WHITE_LENGTH,BLACK_LENGTH,BLACK_WIDTH} from './hands/keyboard.ts'
  import {assign,type Contact} from './hands/assignment.ts'
  import {plan,type Pair} from './hands/pose.ts'
  import type {createView} from './hands/render.ts'

  let {down,up,played,attacks,velocities,hammers,preview=0,ringing=[],skin,cue,showKeys=true,full=$bindable(false),
    still=false,velocity=85,context='practice'}:{
    down:(n:number,k:string)=>void,up:(k:string)=>void,played:number[],preview?:number,ringing?:number[],
    attacks:ReadonlyMap<number,number>,velocities:ReadonlyMap<number,number>,hammers:boolean,
    skin:Guide,cue?:Contact,showKeys?:boolean,full?:boolean,still?:boolean,velocity?:number,
    context?:'practice'|'free'|'concert'|'preview'
  }=$props()

  let canvas=$state<HTMLCanvasElement>()
  let viewer=$state.raw<ReturnType<typeof createView>>()
  let fallback=$state(false)
  let contacts=$state.raw<Contact[]>([])
  let frame=$state.raw<{pose:Pair,attacks:ReadonlyMap<number,number>}>()
  let remembered:Contact[]=[]
  let previousAttacks:ReadonlyMap<number,number>|undefined
  let last:Pair|undefined
  let pressed=$derived(preview?[...new Set([...played,preview])]:played)
  let hands=$derived(skin!=='none'&&!fallback)
  const lessonWindow={start:6,width:36} // G1 to G6
  const previewWindow={start:13,width:19}
  let view=$derived(full?windows.full:context==='preview'?previewWindow:context==='free'?windows.studio:lessonWindow)
  let depth=$derived(!hands?6.25:full?10.75:context==='preview'?10.45:context==='free'?(hammers?9.04:10.35)
    :context==='concert'?8.33:hammers?8.28:8.72)
  let visible=$derived(keys.filter(k=>k.x-(k.black?BLACK_WIDTH:1)/2>=view.start&&k.x+(k.black?BLACK_WIDTH:1)/2<=view.start+view.width))
  let needsFull=$derived(pressed.some(n=>context==='preview'?n<43||n>74:context==='free'?n<36||n>84:n<31||n>91))
  $effect(()=>{if(needsFull&&!full)full=true})
  $effect(()=>{
    const notes=pressed, hint=cue, ids=attacks
    const continuing=new Set(notes.filter(n=>ids.has(n)&&ids.get(n)===previousAttacks?.get(n)))
    const active=hands?assign(notes,remembered,hint?[hint]:[],continuing):[]
    previousAttacks=hands?ids:undefined
    if(active.length)remembered=active
    contacts=active
    if(hands){
      last=plan(active,last,hint?.finger?hint:undefined)
      frame={pose:last,attacks:ids}
    }
  })
  $effect(()=>{
    const node=canvas,choice=skin
    if(!node||choice==='none')return
    let closed=false,live:ReturnType<typeof createView>|undefined
    fallback=false
    const fail=()=>{if(!closed)fallback=true}
    import('./hands/render.ts').then(({createView})=>{
      if(closed)return
      live=createView(node,choice,fail)
      viewer=live
    }).catch(fail)
    return ()=>{closed=true;live?.dispose();viewer=undefined}
  })
  $effect(()=>{
    const v=viewer,rect=view,extent=depth,c=canvas
    if(!v||!c)return
    const resize=()=>v.resize(rect.start,rect.width,extent)
    const observer=new ResizeObserver(resize)
    observer.observe(c)
    resize()
    return ()=>observer.disconnect()
  })
  $effect(()=>{
    const v=viewer,p=frame,reduced=still
    if(v&&p)v.target(p.pose,reduced,untrack(()=>velocity),p.attacks)
  })

  function offsetText(n:number){
    return ({0:'-9%',4:'9%',5:'-10%',7:'-5%',9:'5%',11:'10%'} as Record<number,string>)[n%12]??'0%'
  }
  const touches=new Map<number,number>()
  function touch(e:PointerEvent,n:number){
    if(e.button!==0)return
    e.preventDefault()
    const el=e.currentTarget as HTMLElement
    el.setPointerCapture(e.pointerId)
    touches.set(e.pointerId,n)
    down(n,'pointer'+e.pointerId)
  }
  function lift(e:PointerEvent){
    if(touches.delete(e.pointerId))up('pointer'+e.pointerId)
  }
  function slide(e:PointerEvent){
    if(!touches.has(e.pointerId))return
    const next=Number(document.elementFromPoint(e.clientX,e.clientY)?.closest('.overhead button')?.getAttribute('data-midi'))
    if(!next||touches.get(e.pointerId)===next)return
    lift(e)
    touches.set(e.pointerId,next)
    down(next,'pointer'+e.pointerId)
  }
  function tap(e:MouseEvent,n:number){
    if(e.detail)return
    const id='tap'+n+'-'+performance.now()
    down(n,id)
    setTimeout(()=>up(id),350)
  }
</script>

<div class="overhead" class:full class:exposed={hammers} class:reduced={still} class:recital={context==='concert'} class:small={context==='preview'}
 data-contacts={contacts.map(c=>c.note).join(',')} data-pressed={pressed.join(',')} data-skin={skin}
 data-fingering={contacts.map(c=>(c.left?'L':'R')+c.finger+'='+c.note).join(' ')}
 style:--unit={100/view.width+'%'} style:--metre={100/view.width+'cqw'} style:--depth={depth}>
 {#if hammers}
  <Hammers {visible} start={view.start} span={view.width} {attacks} {velocities} {still}/>
 {/if}
 <div class="stage">
  <div class="front" style:top={100*WHITE_LENGTH/depth+'%'}></div>
  {#each visible as key (key.note)}
   {@const n=key.note}
   {@const on=pressed.includes(n)}
   {@const width=key.black?BLACK_WIDTH:1}
   <button class:black={key.black} class:ivory={!key.black} class:on class:cuekey={cue?.note===n}
    class:ring={ringing.includes(n)&&!on} class:demo={preview===n&&!played.includes(n)}
    data-midi={n} aria-pressed={on} aria-label={'Play '+pitch(n)}
    style:left={(key.x-view.start-width/2)/view.width*100+'%'}
    style:width={width/view.width*100+'%'}
    style:--shift={offsetText(n)}
    style:height={(key.black?BLACK_LENGTH:WHITE_LENGTH)/depth*100+'%'}
    onpointerdown={e=>touch(e,n)} onpointermove={slide} onpointerup={lift} onlostpointercapture={lift}
    onpointercancel={lift} onclick={e=>tap(e,n)}>
     {#if cue?.note===n&&cue.finger}<b>{cue.finger}</b>{/if}
     {#if showKeys&&key.label}<span>{key.label}</span>{/if}
     {#if n%12===0&&n!==60&&n!==48}<small>{pitch(n)}</small>{/if}
   </button>
  {/each}
  {#if skin!=='none'}
   {#key skin}
    <canvas bind:this={canvas} aria-hidden="true"></canvas>
   {/key}
  {/if}
  {#if fallback}<aside>3D unavailable · Keys only</aside>
  {:else if hands&&contacts.length<pressed.length}<aside>All keys shown · Partial fingering</aside>{/if}
 </div>
</div>

<style>
 .overhead{position:relative;isolation:isolate;background:linear-gradient(#131014,#453b3a 1%,#0d0c0d 8%,#070609 80%,#19151a);border-radius:6px;box-shadow:0 6px 16px #1a0b1224,inset 0 0 0 1px #120c0d,inset 0 2px #625650;padding:16px 1.1% 8px;touch-action:none;user-select:none;container-type:inline-size}
 .overhead:before,.overhead:after{content:"";position:absolute;left:3px;right:3px;top:5px;height:3px;background:var(--metal)}
 .overhead:after{top:auto;bottom:3px;height:2px}
 .stage{position:relative;height:calc(var(--metre) * var(--depth));min-height:126px;border-top:4px solid #8e2335;box-shadow:0 -1px 1px #e87379;background:radial-gradient(ellipse at center top,#4a3438,#23181d 62%,#0d090d);overflow:hidden}
 .front{position:absolute;height:calc(.59 * var(--metre));z-index:0;left:0;right:0;background:linear-gradient(#070709,#44383a 26%,#151116 32%,#0b090d 86%,#695559);box-shadow:0 .45em .9em #0806089e}
 .stage button{position:absolute;display:block;top:0;padding:0;min-height:0;border-radius:0 0 3px 3px;touch-action:none;color:#4c4140;transition:transform 82ms ease-out;transform-origin:top;outline-offset:-2px}
 button>*{position:absolute;pointer-events:none;left:calc(50% + var(--shift));transform:translate(-50%,-50%);line-height:1}
 .ivory{background:linear-gradient(90deg,#72665838,transparent 10%,#ffffff16 60%,#b2a18a20),linear-gradient(#95877a,#ded5cc 6%,#f9f6f1 27%,#fffefa 86%,#faf6ed 100%);border:1px solid #786e68;box-shadow:inset 1px 1px 1px #fff9,inset -1px 0 1px #10080829,inset 0 -4px #cfc6bd,inset 0 -6px #fff}
 .black{z-index:2;background:linear-gradient(90deg,#120f11,#645d5f 10%,#221e1f 25%,#0f0d0e 85%,#4d4446 97%,#111);color:white!important;border:1px solid #100d0f;box-shadow:inset 0 -.19em #0a0809,1px 3px 4px #13060987}
 .black:before{content:"";position:absolute;inset:0 9% 9%;border-radius:0 0 3px 3px;background:linear-gradient(#0d0c0e,#242326 34%,#100f12 93%,#433f43);box-shadow:0 1px 0 #847d82}
 .stage button:after{content:"";position:absolute;left:10%;right:10%;height:3%;top:1%;border-radius:1px}
 .stage button.cuekey{background:linear-gradient(#ba745f,#ffdfc3 25%,#ffcdb3)}
 button.on{transform:scaleY(1.023);transition-duration:20ms}
 button.ivory.on{background:linear-gradient(#914039,#cf705c 28%,#f3afa0);color:#260c14;box-shadow:inset 0 4px 6px #3f0b18a0,inset 0 -3px #93383e}
 .black.on{transform:scaleY(1.034);box-shadow:1px 1px 2px #1118}
 .stage button:global([data-dip]){transition:none;transform:scaleY(var(--key-scale))}
 .black.on:before{background:linear-gradient(#461629,#c96255)}
 .stage button.on:after{background:#ffdfc8;box-shadow:0 1px 4px #ff9a64}
 .stage button.demo:after{background:#d6ffef}
 .stage button.ring:after{background:#35977d}
 button span{font-size:clamp(9px,calc(var(--metre) * .29),12px);top:40%;font-weight:600}
 .black span{top:53%;color:#eee4df}
 button small{color:#554440;font-size:clamp(9px,calc(var(--metre) * .25),13px);top:88%;font-weight:600}
 button b{top:18%;background:#782039;border-radius:50%;color:white;font-size:clamp(10px,calc(var(--metre)*.30),14px);width:clamp(14px,calc(var(--metre)*.52),22px);aspect-ratio:1;display:grid;place-items:center}
 .ivory:hover:not(.on):not(.cuekey){background:#f9ede5}
 canvas{display:block;position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:4;filter:drop-shadow(.06em .12em .16em #08020355) drop-shadow(.2em .43em .43em #16070955)}
 aside{position:absolute;background:#120b0be8;left:10px;bottom:6px;padding:5px 9px;font-size:13px;color:#fff7ee;z-index:6;border-radius:4px}
 .small{margin-block:12px 18px}
 .exposed{--rail-height:clamp(72px,calc(2.78 * var(--metre)),148px)}
 .exposed.small{--rail-height:clamp(54px,8vh,75px)}
 .exposed.recital{--rail-height:clamp(62px,9vh,104px)}
 .exposed.full{--rail-height:clamp(70px,calc(4 * var(--metre)),140px)}
 .small .stage{height:clamp(172px,29vh,270px)}
 .reduced button{transition:none}
 .full button span,.full button small{font-size:10px}
 @media(max-width:799px){button span,button small{font-size:9px}.full button span{display:none}.stage{min-height:120px}}
</style>
