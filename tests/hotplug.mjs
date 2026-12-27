// Use the production UI with simulated Web MIDI and WinMM ports.
import { strict as assert } from "node:assert"
import { chromium } from "playwright"
import { preview } from "vite"

const server = await preview({ configFile:false, preview:{ host:"127.0.0.1", port:0, open:false } })
let browser
try {
  const root = "http://127.0.0.1:"+server.httpServer.address().port
  const errors = []
  browser = await chromium.launch({channel:"msedge", headless:true, args:["--mute-audio"]})
  const page = await browser.newPage({viewport:{width:1440,height:960}})
  page.setDefaultTimeout(15_000)
  page.on("pageerror",e=>errors.push(e.message))
  await page.addInitScript(()=>{
    const access={inputs:new Map()}
    const fire=port=>access.onstatechange?.({port})
    window.attach=(name,busy=false)=>{
      const input={
        name,type:"input",state:"connected",connection:"closed",
        async open(){
          if(busy){busy=false;throw Error("driver still starting")}
          this.connection="open"
          fire(this)
        },
        async close(){ this.connection="closed";fire(this) },
      }
      access.inputs.set(name,input)
      fire(input)
    }
    window.detach=name=>{
      const input=access.inputs.get(name)
      access.inputs.delete(name)
      input.state="disconnected"
      fire(input)
    }
    window.keys=(...messages)=>{
      const playing=[...access.inputs.values()].filter(p=>p.onmidimessage)
      if(playing.length!==1)throw Error("Expected only one MIDI connection")
      for(const bytes of messages)playing[0].onmidimessage({data:Uint8Array.from(bytes)})
    }
    window.openInputs=()=>[...access.inputs.values()].filter(p=>p.connection==="open").map(p=>p.name)
    Object.defineProperty(navigator.permissions,"query",{value:async()=>({state:"granted"})})
    Object.defineProperty(navigator,"requestMIDIAccess",{value:async()=>access})
  })
  const button=name=>page.getByRole("button",{name,exact:typeof name==="string"})
  const click=name=>button(name).click()
  const connected=()=>page.getByText("MIDI in",{exact:true}).waitFor()
  const disconnected=()=>page.getByText("MIDI in",{exact:true}).waitFor({state:"detached"})
  const status=text=>page.getByRole("dialog").getByText(text,{exact:true}).waitFor()
  const voice=page.getByLabel("Piano sound",{exact:true})
  const auto=page.getByRole("checkbox",{name:"Connect automatically"})
  const key=n=>page.locator('.keyslot:not(.detail) [data-midi="'+n+'"]')
  await page.goto(root)
  await page.getByLabel("Player name").fill("Nina")
  await click("Enter the studio")
  await click("Free play")
  await page.evaluate(()=>window.attach("Stage piano",true))
  await connected()
  if(process.argv.includes("--capture")){
    await click("Sound and MIDI")
    await status("Connected to Stage piano")
    await voice.selectOption("concert")
    await page.mouse.move(5,5)
    await page.evaluate(()=>document.fonts.ready)
    await page.screenshot({path:"release/preview/sound-midi.png",animations:"disabled"})
    await click("Close")
  }
  await page.evaluate(()=>window.keys([144,60,93],[144,64,78],[176,64,127],[128,64,0]))
  await key(64).and(page.locator(".ring")).waitFor()
  assert.equal(await key(60).getAttribute("aria-pressed"),"true")
  await page.evaluate(()=>window.detach("Stage piano"))
  await disconnected()
  assert.equal(await key(60).getAttribute("aria-pressed"),"false")
  assert.equal(await key(64).and(page.locator(".ring")).count(),0)
  await page.evaluate(()=>window.attach("Stage piano"))
  await connected()
  await page.evaluate(()=>window.attach("Desk keys"))
  await click("Sound and MIDI")
  await status("Connected to Stage piano")
  assert.deepEqual(await page.evaluate(()=>window.openInputs()),["Stage piano"])
  await click("Desk keys")
  await status("Connected to Desk keys")
  await page.evaluate(()=>window.detach("Desk keys"))
  await disconnected()
  assert.deepEqual(await page.evaluate(()=>window.openInputs()),[])
  await page.evaluate(()=>window.attach("Desk keys"))
  await status("Connected to Desk keys")
  console.log("Plug-in, busy driver retry, key/pedal cleanup, second device and replug passed.")

  // The status lasts 1.5 seconds. A software-rendered frame on Windows CI can
  // outlast it, so observe visible changes in the dialog before pressing Test C.
  await page.getByRole("dialog").evaluate(dialog=>{
    window.testedPiano=null
    const select=dialog.querySelector('select[aria-label="Piano sound"]')
    const observer=new MutationObserver(()=>{
      const message=dialog.querySelector('[role="status"]')
      if(message?.textContent.trim()==="Playing middle C" && message.checkVisibility() && message.getClientRects().length){
        window.testedPiano=select.value
      }
    })
    observer.observe(dialog,{childList:true,subtree:true,characterData:true})
    dialog.addEventListener("close",()=>observer.disconnect(),{once:true})
  })
  for(const id of ["house","concert","felt","upright","electric"]){
    await voice.selectOption(id)
    await page.evaluate(()=>{window.testedPiano=null})
    await click("Test C")
    await page.waitForFunction(expected=>window.testedPiano===expected,id,{timeout:30_000})
    console.log("Test C passed for "+id)
  }
  await click("Disconnect input")
  await click("Scan again")
  await status("Input disconnected. Select an input to reconnect.")
  await auto.uncheck()
  await page.reload()
  await click(/Nina$/)
  await page.evaluate(()=>window.attach("Desk keys"))
  await click("Sound and MIDI")
  await status("Choose a MIDI input.")
  assert.equal(await auto.isChecked(),false)
  assert.equal(await voice.inputValue(),"electric")
  await auto.check()
  await status("Connected to Desk keys")
  await click("Close")
  await click("Change player")
  await click("Switch player")
  await page.evaluate(()=>window.attach("Stage piano"))
  await click("Play as a guest")
  await connected()
  assert.deepEqual(await page.evaluate(()=>window.openInputs()),["Desk keys"])
  await click("Sound and MIDI")
  await auto.uncheck()
  await voice.selectOption("upright")
  await click("Close")
  await click("Change player")
  await click("Switch player")
  await click(/Nina$/)
  await connected()
  await click("Sound and MIDI")
  assert.equal(await auto.isChecked(),true)
  assert.equal(await voice.inputValue(),"electric")
  console.log("Manual disconnect, automatic connection, saved input, five piano sounds and guest restore passed.")

  const desktop = await browser.newPage()
  desktop.on("pageerror",e=>errors.push(e.message))
  await desktop.addInitScript(()=>{
    const events=new Map()
    let ports=[]
    window.nativeInputs=(names,lost)=>{
      ports=names
      events.get("midi-ports-changed")({payload:{disconnected:!!lost,name:lost??null}})
    }
    window.__TAURI__={
      event:{async listen(name,fn){events.set(name,fn);return ()=>events.delete(name)}},
      core:{async invoke(cmd,params){
        if(cmd==="read_studio")return {revision:0,data:null}
        if(cmd==="midi_ports")return ports
        if(cmd==="midi_connect"){
          if(params.index===-1){window.playing="";return}
          if(ports[params.index]!==params.expected)throw Error("Stale port index")
          window.playing=params.expected
          return
        }
        throw Error("Unexpected host command "+cmd)
      }},
    }
  })
  await desktop.goto(root)
  await desktop.getByRole("button",{name:"Play as a guest"}).click()
  await desktop.getByRole("button",{name:"Free play"}).click()
  await desktop.evaluate(()=>window.nativeInputs(["  Studio MIDI  "]))
  await desktop.waitForFunction(()=>window.playing==="  Studio MIDI  ")
  await desktop.evaluate(()=>window.nativeInputs([], "  Studio MIDI  "))
  await desktop.waitForFunction(()=>window.playing==="")
  await desktop.evaluate(()=>window.nativeInputs(["  Studio MIDI  "]))
  await desktop.getByText("MIDI in",{exact:true}).waitFor()
  assert.deepEqual(errors,[])
  console.log("Desktop change events, raw device selection and reconnect passed.")
} finally {
  try {await browser?.close()} finally {await server.close()}
}
