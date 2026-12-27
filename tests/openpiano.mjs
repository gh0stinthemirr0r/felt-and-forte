// Run after npm run build. Exercise the shipped WebGL renderer and MIDI
// bridge in an isolated guest session with no physical keyboard attached.
import { strict as assert } from "node:assert"
import { readFile } from "node:fs/promises"
import { chromium } from "playwright"
import { preview } from "vite"

const server = await preview({ configFile: false, preview: { host: "127.0.0.1", port: 0, open: false } })
let browser
const errors = []
try {
  const origin = "http://127.0.0.1:" + server.httpServer.address().port
  browser = await chromium.launch({ channel: "msedge", headless: true, args: ["--mute-audio"] })
  const page = await browser.newPage({ viewport: { width: 1440, height: 940 } })
  page.setDefaultTimeout(15_000)
  const handPath = "/art/openpiano/hand.dat"
  let mesh
  page.on("response", r => {
    if (r.url() === origin + handPath) mesh = r
  })
  page.on("pageerror", e => errors.push(e.stack || e.message))
  // Three.js can report shader failures in the console without throwing.
  page.on("console", entry => {
    if (entry.type() === "error" || /GL_INVALID|WebGLProgram: Shader Error/i.test(entry.text())) {
      errors.push(entry.text())
    }
  })
  await page.addInitScript(() => {
    const input = {
      name: "Test keyboard",
      async open() { this.connection = "open" },
      async close() { this.connection = "closed" },
    }
    Object.defineProperty(navigator, "requestMIDIAccess", {
      value: async () => ({ inputs: new Map([["test", input]]) }),
    })
    window.sendMidi = bytes => {
      if (input.connection !== "open") throw Error("Expected an open MIDI port")
      input.onmidimessage({ data: Uint8Array.from(bytes) })
    }
  })
  const click = name => page.getByRole("button", { name, exact: true }).click()
  const board = page.locator(".keyslot:not(.detail) .overhead")
  const detail = page.locator(".keyslot.detail .overhead")
  const hands = view => view.locator('.stage canvas[data-rendered="true"][data-engine="openpiano"]')
  const send = (...messages) => page.evaluate(list => list.forEach(window.sendMidi), messages)
  const down = (note, velocity = 76) => [0x90, note, velocity]
  const up = note => [0x80, note, 0]

  // A successful GPU submission alone does not prove a hand remains
  // visible once the animation clock sleeps. Check opaque skin pixels
  // in both halves and exclude the translucent keyboard shadows.
  async function visibleHands() {
    const counts = await hands(board).evaluate(canvas => {
      const gl = canvas.getContext("webgl2")
      const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight
      const pixels = new Uint8Array(w*h*4)
      gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
      const regions = [0,0]
      for(let i=0;i<pixels.length;i+=4){
        if(pixels[i+3]>245 && pixels[i]>pixels[i+1]+12 && pixels[i]>65)
          regions[Number((i/4)%w >= w/2)]++
      }
      return regions
    })
    assert.ok(counts.every(n=>n>250), "Missing settled hand pixels: "+counts)
  }

  // After Svelte flushes the MIDI event, every visible contact must match a
  // physical press. A sustained note must disappear from the hands immediately.
  async function check(view, notes) {
    const actual = await view.evaluate(el => ({
      keys: [...el.querySelectorAll('[data-midi][aria-pressed="true"]')].map(key => Number(key.dataset.midi)),
      contacts: el.dataset.contacts.split(",").filter(Boolean).map(Number).sort((a, b) => a - b),
    }))
    assert.deepEqual(actual, { keys: notes, contacts: notes })
  }

  // Look at real rendered pixels, independently of the UI's contact labels.
  // Composite the transparent canvas over green to exclude the piano and
  // CSS key animation. Each outer tenth must gain a hand on a wide jump.
  async function edges() {
    const png = await hands(board).screenshot({
      style: ".stage canvas { background: lime !important; filter: none !important }",
    })
    return page.evaluate(async encoded => {
      const bytes = Uint8Array.from(atob(encoded), c => c.charCodeAt(0))
      const image = await createImageBitmap(new Blob([bytes], { type: "image/png" }))
      const ctx = new OffscreenCanvas(200, 60).getContext("2d")
      ctx.drawImage(image, 0, 0, 200, 60)
      image.close()
      return [0, 180].map(x => {
        const pixels = ctx.getImageData(x, 0, 20, 60).data
        let count = 0
        for (let i = 0; i < pixels.length; i += 4) if (pixels[i] > pixels[i + 1]) count++
        return count
      })
    }, png.toString("base64"))
  }

  await page.goto(origin)
  await click("Play as a guest")
  await click("Sound and MIDI")
  await click("Test keyboard")
  await page.getByText("Connected to Test keyboard", { exact: true }).waitFor()
  await click("Close")
  await click("Free play")
  await hands(board).waitFor()
  assert.ok(mesh?.ok(), "OpenPiano mesh must load from the local bundle")
  assert.ok((await mesh.body()).equals(await readFile(new URL("../public" + handPath, import.meta.url))))
  assert.equal(await board.locator("[data-midi]").count(), 61)
  await check(board, [])
  await visibleHands()
  const rest = await edges()
  await send(down(38, 35), down(93, 108))
  await check(board, [38, 93])
  const deadline = Date.now() + 5000
  let active
  do {
    active = await edges()
    if (active.every((count, i) => count > rest[i] + 25)) break
    assert.ok(Date.now() < deadline, "Hands did not follow both jumps. Edge pixels " + rest + " -> " + active)
  } while (true)
  await send([0xb0, 123, 0])
  await check(board, [])

  const spread = [48,55,60,64,67,72]
  await send(...spread.map(n=>down(n,88)))
  await check(board,spread)
  assert.equal(await board.getAttribute("data-fingering"),"L5=48 L2=55 L1=60 R1=64 R2=67 R5=72")
  await send(...spread.map(up))
  await check(board,[])

  await send(down(55), down(61), down(65), down(68))
  await click("Magnify passage")
  await hands(detail).waitFor()
  await page.setViewportSize({ width: 1130, height: 790 })
  for (const view of [board, detail]) await check(view, [55, 61, 65, 68])
  assert.equal(await detail.getAttribute("data-fingering"), await board.getAttribute("data-fingering"))
  await send([0xb0, 64, 127], up(55), down(61, 0), up(65), up(68))
  for (const view of [board, detail]) {
    await check(view, [])
    assert.equal(await view.locator("[data-midi].ring").count(), 4)
  }
  await send([0xb0, 64, 0])
  await click("Hide magnifier")

  // Release and restrike within one frame while another note stays held.
  await send(down(48), down(60))
  for (const n of [60, 61, 62, 63, 64, 65, 66]) {
    await send(up(n), down(n, 112), up(n), down(n + 1, 42))
    await check(board, [48, n + 1])
  }
  await send([0xb0, 120, 0])
  await check(board, [])
  await click("Studio settings")
  await page.getByRole("checkbox", { name: "Reduced motion" }).check()
  await click("Close")
  await click("Hand guide")
  await click("Sofia")
  await hands(page.locator("dialog .overhead")).waitFor()
  await click("Done")
  await hands(board).waitFor()
  await send(down(21), down(108))
  assert.equal(await board.locator("[data-midi]").count(), 88)
  await check(board, [21, 108])
  await board.locator('[data-midi="108"][data-dip]').waitFor()
  await visibleHands()
  await send(up(21), up(108))
  await check(board, [])
  await board.locator("[data-dip]").first().waitFor({ state: "detached" })
  // Losing the WebGL context while a key is down must release the 3D
  // view's transforms without swallowing MIDI in the keys-only fallback.
  await send(down(60))
  const key = board.locator('[data-midi="60"]')
  await board.locator('[data-midi="60"][data-dip]').waitFor()
  await hands(board).evaluate(canvas => canvas.getContext("webgl2").getExtension("WEBGL_lose_context").loseContext())
  await board.getByText("3D unavailable · Keys only").waitFor()
  assert.equal(await key.evaluate(el => el.style.getPropertyValue("--key-scale")), "")
  assert.equal(await key.getAttribute("aria-pressed"), "true")
  await click("Retry hands")
  await hands(board).waitFor()
  await board.locator('[data-midi="60"][data-dip]').waitFor()
  await check(board, [60])
  await visibleHands()
  await send(up(60))
  assert.equal(await key.getAttribute("aria-pressed"), "false")
  assert.deepEqual(errors, [])
  console.log("OpenPiano mesh, hand movement, MIDI contacts, pedal, reset and synchronized views passed.")
} catch (error) {
  if (errors.length) console.error(errors)
  throw error
} finally {
  await browser?.close()
  await server.close()
}
