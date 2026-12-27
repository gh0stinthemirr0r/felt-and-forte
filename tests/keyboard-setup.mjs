// Run with node tests/keyboard-setup.mjs. The browser profile and MIDI ports
// are private to the test. No microphone, real keyboard or player data needed.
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
  browser = await chromium.launch({ channel: "msedge", headless: true, args: ["--mute-audio"] })
  const context = await browser.newContext({ viewport: { width: 1440, height: 930 } })
  await context.addInitScript(() => {
    const inputs = new Map()
    window.testPorts = (...names) => {
      inputs.clear()
      for (const name of names) inputs.set(name, {
        name, id: name, connection: "closed", onmidimessage: null,
        async open() { this.connection = "open"; return this },
        async close() { this.connection = "closed"; return this },
      })
    }
    window.testPorts("Stage piano")
    Object.defineProperty(navigator, "requestMIDIAccess", { value: async () => ({ inputs }) })
    Object.defineProperty(navigator.permissions, "query", { value: async ({ name }) =>
      ({ state: name === "midi" ? "granted" : "denied" }) })
    window.sendTestMidi = messages => {
      const connected = [...inputs.values()].filter(input => input.connection === "open" && input.onmidimessage)
      if (connected.length !== 1) throw Error("Expected exactly one open MIDI port")
      for (const bytes of messages) connected[0].onmidimessage({ data: Uint8Array.from(bytes) })
    }
  })

  const page = await context.newPage()
  page.setDefaultTimeout(15_000)
  page.setDefaultNavigationTimeout(60_000)
  page.on("pageerror", error => errors.push(error.stack || error.message))
  const button = name => page.getByRole("button", { name, exact: typeof name === "string" })
  const click = name => button(name).click()
  const send = (...messages) => page.evaluate(events => window.sendTestMidi(events), messages)
  const down = note => [0x90, note, 85]
  const up = note => [0x80, note, 0]
  const select = (name, value) => page.getByLabel(name, { exact: true }).selectOption(String(value))
  const main = ".keyslot:not(.detail) .overhead"
  const board = page.locator(main)
  const detail = page.locator(".keyslot.detail .overhead")
  const setup = page.locator("dialog .meet")
  const preview = setup.locator(".mini i")

  async function checkRange(low, high) {
    await board.locator('canvas[data-rendered="true"]').first().waitFor()
    await board.locator('[data-midi="' + low + '"]').waitFor()
    const notes = await board.locator("[data-midi]").evaluateAll(keys =>
      keys.map(key => Number(key.dataset.midi)).sort((a, b) => a - b))
    assert.deepEqual(notes, Array.from({ length: high - low + 1 }, (_, i) => i + low))
  }
  async function contacts(...notes) {
    await page.waitForFunction(({ main, expected }) => {
      const board = document.querySelector(main)
      if (!board) return false
      const sorted = values => values.map(Number).sort((a, b) => a - b).join(",")
      const matches = raw => raw === "" ? !expected : !!raw && sorted(raw.split(",")) === expected
      const pressed = [...board.querySelectorAll('[data-midi][aria-pressed="true"]')]
      return matches(board.dataset.contacts) && matches(board.dataset.pressed)
        && sorted(pressed.map(key => key.dataset.midi)) === expected
    }, { main, expected: notes.join(",") })
  }
  async function switchPlayer() {
    await click("Change player")
    await click("Switch player")
    await button("Play as a guest").waitFor()
  }
  async function reconnect(player) {
    await click(player)
    await page.getByText("MIDI in", { exact: true }).waitFor()
  }
  async function learn(low, high) {
    await click("Meet your piano")
    await click("Play the ends")
    await send(down(low), up(low), down(high), up(high))
    assert.equal(await preview.count(), high - low + 1)
    await click("Save keyboard")
  }

  await page.goto("http://127.0.0.1:" + server.httpServer.address().port, { waitUntil: "domcontentloaded" })
  await page.getByLabel("Player name").fill("Mira")
  await click("Enter the studio")
  await click("Meet your piano")
  await setup.waitFor()
  assert.ok(await button("Save keyboard").isDisabled())
  await send(down(127), up(127))
  await setup.getByText(/highest MIDI note/).waitFor()
  await send(down(60), up(60), down(59), up(59))
  await setup.getByText(/Play a higher note/).waitFor()
  assert.ok(await button("Save keyboard").isDisabled())
  await click("Start over")
  await send(down(31), up(31), [0x90, 65, 0], [0xb0, 64, 127], [0xb0, 64, 0], up(91))
  assert.ok(await button("Save keyboard").isDisabled())
  await send(down(91), up(91), down(93), up(93))
  assert.equal(await preview.count(), 61)
  assert.equal(await setup.locator(".result strong").innerText(), "61 keys · G1–G6")
  await click("Save keyboard")
  await click("Free play")
  await checkRange(31, 91)
  await contacts()
  await send(down(31), down(91))
  await contacts(31, 91)
  await send(up(31), up(91), down(30))
  await page.getByText(/is outside 61 keys/).waitFor()
  await contacts()
  await checkRange(31, 91)
  await send(up(30), down(60), [0xb0, 64, 127], up(60))
  await board.locator('[data-midi="60"].ring').waitFor()
  await contacts()
  await send([0xb0, 64, 0])
  await board.locator('[data-midi="60"].ring').waitFor({ state: "detached" })
  console.log("Shifted keyboard calibration, validation, hand contacts and sustain passed.")

  await click("Home")
  await click("Start lesson")
  await checkRange(31, 91)
  await board.locator('[data-midi="60"][data-target="true"]').waitFor()
  await click("Magnify passage")
  await detail.waitFor()
  await send(down(61))
  await contacts(61)
  await page.getByText(/One key to the left/).waitFor()
  for (const view of [board, detail]) {
    await view.locator('[data-midi="61"][data-feedback="wrong"]').waitFor()
    await view.locator('[data-midi="60"][data-target="true"]').waitFor()
  }
  await send(up(61), down(60))
  await contacts(60)
  for (const view of [board, detail]) {
    await view.locator('[data-midi="60"][data-feedback="right"]').waitFor()
  }
  await send(up(60))
  await page.getByRole("img", { name: /Current, D4 / }).waitFor()
  await checkRange(31, 91)
  console.log("Practice corrections, synchronized magnifier, hand contacts and score advance passed.")

  await page.reload({ waitUntil: "domcontentloaded" })
  await reconnect(/Mira$/)
  await click("Free play")
  await checkRange(31, 91)
  await send(down(91))
  await contacts(91)
  await send(up(91))
  await switchPlayer()
  await reconnect("Play as a guest")
  await learn(12, 108)
  await click("Free play")
  for (const [low, high] of [[12, 108], [0, 127]]) {
    if (low === 0) await learn(low, high)
    await checkRange(low, high)
    await send(down(low), down(high))
    await contacts(low, high)
    await send(up(low), up(high))
    await contacts()
  }
  await switchPlayer()
  await reconnect(/Mira$/)
  await click("Free play")
  await checkRange(31, 91)
  console.log("Automatic reconnect, extended instruments, MIDI zero and guest restore passed.")

  await switchPlayer()
  await page.evaluate(() => window.testPorts())
  await click(/Mira$/)
  await click("Meet your piano")
  await setup.waitFor()
  assert.equal(await button("Play the ends").count(), 0)
  for (const size of [25, 32, 37, 49, 61, 73, 76, 88, 97]) {
    await select("Keyboard size", size)
    assert.equal(await preview.count(), size)
  }
  await select("Keyboard size", "custom")
  await select("Lowest note", 109)
  assert.ok(await button("Save keyboard").isDisabled())
  await select("Lowest note", 37)
  await select("Highest note", 85)
  await click("Save keyboard")
  await click("Free play")
  await checkRange(37, 85)
  await page.keyboard.down("a")
  await contacts(60)
  await page.keyboard.up("a")
  await contacts()

  await page.evaluate(() => window.testPorts("Portable piano", "Stage piano"))
  await click("Sound and MIDI")
  await click("Portable piano")
  await page.getByText("Connected to Portable piano", { exact: true }).waitFor()
  await page.getByRole("dialog").getByRole("button", { name: "Meet your piano" }).click()
  await click("Choose manually")
  await select("Keyboard size", 76)
  await click("Save keyboard")
  await checkRange(28, 103)
  for (const [name, low, high] of [["Stage piano", 31, 91], ["Portable piano", 28, 103]]) {
    await click("Sound and MIDI")
    await click(name)
    await page.getByText("Connected to " + name, { exact: true }).waitFor()
    await click("Close")
    await checkRange(low, high)
    await send(down(low), down(high))
    await contacts(low, high)
    await send(up(low), up(high))
  }
  await switchPlayer()
  await reconnect(/Mira$/)
  await click("Free play")
  await checkRange(28, 103)
  await click("Sound and MIDI")
  await click("Disconnect input")
  await click("Close")
  await checkRange(37, 85)
  assert.deepEqual(errors, [])
  console.log("Manual presets, black endpoints, per-device recall and manual fallback passed.")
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
