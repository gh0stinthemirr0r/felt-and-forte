// Run from the project root with Node, the locked development dependencies
// (Playwright, Vite and Svelte), Edge and an FFmpeg build with libx264 and AAC.
// Use node scripts/preview.mjs with ffmpeg on PATH or FFMPEG set to its executable.
// Add --hammers to record the exposed action to release/preview/hammers.mp4.
// Add --hands to frame the guides closely, ending in a two-hand octave chord.
// PowerShell alternative when FFmpeg is absent, with Python and pip available:
//   $tools = Join-Path $env:TEMP 'ff-preview-708a\lib'
//   python -m pip install --target $tools --no-deps --only-binary=:all: imageio-ffmpeg==0.8.2
//   $env:FFMPEG = (Get-ChildItem "$tools\imageio_ffmpeg\binaries\*.exe" | Select-Object -First 1).FullName
//   node scripts/preview.mjs
// Frames come exclusively from an isolated browser guest. The score times both
// the synthetic Web MIDI performance and the offline master of the same samples.
import { chromium } from "playwright"
import { createServer } from "vite"
import { spawn } from "node:child_process"
import { once } from "node:events"
import { copyFile, mkdir, mkdtemp, realpath, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { basename, dirname, join } from "node:path"
import { strict as assert } from "node:assert"

const fps = 50, frames = 12 * fps
const hammers = process.argv.includes("--hammers")
const hands = process.argv.includes("--hands")
const work = await mkdtemp(join(tmpdir(), "ff-overhead-"))
const target = hands ? "release/preview/hand-guide.mp4" : hammers ? "release/preview/hammers.mp4" : "release/preview/overhead.mp4"
console.log("Capture directory", work)

// Original miniature in D. Keep the 400 ms lead-in and 640 ms quarter
// independent of the capture frame rate. Keep the bass
// under the melodic turns, then release the final chord into silence.
const score = []
const frameAt = beat => Math.round((400 + 640 * beat) * fps / 1000)
function play(beat, length, pitches, velocity) {
  pitches.forEach((pitch, i) => {
    score.push({ pitch, start: frameAt(beat), end: frameAt(beat + length), velocity: velocity + 4 * i })
  })
}
play(0, 4, [50], 62)
play(0, 2, [57], 66)
play(2, 1, [54], 59)
play(3, 1, [57], 64)
play(0, 1.5, [62, 66, 69], 76)
play(1.5, .5, [71], 82)
play(2, 1, [74], 85)
play(3, .5, [73], 79)
play(3.5, .5, [69], 70)
play(4, 4, [47], 61)
play(4, 2, [50], 67)
play(6, 1, [52], 60)
play(7, 1, [50], 64)
play(4, 1.5, [66, 69, 71], 72)
play(5.5, .5, [73], 78)
play(6, 1, [66, 71], 72)
play(7, .5, [69], 74)
play(7.5, .5, [66], 69)
play(8, 2, [43, 50], 64)
play(8, 1, [62, 67, 71], 76)
play(9, .5, [69], 78)
play(9.5, .5, [71], 82)
play(10, 2, [45, 52], 67)
play(10, 1, [64, 67, 69], 76)
play(11, .5, [73], 79)
play(11.5, .5, [71], 73)
play(12, 4.5, [50, 57], 58)
play(12, 4.5, [62, 66, 69], 70)
if (hands) play(12, 4.5, [74], 66)

const events = Array.from({ length: frames }, () => [])
for (const { start, end, pitch, velocity } of score) {
  events[start].push([144, pitch, velocity])
  events[end].unshift([128, pitch, 0])
}

// Master from the bundled Salamander stereo recordings. Velocity crossfade,
// hammer lead-in and pitch rate follow the live engine. Rendering off-line
// makes the sound independent of screenshot latency and device permission.
async function renderAudio({ score, frames, fps, hammers }) {
  const hz = 48000
  const ctx = new OfflineAudioContext(2, frames / fps * hz, hz)
  let tone
  if (hammers) {
    const { PianoTone } = await import("/src/tone.ts")
    tone = new PianoTone(ctx)
  }
  const bank = new Map()
  async function load(root, layer) {
    const path = "audio/" + root + "v" + layer + ".mp3"
    const res = await fetch(new URL(path, document.baseURI))
    if (!res.ok) throw Error(path)
    const buffer = await ctx.decodeAudioData(await res.arrayBuffer())
    const a = buffer.getChannelData(0), b = buffer.getChannelData(1)
    let peak = 0, energy = 0, first = 0
    for (let i = 0; i < hz / 4; i++) {
      peak = Math.max(peak, Math.abs(a[i]), Math.abs(b[i]))
      energy += a[i] ** 2 + b[i] ** 2
    }
    while (Math.max(Math.abs(a[first]), Math.abs(b[first])) < peak * .04) first++
    const level = Math.min(4.5, .39 / (.68 * peak + 1.1 * Math.sqrt(energy * 2 / hz)))
    return { buffer, level, offset: Math.max(0, first / hz - .002) }
  }
  for (const { pitch, start, end, velocity } of score) {
    const root = Math.round(pitch / 3) * 3
    const blend = Math.max(0, Math.min(1, (velocity - 55) / 36)) * Math.PI / 2
    const strike = .035 + .965 * (velocity / 127) ** 1.35
    function envelope(level) {
      const mix = ctx.createGain()
      mix.gain.setValueAtTime(0, start / fps)
      mix.gain.linearRampToValueAtTime(level * strike, start / fps + .0015)
      mix.gain.setTargetAtTime(0, end / fps, (pitch < 48 ? .55 : .37) / 7)
      return mix
    }
    for (const [layer, weight] of [[5, Math.cos(blend)], [13, Math.sin(blend)]]) {
      const id = root * 100 + layer
      if (!bank.has(id)) bank.set(id, await load(root, layer))
      const sample = bank.get(id)
      const node = ctx.createBufferSource()
      node.buffer = sample.buffer
      node.playbackRate.value = 2 ** ((pitch - root) / 12)
      node.connect(envelope(sample.level * weight)).connect(ctx.destination)
      node.start(start / fps, sample.offset)
    }
    tone?.play(pitch, start / fps, velocity, (source, level, kind) => {
      const calibratedGain = ctx.createGain()
      calibratedGain.gain.value = level
      const mix = envelope(kind === "hammer" ? .24 : .20)
      source.connect(calibratedGain).connect(mix).connect(ctx.destination)
      return calibratedGain.gain
    })
  }
  const rendered = await ctx.startRendering()
  const pcm = new Float32Array(rendered.length * 2)
  let peak = 0
  for (let c = 0; c < 2; c++) {
    const channel = rendered.getChannelData(c)
    for (let i = 0; i < channel.length; i++) {
      peak = Math.max(peak, Math.abs(channel[i]))
      pcm[i * 2 + c] = channel[i]
    }
  }
  if (!(peak > .01)) throw Error("Missing piano audio")
  for (let i = 0; i < pcm.length; i++) pcm[i] *= .85 / peak
  const bytes = new Uint8Array(pcm.buffer)
  let raw = ""
  for (let i = 0; i < bytes.length; i += 8192) raw += String.fromCharCode(...bytes.subarray(i, i + 8192))
  return btoa(raw)
}

const server = await createServer({
  cacheDir: join(work, "cache"),
  server: { host: "127.0.0.1", open: false, watch: null, hmr: false, fs: { allow: [process.cwd(), work] } },
})
let browser
try {
  const listening = once(server.httpServer, "listening")
  server.httpServer.listen(0, "127.0.0.1")
  await listening
  browser = await chromium.launch({ channel: "msedge", headless: true,
    args: ["--mute-audio", "--enable-unsafe-swiftshader"] })
  const page = await browser.newPage({ viewport: { width: 1440, height: 930 }, deviceScaleFactor: 1 })
  page.setDefaultNavigationTimeout(120_000)
  page.on("pageerror", err => console.error(err))
  await page.addInitScript(() => {
    const input = { id: "piano", name: "Studio grand", open: async () => {}, close: async () => {} }
    Object.defineProperty(navigator, "requestMIDIAccess", {
      value: async () => ({ inputs: new Map([[input.id, input]]) }),
    })
    window.playFrame = messages => {
      for (const message of messages) input.onmidimessage({ data: Uint8Array.from(message) })
    }
  })
  const epoch = Date.now()
  await page.clock.install({ time: new Date(epoch) })
  await page.goto("http://127.0.0.1:" + server.httpServer.address().port)
  const click = name => page.getByRole("button", { name, exact: true }).click()
  await page.getByRole("button", { name: "Play as a guest" }).waitFor()
  if (!await page.locator(".app.noir").count()) await click("Switch marble")
  await click("Play as a guest")
  await click("Free play")
  await click("Sound and MIDI")
  await click("Studio grand")
  await page.getByText("Connected to Studio grand", { exact: true }).waitFor()
  await click("Close")
  if (hands) {
    await click("Meet your piano")
    await click("Choose manually")
    await page.getByLabel("Lowest note", { exact: true }).selectOption("41")
    await page.getByLabel("Highest note", { exact: true }).selectOption("77")
    await click("Save keyboard")
  }
  await click("Hide shortcuts")
  await page.mouse.move(2, 2)
  await page.locator('.app.noir .overhead canvas[data-rendered="true"]').waitFor()
  const hammerCanvas = hammers ? page.locator(".overhead canvas.hammers") : null
  if (hammerCanvas) {
    await click("Exposed hammers")
    await hammerCanvas.waitFor({ state: "visible" })
    await page.mouse.move(2, 2)
  }
  await page.evaluate(() => document.fonts.ready)
  await page.clock.pauseAt(new Date(epoch + 300000))
  const audio = page.evaluate(renderAudio, { score, frames, fps, hammers: hammers || hands })
  const cdp = await page.context().newCDPSession(page)
  const area = hands ? await page.locator(".overhead .deck").boundingBox() : null
  const clip = area ? {
    x: Math.floor(area.x), y: Math.floor(area.y), scale: 1,
    width: 2 * Math.ceil(area.width / 2), height: 2 * Math.ceil(area.height / 2),
  } : undefined
  for (let i = 0; i < frames; i++) {
    if (events[i].length) {
      await page.evaluate(messages => window.playFrame(messages), events[i])
    }
    await page.clock.runFor(1000 / fps)
    if (i === 0 || events[i].length) {
      const result = await page.locator(".overhead").evaluate(e => [e.dataset.pressed, e.dataset.contacts])
      const expected = score.filter(s => i >= s.start && i < s.end).map(s => s.pitch).sort()
      if (hammerCanvas) {
        const lit = await hammerCanvas.getAttribute("data-lit")
        assert.notEqual(lit, null, "Missing hammer data-lit on frame " + i)
        result.push(lit)
      }
      for (const list of result) assert.deepEqual(list ? list.split(",").map(Number).sort() : [], expected)
    }
    // Capture every 20 ms of the virtual clock, including motion between attacks.
    const shot = await cdp.send("Page.captureScreenshot", { format: "png", optimizeForSpeed: true, clip })
    await writeFile(join(work, i + ".png"), Buffer.from(shot.data, "base64"))
    if (i % 50 === 0) console.log("Frame", i, "of", frames)
  }
  await writeFile(join(work, "piano.f32"), Buffer.from(await audio, "base64"))
} finally {
  await browser?.close()
  await server.close()
}
await mkdir("release/preview", { recursive: true })
const ffmpeg = spawn(process.env.FFMPEG || "ffmpeg", [
  "-nostdin", "-loglevel", "error", "-y", "-framerate", String(fps), "-i", join(work, "%d.png"),
  "-f", "f32le", "-ar", "48000", "-ac", "2", "-i", join(work, "piano.f32"),
  "-vf", "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p",
  "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709",
  "-c:v", "libx264", "-preset", "medium", "-crf", "15", "-c:a", "aac", "-b:a", "224k",
  "-movflags", "+faststart", join(work, "overhead.mp4"),
], { stdio: "inherit", windowsHide: true })
assert.equal((await once(ffmpeg, "exit"))[0], 0)
await copyFile(join(work, "overhead.mp4"), target)
const scratch = await realpath(work)
assert.equal(dirname(scratch), await realpath(tmpdir()))
assert.match(basename(scratch), /^ff-overhead-[A-Za-z0-9]{6}$/)
await rm(scratch, { recursive: true, maxRetries: 3 })
console.log("Saved", target)
