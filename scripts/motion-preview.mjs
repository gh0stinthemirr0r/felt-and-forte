// Run npm run build, then node scripts/motion-preview.mjs [--out motion].
// Uses Edge, the production bundle and an FFmpeg build with libx264.
// Set FFMPEG to the executable path if it isn't on PATH.
import { strict as assert } from "node:assert"
import { spawn } from "node:child_process"
import { once } from "node:events"
import { mkdir, rename, rm } from "node:fs/promises"
import { join } from "node:path"
import { parseArgs } from "node:util"
import { chromium } from "playwright"
import { preview } from "vite"

const { values: { out } } = parseArgs({ options: { out: { type: "string", default: "motion" } } })
assert.match(out, /^[a-z0-9_-]+$/i)
const folder = join("release", "preview")
const target = join(folder, out + ".mp4")
const scratch = join(folder, out + "-" + process.pid + ".tmp.mp4")
await mkdir(folder, { recursive: true })

// At 60 frames per second each scale note arrives 100 ms after the previous
// one, overlapping for 33 ms. Hold common tones through the chord changes.
const fps = 60, frames = 360
const messages = Array.from({ length: frames }, () => [])
function key(pitch, start, end, velocity) {
  messages[start].push([144, pitch, velocity])
  messages[end].unshift([128, pitch, 0])
}
const run = [60, 62, 64, 65, 67, 69, 71, 72, 71, 69, 67, 65, 64, 62, 60]
run.forEach((pitch, i) => key(pitch, 15 + 6 * i, i === 14 ? 117 : 23 + 6 * i, 73 + pitch - 60))
key(48, 7, 117, 57)
key(55, 7, 117, 63)
key(60, 135, 207, 79)
key(64, 135, 171, 81)
key(67, 135, 171, 87)
key(48, 135, 171, 59)
key(53, 171, 207, 64)
key(65, 171, 207, 77)
key(69, 171, 207, 79)
key(55, 207, 243, 60)
key(59, 207, 243, 75)
key(62, 207, 243, 78)
key(67, 207, 273, 80)
key(48, 243, 273, 62)
key(60, 243, 273, 78)
key(64, 243, 273, 81)
const final = [48, 55, 60, 64, 67, 72]
final.forEach((pitch, i) => key(pitch, 292, 339, 69 + i * 3))

const server = await preview({ configFile: false, preview: { host: "127.0.0.1", port: 0, open: false } })
let browser, encoder, done
try {
  browser = await chromium.launch({ channel: "msedge", headless: true,
    args: ["--mute-audio", "--enable-unsafe-swiftshader"] })
  const page = await browser.newPage({ viewport: { width: 1580, height: 1090 } })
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
    window.playFrame = packets => {
      for (const data of packets) input.onmidimessage({ data: Uint8Array.from(data) })
    }
  })
  const epoch = Date.now()
  await page.clock.install({ time: new Date(epoch) })
  await page.goto("http://127.0.0.1:" + server.httpServer.address().port)
  const click = name => page.getByRole("button", { name, exact: true }).click()
  const board = page.locator(".keyslot .overhead")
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
  await board.locator('canvas[data-engine="openpiano"]').waitFor()
  await page.evaluate(() => document.fonts.ready)
  await page.clock.pauseAt(new Date(epoch + 300000))
  const cdp = await page.context().newCDPSession(page)
  const box = await board.locator(".deck").boundingBox()
  const clip = { x: Math.floor(box.x), y: Math.floor(box.y), scale: 1,
    width: 2 * Math.ceil(box.width / 2), height: 2 * Math.ceil(box.height / 2) }
  encoder = spawn(process.env.FFMPEG || "ffmpeg", [
    "-loglevel", "error", "-y", "-f", "image2pipe", "-framerate", String(fps), "-i", "-",
    "-vf", "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p",
    "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709",
    "-an", "-c:v", "libx264", "-preset", "fast", "-crf", "15", "-movflags", "+faststart", scratch,
  ], { stdio: ["pipe", "ignore", "inherit"], windowsHide: true })
  await once(encoder, "spawn")
  done = once(encoder, "close")
  encoder.stdin.on("error", err => errors.push(err.message))
  const held = new Set()
  const at = frame => Math.round(1000 * frame / fps)
  for (const [frame, packets] of messages.entries()) {
    if (packets.length) {
      for (const [status, pitch] of packets) status === 144 ? held.add(pitch) : held.delete(pitch)
      await page.evaluate(packets => window.playFrame(packets), packets)
    }
    await page.clock.fastForward(at(frame + 1) - at(frame))
    if (packets.length) {
      const { pressed, contacts, fingering } = await board.evaluate(el => ({ ...el.dataset }))
      for (const list of [pressed, contacts]) {
        assert.deepEqual(list ? list.split(",").map(Number).sort() : [], [...held].sort(), "Frame " + frame)
      }
      console.log(frame, fingering)
    }
    const shot = await cdp.send("Page.captureScreenshot", { format: "png", optimizeForSpeed: true, clip })
    assert.equal(encoder.exitCode, null, "FFmpeg exited before the capture finished")
    if (!encoder.stdin.write(Buffer.from(shot.data, "base64"))) await once(encoder.stdin, "drain")
    assert.deepEqual(errors, [])
  }
  encoder.stdin.end()
  assert.equal((await done)[0], 0)
  await rename(scratch, target)
  console.log("Saved", target)
} finally {
  if (done && !encoder.stdin.writableEnded) encoder.stdin.end()
  await done
  await browser?.close()
  await server.close()
  await rm(scratch, { force: true })
}
