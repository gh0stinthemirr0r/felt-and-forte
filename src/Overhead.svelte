<script lang="ts">
  import {onDestroy,untrack} from 'svelte'
  import Hammers from './Hammers.svelte'
  import type {Guide} from './model.ts'
  import {noteName,type Range} from './instruments.ts'
  import {contains,fullGrand,homeKeys} from './keyboardView.ts'
  import {keyboardView,keyWidth,minimumDepth,stageProjection,WHITE_LENGTH,BLACK_LENGTH} from './hands/keyboard.ts'
  import {LiveFingering,type Contact} from './hands/assignment.ts'
  import type {HandFrame} from './hands/motion.ts'
  import type {createView} from './hands/render.ts'

  let {down,up,played,attacks,velocities,hammers,preview,ringing=[],skin,cue,showKeys=true,full=$bindable(false),
    range,instrumentRange,feedback,targetNote,handFrame=$bindable(),
    still=false,context='practice'}:{
    down:(n:number,k:string)=>void,up:(k:string)=>void,played:number[],preview?:number,ringing?:number[],
    attacks:ReadonlyMap<number,number>,velocities:ReadonlyMap<number,number>,hammers:boolean,
    skin:Guide,cue?:Contact,showKeys?:boolean,full?:boolean,still?:boolean,
    range?:Range,instrumentRange?:Range,handFrame?:HandFrame,
    feedback?:ReadonlyMap<number,'right'|'wrong'>,targetNote?:number,
    context?:'practice'|'free'|'concert'|'preview'|'detail'
  }=$props()

  let canvas=$state<HTMLCanvasElement>()
  let viewer=$state.raw<ReturnType<typeof createView>>()
  let fallback=$state(false)
  let attempt=$state(0)
  const fingering=new LiveFingering()
  const session:HandFrame['session']={}
  let detail=$derived(context==='detail')
  let sounding=$derived(preview!==undefined?[...new Set([...played,preview])]:played)
  let normal=$derived(context==='preview'?{low:43,high:74}:homeKeys)
  let display=$derived(range??(full?fullGrand:normal))
  let low=$derived(display.low),high=$derived(display.high)
  let view=$derived(keyboardView({low,high}))
  let visible=$derived(view.visible)
  let pressed=$derived(sounding.filter(note=>contains(display,note)))
  let contacts=$derived(handFrame?.contacts.filter(c=>contains(display,c.note))??[])
  let target=$derived(targetNote??cue?.note)
  let hands=$derived(skin!=='none'&&!fallback)
  let natural=$derived(!hands?6.25:view.width>=50?10.75:detail?6.4:context==='preview'?10.45:context==='free'?(hammers?9.04:10.35)
    :context==='concert'?8.33:hammers?8.28:8.72)
  let stageWidth=$state(0),stageHeight=$state(0)
  let unit=$derived(stageWidth/view.width)
  let camera=$derived(hands&&unit>0?stageProjection(unit,stageHeight,detail):{depth:natural,back:0})
  $effect(()=>{if(!range&&!full&&sounding.some(n=>!contains(normal,n)))full=true})
  $effect(()=>{
    // Both canvases use a single solution. Holding a chord while opening
    // the magnifier must never move a finger to another key or hand.
    if(detail)return
    const bounds=instrumentRange?keyboardView(instrumentRange):view
    const notes=pressed, hint=cue&&contains(display,cue.note)?cue:undefined, ids=attacks
    const at=performance.now()
    if(hands){
      const active=fingering.update(notes,ids,hint?[hint]:[],bounds,at)
      handFrame={contacts:active,attacks:ids,velocities,bounds,cue:hint?.finger?hint:undefined,
        still,at,session}
    }else {
      fingering.reset()
      handFrame=undefined
    }
  })
  $effect(()=>{
    // The keyed canvas owns a WebGL context for the lifetime of the
    // selected skin. Other props changing must not dispose that context.
    const node=canvas,choice=untrack(()=>skin)
    if(!node||choice==='none')return
    let closed=false,live:ReturnType<typeof createView>|undefined
    fallback=false
    const fail=()=>{
      if(closed)return
      // A hidden canvas still owns the key transforms and its render loop.
      live?.dispose()
      live=viewer=undefined
      fallback=true
    }
    import('./hands/render.ts').then(({createView})=>{
      if(closed)return
      live=createView(node,choice,fail)
      viewer=live
    }).catch(fail)
    return ()=>{closed=true;live?.dispose();viewer=undefined}
  })
  $effect(()=>{
    const v=viewer,rect=view,extent=camera
    if(v&&stageWidth&&stageHeight)v.resize(rect.start,rect.width,extent.depth,extent.back)
  })
  $effect(()=>{
    const v=viewer,p=handFrame
    if(v&&p)v.target(p)
  })

  function offsetText(n:number){
    return ({0:'-9%',4:'9%',5:'-10%',7:'-5%',9:'5%',11:'10%'} as Record<number,string>)[n%12]??'0%'
  }
  const touches=new Map<number,number>()
  onDestroy(()=>{for(const id of touches.keys())up('pointer'+id)})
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
    const midi=document.elementFromPoint(e.clientX,e.clientY)?.closest('.overhead button')?.getAttribute('data-midi')
    if(midi==null)return
    const next=Number(midi)
    if(touches.get(e.pointerId)===next)return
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

