// node scripts/hand-study.mjs [--out before] [--quick] [--production]
// Isolated guest with a 37-key MIDI controller. Captures the live keyboard,
// including contact and skin shading, without touching a player's settings.
import { strict as assert } from "node:assert"
import { mkdir } from "node:fs/promises"
import { join } from "node:path"
import { parseArgs } from "node:util"
import { chromium } from "playwright"
import { createServer, preview } from "vite"

const { values: { out, quick, production } } = parseArgs({ options: {
  out: { type: "string", default: "current" }, quick: { type: "boolean" },
  production: { type: "boolean" },
} })
assert.match(out, /^[a-z0-9_-]+$/i)
const folder = join("release", "preview", "study", out)
await mkdir(folder, { recursive: true })
const server = production ? await preview({
  configFile: false,
  preview: { host: "127.0.0.1", port: 0, open: false },
}) : await createServer({
  server: { host: "127.0.0.1", open: false, watch: null, hmr: false },
})
let browser
try {
  if (!production) await server.listen(0)
  browser = await chromium.launch({ channel: "msedge", headless: true,
    args: ["--mute-audio", "--enable-unsafe-swiftshader"] })
  const page = await browser.newPage({ viewport: { width: 1580, height: 1090 } })
  page.setDefaultNavigationTimeout(120_000)
  const errors = []
  page.on("pageerror", err => errors.push(err.message))
  page.on("console", msg => {
    if (msg.type() === "error" && /THREE|WebGL|shader/i.test(msg.text())) errors.push(msg.text())
  })
  await page.addInitScript(() => {
    const input = { id: "piano", name: "Studio grand", open: async () => {}, close: async () => {} }
    Object.defineProperty(navigator, "requestMIDIAccess", {
      value: async () => ({ inputs: new Map([[input.id, input]]) }),
    })
    window.play = notes => {
      for (const pitch of notes) input.onmidimessage({ data: [pitch > 0 ? 144 : 128, Math.abs(pitch), 88] })
    }
  })
  const epoch = Date.now()
  await page.clock.install({ time: new Date(epoch) })
  await page.goto("http://127.0.0.1:" + server.httpServer.address().port)
  const click = name => page.getByRole("button", { name, exact: true }).click()
  const board = page.locator(".keyslot .overhead")
  const ready = () => board.locator('canvas[data-rendered="true"]').waitFor()
  await click("Play as a guest")
  await click("Free play")
  await click("Sound and MIDI")
  await click("Studio grand")
  await page.getByText("Connected to Studio grand", { exact: true }).waitFor()
  await click("Close")
  await click("Meet your piano")
  await click("Choose manually")
  await page.getByLabel("Lowest note", { exact: true }).selectOption("41")
  await page.getByLabel("Highest note", { exact: true }).selectOption("77")
  await click("Save keyboard")
  await click("Hide shortcuts")
  await page.mouse.move(2, 2)
  await ready()
  await page.evaluate(() => document.fonts.ready)
  await page.clock.pauseAt(new Date(epoch + 300000))
  const deck = board.locator(".deck")
  console.log(folder, await deck.boundingBox())
  let held = []
  async function play(notes, elapsed = 260) {
    await page.evaluate(pitches => window.play(pitches), [...held.map(n => -n), ...notes])
    held = notes
    await page.clock.fastForward(elapsed)
  }
  async function capture(name) {
    const { contacts, pressed, fingering } = await board.evaluate(e => ({ ...e.dataset }))
    for (const list of [contacts, pressed]) {
      assert.deepEqual(list ? list.split(",").map(Number).sort() : [], [...held].sort(), name)
    }
    console.log(name, fingering)
    await deck.screenshot({ path: join(folder, name + ".png") })
    assert.deepEqual(errors, [], name + " failed to render")
  }
  async function study(name, notes) {
    await play(notes)
    await capture(name)
    await play([])
  }
  const wide = [60, 64, 67, 72]
  const both = [48, 55, ...wide]
  await study("idle", [])
  await study("shared", wide)
  await study("occupied", both)
  if (!quick) {
    await study("octave", [60, 72])
    await study("mixed", [62, 66, 69])
    await study("cluster", [60, 61, 62, 63, 64])
    for (const n of [60, 62, 64, 65, 67, 69, 71, 72]) await study("scale-" + n, [n])
    await play([60, 64, 67], 32)
    await capture("attack")
    await page.clock.fastForward(230)
    await capture("held")
    await play([], 32)
    await capture("release")
    await page.clock.fastForward(75)
    await capture("lift")
    // New guides can finish loading asynchronously after a click. Let the
    // first requestAnimationFrame for each fresh canvas run on its own.
    await page.clock.resume()
    for (const guide of ["Julian", "Sofia"]) {
      await click("Hand guide")
      await click(guide)
      await click("Done")
      await page.mouse.move(2, 2)
      await ready()
      await study(guide.toLowerCase(), both)
    }
  }
} finally {
  await browser?.close()
  await server.close()
}
