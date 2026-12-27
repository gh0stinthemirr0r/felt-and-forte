// From the repository root, run npm run build, then node scripts/screenshots.mjs.
// Uses the production bundle, a disposable Edge context and simulated MIDI.
// The two example players, visits and pins are created through the normal UI.
import { strict as assert } from "node:assert"
import { access, mkdir } from "node:fs/promises"
import { chromium } from "playwright"
import { preview } from "vite"

const directory = "media/screenshots"
await access("dist/index.html")
await mkdir(directory, { recursive: true })
const server = await preview({
  configFile: false,
  preview: { host: "127.0.0.1", port: 0, open: false },
})
let browser
try {
  browser = await chromium.launch({ channel: "msedge", headless: true,
    args: ["--mute-audio", "--enable-unsafe-swiftshader"] })
  const context = await browser.newContext({
    viewport: { width: 1440, height: 960 }, deviceScaleFactor: 1,
    locale: "en-US", timezoneId: "UTC", serviceWorkers: "block",
  })
  const origin = "http://127.0.0.1:" + server.httpServer.address().port
  await context.route(/^https?:/, route =>
    new URL(route.request().url()).origin === origin ? route.continue() : route.abort())
  const page = await context.newPage()
  page.setDefaultTimeout(15000)
  const errors = []
  page.on("pageerror", error => errors.push(error.message))
  page.on("response", res => { if (!res.ok()) errors.push(res.status() + " " + res.url()) })
  await page.addInitScript(() => {
    const input = { id: "demo", name: "Simulated keyboard", open: async () => {}, close: async () => {} }
    Object.defineProperty(navigator, "requestMIDIAccess", {
      value: async () => ({ inputs: new Map([[input.id, input]]) }),
    })
    window.sendMidi = messages => {
      for (const data of messages) input.onmidimessage({ data: Uint8Array.from(data) })
    }
  })
  // Freeze the studio clock before creating any visits. Music, MIDI and hand
  // poses advance by the same number of milliseconds on every machine.
  await page.clock.install({ time: new Date("2026-12-20T15:00:00Z") })
  await page.goto(origin, { waitUntil: "networkidle", timeout: 60000 })
  await page.clock.pauseAt(new Date("2026-12-20T15:05:00Z"))
  const button = name => page.getByRole("button", { name, exact: typeof name === "string" })
  const click = name => button(name).click()
  const field = name => page.getByLabel(name, { exact: true })
  const wait = ms => page.clock.runFor(ms)
  const advance = minutes => page.clock.fastForward(minutes * 60000)
  const key = page.keyboard
  const midi = (...messages) => page.evaluate(msg => window.sendMidi(msg), messages)
  const chord = notes => midi(...notes.map(n => [144, n, 86]))
  const up = notes => midi(...notes.map(n => [128, n, 0]))
  const current = pitch => page.getByRole("img", { name: new RegExp("Current, " + pitch + " ") }).waitFor()
  async function play(notes) {
    for (const [letter, pitch] of notes) {
      await current(pitch)
      await key.down(letter)
      await wait(300)
      await key.up(letter)
    }
  }
  async function readyHands(scope = "main") {
    const ready = page.locator(scope + ' .overhead .stage canvas[data-rendered="true"][data-engine="openpiano"]')
    for (let i = 0; i < 120; i++) {
      await wait(32)
      if (await ready.count()) return
      await page.waitForTimeout(30)
    }
    throw Error("The hand guide did not render")
  }
  const captured = new Set()
  async function shot(name, settle = 256) {
    await page.mouse.move(2, 2)
    const modal = await page.locator("dialog[open]").count()
    if (!modal) await page.evaluate(() => window.scrollTo(0, 0))
    await wait(settle)
    await page.evaluate(async () => {
      await document.fonts.ready
      // Wait for the active backgrounds, including newly mounted stage art.
      const urls = new Set()
      for (const el of document.querySelectorAll("body *")) {
        if (!el.getClientRects().length) continue
        for (const match of getComputedStyle(el).backgroundImage.matchAll(/url\("([^"]+)"\)/g))
          urls.add(match[1])
      }
      await Promise.all(Array.from(urls, src => {
        const image = new Image()
        image.src = src
        return image.decode()
      }))
    })
    if (modal) assert.ok(await page.locator("dialog[open]").evaluate(d => d.scrollHeight <= d.clientHeight + 1),
      "Dialog needs a taller viewport for " + name)
    assert.deepEqual(errors, [])
    const image = await page.screenshot({
      path: directory + "/" + name + ".png", fullPage: !modal, type: "png",
      caret: "hide", animations: "disabled",
    })
    captured.add(name)
    console.log(name, image.readUInt32BE(16) + "x" + image.readUInt32BE(20))
  }
  async function create(name) {
    await field("Player name").fill(name)
    await click("Enter the studio")
    await page.getByRole("heading", { name: "Welcome, " + name + "." }).waitFor()
    await click("Change player")
    await click("Switch player")
  }
  await create("Mira")
  await click("Add a player")
  await create("Rowan")
  await shot("01-players")
  await click(/Mira$/)
  await click("Start lesson")
  await readyHands()
  await play([["a", "C4"], ["s", "D4"]])
  await current("E4")
  await key.down("d")
  await shot("06-wait-for-me")
  await key.up("d")
  await click("Hand guide")
  await click("Sofia")
  await readyHands("dialog")
  for (const k of "adg") await key.down(k)
  await shot("08-guides")
  for (const k of "adg") await key.up(k)
  await click("Done")
  await play([["s", "D4"], ["d", "E4"], ["a", "C4"]])
  await click("Pin piece")
  await advance(4)
  await click("My Course")
  await click(/Two hands/)
  await shot("04-course")
  await click(/Two bells.*Read plan/)
  await shot("05-lesson-plan")
  await click("Close")
  await click(/Across the page.*Start/)
  await readyHands()
  await click("Metronome in Keep time")
  await click("Loop this take")
  await click("Keep time")
  await wait(4010)
  await current("C3")
  await key.down("z")
  await shot("07-keep-time")
  await key.up("z")
  await wait(744)
  await click("Wait for me")
  await play([["x", "D3"], ["c", "E3"], ["x", "D3"]])
  await current("C4")
  await click("Save & return")
  await shot("02-home-white")
  await click("Studio settings")
  await click(/Black marble/)
  await field("Show computer keyboard letters on piano keys").uncheck()
  await shot("13-settings")
  await field("Show computer keyboard letters on piano keys").check()
  await click("Close")
  await shot("03-home-black")

  await click("Free play")
  await click("Hand guide")
  await click("Amara")
  await click("Done")
  await click("Sound and MIDI")
  await click("Simulated keyboard")
  await page.getByText("Connected to Simulated keyboard", { exact: true }).waitFor()
  await field("Piano sound").selectOption("concert")
  await shot("12-sound-midi")
  await field("Piano sound").selectOption("felt")
  await click("Close")
  await readyHands()
  const triad = [60, 64, 67]
  await chord(triad)
  await shot("37-shortcuts-visible")
  await click("Hide shortcuts")
  assert.equal(await page.locator(".keyslot [data-midi] > span").count(), 0)
  assert.equal(await page.locator('.keyslot [aria-pressed="true"]').count(), triad.length)
  await shot("38-shortcuts-hidden")
  await up(triad)
  await click("Sound and MIDI")
  await field("Piano sound").selectOption("house")
  await click("Close")
  await click("Meet your piano")
  await midi([144, 31, 81], [128, 31, 0], [144, 91, 74], [128, 91, 0])
  await page.getByText("61 keys · G1–G6", { exact: true }).waitFor()
  await shot("35-play-the-ends")
  await click("Cancel")
  await click("Exposed hammers")
  await readyHands()
  await wait(300)
  const dMajor = [50, 57, 62, 66, 69]
  await chord(dMajor)
  await shot("09-hammers", 55)
  assert.equal(await page.locator(".overhead canvas.hammers").getAttribute("data-lit"), dMajor.join(","))
  await up(dMajor)
  await click("Exposed hammers")
  await click("All 88 keys")
  await chord([36, 43, 67, 72, 76])
  assert.equal(await page.locator(".overhead [data-midi]").count(), 88)
  await shot("10-all-88")
  await up([36, 43, 67, 72, 76])
  await click("Zoom in")
  await click("Hand guide")
  await click("Julian")
  await click("Done")
  await readyHands()
  await click("Show shortcuts")
  await midi([176, 64, 127])
  await chord([48, 55, 60])
  await wait(350)
  await up([48, 55, 60])
  await chord([64, 67, 72])
  await shot("11-sustain")
  await midi([176, 64, 0])
  await up([64, 67, 72])
  await click("Sound and MIDI")
  await click("Disconnect input")
  await click("Close")
  await click("Back to On Demand")
  await click("Studio settings")
  await click(/White marble/)
  await click("Close")

  await click("Pin Paper lanterns")
  await click("Pin Across the page")
  await click("Pin The hidden line")
  await shot("14-library")
  await click("Pinned pieces")
  await shot("18-pinned")
  await click(/Reading & memory/)
  await click(/Musical reflexes/)
  await shot("16-practice-prompt")
  await click("Close")
  await field("Search the library").fill("reading")
  await field("Search the library").blur()
  await shot("15-search")
  await click("Pinned pieces")
  await click("Notes for Paper lanterns")
  await shot("17-piece-notes")
  await advance(3)
  await click("Play this piece")
  const waltz = [["a", "C4"], ["d", "E4"], ["g", "G4"], ["f", "F4"],
    ["d", "E4"], ["s", "D4"], ["d", "E4"], ["a", "C4"]]
  await play(waltz.slice(0, 4))
  await click("Save & return")
  await click(/Paper lanterns.*Bar 3 of 4/)
  await shot("20-resume")
  await click("Resume at bar 3")
  await play(waltz.slice(4))
  await click("Perform from bar 1")
  await advance(5)
  await shot("22-program")
  await click("Take the stage")
  await shot("23-lobby")
  await click("Begin when ready")
  await wait(2650)
  for (const [i, [letter, pitch]] of waltz.entries()) {
    await current(pitch)
    await key.down(letter)
    const duration = Math.round((i % 4 === 3 ? 3 : 1) * 60000 / 68)
    const started = await page.evaluate(() => performance.now())
    if (i === 3) {
      await shot("24-performance", 220)
      await click("Show hands")
      await click("Score only")
      await readyHands()
      await shot("30-score-only")
    }
    const elapsed = await page.evaluate(() => performance.now()) - started
    await wait(duration - elapsed - 50)
    await key.up(letter)
    await wait(50)
  }
  await wait(1510)
  await button("Review").waitFor()
  await shot("25-applause")
  await click("Review")
  await page.getByText("What was measured", { exact: true }).click()
  await page.getByText(/8 matching attacks · 0 other attacks/).waitFor()
  await shot("26-review")
  await click("Compare visits")
  await shot("21-compare")
  await click("Close")
  await click("Recent Lessons")
  await shot("19-recent")

  await click(/Paper lanterns.*On Demand.*Finished/)
  await field("From bar").selectOption({ label: "2" })
  await field("To bar").selectOption({ label: "3" })
  await click("Retry")
  await current("F4")
  await readyHands()
  await click("Loop this take")
  await key.down("f")
  await shot("29-retry")
  await key.up("f")
  await click("On Demand")
  await click(/The hidden line.*BPM/)
  await readyHands()
  await click("Hear it")
  await shot("27-demo", 1720)
  await click("Stop")
  await click("Studio settings")
  await field("Larger music").check()
  await click("Close")
  await click("Toggle hints")
  await click("Hand guide")
  await click("Keys only")
  await click("Done")
  await click("Hide shortcuts")
  await shot("28-large-score")
  await click("Save & return")
  await click("Studio settings")
  await click("How to play & credits")
  await page.getByText(/Created by Aaron Stovall/).waitFor()
  await shot("31-credits")
  assert.equal(captured.size, 34)
  assert.deepEqual(errors, [])
  console.log("Captured", captured.size, "screenshots in", directory)
} finally {
  try { await browser?.close() } finally { await server.close() }
}
