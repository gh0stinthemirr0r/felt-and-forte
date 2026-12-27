// Exercise the shipped UI without using a real MIDI input or player data.
// Run after npm run build. Add --screenshots to refresh the illustrated tour.
import { strict as assert } from "node:assert"
import { fileURLToPath } from "node:url"
import { chromium } from "playwright"
import { preview } from "vite"

const server = await preview({ configFile: false, preview: { host: "127.0.0.1", port: 0, open: false } })
let browser
try {
  browser = await chromium.launch({ channel: "msedge", headless: true, args: ["--mute-audio"] })
  const normal = { width: 1440, height: 930 }
  const page = await browser.newPage({ viewport: normal })
  page.setDefaultTimeout(20_000)
  const problems = []
  page.on("pageerror", e => problems.push(e.message))
  await page.addInitScript(() => Object.defineProperty(navigator, "requestMIDIAccess", { value: undefined }))
  const button = name => page.getByRole("button", { name, exact: true })
  const click = name => button(name).click()
  const select = (name, n) => page.getByLabel(name, { exact: true }).selectOption(String(n))
  const board = page.locator(".keyslot:not(.detail) .overhead")
  const close = page.locator(".keyslot.detail .overhead")
  const key = (view, n) => view.locator('[data-midi="' + n + '"]')
  // CSS can expose the new keys a frame before ResizeObserver updates the
  // camera. Wait for each stage to use the width of the new keyboard.
  const layoutReady = async () => {
    await page.waitForFunction(() => {
      const stages = [...document.querySelectorAll(".keyslot .overhead .stage")]
      return stages.length > 0 && stages.every(stage => {
        const span = parseFloat(getComputedStyle(stage).getPropertyValue("--span"))
        const face = parseFloat(stage.style.getPropertyValue("--face"))
        return face > 0 && Math.abs(face * span - stage.clientWidth) < 0.5
      })
    })
    await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))))
  }
  const current = async note => {
    try {
      await page.getByRole("img", { name: new RegExp("Current, " + note + " ") }).waitFor()
    } catch (error) {
      console.error("Expected", note, "in", await page.locator(".score svg").getAttribute("aria-label"))
      console.error("Range", await page.locator(".range-report").allTextContents(), "Page errors", problems)
      throw error
    }
  }
  const range = async (low, high) => {
    await click("Meet your piano")
    await select("Lowest note", low)
    await select("Highest note", high)
    await click("Save keyboard")
    assert.equal(await board.locator("[data-midi]").count(), high - low + 1)
  }
  const capture = async name => {
    if (!process.argv.includes("--screenshots")) return
    await page.locator(".toast").waitFor({ state: "detached" })
    await page.mouse.move(2, 3)
    await page.evaluate(() => document.fonts.ready)
    await page.waitForTimeout(500)
    await page.screenshot({ path: fileURLToPath(new URL("../media/screenshots/" + name + ".png", import.meta.url)) })
  }
  await page.goto("http://127.0.0.1:" + server.httpServer.address().port)
  await click("Play as a guest")
  await click("Meet your piano")
  await page.getByLabel("Keyboard size", { exact: true }).selectOption({ label: "61 keys · G1–G6" })
  assert.equal(await page.getByLabel("Lowest note", { exact: true }).inputValue(), "31")
  assert.equal(await page.getByLabel("Highest note", { exact: true }).inputValue(), "91")
  await select("Keyboard size", 61)
  await capture("32-keyboard-setup")
  await click("Save keyboard")
  await click("Start lesson")
  await board.locator('canvas[data-rendered="true"]').waitFor()
  assert.equal(await board.locator("[data-midi]").count(), 61)
  await current("C4")
  await page.keyboard.down("s")
  await page.locator(".correction").waitFor()
  assert.match(await page.locator(".cue").innerText(), /D4.*C4.*2 keys to the left/)
  await capture("33-live-correction")
  await page.keyboard.up("s")
  await current("C4")

  const split = page.getByRole("slider", { name: "Resize score and piano" })
  const height = async () => (await page.locator(".lesson-paper").boundingBox()).height
  const start = await height()
  await split.press("ArrowDown")
  assert.ok(await height() > start)
  await split.press("Home")
  assert.equal(await height(), start)
  const box = await split.boundingBox()
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width / 2, box.y - 35)
  await page.mouse.up()
  assert.ok(await height() < start)
  await split.dblclick()
  assert.equal(await height(), start)

  await click("Magnify passage")
  await click("Full screen")
  await button("Exit full screen").waitFor()
  await page.locator(".heading h1").click()
  await close.locator('canvas[data-rendered="true"]').waitFor()
  await page.keyboard.down("a")
  for (const view of [board, close]) {
    assert.equal(await key(view, 60).getAttribute("data-feedback"), "right")
    assert.equal(await view.getAttribute("data-fingering"), "R1=60")
  }
  await capture("34-passage-magnifier")
  await page.keyboard.up("a")
  await current("D4")
  await page.keyboard.press("Escape")
  await button("Full screen").waitFor()
  await current("D4")
  for (const viewport of [normal, { width: 1280, height: 720 }, { width: 800, height: 610 }]) {
    await page.setViewportSize(viewport)
    await page.waitForFunction(() => document.body.scrollHeight <= innerHeight + 1)
    assert.ok((await key(close, 62).boundingBox()).width > (await key(board, 62).boundingBox()).width * 1.25)
    assert.equal(await board.locator("[data-midi]").count(), 61)
    const tools = await page.locator(".tools").boundingBox()
    assert.ok(tools.y + tools.height <= viewport.height)
    assert.ok((await key(board, 36).boundingBox()).x >= 0)
    const highest = await key(board, 96).boundingBox()
    assert.ok(highest.x + highest.width <= viewport.width)
  }
  console.log("Real-time correction, score resizing, synchronized close-up and full screen passed.")

  await page.setViewportSize(normal)
  await click("Hide magnifier")
  await range(48, 59)
  await page.getByText(/Play 1 octave lower/).waitFor()
  await current("D3")
  await page.locator(".heading h1").click()
  await capture("36-octave-adjustment")
  await page.keyboard.press("s")
  await page.getByText(/is outside 12 keys/).waitFor()
  await current("D3")
  // A full demo can finish while a software renderer is still drawing a few
  // frames. Keep it on the opening note until we have actually stopped it.
  const time = Date.now()
  await page.clock.install({ time: new Date(time) })
  await page.clock.pauseAt(new Date(time + 1000))
  await click("Hear it")
  await page.clock.runFor(100)
  await board.locator('[data-midi="48"].demo').waitFor()
  assert.equal(await board.locator("[data-feedback]").count(), 0)
  await click("Stop")
  await button("Hear it").waitFor()
  await board.locator(".demo").waitFor({ state: "detached" })
  await current("D3")
  await page.clock.resume()
  await page.keyboard.press("x")
  await current("E3")
  await range(60, 61)
  assert.ok(await button("Hear it").isDisabled())
  assert.ok(await button("Keep time").isDisabled())
  await current("E4")
  await click("Use virtual 88 for this take")
  await page.getByText("Virtual 88 · Original score", { exact: true }).waitFor()
  await current("E4")
  assert.equal(await board.locator("[data-midi]").count(), 88)
  await click("Home")
  await click("Free play")
  assert.equal(await board.locator("[data-midi]").count(), 2)
  await range(21, 108)
  await page.waitForFunction(() => document.querySelector(".fallboard").offsetHeight > 0)
  await layoutReady()
  const c = await key(board, 60).boundingBox()
  assert.ok(c.height < c.width * 8, "Full-size keys must keep piano proportions in a tall window: " + JSON.stringify(c))
  await click("Exposed hammers")
  await click("Magnify passage")
  await close.locator('canvas[data-rendered="true"]').waitFor()
  const strike = async (note, view) => {
    await layoutReady()
    const box = await key(view, note).boundingBox()
    await page.mouse.move(box.x + box.width / 2, box.y + box.height * .86)
    await page.mouse.down()
    await board.locator('[data-midi="' + note + '"].on').waitFor()
    await close.locator('[data-midi="' + note + '"].on').waitFor()
    await page.mouse.up()
    await board.locator(".on").waitFor({state:"detached"})
  }
  await strike(108, board)
  await strike(107, close)
  await strike(21, board)
  assert.equal(await board.locator("[data-midi]").count(), 88)
  console.log("Octave changes, demo, virtual fallback, saved range and playable edge-to-edge zoom passed.")
  assert.deepEqual(problems, [])
} finally {
  await browser?.close()
  await server.close()
}
