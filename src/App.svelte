<script lang="ts">
import {onMount,tick} from 'svelte'
import {Piano,Music2,Music4,BookOpen,ChevronRight,ChevronLeft,ArrowRight,ArrowLeft,Play,Pause,Square,
  Settings2,SlidersHorizontal,Volume2,VolumeX,Headphones,RotateCcw,Check,Plus,X,Search,Star,History,
  Hand,Hammer,Sun,Moon,Repeat2,Eye,EyeOff,Metronome,Info,Library,Keyboard as KeyboardIcon,Drama,UsersRound,Minus} from '@lucide/svelte'
import Score from './Score.svelte'
import Keys from './Keys.svelte'
import Overhead from './Overhead.svelte'
import {catalog,lessons,stages,studios,type Lesson} from './course.ts'
import {pitch,player,initial,toneDefaults,makeAttempt,finish,bookmark,sorted,barOf,origin,stamp,describe,dayKey,events,type Player,type Attempt,type Guide,type Route} from './model.ts'
import {piano,applause} from './audio.ts'
import {shortcuts} from './keys.ts'
import {Transport,type Display} from './transport.ts'
import {loadStudio,save,ports,connect,desktop,watchStudio} from './bridge.ts'

type Page='entry'|'home'|'course'|'library'|'history'|'visit'|'practice'|'recap'|'program'|'lobby'|'concert'|'applause'|'free'
type Dialog='settings'|'sound'|'profile'|'guide'|'help'|'plan'|'task'|'quit'|'tips'|'comparison'|null
let studio=$state(initial())
let credits=$state('')
let ready=$state(false),failed=$state(false),saveState=$state(''),guest=$state(false)
let guestPrefs:Pick<typeof studio,'dark'|'volume'|'still'|'hammerNoise'|'sustainResonance'>|undefined
let profile=$state<Player>(player('Guest'))
let page=$state<Page>('entry'),modal=$state<Dialog>(null)
let today=$state(Date.now())
let name=$state(''),adding=$state(false)
let notice=$state(''),noticeTimer:number
let stage=$state(1),query=$state(''),category=$state('Play along'),selectedPlan=$state(catalog[0])
let task=$state(studios[0]),historyQuery=$state(''),filter=$state('All visits'),dateFilter=$state('')
let attempts=$derived(sorted(profile))
let cur=$derived(bookmark(profile))
let nextLesson=$derived(lessons.find(l=>l.id===profile.course)??lessons[1])
let theme=$derived(studio.dark?'noir':'white')
let isPlaying=$derived(page==='practice'||page==='concert')
let inHall=$derived(['program','lobby','concert','applause'].includes(page))
let visit=$state<Attempt>(makeAttempt(lessons[1],'studio',true))
let lesson=$derived(visit.lesson)
let notes=$derived(events(lesson))
let display=$state<Display>({mode:'waiting',index:0,count:0,beat:0,missed:false})
let now=$derived(notes[display.index]??notes[0])
let fingerCue=$derived(page==='practice'&&visit.hints&&!display.count&&now.midi?{note:now.midi,left:now.midi<60,finger:now.finger??0}:undefined)
let fullPiano=$state(false),recitalHands=$state(false),attack=$state(85)
let ringing=$state<number[]>([]),lastAttack=$state<number[]>([])
let fromBar=$state(1),toBar=$state(1),historyScroll=0
let played=$state<number[]>([]),recentKey=$state(0),pedal=$state(false),previewing=$state(0)
let attacks=$state.raw<ReadonlyMap<number,number>>(new Map())
let velocities=$state.raw<ReadonlyMap<number,number>>(new Map())
let nextAttack=0
let held=$derived(previewing?[...played,previewing]:played)
let mute=$state(false),metro=$state(false),keyLabels=$state(true),scoreOnly=$state(false),audience=$state(true)
let recital=$state<Lesson>(lessons[1]),performanceBpm=$state(68)
let portNames=$state<string[]>([]),midiName=$state(''),midiMessage=$state(''),status=$state('')
let transport:Transport|undefined,sceneTimer:number
let waitingForPedal=$state(false)
let sources=new Map<string,number>()
let releases=new Set<string>()
let guideChoices:{id:Guide,name:string}[]=[{id:'deep',name:'Amara'},{id:'guide',name:'Julian'},{id:'light',name:'Sofia'},{id:'none',name:'Keys only'}]
let selectedGuide=$derived(guideChoices.find(g=>g.id===profile.guide)!)
let hammers=$derived(profile.hammers===true)
let noise=$derived(studio.hammerNoise??toneDefaults.hammerNoise)
let resonance=$derived(studio.sustainResonance??toneDefaults.sustainResonance)
let testTimer:number|undefined
const categories=['Play along','Pinned pieces',...new Set(studios.map(s=>s.studio))]
const viewTitle:Partial<Record<Page,string>>={home:'Home',course:'My Course',library:'On Demand',history:'Recent Lessons'}
const match=(s:string,q:string)=>s.toLocaleLowerCase().includes(q.trim().toLocaleLowerCase())
const playable=(id:string)=>lessons.find(l=>l.id===id)
const fullDate=(ms:number)=>new Date(ms).toLocaleDateString(undefined,{weekday:'long',month:'long',day:'numeric'})
let progress=$derived(new Set(attempts.filter(v=>v.complete&&v.source!=='retry'&&!v.interrupted&&v.hits).map(v=>v.lesson.id)))
let practiceCount=$derived(attempts.filter(v=>v.complete&&v.hits&&dayKey(v.changed)===dayKey(today)).length)
let distinct=$derived(attempts.filter((v,i,list)=>list.findIndex(x=>x.lesson.id===v.lesson.id)===i).slice(0,3))
let filtered=$derived(attempts.filter(v=>match(v.lesson.title+' '+origin[v.source],historyQuery)&&(!dateFilter||dayKey(v.changed)===dateFilter)&&(filter==='All visits'||filter==='Finished'&&v.complete||filter==='In progress'&&!v.complete||filter==='Pinned'&&profile.pins.includes(v.lesson.id))))
let libraryList=$derived(lessons.filter(l=>(category!=='Pinned pieces'||profile.pins.includes(l.id))&&match(l.title+' '+l.goal+' '+stages[l.stage-1]+' '+l.kind,query)))
let showPieces=$derived(category==='Play along'||category==='Pinned pieces'||!!query)
let studioList=$derived(studios.filter(s=>(query||category===s.studio)&&match(s.title+' '+s.studio+' '+s.task,query)))
let stageLessons=$derived(catalog.filter(l=>l.stage===stage))
let dlg:HTMLDialogElement
let currentKeys=$derived(played.map(pitch).join(' · ')|| (recentKey?pitch(recentKey):''))
function notify(message:string){notice=message;clearTimeout(noticeTimer);noticeTimer=window.setTimeout(()=>notice='',4000)}
function persist(){
  if(failed||!ready||guest)return
  save(studio,s=>saveState=s)
}
function mark(){
  if(!profile.visits.some(a=>a.id===visit.id))return
  visit.changed=Date.now()
  today=Date.now()
  persist()
}
function adjustSound(){piano.volume(mute?0:studio.volume)}
function adjustTone(){piano.tone(noise,resonance)}
function setTone(key:keyof typeof toneDefaults,level:number){
  if(!Number.isFinite(level))return
  studio[key]=Math.max(0,Math.min(1,level))
  adjustTone()
  persist()
}
const toneLabel=(level:number)=>level===0?'Off':Math.round(level*100)+'%'
function unlock(){void piano.unlock().then(()=>{if(piano.status()==='Audio unavailable')notify('Sound is unavailable. Check the output device.')})}
function stopTest(){
  if(testTimer===undefined)return
  clearTimeout(testTimer)
  testTimer=undefined
  release('sound-test')
  status=piano.status()
}
function testC(){
  stopTest()
  unlock()
  press(60,'sound-test',85)
  status='Playing middle C'
  testTimer=window.setTimeout(stopTest,1500)
}
// A release and restrike may both arrive before the next animation frame.
// Keep a stable identifier for every sounding key until its final release.
function strike(n:number,v:number){
  attack=v
  attacks=new Map(attacks).set(n,++nextAttack)
  velocities=new Map(velocities).set(n,v)
  piano.on(n,v)
}
function liftPitch(n:number){
  const next=new Map(attacks)
  next.delete(n)
  attacks=next
  const remaining=new Map(velocities)
  remaining.delete(n)
  velocities=remaining
  piano.off(n)
}
function press(n:number,k:string,v=85){
  if(!Number.isInteger(n)||n<21||n>108)return
  if(sources.has(k))release(k)
  ringing=ringing.filter(p=>p!==n)
  sources.set(k,n)
  played=[...new Set(sources.values())]
  recentKey=n;lastAttack=played.slice()
  strike(n,v)
  if(isPlaying&&!modal)transport?.press(n)
}
function release(k:string){
  const n=sources.get(k)
  if(n===undefined)return
  sources.delete(k);played=[...new Set(sources.values())]
  if(!played.includes(n)){
    if(pedal&&!ringing.includes(n))ringing=[...ringing,n]
    if(previewing!==n)liftPitch(n)
    if(isPlaying&&!modal)transport?.release(n)
  }
}
function sustain(k:string,down:boolean){
  if(down)releases.add(k);else releases.delete(k)
  pedal=releases.size>0
  if(!pedal)ringing=[]
  piano.pedal(pedal)
  if(!pedal&&waitingForPedal)resolveEnding()
}
function silence(letRing=false){
  stopTest()
  if(letRing)for(const n of played)piano.off(n)
  sources.clear();releases.clear();pedal=false;piano.pedal(false)
  if(!letRing)piano.stop()
  played=[];recentKey=0;previewing=0;ringing=[];lastAttack=[]
  attacks=new Map();velocities=new Map()
}
function keyboard(e:KeyboardEvent){
  const audition=modal==='guide'||modal==='sound'
  if(e.altKey||e.metaKey||e.ctrlKey||(modal&&!audition)||e.repeat||!ready)return
  if(e.key==='Escape' && !modal && isPlaying){e.preventDefault();if(page==='concert')leaveStage();else go('home');return}
  if((!audition&&!['entry','practice','concert','free'].includes(page)) || (e.target as HTMLElement)?.matches('input:not([type=range]),select,textarea,[contenteditable]'))return
  const n=shortcuts[e.key.toLowerCase()]
  if(e.code==='Space'&&!(e.target as HTMLElement)?.matches('button:focus-visible')){e.preventDefault();sustain('space',true)}
  if(n){e.preventDefault();unlock();press(n,e.code)}
}
function keyup(e:KeyboardEvent){
  if(e.code==='Space')sustain('space',false)
  release(e.code)
}
function pauseOnLoss(){
  if(isPlaying&&transport&&display.mode!=='finished'){
    transport.pause()
    if(page==='practice'&&!modal)transport.resumeRest()
  }
  silence()
  if(waitingForPedal)resolveEnding()
}
function midi([s,n,v]:number[]){
  const channel='m'+(s&15),k=channel+':'+n
  switch(s&240){
    case 144: if(v>0){if(modal==='guide'||modal==='sound'||(!modal&&(isPlaying||page==='free'||page==='home')))press(n,k,v);break}
    case 128: release(k);break
    case 176: if(n===64)sustain(channel,v>63); if(n===120||n===123)pauseOnLoss();break
  }
}
async function scan(){
  midiMessage='Looking for instruments…'
  try{portNames=await ports();midiMessage=portNames.length?'Choose a MIDI input.':'No MIDI inputs found. Connect a keyboard and scan again.'}
  catch{midiMessage='MIDI unavailable. You can use the on-screen piano.'}
}
async function port(index:number){
  silence();midiName='';unlock()
  try{await connect(index,midi);midiName=portNames[index]??'';midiMessage=midiName?'Connected to '+midiName:'Input disconnected.'}
  catch{midiMessage='Could not open this input. Try reconnecting your keyboard.'}
}
function closeModal(){
  const open=modal
  if(open==='guide'||open==='sound')silence()
  modal=null
  if(dlg?.open)dlg.close()
  if(open&&page==='practice')transport?.resumeRest()
}
async function show(d:Dialog){
  if(isPlaying&&display.mode!=='finished')transport?.pause()
  silence();modal=d;await tick()
  if(d==='help')credits=await fetch('/audio/credits.txt').then(r=>r.text()).catch(()=> 'See bundled credits.')
  if(d==='sound'){status=piano.status();void scan()}
  if(!dlg.open)dlg.showModal()
}
function go(target:Page){
  if(page==='history'&&target==='visit')historyScroll=window.scrollY
  closeModal()
  clearTimeout(sceneTimer);waitingForPedal=false
  if(transport){
    if(display.mode!=='finished'){transport.leave();mark()}
    transport=undefined
  }
  silence(page==='practice'&&display.mode==='finished');scoreOnly=false
  page=target
  tick().then(()=>{window.scrollTo(0,0);document.querySelector<HTMLElement>('main')?.focus({preventScroll:true})})
}
function enter(p:Player,temporary=false){
  if(temporary)guestPrefs={dark:studio.dark,volume:studio.volume,still:studio.still,hammerNoise:noise,sustainResonance:resonance}
  unlock();profile=p;guest=temporary;name='';adding=false;stage=nextLesson.stage
  historyQuery='';dateFilter='';filter='All visits';category='Play along';query=''
  go('home')
}
function create(){
  const username=name.trim()||'Pianist'
  if(studio.profiles.some(p=>p.name.toLowerCase()===username.toLowerCase())){notify('Choose a different name for this player.');return}
  const fresh=player(username)
  studio.profiles.push(fresh)
  enter(studio.profiles[studio.profiles.length-1])
  persist()
}
function signOut(){
  go('entry');void port(-1);profile=player('Guest');guest=false;visit=makeAttempt(lessons[1],'studio',true)
  if(guestPrefs){Object.assign(studio,guestPrefs);guestPrefs=undefined;adjustSound();adjustTone()}
  midiMessage='';notice='';fullPiano=false;recitalHands=false
}
function darkToggle(){studio.dark=!studio.dark;persist()}
function pin(id:string){
  profile.pins=profile.pins.includes(id)?profile.pins.filter(x=>x!==id):[...profile.pins,id]
  persist()
}
function openVisit(v:Attempt){
  visit=v;fromBar=toBar=barOf(v);go('visit')
}
function historyBack(){go('history');tick().then(()=>window.scrollTo(0,historyScroll))}
function begin(l:Lesson,source:Route='studio',old?:Attempt,range?:[number,number]){
  const a=makeAttempt(l,source,old?.hints??profile.hints,old,range)
  if(source==='course')profile.course=l.id
  if(source==='gala')a.bpm=performanceBpm
  profile.visits.push(a)
  resume(profile.visits[profile.visits.length-1])
}
function beginCourse(l:Lesson){
  const old=attempts.find(v=>v.source==='course'&&v.lesson.id===l.id&&!v.complete)
  profile.course=l.id
  if(old)resume(old);else begin(l,'course')
}
function resume(a:Attempt){
  unlock()
  go(a.source==='gala'?'concert':'practice')
  visit=a
  mark()
  transport=new Transport(visit,{
    render:d=>display=d,
    sound:(n,play)=>{previewing=play?n:0;if(play)strike(n,82);else if(!played.includes(n))liftPitch(n)},
    tick:(accent,force)=>{if(metro||force)piano.click(accent)},
    save:mark,
    finish:complete
  })
  if(a.source==='gala')transport.run('recital')
  else transport.resumeRest()
}
function complete(){
  const v=visit
  const gala=v.source==='gala'
  if(!v.hits){
    v.cursor=v.start;v.interrupted=gala;mark()
    go('visit');fromBar=toBar=1
    notify('No matching keys this time. Try again or listen to the phrase.')
    return
  }
  fromBar=toBar=notes[v.end-1].bar+1
  finish(profile,v);today=Date.now();persist()
  if(!gala){if(profile.quiet){go('home');return}go('recap');return}

  if(pedal){waitingForPedal=true;return}
  resolveEnding()
}
function resolveEnding(){
  waitingForPedal=false
  sceneTimer=window.setTimeout(()=>{
    if(!audience || profile.quiet){go('recap');return}
    go('applause');applause()
  },1500)
}
function program(){
  recital=lesson;performanceBpm=visit.bpm
  go('program')
}
function leaveStage(){if(display.mode==='finished')go('recap');else show('quit')}
function demo(){
  unlock()
  if(display.mode==='demo'){transport?.pause();transport?.resumeRest();return}
  silence();transport?.run('demo')
}
function pulse(){
  unlock();silence()
  if(display.mode==='pulse'||display.mode==='recital'){transport?.pause();transport?.resumeRest()}
  else transport?.run(page==='concert'?'recital':'pulse')
}
function tempo(delta:number){
  transport?.pause();silence()
  visit.bpm=Math.min(168,Math.max(36,visit.bpm+delta));mark()
  transport?.resumeRest()
}
function plan(id:string){
  selectedPlan=catalog.find(c=>c.id===id)??catalog[0];show('plan')
}
function guide(id:Guide){profile.guide=id;persist()}
function toggleHammers(){profile.hammers=!hammers;persist()}
function toLibrary(q=''){category='Play along';query=q;go('library')}
function free(){unlock();go('free')}
function restart(){
  if(visit.source==='gala'){program();return}
  const first=notes[visit.start].bar,last=notes[visit.end-1].bar
  begin(lesson,visit.source==='course'&&profile.course!==lesson.id?'studio':visit.source,visit,[first,last])
}
function retry(){begin(lesson,'retry',visit,[fromBar-1,toBar-1])}
function activateSpace(e:PointerEvent){(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);sustain('screen',true)}
onMount(()=>{
  loadStudio().then(result=>{
    studio=result.state;adjustSound();adjustTone()
    if(result.recovered)notify('Your studio was restored from a recovery copy.')
  }).catch(()=>{failed=true}).finally(()=>ready=true)
  const id=setInterval(()=>today=Date.now(),60000)
  const cleanup=watchStudio(()=>{
    pauseOnLoss()
    notify('MIDI input was interrupted. All keys released.')
  },()=>notify('Saved to this PC. The recovery copy could not be updated.'))
  return ()=>{stopTest();clearInterval(id);void cleanup.then(stop=>stop())}
})
</script>
<svelte:window onkeydown={keyboard} onkeyup={keyup} onblur={pauseOnLoss} onpointerdown={unlock} />
<svelte:head><title>{viewTitle[page]??(isPlaying?lesson.title:'Piano studio')} · Felt &amp; Forte</title></svelte:head>

