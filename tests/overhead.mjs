// Run with node tests/overhead.mjs. Uses a temporary guest session and a
// synthetic MIDI input. No physical keyboard or stored player is accessed.
import { strict as assert } from "node:assert"
import { once } from "node:events"
import { chromium } from "playwright"
import { createServer } from "vite"

const server = await createServer({
  server: { host: "127.0.0.1", port: 0, strictPort: true, open: false, watch: null, hmr: false },
})
let browser
const errors = []

try {
  const listening = once(server.httpServer, "listening")
  server.httpServer.listen(0, "127.0.0.1")
  await listening
  const address = server.httpServer.address()
  assert.ok(address && typeof address === "object")
  browser = await chromium.launch({ channel: "msedge", headless: true, args: ["--mute-audio"] })
  const context = await browser.newContext({ viewport: { width: 1440, height: 960 } })

  await context.addInitScript(() => {
    const input = Object.assign(new EventTarget(), {
      id: "overhead-test", name: "Studio test piano", type: "input",
      state: "connected", connection: "closed",
      async open() { this.connection = "open"; return this },
      async close() { this.connection = "closed"; return this },
    })
    let handler = null
    Object.defineProperty(input, "onmidimessage", {
      get() { return handler },
      set(next) {
        if (handler) input.removeEventListener("midimessage", handler)
        if (next) input.addEventListener("midimessage", next)
        handler = next
      },
    })
    const access = Object.assign(new EventTarget(), {
      inputs: new Map([[input.id, input]]), outputs: new Map(), sysexEnabled: false,
    })
    Object.defineProperty(navigator, "requestMIDIAccess", { value: async () => access })
    window.sendTestMidi = messages => {
      if (input.connection !== "open") throw Error("The test MIDI input was never opened")
      for (const bytes of messages) {
        const event = new Event("midimessage")
        Object.defineProperty(event, "data", { value: Uint8Array.from(bytes) })
        input.dispatchEvent(event)
      }
    }
  })

  const page = await context.newPage()
  page.setDefaultTimeout(20_000)
  page.setDefaultNavigationTimeout(60_000)
  page.on("pageerror", error => errors.push(error.stack || error.message))

  const button = name => page.getByRole("button", { name, exact: typeof name === "string" })
  const click = name => button(name).click()
  const heading = name => page.getByRole("heading", { name, exact: true }).waitFor()
  const overhead = page.locator(".overhead")
  const keys = overhead.locator("button[data-midi]")
  const send = (...messages) => page.evaluate(events => window.sendTestMidi(events), messages)
  const key = midi => overhead.locator(`button[data-midi="${midi}"]`)
  const pedal = down => button(/^Sustain\b/i).and(page.locator(`[aria-pressed="${down}"]`)).waitFor()

  async function checkBoard(full = false) {
    await overhead.waitFor()
    await overhead.locator('canvas[data-rendered="true"]').first().waitFor()
    await key(60).waitFor()
    const layout = await keys.evaluateAll(list => list.map(b => [b.dataset.midi, b.getAttribute("aria-pressed")]))
    for (const [note, state] of layout) {
      assert.match(note, /^\d+$/)
      assert.ok(Number(note) >= 21 && Number(note) <= 108)
      assert.ok(state === "true" || state === "false", `Missing pressed state for MIDI ${note}`)
    }
    const notes = layout.map(([note]) => Number(note)).sort((a, b) => a - b)
    assert.equal(new Set(notes).size, notes.length, "Duplicate key buttons")
    if (full) assert.deepEqual(notes, Array.from({ length: 88 }, (_, i) => i + 21))
  }

  // Allow the finger animation to settle. Check all representations
  // together so a stale contact or a second, ghost press cannot pass.
  async function expectNotes(label, notes, checkContacts = true) {
    const expected = [...notes].sort((a, b) => a - b).join(",")
    try {
      await page.waitForFunction(({ expected, checkContacts }) => {
        const board = document.querySelector(".overhead")
        if (!board) return false
        const matches = raw => {
          if (raw === "") return expected === ""
          if (!raw || !/^\d+(,\d+)*$/.test(raw)) return false
          return raw.split(",").map(Number).sort((a, b) => a - b).join(",") === expected
        }
        const active = [...board.querySelectorAll('button[data-midi][aria-pressed="true"]')]
        const rail = board.querySelector("canvas.hammers")
        return matches(board.dataset.pressed)
          && matches(active.map(button => button.dataset.midi).join(","))
          && rail && matches(rail.dataset.lit)
          && (!checkContacts || matches(board.dataset.contacts))
      }, { expected, checkContacts })
    } catch (cause) {
      const actual = await page.evaluate(() => {
        const board = document.querySelector(".overhead")
        return board && {
          pressed: board.dataset.pressed,
          contacts: board.dataset.contacts,
          hammers: board.querySelector("canvas.hammers")?.dataset.lit,
          buttons: [...board.querySelectorAll('[aria-pressed="true"][data-midi]')].map(b => b.dataset.midi),
        }
      })
      throw new Error(`${label} expected [${expected}], got ${JSON.stringify(actual)}`, { cause })
    }
  }

  async function point(midi, depth) {
    const box = await key(midi).boundingBox()
    assert.ok(box && box.width > 0 && box.height > 0, `Missing visible key ${midi}`)
    return [box.x + box.width / 2, box.y + box.height * depth]
  }

  // The key element and fingertip are separate renderers. Confirm the
  // actual key faces dip to their respective projected depths and return.
  async function checkTravel(notes, scale) {
    await page.waitForFunction(({notes,scale}) => notes.every(n => {
      const button=document.querySelector('.overhead [data-midi="'+n+'"]')
      if (!button || button.hasAttribute('data-dip') !== (scale>1)) return false
      const transform=getComputedStyle(button).transform
      const y=transform==='none' ? 1 : new DOMMatrixReadOnly(transform).m22
      return Math.abs(y-scale)<.0001
    }),{notes,scale})
  }

  await page.goto(`http://127.0.0.1:${address.port}`, { waitUntil: "domcontentloaded" })
  await click("Play as a guest")
  await heading("Welcome, Guest.")
  await click("Free play")
  await heading("Free play")
  await checkBoard()
  assert.equal(await overhead.locator("canvas.hammers").count(), 0)
  await click("Exposed hammers")
  await expectNotes("No hammer strikes when enabled", [])
  await click("Hand guide")
  const chooser = page.locator("dialog .overhead")
  await chooser.locator('canvas[data-rendered="true"]').waitFor()
  await page.keyboard.down("a")
  assert.equal(await chooser.locator('[data-midi="60"]').getAttribute("aria-pressed"), "true")
  await page.keyboard.up("a")
  await click("Julian")
  await chooser.locator('canvas[data-rendered="true"]').waitFor()
  assert.equal(await chooser.getAttribute("data-skin"), "guide")
  await click("Done")
  await checkBoard()
  await expectNotes("Guest guide audition released", [])
  await click("Sound and MIDI")
  await click("Studio test piano")
  await page.getByText("Connected to Studio test piano", { exact: true }).waitFor()
  const noise = page.getByRole("slider", { name: "Hammer noise" })
  const resonance = page.getByRole("slider", { name: "Sustain resonance" })
  assert.equal(await noise.inputValue(), "0.24")
  assert.equal(await resonance.inputValue(), "0.2")
  await noise.press("Home")
  assert.equal(await noise.getAttribute("aria-valuetext"), "Off")
  await page.keyboard.down("d")
  await send([0x90, 60, 85])
  await expectNotes("Playing from two inputs while adjusting the sound", [60, 64])
  await resonance.press("Home")
  assert.equal(await resonance.getAttribute("aria-valuetext"), "Off")
  await page.keyboard.up("d")
  await send([0x80, 60, 0])
  await expectNotes("Audition released", [])
  await noise.fill("0.24")
  await resonance.fill("0.2")
  // The 1.5 s audition can end before a software-rendered frame is delivered.
  // Advance its timer explicitly so the press and release are both checked.
  const now = Date.now()
  await page.clock.install({ time: new Date(now) })
  await page.clock.pauseAt(new Date(now + 2000))
  await click("Test C")
  await expectNotes("Test C strikes the corresponding hammer", [60], false)
  await page.clock.fastForward(1501)
  await expectNotes("Test C releases automatically", [], false)
  await page.clock.resume()
  await click("Close")
  await checkBoard()
  await expectNotes("Rest", [])
  console.log("Exposed action, tone controls and audition passed.")

  await send([0x90, 67, 94], [0x90, 48, 80], [0x90, 64, 65], [0x90, 60, 40])
  await expectNotes("Two-hand white chord", [48, 60, 64, 67])
  await checkTravel([48,60,64,67],1+.175*.35/5.8)
  await send([0x80, 60, 30], [0x90, 67, 0])
  await expectNotes("Note-off and zero-velocity note-on", [48, 64])
  await checkTravel([60,67],1)
  await checkTravel([48,64],1+.175*.35/5.8)
  await send([0x80, 48, 0], [0x80, 64, 0])
  await expectNotes("Released chord", [])
  await send([0x91, 61, 85], [0x91, 66, 78], [0x91, 70, 110])
  await expectNotes("Black keys", [61, 66, 70])
  await checkTravel([61,66,70],1+.175*.27/3.65)
  await send([0xb1, 64, 127])
  await pedal(true)
  await send([0x81, 61, 0], [0x91, 66, 0], [0x81, 70, 0])
  await expectNotes("Sustain rings with all fingers lifted", [])
  await checkTravel([61,66,70],1)
  await pedal(true)
  await send([0xb1, 64, 0])
  await pedal(false)
  console.log("MIDI chords, velocity-zero release and sustain passed.")

  await send([0x90, 60, 70], [0x9f, 60, 100])
  await expectNotes("Two channels on the same pitch", [60])
  await send([0x80, 60, 0])
  await expectNotes("Second channel remains held", [60])
  await send([0x9f, 60, 0])
  await expectNotes("Both channels released", [])

  // Use actual hit testing near the key fronts, clear of overlapping sharps.
  await key(60).scrollIntoViewIfNeeded()
  const black = await point(61, 0.55)
  await page.mouse.move(...black)
  await page.mouse.down()
  await expectNotes("Mouse down on black key", [61])
  await page.mouse.up()
  await expectNotes("Mouse click released", [])
  const from = await point(60, 0.83)
  const to = await point(64, 0.83)
  await page.mouse.move(...from)
  await page.mouse.down()
  await expectNotes("Pointer on C4", [60])
  await page.mouse.move(...to, { steps: 12 })
  await expectNotes("Drag from C4 to E4", [64])
  await page.mouse.up()
  await expectNotes("Pointer capture released", [])

  await page.keyboard.down("a")
  await page.keyboard.down("e")
  await page.keyboard.down("g")
  await expectNotes("Computer keyboard chord", [60, 63, 67])
  await send([0x90, 60, 100])
  for (const letter of ["e", "g", "a"]) await page.keyboard.up(letter)
  await expectNotes("MIDI retains the shared C4", [60])
  await send([0x80, 60, 0])
  await expectNotes("Shared pitch released", [])
  console.log("Duplicate channels, click, drag and computer keyboard passed.")

  await send([0x90, 21, 64], [0x90, 108, 104])
  await expectNotes("A0 and C8 together", [21, 108])
  await checkBoard(true)
  await send([0x80, 21, 0], [0x80, 108, 0])
  await expectNotes("Extremes released", [])
  const cluster = Array.from({length:12}, (_,i)=>60+i)
  await send(...cluster.map(n=>[0x90,n,80]))
  await expectNotes("All 12 keys shown in overload",cluster,false)
  await page.getByText(/Partial fingering/).waitFor()
  assert.ok((await overhead.getAttribute("data-contacts")).split(",").length<=10)
  await send(...cluster.map(n=>[0x80,n,0]))
  await expectNotes("Overload released",[])
  await send([0x90, 55, 88], [0xb0, 64, 127])
  await page.keyboard.down("a")
  await expectNotes("Mixed inputs before blur", [55, 60])
  await pedal(true)
  await page.evaluate(() => window.dispatchEvent(new Event("blur")))
  await expectNotes("Lost focus releases all inputs", [])
  await pedal(false)
  await page.keyboard.up("a")
  await send([0x80, 55, 0], [0xb0, 64, 0])
  await expectNotes("Late releases after blur", [])
  console.log("Full 88-key range and focus loss passed.")

  await click("Home")
  await click("Start lesson")
  await heading("Three little lights")
  await checkBoard()
  // A suggested contact may exist before the note is physically struck.
  await expectNotes("Practice before first note", [], false)
  await send([0x90, 60, 85])
  await expectNotes("Practice C4", [60])
  assert.equal(await overhead.getAttribute("data-fingering"), "R1=60")
  await send([0x80, 60, 0])
  await page.getByRole("img", { name: /Current, D4 / }).waitFor()
  await expectNotes("Next cue is not a physical press", [], false)
  assert.deepEqual(errors, [])
  console.log("Live practice key and advance to D4 passed.")
} catch (error) {
  if (errors.length) console.error("Browser page errors", errors)
  throw error
} finally {
  try {
    await browser?.close()
  } finally {
    await server.close()
  }
}