<div class="overhead" class:full={view.width>=50} class:exposed={hammers} class:reduced={still} class:recital={context==='concert'} class:small={context==='preview'}
 class:detail class:hands data-range-low={low} data-range-high={high}
 data-contacts={contacts.map(c=>c.note).join(',')} data-pressed={pressed.join(',')} data-skin={skin}
 data-fingering={contacts.map(c=>(c.left?'L':'R')+c.finger+'='+c.note).join(' ')}
 style:--span={view.width} style:--metre={100/view.width+'cqw'} style:--depth={natural} style:--min-depth={minimumDepth(detail)}>
 <div class="deck">
 {#if !detail&&context!=='preview'&&context!=='concert'}
  <div class="fallboard" aria-hidden="true">
   <span>Felt <em>&amp;</em> Forte</span>
  </div>
 {/if}
 {#if hammers}
  <Hammers {visible} start={view.start} span={view.width} {attacks} {velocities} {still}/>
 {/if}
 <div class="stage" bind:clientWidth={stageWidth} bind:clientHeight={stageHeight} style:--face={unit+'px'} style:--pivot={camera.back*unit+'px'}>
  <div class="front" style:top={100*(WHITE_LENGTH+camera.back)/camera.depth+'%'}></div>
  {#each visible as key (key.note)}
   {@const n=key.note}
   {@const on=pressed.includes(n)}
   {@const width=keyWidth(key)}
   {@const result=feedback?.get(n)}
   {@const expected=target===n}
   {@const state=result==='right'?'Correct':result==='wrong'?'Try again':expected?'Target':ringing.includes(n)?'Sustained':''}
   <button class:black={key.black} class:ivory={!key.black} class:on class:cuekey={expected}
    class:ring={ringing.includes(n)&&!on} class:demo={preview===n&&!played.includes(n)}
    data-midi={n} data-feedback={result} data-target={expected?'true':undefined}
    aria-pressed={on} aria-label={'Play '+noteName(n)+(state?', '+state:'')}
    style:left={(key.x-view.start-width/2)/view.width*100+'%'}
    style:width={width/view.width*100+'%'}
    style:--shift={offsetText(n)}
    style:height={((key.black?BLACK_LENGTH:WHITE_LENGTH)+camera.back)/camera.depth*100+'%'}
    onpointerdown={e=>touch(e,n)} onpointermove={slide} onpointerup={lift} onlostpointercapture={lift}
    onpointercancel={lift} onclick={e=>tap(e,n)}>
     {#if showKeys&&key.label&&unit>=16&&!(key.black&&(expected||result)&&camera.depth<5)}<span>{key.label}</span>{/if}
     {#if n%12===0&&unit>=15}<small>{noteName(n)}</small>{/if}
   </button>
   {#if result||expected}
    <b aria-hidden="true" data-verdict={result} style:left={(key.x-view.start)/view.width*100+'%'} style:--shift={offsetText(n)}>
      {result==='right'?'✓':result==='wrong'?'×':cue?.note===n&&cue.finger?cue.finger:'◇'}
    </b>
   {/if}
  {/each}
  {#if skin!=='none'}
   {#key skin+attempt}
    <canvas bind:this={canvas} aria-hidden="true" hidden={fallback}></canvas>
   {/key}
  {/if}
  {#if fallback&&skin!=='none'}
   <aside role="status"><span>3D unavailable · Keys only</span> <button class="retry" onclick={()=>attempt++}>Retry hands</button></aside>
  {:else if hands&&handFrame&&contacts.length<pressed.length}<aside>All keys shown · Partial fingering</aside>{/if}
 </div>
 </div>
</div>

<style>
 .overhead{position:relative;isolation:isolate;container-type:inline-size}
 .deck{--height:var(--stage-height,clamp(128px,calc(var(--metre) * var(--depth)),46vh));margin-inline:auto;position:relative;background:linear-gradient(#131014,#453b3a 1%,#0d0c0d 8%,#070609 80%,#19151a);border-radius:6px;box-shadow:0 6px 16px #1a0b1224,inset 0 0 0 1px #120c0d,inset 0 2px #625650;padding:16px 1.1% 8px;touch-action:none;user-select:none}
 .deck:before,.deck:after{content:"";position:absolute;left:3px;right:3px;top:5px;height:3px;background:var(--metal)}
 .deck:after{top:auto;bottom:3px;height:2px}
 .hands .deck{max-width:calc((var(--height) - 4px) * var(--span) / var(--min-depth) + 2.2cqw)}
 .fallboard{height:var(--case-height,0);container-type:size;overflow:hidden;display:grid;place-items:center;background:linear-gradient(104deg,#09070977,transparent 21%,#fbdbcb0d 41%,transparent 65%,#09070977),linear-gradient(#161214,#292326 4%,#181618 7%,#0a090b 65%,#1e171b 94%,#090708);box-shadow:inset 0 1px 3px #000,inset 0 -2px #634740}
 .fallboard span{display:none;gap:.25em;align-items:center;color:#efbea2;font:500 clamp(15px,16cqh,28px)/1 var(--serif);letter-spacing:.11em;font-variant:small-caps;text-shadow:0 1px 0 #704126,0 -1px #fbecdc61,0 3px 6px #000}
 .fallboard em{font-weight:400;font-size:.93em}
 .fallboard span:before,.fallboard span:after{content:"";width:2.8em;height:1px;margin-inline:.7em;background:linear-gradient(90deg,transparent,#d49570)}
 .fallboard span:after{transform:scaleX(-1)}
 @container (min-height:42px) and (min-width:430px){.fallboard span{display:flex}}
 .stage{position:relative;height:var(--height);border-top:4px solid #8e2335;box-shadow:0 -1px 1px #e87379;background:radial-gradient(ellipse at center top,#4a3438,#23181d 62%,#0d090d);overflow:hidden}
 .front{position:absolute;height:calc(.59 * var(--face));z-index:0;left:0;right:0;background:linear-gradient(#070709,#44383a 26%,#151116 32%,#0b090d 86%,#695559);box-shadow:0 .45em .9em #0806089e}
 .stage>button{position:absolute;display:block;top:0;padding:0;min-height:0;border-radius:0 0 3px 3px;touch-action:none;color:#4c4140;transition:transform 82ms ease-out;transform-origin:top;outline-offset:-2px}
 button>*{position:absolute;pointer-events:none;left:calc(50% + var(--shift));transform:translate(-50%,-50%);line-height:1}
 .ivory{background:linear-gradient(90deg,#72665838,transparent 10%,#ffffff16 60%,#b2a18a20),linear-gradient(#95877a,#ded5cc 6%,#f9f6f1 27%,#fffefa 86%,#faf6ed 100%);border:1px solid #786e68;box-shadow:inset 1px 1px 1px #fff9,inset -1px 0 1px #10080829,inset 0 -4px #cfc6bd,inset 0 -6px #fff}
 .black{z-index:2;background:linear-gradient(90deg,#120f11,#645d5f 10%,#221e1f 25%,#0f0d0e 85%,#4d4446 97%,#111);color:white!important;border:1px solid #100d0f;box-shadow:inset 0 -.19em #0a0809,1px 3px 4px #13060987}
 .black:before{content:"";position:absolute;inset:0 9% 9%;border-radius:0 0 3px 3px;background:linear-gradient(#0d0c0e,#242326 34%,#100f12 93%,#433f43);box-shadow:0 1px 0 #847d82}
 .stage>button:after{content:"";position:absolute;left:10%;right:10%;height:3%;top:1%;border-radius:1px}
 .stage button.cuekey{background:linear-gradient(#ba745f,#ffdfc3 25%,#ffcdb3)}
 button.on{transform:scaleY(1.023);transition-duration:20ms}
 button.ivory.on{background:linear-gradient(#914039,#cf705c 28%,#f3afa0);color:#260c14;box-shadow:inset 0 4px 6px #3f0b18a0,inset 0 -3px #93383e}
 .black.on{transform:scaleY(1.034);box-shadow:1px 1px 2px #1118}
 /* Cropping the key backs must leave each lever's true pivot intact. */
 .stage button:global([data-dip]){transition:none;transform-origin:center var(--pivot);transform:scaleY(var(--key-scale))}
 .black.on:before{background:linear-gradient(#461629,#c96255)}
 .stage button.on:after{background:#ffdfc8;box-shadow:0 1px 4px #ff9a64}
 .stage button.demo:after{background:#d6ffef}
 .stage .black.cuekey:before{background:linear-gradient(#814135,#e6a780);box-shadow:inset 0 0 0 1px #ffc19c}
 .stage button.ivory[data-feedback="right"]{background:linear-gradient(#106055,#5dc7a7 35%,#a1e7cb);box-shadow:inset 0 4px 6px #0d453a80,inset 0 -3px #136351}
 .stage button.black[data-feedback="right"]:before{background:linear-gradient(#153d38,#238369)}
 .stage button[data-feedback="right"]:after{background:#defff3;box-shadow:0 1px 4px #55d4bc}
 .stage button.ivory[data-feedback="wrong"]{background:linear-gradient(#b54041,#f88370 35%,#ffc3ad);box-shadow:inset 0 4px 6px #7a1f2480,inset 0 -3px #a34235}
 .stage button.black[data-feedback="wrong"]:before{background:linear-gradient(#79202d,#cc5647)}
 .stage button.ring:after{height:5%;background:#328cd9;box-shadow:0 1px 4px #4897e4}
 button span{font-size:clamp(9px,calc(var(--face) * .32),12px);top:40%;font-weight:600}
 .black span{top:53%;color:#eee4df}
 button small{color:#554440;font-size:clamp(9px,calc(var(--face) * .25),13px);top:88%;font-weight:600}
 b{position:absolute;pointer-events:none;transform:translateX(calc(-50% + 1.7 * var(--shift)));z-index:5;top:5%;background:#782039;border-radius:50%;color:white;font-size:clamp(9px,calc(var(--face)*.35),15px);width:clamp(11px,calc(var(--face)*.56),22px);aspect-ratio:1;display:grid;place-items:center;line-height:1;box-shadow:0 0 0 1px #fff7dbcf}
 b[data-verdict="right"]{background:#095346}
 b[data-verdict="wrong"]{background:#942937}
 .ivory:hover:not(.on):not(.cuekey){background:#f9ede5}
 canvas{display:block;position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:4}
 canvas[hidden]{display:none}
 aside{position:absolute;background:#120b0be8;left:10px;bottom:6px;padding:5px 9px;font-size:13px;color:#fff7ee;z-index:6;border-radius:4px}
 .retry{min-height:32px;color:#ffc6ae;background:transparent;text-decoration:underline;text-underline-offset:3px;padding:0 6px}
 .small{margin-block:12px 18px}
 .exposed{--rail-height:clamp(72px,calc(2.78 * var(--metre)),148px)}
 .exposed.small{--rail-height:clamp(54px,8vh,75px)}
 .exposed.recital{--rail-height:clamp(62px,9vh,104px)}
 .exposed.full{--rail-height:clamp(70px,calc(4 * var(--metre)),140px)}
 .small .deck{--height:clamp(172px,29vh,270px)}
 .reduced button{transition:none}
 .full button span,.full button small{font-size:10px}
 @media(max-width:799px){button span,button small{font-size:9px}.full button span{display:none}}
</style>
