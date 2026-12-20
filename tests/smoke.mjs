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
  // Vite's listen() substitutes its default dev port for zero. Ask the
  // underlying HTTP server to bind an available loopback port instead.
  const listening = once(server.httpServer, "listening")
  server.httpServer.listen(0, "127.0.0.1")
  await listening
  const address = server.httpServer.address()
  assert.ok(address && typeof address === "object")
  browser = await chromium.launch({ channel: "msedge", headless: true })
  // A fresh nonpersistent context keeps the test studio separate from user profiles.
  const context = await browser.newContext({ viewport: { width: 1440, height: 960 } })
  const page = await context.newPage()
  page.setDefaultTimeout(10_000)
  page.setDefaultNavigationTimeout(60_000)
  page.on("pageerror", error => errors.push(error.stack || error.message))

  const button = name => page.getByRole("button", { name, exact: typeof name === "string" })
  const click = name => button(name).click()
  const heading = name => page.getByRole("heading", { name, exact: true }).waitFor()
  const text = value => page.getByText(value, { exact: true }).waitFor()
  const current = pitch => page.getByRole("img", { name: new RegExp("Current, " + pitch + " ") }).waitFor()
  async function play(sequence) {
    for (const [key, pitch] of sequence) {
      await current(pitch)
      await page.keyboard.press(key)
    }
  }
  async function switchPlayer() {
    await click("Change player")
    await click("Switch player")
    await heading("Who’s at the piano?")
  }
  async function create(name) {
    await page.getByLabel("Player name").fill(name)
    await click("Enter the studio")
    await heading("Welcome, " + name + ".")
  }
  async function checkTake(matches) {
    await heading("What comes next")
    await page.getByText("What was measured", { exact: true }).click()
    await page.getByText(new RegExp(matches + " matching attacks · 0 other attacks")).waitFor()
  }

  await page.goto("http://127.0.0.1:" + address.port, { waitUntil: "domcontentloaded" })
  await click("Play as a guest")
  await heading("Welcome, Guest.")
  await click("Start lesson")
  await play([["a", "C4"]])
  await switchPlayer()
  await page.reload()
  await page.getByLabel("Player name").waitFor()
  assert.equal(await button(/Guest$/).count(), 0)

  await create("Mira")
  await heading("Your first visit starts here.")
  await click("Start lesson")
  await heading("Three little lights")
  await button("Right hand, suggested finger 1 on C4. Change guide").waitFor()
  await click("Hand guide")
  await click("Keys only")
  await click("Done")
  assert.equal(await button(/suggested finger/).count(), 0)
  await click("Hand guide")
  await click("Sofia")
  await click("Done")
  assert.equal(await page.locator(".overhead").getAttribute("data-skin"), "light")
  await button("Right hand, suggested finger 1 on C4. Change guide").waitFor()
  await play([["a", "C4"]])
  await button("Right hand, suggested finger 2 on D4. Change guide").waitFor()
  await click("Toggle hints")
  assert.equal(await button(/suggested finger/).count(), 0)
  await click("Toggle hints")
  await play([["s", "D4"], ["d", "E4"]])
  await current("D4")
  await click("Save & return")
  await page.reload()
  await click(/\bMira$/)
  await heading("Welcome back, Mira.")
  await click("Resume")
  await text(/My Course\s*\/\s*Bar 2 of 2/)
  await button("Right hand, suggested finger 2 on D4. Change guide").waitFor()
  assert.equal(await page.locator(".overhead").getAttribute("data-skin"), "light")
  await play([["s", "D4"], ["d", "E4"], ["a", "C4"]])
  await checkTake(6)
  await click("Play again")
  await current("C4")
  await click("Save & return")
  await heading("A longer sound")
  await click("Recent Lessons")
  await text("2 visits")
  assert.equal(await button(/Three little lights/).count(), 2)
  await click(/Three little lights.*Finished/)
  await checkTake(6)
  console.log("Guest, profile, reload, exact resume and replay history passed.")

  await switchPlayer()
  await click("Add a player")
  await create("Rowan")
  await click("Recent Lessons")
  await heading("A new diary.")
  assert.equal(await button(/Three little lights/).count(), 0)
  await switchPlayer()
  await click(/\bMira$/)
  await click("My Course")
  await click(/Two hands/)
  await click(/Across the page.*Start/)
  await play([["z", "C3"], ["x", "D3"], ["c", "E3"], ["x", "D3"]])
  await current("C4")
  await click("Save & return")
  await heading("Across the page")

  await click("On Demand")
  await click(/Reading & memory/)
  await click(/Musical reflexes/)
  await click(/Related lesson.*Three little lights/)
  await heading("Three little lights")
  await click("Close")
  await page.getByLabel("Search the library").fill("Paper lanterns")
  await click(/Paper lanterns.*68 BPM/)
  await heading("Paper lanterns")
  const firstHalf = [["a", "C4"], ["d", "E4"], ["g", "G4"], ["f", "F4"]]
  const ending = [["d", "E4"], ["s", "D4"], ["d", "E4"], ["a", "C4"]]
  await play(firstHalf)
  await current("E4")
  await click("Save & return")
  await heading("Across the page")
  await click(/Paper lanterns.*Bar 3 of 4/)
  await heading("Next up, E4.")
  await click("Resume at bar 3")
  await play(ending)
  await checkTake(8)
  console.log("Profile isolation, course bookmark, studio link and resumed waltz passed.")

  await click("Perform from bar 1")
  assert.equal(await page.getByLabel("Recital piece").inputValue(), "1R")
  await click("Take the stage")
  await heading("Grand gala")
  // Use a controlled browser clock for the three-beat count, all eight attacks,
  // the held ending and the silence before the audience responds.
  const now = Date.now()
  await page.clock.install({ time: new Date(now) })
  await page.clock.pauseAt(new Date(now + 2000))
  await click("Begin when ready")
  await text("Count in · 1 of 3")
  const waltz = [...firstHalf, ...ending]
  const beats = [1, 1, 1, 3, 1, 1, 1, 3]
  await page.clock.runFor(2650)
  for (const [i, [key, note]] of waltz.entries()) {
    await current(note)
    await page.keyboard.down(key)
    const duration = Math.round(beats[i] * 60_000 / 68)
    if (i === waltz.length - 1) {
      await page.clock.runFor(duration + 20)
      await text("Release when ready")
      await page.keyboard.down("Space")
      await page.keyboard.up(key)
      await page.clock.runFor(1800)
      await text("Release the sustain pedal.")
      await page.keyboard.up("Space")
    } else {
      await page.clock.runFor(duration - 50)
      await page.keyboard.up(key)
      await page.clock.runFor(50)
    }
  }
  await text("Let the last note fade.")
  await page.clock.runFor(1501)
  await page.clock.resume()
  await click("Review")
  await checkTake(8)
  await click("Back to Home")
  await heading("Across the page")
  await click("Resume")
  await text(/My Course\s*\/\s*Bar 2 of 2/)
  await current("C4")
  await click("Recent Lessons")
  assert.equal(await button(/Paper lanterns.*Finished/).count(), 2)
  assert.equal(await button(/Paper lanterns.*Grand gala/).count(), 1)
  assert.deepEqual(errors, [])
  console.log("Fresh gala, held release, review and preserved guided position passed.")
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
