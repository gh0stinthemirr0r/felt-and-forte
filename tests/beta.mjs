// Run after npm run build. Verify the actual production bundle in a fresh
// profile, including restart and two tabs sharing one browser studio.
import { strict as assert } from "node:assert"
import { chromium } from "playwright"
import { preview } from "vite"

const server = await preview({ preview: { host: "127.0.0.1", port: 0, open: false } })
let browser
const problems = []

try {
  const address = server.httpServer.address()
  assert.ok(address && typeof address === "object")
  const origin = "http://127.0.0.1:" + address.port
  browser = await chromium.launch({ channel: "msedge", headless: true, args: ["--mute-audio"] })
  const context = await browser.newContext({ viewport: { width: 1024, height: 720 } })
  context.setDefaultTimeout(15_000)
  context.setDefaultNavigationTimeout(60_000)
  // Simulate a machine without MIDI access. The sound controls still work.
  await context.addInitScript(() => {
    Object.defineProperty(navigator, "requestMIDIAccess", { value: undefined })
  })
  context.on("page", p => p.on("pageerror", error => problems.push(error.message)))
  context.on("response", r => {
    if (r.status() >= 400) problems.push(r.status() + " " + r.url())
  })
  await context.route("**/*", route => {
    const url = new URL(route.request().url())
    if (url.origin === origin || !/^https?:$/.test(url.protocol)) return route.continue()
    problems.push("External request to " + url.origin)
    return route.abort()
  })

  const page = await context.newPage()
  const button = name => page.getByRole("button", { name, exact: typeof name === "string" })
  const click = name => button(name).click()
  const check = name => page.getByRole("checkbox", { name, exact: true })
  const slider = name => page.getByRole("slider", { name, exact: true })
  const current = note => page.getByRole("img", { name: new RegExp("Current, " + note + " ") }).waitFor()
  const choose = async () => {
    await click("Change player")
    await click("Switch player")
    await page.getByRole("heading", { name: "Who’s at the piano?" }).waitFor()
  }
  const verifyTone = async (hammer, resonance) => {
    assert.equal(await slider("Hammer noise").getAttribute("aria-valuetext"), hammer)
    assert.equal(await slider("Sustain resonance").getAttribute("aria-valuetext"), resonance)
  }

  await page.goto(origin, { waitUntil: "domcontentloaded" })
  await page.getByLabel("Player name").fill("Iris")
  await click("Enter the studio")
  await click("Studio settings")
  const hammers = button("Exposed hammers")
  assert.equal(await hammers.getAttribute("aria-pressed"), "false")
  await hammers.click()
  await check("Reduced motion").check()
  await check("Larger music").check()
  await click("Close")
  await click("Sound and MIDI")
  await verifyTone("24%", "20%")
  await slider("Hammer noise").press("Home")
  await slider("Sustain resonance").press("End")
  await verifyTone("Off", "100%")
  await click("Close")
  await page.reload()
  await click(/Iris$/)
  await click("Free play")
  assert.equal(await hammers.getAttribute("aria-pressed"), "true")
  await page.locator(".overhead.reduced canvas.hammers").waitFor()

  await choose()
  await click("Play as a guest")
  await click("Studio settings")
  assert.equal(await hammers.getAttribute("aria-pressed"), "false")
  assert.equal(await check("Larger music").isChecked(), false)
  await check("Reduced motion").uncheck()
  await click("Close")
  await click("Sound and MIDI")
  await verifyTone("Off", "100%")
  await slider("Hammer noise").press("End")
  await slider("Sustain resonance").press("Home")
  await verifyTone("100%", "Off")
  await click("Close")
  await choose()
  await click(/Iris$/)
  await click("Studio settings")
  assert.equal(await check("Reduced motion").isChecked(), true)
  assert.equal(await check("Larger music").isChecked(), true)
  await click("Close")
  await click("Sound and MIDI")
  await verifyTone("Off", "100%")
  await click("Close")
  console.log("Production settings, independent sound levels and guest rollback passed.")

  await click("Start lesson")
  await current("C4")
  await page.keyboard.press("a")
  await current("D4")
  const time = Date.now()
  await page.clock.install({ time: new Date(time) })
  await page.clock.pauseAt(new Date(time + 1000))
  await click("Hear it")
  await page.clock.runFor(100)
  await current("C4")
  const board = page.locator(".overhead")
  assert.equal(await board.getAttribute("data-pressed"), "60")
  await click("Stop")
  await page.clock.runFor(1500)
  await current("D4")
  assert.equal(await board.getAttribute("data-pressed"), "")
  await click("Hear it")
  await page.clock.runFor(12_000)
  await current("D4")
  await button("Hear it").waitFor()
  assert.equal(await board.getAttribute("data-pressed"), "")
  await page.clock.resume()
  await click("Save & return")
  await page.reload()
  await click(/Iris$/)
  await click("Resume")
  await current("D4")
  console.log("Interrupted and complete demonstrations preserved the played position after restart.")

  // Keep this page open on its old revision while another tab saves.
  const writer = await context.newPage()
  await writer.goto(origin, { waitUntil: "domcontentloaded" })
  await writer.getByRole("button", { name: /Iris$/ }).click()
  await writer.getByRole("button", { name: "Studio settings" }).click()
  await writer.getByRole("checkbox", { name: "Larger music" }).uncheck()
  await writer.getByRole("button", { name: "Close", exact: true }).click()
  await writer.close()
  await click("Toggle hints")
  await page.getByRole("alert").filter({ hasText: "Changed in another window" }).waitFor()
  await page.reload()
  await click(/Iris$/)
  await click("Studio settings")
  assert.equal(await check("Larger music").isChecked(), false)
  console.log("Stale browser writes were rejected without overwriting the newer settings.")
  assert.deepEqual(problems, [])
} catch (error) {
  if (problems.length) console.error(problems)
  throw error
} finally {
  try { await browser?.close() } finally { await server.close() }
}