{#snippet wordmark()}
 <span class="wordmark">Felt <em>&amp;</em> Forte</span>
{/snippet}
{#snippet hammerToggle()}
 <button class="outline" class:selected={hammers} aria-label="Exposed hammers" aria-pressed={hammers} onclick={toggleHammers}><Hammer/>Hammers</button>
{/snippet}
{#snippet frame()}
 <div class="frame" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
{/snippet}
{#snippet row(l:Lesson,on:()=>void)}
 <div class="row">
  <button class="rowmain" onclick={on}><span class="disc">{l.id}</span><span><strong>{l.title}</strong><small>{l.kind} · {l.minutes} min · {l.bpm} BPM</small></span><ChevronRight/></button>
  <button class="icon" title="Lesson notes" aria-label={'Notes for '+l.title} onclick={()=>plan(l.id)}><Info/></button>
  <button class="icon" aria-label={'Pin '+l.title} aria-pressed={profile.pins.includes(l.id)} onclick={()=>pin(l.id)}><Star fill={profile.pins.includes(l.id)?'currentColor':'none'}/></button>
 </div>
{/snippet}
{#snippet past(v:Attempt)}
 <button class="rowmain historyrow" onclick={()=>openVisit(v)}>
  <span class="disc">{#if v.complete}<Check/>{:else}{v.lesson.id}{/if}</span><span><strong>{v.lesson.title}</strong><small>{stamp(v.changed)} · {origin[v.source]} · {v.bpm} BPM</small></span>
  <span class="link">{describe(v)}<ChevronRight/></span>
 </button>
{/snippet}
{#snippet nav()}
<header>
 <button class="brand" aria-label="Home" onclick={()=>go('home')}>{@render wordmark()}</button>
 <nav aria-label="Studio">
  <button class:active={page==='course'} onclick={()=>{stage=nextLesson.stage;go('course')}}><BookOpen/>My Course</button>
  <button class:active={page==='library'||page==='free'} onclick={()=>toLibrary()}><Library/>On Demand</button>
  <button class:active={page==='history'||page==='visit'} onclick={()=>go('history')}><History/>Recent Lessons</button>
 </nav>
 <div class="utilities">
  <button class="instrument" aria-label="Sound and MIDI" title="Sound and MIDI" onclick={()=>show('sound')}><Piano/><span>{mute?'Muted':midiName?'MIDI in':'House grand'}</span></button>
  <button class="icon" aria-label="Studio settings" title="Studio settings" onclick={()=>show('settings')}><Settings2/></button>
  <button class="avatar" aria-label="Change player" title={profile.name} onclick={()=>show('profile')}>{profile.name[0].toUpperCase()}</button>
 </div>
</header>
{/snippet}
<div class="app {theme}" class:still={studio.still} class:hall={inHall}>
{#if !ready}
  <div class="loading">{@render wordmark()}</div>
{:else if page==='entry'}
 <main class="opening" tabindex="-1">
  <section class="threshold">
   <div class="signature">{@render wordmark()}<span class="fleur">✧</span><p>The art of becoming a pianist.</p></div>
  </section>
  <section class="picker marble">
   {@render frame()}
   <button class="icon theme" title="Switch marble" aria-label="Switch marble" onclick={darkToggle}>{#if studio.dark}<Sun/>{:else}<Moon/>{/if}</button>
   <div class="pickerinner">
    <div class="flourish"><span></span><Piano size={32}/><span></span></div>
    <h1>Who’s at the piano?</h1>
    {#if failed}<p class="warning">The saved studio couldn’t be opened. Your data is untouched. Reopen the studio or play as a guest.</p>
    {:else if !studio.profiles.length||adding}
     <form onsubmit={e=>{e.preventDefault();create()}}>
      <label for="who">Player name</label><input id="who" placeholder="Pianist" maxlength="24" bind:value={name} autocomplete="off"/>
      <button class="primary wide">Enter the studio <ArrowRight/></button>
     </form>
     {#if adding}<button class="plain" onclick={()=>adding=false}>Back to players</button>{/if}
    {:else}
     <div class="playerlist">{#each studio.profiles as p}
      <button class="rowmain" onclick={()=>enter(p)}><span class="avatar">{p.name[0].toUpperCase()}</span><strong>{p.name}</strong><ChevronRight/></button>
     {/each}</div>
     <button class="outline wide" onclick={()=>adding=true}><Plus/> Add a player</button>
    {/if}
    <button class="plain guest" onclick={()=>enter(player('Guest'),true)}>Play as a guest <ChevronRight/></button>
    <small>{failed?'Guest sessions are temporary.':'Profiles save on this device. Guests leave no history.'}</small>
    <div class="try"><span class="eyebrow">{currentKeys?'Playing '+currentKeys:'Try the piano'}</span>
     <Keys down={press} up={release} held={held} compact={true}/>
    </div>
   </div>
  </section>
 </main>
{:else}
 {#if !inHall}{@render nav()}{/if}
 <main tabindex="-1" class:marble={!inHall} class="desk" class:performance={inHall}>
 {#if !inHall}{@render frame()}{/if}
 {#if page==='home'}
  <div class="content">
   <div class="heading"><h1>Welcome{attempts.length?' back':''}, {profile.name}.</h1><span class="date">{fullDate(today)}</span></div>
   <div class="columns homegrid">
    <div class="cover">
     <span class="eyebrow">My Course &nbsp; / &nbsp; {stages[nextLesson.stage-1]}</span>
     <h2><em>{nextLesson.title}</em></h2>
     <p>{cur?'Bar '+barOf(cur)+' of '+nextLesson.bars.length:nextLesson.kind==='Lesson'?'Lesson '+nextLesson.id.slice(-1):nextLesson.kind} &nbsp; · &nbsp; {cur?.bpm??nextLesson.bpm} BPM</p>
     <div class="actions"><button class="rose" onclick={()=>beginCourse(nextLesson)}><Play size={16} fill="currentColor"/>{cur?'Resume':'Start lesson'}</button>
      {#if cur}<button class="bare" onclick={()=>begin(nextLesson,'course')}>Start again</button>{:else}<button class="bare" onclick={()=>plan(nextLesson.id)}>Lesson notes</button>{/if}</div>
    </div>
    <section class="plan slab">
     <div class="between"><h2>Today at the piano</h2><button class="icon" title="Daily goal" aria-label="Daily goal" onclick={()=>show('settings')}><SlidersHorizontal/></button></div>
     {#each [nextLesson.id==='1W'?lessons[1]:lessons[0],nextLesson,playable(nextLesson.id==='1R'?'16':'1R')!] as l,i}
     <button class="task" onclick={()=>i===1?beginCourse(l):begin(l)}>
      <span class:done={attempts.some(v=>v.lesson.id===l.id&&v.complete&&dayKey(v.changed)===dayKey(today))}></span>
      <strong>{l.title}</strong><small>{l.minutes} min</small>
     </button>
     {/each}
     <div class="bar"><i style:width={Math.min(100,practiceCount/profile.goal*100)+'%'}></i></div>
     <small>{practiceCount} of {profile.goal} daily takes{practiceCount>=profile.goal?' · Goal met':''}</small>
    </section>
    <section class="recents">
     <div class="between ruled"><h2>Recent Lessons</h2><button class="plain" onclick={()=>go('history')}>View all <ChevronRight/></button></div>
     {#if !attempts.length}
      <div class="emptyline"><div class="disc"><History/></div><div><h3>Your first visit starts here.</h3><p>Play a phrase, then come back to the same note.</p></div></div>
      <button class="plain" onclick={()=>begin(lessons[0])}>Warm up with A quiet start <ArrowRight/></button>
     {/if}
     {#each distinct as v}{@render past(v)}{/each}
    </section>
    <section class="quick">
     <div class="between ruled"><h2>On Demand</h2><button class="icon" aria-label="Search exercises" onclick={()=>toLibrary()}><Search/></button></div>
     <button onclick={free}><Piano/>Free play<ChevronRight/></button>
     <button onclick={()=>toLibrary('Warmup')}><Music4/>Warmups<ChevronRight/></button>
     <button onclick={()=>{recital=lessons.find(l=>l.id==='1R')!;performanceBpm=recital.bpm;go('program')}}><Drama/>Grand gala<ChevronRight/></button>
    </section>
   </div>
  </div>
 {:else if page==='course'}
  <div class="content">
   <div class="heading"><h1>My Course</h1><button class="primary" onclick={()=>beginCourse(nextLesson)}>{cur?'Resume':'Continue'}<ArrowRight/></button></div>
   <div class="browse">
    <aside class="stage-list"><div class="eyebrow">The six stages</div>
      {#each stages as s,i}
      <button class:chosen={stage===i+1} onclick={()=>stage=i+1}><span class="num">0{i+1}</span><span>{s}<small>{catalog.filter(c=>c.stage===i+1&&progress.has(c.id)).length} of 8 played</small></span></button>
      {/each}
    </aside>
    <section><div class="between ruled"><h2>{stages[stage-1]}</h2><small>{stageLessons.filter(c=>playable(c.id)).length} playable · 8 lesson plans</small></div>
     {#each stageLessons as c}
      {@const l=playable(c.id)}
      <div class="row"><button class="rowmain" onclick={()=>l?beginCourse(l):plan(c.id)}><span class="disc" class:finished={progress.has(c.id)}>{progress.has(c.id)?'✓':c.id}</span>
      <span><strong>{c.title}</strong><small>{c.kind} · {c.minutes} min</small></span>
      <span class="link">{l?(attempts.some(v=>v.lesson.id===l.id&&v.source==='course'&&!v.complete)?'Resume':progress.has(l.id)?'Play again':'Start'):'Read plan'}<ChevronRight/></span></button>
      <button class="icon" title="View lesson notes" aria-label={'Notes for '+c.title} onclick={()=>plan(c.id)}><Info/></button></div>
     {/each}
    </section>
   </div>
  </div>
 {:else if page==='library'}
  <div class="content">
   <div class="heading"><h1>On Demand</h1><div class="search"><Search/><input type="search" aria-label="Search the library" placeholder="Find a piece or skill" bind:value={query}/></div><button class="primary" onclick={free}><Piano/> Free play</button></div>
   <div class="browse">
    <aside class="stage-list library">
      {#each categories as s,i}<button class:chosen={category===s} onclick={()=>{query='';category=s}}>{#if i===0}<Music2/>{:else if i===1}<Star/>{:else}<span class="num">{String(i-1).padStart(2,'0')}</span>{/if}{s}</button>{/each}
    </aside>
    <section>
     <div class="between ruled"><h2>{query?'Search results':category}</h2><small>{(showPieces?libraryList.length:0)+studioList.length} items</small></div>
     {#if showPieces}
      {#each libraryList as l}{@render row(l,()=>begin(l))}{/each}
      {#if !libraryList.length&&!studioList.length}<p class="muted">{category==='Pinned pieces'?'Use the star beside a piece to save it here.':'No pieces or prompts matched that search.'}</p>{/if}
     {/if}
     {#if studioList.length}
      <p class="muted">Practice prompts · Open a card to explore the task and its related piece.</p>
      {#each studioList as s}
       <button class="rowmain" onclick={()=>{task=s;show('task')}}><span class="disc"><BookOpen/></span><span><strong>{s.title}</strong><small>{s.task}</small></span><ChevronRight/></button>
      {/each}
     {/if}
    </section>
   </div>
  </div>
 {:else if page==='history'}
   <div class="content">
    <div class="heading"><h1>Recent Lessons</h1><span class="date">{filtered.length} visits</span></div>
    <div class="filters"><div class="search"><Search/><input aria-label="Find a visit" type="search" placeholder="Search lessons or venues" bind:value={historyQuery}/></div>
     <select aria-label="Show visits" bind:value={filter}>{#each ['All visits','In progress','Finished','Pinned'] as option}<option>{option}</option>{/each}</select>
     <input type="date" aria-label="Calendar date" bind:value={dateFilter}/>
     <button class="plain" onclick={()=>{dateFilter='';filter='All visits';historyQuery=''}}>Reset</button>
    </div>
    {#each filtered as v,i}
      {#if i===0||dayKey(filtered[i-1].changed)!==dayKey(v.changed)}<h3 class="day">{fullDate(v.changed)}</h3>{/if}
      {@render past(v)}
    {:else}<div class="emptyline"><History/><div><h3>{attempts.length?'No visits match these filters.':'A new diary.'}</h3><p>Each take has a place here. Your original practice is kept when you start over.</p><button class="plain" onclick={()=>go('course')}>Explore My Course <ArrowRight/></button></div></div>
    {/each}
   </div>
 {:else if page==='visit'||page==='recap'}
   <div class="content">
    {#if page==='visit'}<button class="plain" onclick={historyBack}><ChevronLeft/> Recent Lessons</button>{:else}<div class="eyebrow">{origin[visit.source]} &nbsp; / &nbsp; {visit.interrupted?'Interrupted':'Take complete'}</div>{/if}
    <div class="heading"><h1>{lesson.title}</h1><button class="outline" onclick={()=>pin(lesson.id)}><Star fill={profile.pins.includes(lesson.id)?'currentColor':'none'}/>{profile.pins.includes(lesson.id)?'Pinned':'Pin piece'}</button></div>
    <p class="subtitle">{stamp(visit.started)} &nbsp;·&nbsp; {origin[visit.source]} &nbsp;·&nbsp; {describe(visit)}</p>
    <div class="columns detail">
     <section class="slab">
      <div class="between"><span class="eyebrow">{stages[lesson.stage-1]} / {lesson.kind}</span><strong>Bar {barOf(visit)} of {lesson.bars.length}</strong></div>
      <div class="paper"><Score {lesson} index={Math.min(visit.cursor,visit.end-1)} hints={visit.hints} large={profile.large}/></div>
      {#if visit.complete}
       <h2>{visit.interrupted?'A return to the music.':visit.lastHold!==undefined&&visit.lastHold>=notes[visit.end-1].beats*.9&&notes[visit.end-1].beats>1?'You let the last note ring.':visit.source==='gala'?'You reached the final bar.':'You finished the phrase.'}</h2>
       <p>{lesson.goal}</p>
       <details><summary>What was measured</summary>
       <p>{visit.hits} matching attacks · {visit.slips} other attacks. {visit.loops?visit.loops+' loops.':''} {visit.hints?'Guides visible.':'Guides hidden.'} This is a practice record. Finger choice and technique weren’t measured.</p>
       </details>
      {:else}
       <h2>Next up, {pitch(notes[visit.cursor].midi)}.</h2>
       <p>{lesson.cue}</p>
      {/if}
     </section>
     <section class="slab stack">
       <h2>{visit.complete?'What comes next':'Return to this visit'}</h2>
       {#if !visit.complete}<button class="primary wide" onclick={()=>resume(visit)}><Play/> Resume at bar {barOf(visit)}</button>{/if}
       <button class={visit.complete?'primary wide':'outline wide'} onclick={restart}><RotateCcw/> {visit.complete?'Play again':'Restart this version'}</button>
       <button class="outline wide" onclick={program}><Drama/> Perform from bar 1</button>
       <div class="actions"><label>Bars <select aria-label="From bar" bind:value={fromBar} onchange={e=>toBar=Math.max(+e.currentTarget.value,toBar)}>{#each lesson.bars as _,i}<option value={i+1}>{i+1}</option>{/each}</select></label> to
       <select aria-label="To bar" bind:value={toBar}>{#each lesson.bars as _,i}{#if i>=fromBar-1}<option value={i+1}>{i+1}</option>{/if}{/each}</select>
       <button class="plain" onclick={retry}>Retry <ArrowRight/></button></div>
       <button class="plain" onclick={()=>show('comparison')}>Compare visits <ChevronRight/></button>
       <button class="plain" onclick={()=>beginCourse(nextLesson)}>Continue my course <ArrowRight/></button>
     </section>
    </div>
    <div class="between ruled foot"><span>{visit.bpm} BPM &nbsp; / &nbsp; {visit.hints?'Fingers & notes':'No hints'} &nbsp; / &nbsp; House grand &nbsp; / &nbsp; Edition 1</span><button class="plain" onclick={()=>go('home')}>Back to Home <ChevronRight/></button></div>
   </div>
 {:else if page==='practice'||page==='free'}
   <div class="content playing" class:freestyle={page==='free'}>
    {#if page==='practice'}
     <div class="heading">
      <div><span class="eyebrow">{origin[visit.source]} &nbsp; / &nbsp; Bar {now.bar+1} of {lesson.bars.length}</span><h1>{lesson.title}</h1></div>
      <div class="actions">
       <button class="outline" onclick={demo}>{#if display.mode==='demo'}<Square/>Stop{:else}<Headphones/> Hear it{/if}</button>
       <div class="step"><button class="icon" aria-label="Slower" onclick={()=>tempo(-4)}><Minus/></button><strong>{visit.bpm} BPM</strong><button class="icon" aria-label="Faster" onclick={()=>tempo(4)}><Plus/></button></div>
       <button class="icon" title="Hand guide" aria-label="Hand guide" onclick={()=>show('guide')}><Hand/></button>
       <button class="icon" title="Lesson notes" aria-label="Lesson notes" onclick={()=>show('tips')}><Info/></button>
      </div>
     </div>
     <div class="paper lesson-paper" class:enlarged={profile.large}>
      <Score {lesson} index={display.index} hints={visit.hints} large={profile.large} mark={!display.count}/>
     </div>
     <div class="cue-row">
       <div class="cue" aria-live="polite">
        {#if display.count}Count in &nbsp; {display.count} of {lesson.meter}
        {:else if display.mode==='demo'}Listen to the phrase. <em>{pitch(now.midi)}</em>
        {:else if display.missed}Try {visit.hints?pitch(now.midi):'the note on the staff'} again.
        {:else if !now.midi}Rest for {now.beats} beat.
        {:else if display.beat>0&&now.beats>1}Hold for {now.beats} beats · {display.beat}
        {:else if !visit.hints}Follow the notes on the staff.
        {:else}<em>{pitch(now.midi)}</em>{now.finger?' · Finger '+now.finger:''} &nbsp; / &nbsp; {now.beats} {now.beats===1?'beat':'beats'}{/if}
       </div>
       <button class="plain range" onclick={()=>fullPiano=!fullPiano} disabled={played.some(n=>n<31||n>91)}>{fullPiano?'Zoom in':'All 88 keys'}</button>
       <button class="plain guidepill" onclick={()=>show('guide')}
        aria-label={fingerCue?.finger&&profile.guide!=='none'?(fingerCue.left?'Left':'Right')+' hand, suggested finger '+fingerCue.finger+' on '+pitch(fingerCue.note)+'. Change guide':'Change guide'}>
        <Hand/>{selectedGuide.name}{profile.guide==='none'?'':fingerCue?.finger?' · Fingering':' · Inferred'}<ChevronRight/>
       </button>
     </div>
    {:else}
     <div class="heading"><div><span class="eyebrow">On Demand &nbsp; / &nbsp; House grand</span><h1>Free play</h1></div>
      <div class="actions"><button class="outline" onclick={()=>show('guide')} aria-label="Hand guide"><Hand/>{selectedGuide.name}</button>
       {@render hammerToggle()}
       <button class="outline" onclick={()=>show('sound')}><Piano/>Sound &amp; MIDI</button></div>
     </div>
     <div class="cue-row">
       <div class="cue" aria-live="polite">{#if played.length}<em>{currentKeys}</em>{:else if ringing.length}Pedal held{:else if lastAttack.length}<span class="muted">{lastAttack.map(pitch).join(' · ')}</span>{:else}Play a note or chord.{/if}</div>
       <button class="plain range" onclick={()=>fullPiano=!fullPiano} disabled={played.some(n=>n<36||n>84)}>{fullPiano?'Zoom in':'All 88 keys'}</button>
       <span class="guidepill muted">{profile.guide==='none'?'Keys only':'Inferred fingering'}</span>
     </div>
    {/if}
    <Overhead down={press} up={release} {played} {attacks} {velocities} {hammers} preview={previewing} {ringing} skin={profile.guide} cue={fingerCue}
     showKeys={keyLabels} bind:full={fullPiano} still={studio.still} velocity={attack} context={page==='free'?'free':'practice'}/>
    <div class="between keyline"><span>{played.length?'Held · '+currentKeys:recentKey?'Last · '+pitch(recentKey):midiName||'A plays middle C'}{ringing.length?'  /  Pedal · '+ringing.map(pitch).join(' · '):''}</span>
     <button class="plain" onclick={()=>keyLabels=!keyLabels}><KeyboardIcon/>{keyLabels?'Hide shortcuts':'Show shortcuts'}</button>
     <button class="plain" title="Hold Space for sustain" aria-pressed={pedal} onpointerdown={activateSpace} onlostpointercapture={()=>sustain('screen',false)} onclick={e=>{if(e.detail===0)sustain('screen',!pedal)}}>Sustain {pedal?'on':'· Space'}</button>
    </div>
    <div class="tools">
    {#if page==='practice'}
     <button class="outline" class:selected={display.mode==='waiting'} onclick={()=>{transport?.pause();transport?.resumeRest()}}><Hand/> Wait for me</button>
     <button class="outline" class:selected={display.mode==='pulse'} onclick={pulse}>{#if display.mode==='pulse'}<Pause/>Pause{:else}<Play/>Keep time{/if}</button>
     <button class="icon" class:selected={metro} aria-pressed={metro} title="Metronome in Keep time" aria-label="Metronome in Keep time" onclick={()=>metro=!metro}><Metronome/></button>
     <button class="icon" class:selected={!!visit.loop} aria-pressed={!!visit.loop} title="Loop this take" aria-label="Loop this take" onclick={()=>{visit.loop=!visit.loop;mark()}}><Repeat2/></button>
     <button class="icon" aria-label="Toggle hints" title="Toggle hints" onclick={()=>{visit.hints=!visit.hints;mark()}}>{#if visit.hints}<Eye/>{:else}<EyeOff/>{/if}</button>
     <button class="icon" aria-label="Restart this version" title="Restart this version" onclick={restart}><RotateCcw/></button>
     <div class="spacer"></div>
     <button class="plain" onclick={()=>go('home')}>{guest?'Back to Home':'Save & return'}</button><button class="primary" onclick={program}><Drama/>Grand gala</button>
    {:else}
     <button class="outline" onclick={()=>silence()}>Release all keys</button><div class="spacer"></div><button class="primary" onclick={()=>go('library')}>Back to On Demand</button>
    {/if}
    </div>
   </div>
 {:else if page==='program'}
   <div class="program">
     <section class="marble">{@render frame()}
      <button class="plain" onclick={()=>go('home')}><ArrowLeft/>Home</button>
      <div class="eyebrow">Grand gala &nbsp; / &nbsp; Backstage</div><h1>Tonight’s program</h1>
      <div class="flourish"><span></span>✧<span></span></div>
      <h3>{profile.name}</h3>
      <label>Choose a piece
      <select aria-label="Recital piece" value={recital.id} onchange={e=>{recital=playable(e.currentTarget.value)!;performanceBpm=recital.bpm}}>
      {#each lessons as l}<option value={l.id}>{l.title}</option>{/each}</select></label>
      <p>Bar 1 of {recital.bars.length} &nbsp; · &nbsp; {performanceBpm} BPM</p>
      <button class="primary wide" onclick={()=>go('lobby')}>Take the stage <ArrowRight/></button>
      <small>A new recital, separate from practice.</small>
     </section><div class="wings"></div>
   </div>
 {:else if page==='lobby'}
   <div class="lobby">
     <div class="room"></div>
     <section class="lobbyinfo">
      <div><span class="eyebrow">Tonight &nbsp; / &nbsp; {profile.name}</span><h1>Grand gala</h1><p>{recital.title} · {performanceBpm} BPM · {recital.meter} beats in</p></div>
      <button class="rose" onclick={()=>begin(recital,'gala')}>Begin when ready <Play/></button>
     </section>
     <div class="between"><button class="bare" onclick={()=>go('program')}><ChevronLeft/> Backstage</button>
      <button class="bare" onclick={()=>audience=!audience}>{audience?'Mute applause':'Enable applause'}</button></div>
   </div>
 {:else if page==='concert'}
  <div class="concert" class:quiet={scoreOnly}>
   {#if !scoreOnly}<div class="listeners"></div>{/if}
   <div class="content">
    <div class="paper concertpaper">
     <div class="between"><h2><em>{lesson.title}</em></h2><span>Recital &nbsp;/&nbsp; {visit.bpm} BPM</span></div>
     <Score {lesson} index={display.index} hints={false} mark={!display.count&&display.mode!=='finished'} large={profile.large}/>
    </div>
    <div class="between concerttools">
     <strong>{display.count?'Count in · '+display.count+' of '+lesson.meter:display.mode==='finished'?waitingForPedal?'Release the sustain pedal.':'Let the last note fade.':display.beat===-1?'Release when ready':display.mode==='paused'?display.missed?'Try the last note again.':'Paused':'Bar '+(now.bar+1)+' of '+lesson.bars.length}</strong>
     {#if display.mode!=='finished'}
     <div class="actions">{#if profile.guide!=='none'}<button class="bare" onclick={()=>recitalHands=!recitalHands}>{recitalHands?'Hide hands':'Show hands'}</button>{/if}<button class="bare" onclick={()=>scoreOnly=!scoreOnly}>{scoreOnly?'Show hall':'Score only'}</button><button class="bare" onclick={pulse}>{display.mode==='paused'?'Resume':'Pause'}</button><button class="bare" onclick={leaveStage}>Leave stage</button></div>{/if}
    </div>
     {#if recitalHands&&profile.guide!=='none'}
     <Overhead down={press} up={release} {played} {attacks} {velocities} {hammers} {ringing} skin={profile.guide} showKeys={keyLabels} bind:full={fullPiano} still={studio.still} velocity={attack} context="concert"/>
    {:else if !midiName}<Keys down={press} up={release} {held} showKeys={keyLabels}/>{/if}
   </div>
  </div>
 {:else if page==='applause'}
   <div class="ending">
    <div class="audience"></div>
    <section><span class="eyebrow">Grand gala &nbsp; / &nbsp; {profile.name}</span><h1><em>{lesson.title}</em></h1><p>{visit.interrupted?'You came back and finished the piece.':'The last note fades. The hall applauds.'}</p>
    <div class="actions"><button class="rose" onclick={()=>go('home')}>Take a bow</button><button class="bare" onclick={program}>Encore</button><button class="bare" onclick={()=>go('recap')}>Review</button></div></section>
   </div>
 {/if}
 </main>
{/if}

<dialog bind:this={dlg} oncancel={e=>{e.preventDefault();closeModal()}} class="marble" aria-label="Studio options">
 <button class="icon close" aria-label="Close" onclick={closeModal}><X/></button>
 {#if modal==='settings'}
  <span class="eyebrow">{profile.name} / Preferences</span><h2>Studio settings</h2>
  <div class="swatches">
   {#each ['White marble','Black marble'] as m,i}<button class:chosen={studio.dark===Boolean(i)} onclick={()=>{studio.dark=!!i;persist()}}><i style:background-image={'url(/art/'+(i?'nero':'marble')+'.png)'}></i>{m} {studio.dark===Boolean(i)?'✓':''}</button>{/each}
  </div>
  <button class="setting" onclick={()=>show('guide')}><Hand/>Hand guide<span>{selectedGuide.name}</span><ChevronRight/></button>
  <button class="setting" aria-label="Exposed hammers" aria-pressed={hammers} onclick={toggleHammers}><Hammer/>Exposed hammers<span>{hammers?'On':'Off'}</span></button>
  <button class="setting" onclick={()=>show('sound')}><Volume2/>Sound &amp; MIDI<span>{midiName||'House grand'}</span><ChevronRight/></button>
  <div class="setting"><Music2/>Daily takes <div class="step"><button class="icon" aria-label="Decrease goal" onclick={()=>{profile.goal=Math.max(1,profile.goal-1);persist()}}><Minus/></button>{profile.goal}<button class="icon" aria-label="Increase goal" onclick={()=>{profile.goal=Math.min(12,profile.goal+1);persist()}}><Plus/></button></div></div>
  <label class="setting">Fingers and note names in new takes<input type="checkbox" bind:checked={profile.hints} onchange={()=>void tick().then(persist)}/></label>
  <label class="setting">Larger music<input type="checkbox" bind:checked={profile.large} onchange={()=>void tick().then(persist)}/></label>
  <label class="setting">Reduced motion<input type="checkbox" bind:checked={studio.still} onchange={()=>void tick().then(persist)}/></label>
  <label class="setting">Quiet practice · skip recaps and applause<input type="checkbox" bind:checked={profile.quiet} onchange={()=>void tick().then(persist)}/></label>
  <button class="setting" onclick={()=>show('help')}><Info/>How to play &amp; credits<ChevronRight/></button>
 {:else if modal==='sound'}
  <span class="eyebrow">Instrument</span><h2>House grand</h2>
  <div class="soundpic"></div>
  <div class="actions">
   <button class="icon" aria-label="Toggle mute" onclick={()=>{mute=!mute;adjustSound()}}>{#if mute}<VolumeX/>{:else}<Volume2/>{/if}</button>
   <input type="range" aria-label="Volume" min="0" max="1" step=".01" bind:value={studio.volume} oninput={e=>{studio.volume=e.currentTarget.valueAsNumber;mute=false;adjustSound();persist()}}/>
   <button class="outline" onclick={testC}><Play/> Test C</button>
  </div>
  <small>{mute?'Muted':status}</small>
  <div class="tones">
   <label for="hammer-noise">Hammer noise</label>
   <input id="hammer-noise" type="range" min="0" max="1" step=".01" value={noise} aria-valuetext={toneLabel(noise)} oninput={e=>setTone('hammerNoise',e.currentTarget.valueAsNumber)}/>
   <span aria-hidden="true">{toneLabel(noise)}</span>
   <label for="sustain-resonance">Sustain resonance</label>
   <input id="sustain-resonance" type="range" min="0" max="1" step=".01" value={resonance} aria-valuetext={toneLabel(resonance)} oninput={e=>setTone('sustainResonance',e.currentTarget.valueAsNumber)}/>
   <span aria-hidden="true">{toneLabel(resonance)}</span>
  </div>
  <small>Play here as you adjust. Hold a note to hear a soft tone one octave below.</small>
  <div class="between ruled"><h3>MIDI keyboard</h3><button class="plain" onclick={scan}>Scan again</button></div>
  {#each portNames as m,i}<button class="setting" onclick={()=>port(i)}>{m}{#if m===midiName}<Check/>{/if}</button>{/each}
  <p class="muted">{midiMessage}</p>{#if midiName}<button class="plain" onclick={()=>port(-1)}>Disconnect input</button>{/if}
 {:else if modal==='guide'}
  <span class="eyebrow">Live piano / Overhead view</span><h2>Choose your guide</h2>
  <p>Try a chord here. The keys follow your playing. The hands use the score’s fingering or estimate it from your notes. No camera is used.</p>
  <Overhead down={press} up={release} {played} {attacks} {velocities} {hammers} {ringing} skin={profile.guide} showKeys={true} still={studio.still} velocity={attack} context="preview"/>
  <div class="guidebuttons">{#each guideChoices as g}<button class="outline" class:selected={profile.guide===g.id} onclick={()=>guide(g.id)}>{g.name}</button>{/each}</div>
  <div class="between">{@render hammerToggle()}<button class="primary" onclick={closeModal}>Done</button></div>
 {:else if modal==='profile'}
  <span class="eyebrow">{guest?'Temporary session':desktop?'Local player':'Browser profile'}</span><h2>{profile.name}</h2>
  <p>{guest?'Guest history will disappear when you leave.':'Practice is saved on this device. Anyone with access to this studio can choose this profile.'}</p>
  <button class="primary wide" onclick={signOut}><UsersRound/> Switch player</button>
 {:else if modal==='tips'||modal==='plan'}
  {@const c=modal==='tips'?(catalog.find(x=>x.id===lesson.id)??selectedPlan):selectedPlan}
  {@const l=playable(c.id)}
  <span class="eyebrow">{stages[c.stage-1]} / {c.kind} / {c.minutes} min</span><h2>{c.title}</h2>
  <p>{c.play}</p><h3>Listen for</h3><p>{c.check}</p>
  <h3>Another way to play</h3><p>{c.variation}</p>
  {#if l?.adaptation}<p class="muted">Player edition · {l.adaptation}</p>{/if}
  {#if modal==='tips'}<button class="primary wide" onclick={closeModal}>Back to the piano</button>
  {:else if l}<button class="primary wide" onclick={()=>page==='course'?beginCourse(l):begin(l)}><Play/>Play this piece</button>
  {:else}<small>Practice plan · This piece has no interactive score yet.</small><button class="primary wide" onclick={free}>Open free play</button>{/if}
 {:else if modal==='task'}
  <span class="eyebrow">{task.studio} / Practice prompt</span><h2>{task.title}</h2><p>{task.task}</p>
  <small>This is a practice card. The related lesson uses its own instructions.</small>
  <button class="setting" onclick={()=>plan(task.activity)}>Related lesson <span>{catalog.find(c=>c.id===task.activity)?.title}</span><ChevronRight/></button>
  <button class="primary wide" onclick={free}>Open free play</button>
 {:else if modal==='comparison'}
  <span class="eyebrow">Visit history</span><h2>{lesson.title}</h2>
  <p>Compare the same tempo and aids. Each row opens its original take.</p>
  {#each attempts.filter(v=>v.lesson.id===lesson.id) as v}
   <button class="setting" onclick={()=>openVisit(v)}><div>{stamp(v.started)} · {v.bpm} BPM<small>{origin[v.source]} · {v.hints?'With hints':'No hints'} · {v.hits} matches · {v.slips} other</small></div><ChevronRight/></button>
  {/each}
 {:else if modal==='quit'}
  <h2>Leave the stage?</h2><p>This attempt will remain in Recent Lessons. A resumed recital is marked interrupted.</p>
  <button class="primary wide" onclick={()=>go('home')}>Save &amp; leave</button><button class="plain" onclick={closeModal}>Stay at the piano</button>
 {:else if modal==='help'}
  <h2>Playing at the desk</h2>
  <p>Use the keys printed on the piano or connect MIDI. The overhead hands illustrate fingering. Released notes held by the pedal keep a green mark. A starts at middle C and Z starts one octave lower. Hold Space for sustain when the page is focused.</p>
  <p>Wait for me advances when you release the right note. Keep time starts with a count-in. A missed ending waits for another try. Hear it plays a demonstration without credit.</p>
  <p>Only local progress and preferences are saved. No microphone, camera or performance recording is used.</p>
  <p>Felt &amp; Forte · 0.3.0 Beta 1<br/>Created by Aaron Stovall</p>
  <small>Salamander Grand Piano v3 by Alexander Holm, CC BY 3.0. Concert applause by Amada44, CC0. Bravura, Fraunces and DM Sans, OFL.</small>
  <details><summary>Sound credits</summary><pre>{credits}</pre></details>
 {/if}
</dialog>
{#if notice}<div class="toast" role="status">{notice}</div>{/if}
{#if !guest&&saveState&&saveState!=='Saved'&&saveState!=='Saving'}<div class="toast warning" role="alert">{saveState} {#if saveState==='Unable to save'}<button onclick={persist}>Retry</button>{/if}</div>{/if}
</div>
