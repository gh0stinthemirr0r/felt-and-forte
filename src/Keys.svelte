<script lang="ts">
  import { pitch } from './model.ts'
  import {letters, naturals, sharps, shortcuts} from './keys.ts'
  let {down,up,held,target=0,finger,showKeys=true,compact=false}:{
    down:(n:number,k:string)=>void,up:(k:string)=>void,held:number[],target?:number,finger?:number,showKeys?:boolean,compact?:boolean
  }=$props()
  let touches=new Map<number,number>()
  function touch(e: PointerEvent,n:number){
    e.preventDefault()
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    touches.set(e.pointerId,n)
    down(n,'pointer'+e.pointerId)
  }
  function lift(e: PointerEvent){
    if(touches.delete(e.pointerId))up('pointer'+e.pointerId)
  }
  function slide(e: PointerEvent) {
    if(!touches.has(e.pointerId))return
    const next=Number(document.elementFromPoint(e.clientX,e.clientY)?.closest('button')?.dataset.midi)
    if(!next || touches.get(e.pointerId)===next)return
    lift(e);touches.set(e.pointerId,next);down(next,'pointer'+e.pointerId)
  }
  function tap(e:MouseEvent,n:number) {
    if(e.detail!==0)return
    down(n,'keyboard-button'+n)
    setTimeout(()=>up('keyboard-button'+n),360)
  }
</script>
<div class="keyframe" class:compact>
  <div class="keybed">
  {#each (compact?naturals.slice(7,15):naturals) as n,i}
    <button class="ivory" class:next={target===n} class:pressed={held.includes(n)} data-midi={n}
     aria-label={'Play '+pitch(n)} aria-pressed={held.includes(n)} onpointerdown={e=>touch(e,n)} onpointermove={slide}
     onpointerup={lift} onlostpointercapture={lift} onpointercancel={lift} onclick={e=>tap(e,n)}>
      {#if target===n && finger}<b>{finger}</b>{/if}
      {#if showKeys}<span>{letters[i+(compact?7:0)]}</span>{/if}
      {#if n===60}<small>C4</small>{/if}
    </button>
  {/each}
  {#each sharps.filter(k=>!compact||k.n>60&&k.n<72) as key}
    <button class="ebony" data-midi={key.n} aria-label={'Play '+pitch(key.n)} aria-pressed={held.includes(key.n)} class:pressed={held.includes(key.n)}
      style:left={(key.i-(compact?7:0))*100/(compact?8:17)+'%'} onpointerdown={e=>touch(e,key.n)} onpointermove={slide} onpointerup={lift} onlostpointercapture={lift} onpointercancel={lift} onclick={e=>tap(e,key.n)}>
      {#if showKeys}<span>{Object.keys(shortcuts).find(k=>shortcuts[k]===key.n)?.toUpperCase()??''}</span>{/if}
    </button>
  {/each}
  </div>
</div>
<style>
.keyframe{padding:17px clamp(9px,1.1vw,19px) 12px;position:relative;background:linear-gradient(#181517,#383035 6%,#141113 10%,#070507 67%,#211c1f);border:1px solid #0e0b0b;border-radius:6px;box-shadow:0 7px 15px #0f020626,inset 0 2px 0 #676363;touch-action:none;user-select:none}
.keyframe:before,.keyframe:after{content:"";height:3px;background:var(--metal);position:absolute;left:3px;right:3px;top:4px}
.keyframe:after{top:auto;bottom:3px;height:2px}
.keybed{display:flex;position:relative;border-top:5px solid #872136;box-shadow:0 -1px 1px #e66470;height:var(--height,clamp(145px,23vh,248px))}
button{display:flex;align-items:center;justify-content:flex-end;flex-direction:column;cursor:pointer;touch-action:none;position:relative;padding:0 0 15px;transition:transform .05s;border-radius:0 0 4px 4px;min-width:0}
button>*{pointer-events:none}
.ivory{flex:1;border:1px solid #756d68;background:linear-gradient(#aca29a,#dfd8d0 5%,#f9f7f4 23%,#fffefb 86%,#fbf7f2);color:#5c5451;box-shadow:inset 2px 0 #ffffff88,inset -2px 0 1px #51494326,inset 0 -7px #cfc8bc,inset 0 -8px 1px white}
.ivory:hover{background:#fff5eb}
.ivory.next{background:linear-gradient(#a45a54,#f4b497 20%,#ffd8c0)}
.ivory.pressed,.ivory:active{background:linear-gradient(#853535,#cb796f 20%,#e39482);color:#391527;transform:translateY(3px);box-shadow:inset 0 -4px #be7161}
.ivory small{position:absolute;bottom:calc(100% + 24px);font-size:11px;letter-spacing:.07em;color:var(--muted)}
.ivory b{display:grid;place-items:center;background:#77233e;color:#fff;width:clamp(17px,2.2vw,30px);aspect-ratio:1;border-radius:50%;font-size:clamp(12px,1.25vw,17px)}
.ebony{position:absolute;height:61%;width:3.25%;transform:translateX(-50%);background:linear-gradient(90deg,#151116 0%,#625c60 9%,#262326 15%,#121013 83%,#484248 92%,#0c0b0c);color:#e3dadd;border:1px solid #080709;box-shadow:inset 0 -6px #0a0809,inset 0 -7px #857f80,2px 4px 4px #0805067a}
.ebony:before{position:absolute;inset:0 10% 10%;background:linear-gradient(#141111,#282629 30%,#100e10 93%,#353033);content:"";border-radius:0 0 3px 3px}
.ebony.pressed,.ebony:active{transform:translate(-50%,4px);box-shadow:0 1px 1px black;color:white}
.ebony.pressed:before{background:linear-gradient(#171216,#8d4657)}
button span{position:relative;font-size:12px;line-height:1.2;font-weight:700}
button:focus-visible{z-index:2}
.compact .ebony{width:6.7%}
.compact .keybed{height:clamp(88px,13vh,138px)}
.compact .ivory small{display:none}
@media(max-width:650px){.ivory b{width:16px}.ebony span{font-size:9px}.ivory{padding-bottom:10px}.ivory span{font-size:10px}}
</style>
