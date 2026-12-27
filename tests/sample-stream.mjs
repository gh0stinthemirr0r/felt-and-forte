// Verify the same Web Audio decoder used in the Windows app can play every
// recording, including the transition from its resident attack to its tail.
import { strict as assert } from "node:assert"
import { once } from "node:events"
import { chromium } from "playwright"
import { createServer } from "vite"

const server = await createServer({
  configFile: false, optimizeDeps: { noDiscovery: true },
  server: { host: "127.0.0.1", watch: null, hmr: false, open: false },
})
let browser
try {
  const ready = once(server.httpServer, "listening")
  server.httpServer.listen(0, "127.0.0.1")
  await ready
  const root = "http://127.0.0.1:" + server.httpServer.address().port + "/"
  browser = await chromium.launch({ channel: "msedge", headless: true, args: ["--mute-audio"] })
  const page = await browser.newPage()
  page.on("console", msg => console.log(msg.text()))
  await page.route(root, route => route.fulfill({ contentType: "text/html", body: "<!doctype html>" }))
  await page.goto(root)
  const cold = await page.evaluate(async () => {
    const { pianos, samplesFor } = await import("/src/pianos.ts")
    const { warm, loadFull, getTake } = await import("/src/recordings.ts")
    const rate = 48000
    const ctx = new OfflineAudioContext(2, rate * 6 * pianos.length, rate)
    Object.defineProperty(ctx, "state", { value: "running" })
    window.AudioContext = class { constructor() { return ctx } }
    const { piano } = await import("/src/audio.ts")
    await piano.unlock()
    piano.tone(0, 0)
    const events = []
    for (let i = 0; i < pianos.length; i++) {
      const {id} = pianos[i]
      await warm(id)
      const [[note]] = samplesFor(id, 69, 101)
      if (!getTake(note)?.packed) throw Error("Missing resident attack " + id)
      for (const time of [6*i+.08, 6*i+3.08]) {
        events.push([time, async () => {
          piano.voice(id)
          piano.on(69, 101)
          await loadFull(note)
        }])
        events.push([time+2.4, () => piano.off(69)])
      }
    }
    const pauses = events.map(([t]) => ctx.suspend(Math.round(t*rate/128)*128/rate))
    const render = ctx.startRendering()
    for (const [i, [, play]] of events.entries()) {
      await pauses[i]
      await play()
      await ctx.resume()
    }
    const output = (await render).getChannelData(0)
    return pianos.map(({id}, i) => {
      let energy = 0, late = 0, difference = 0
      for (let j = 0; j < 2.4 * rate; j++) {
        const idx = 6*i*rate+j
        energy += output[idx]**2
        if (j > rate * 2.15) late += output[idx]**2
        difference += (output[idx] - output[idx+3*rate])**2
      }
      return { id, late, error: Math.sqrt(difference / energy) }
    })
  })
  console.table(cold)
  for (const {id, late, error} of cold) {
    assert.ok(late > .001, id + " dropped the tail")
    assert.ok(error < .04, id + " cold/warm relative error " + error)
  }
  const result = await page.evaluate(async () => {
    const { banks } = await import("/src/pianos.ts")
    const { warm, loadFull, getTake, attackSeconds } = await import("/src/recordings.ts")
    const failures = [], stats = {}
    for (const [id, bank] of Object.entries(banks)) {
      await warm(id)
      let checked = 0, worst = 0
      const pack = getTake(bank[0])
      if (!pack?.packed) throw Error("No attack bank for " + id)
      const n = Math.round(pack.buffer.sampleRate * attackSeconds[id])
      const check = async r => {
        const take = await loadFull(r)
        if (!take || take.packed || take.recording !== r) throw Error("Unavailable " + r.file)
        const { buffer, offset } = take
        if (buffer.numberOfChannels !== pack.buffer.numberOfChannels || buffer.duration < r.loopEnd)
          throw Error("Invalid channels or loop for " + r.file)
        // Compare at the sample level to catch slot shifts, alignment errors
        // and files which differ only in leading silence.
        let signal = 0, residual = 0
        for (let c = 0; c < buffer.numberOfChannels; c++) {
          const head = pack.buffer.getChannelData(c)
          const original = buffer.getChannelData(c)
          for (let i = 0; i < Math.min(n, original.length); i += 11) {
            signal += original[i] ** 2
            residual += (original[i] - 2 * head[n * r.slot + i]) ** 2
          }
        }
        const diff = Math.sqrt(residual / signal)
        if (!(diff < .03) || offset > .05) failures.push([r.file, diff, offset])
        worst = Math.max(worst, diff)
        checked++
      }
      for (let i = 0; i < bank.length; i += 4) await Promise.all(bank.slice(i, i + 4).map(check))
      stats[id] = { checked, worst }
      console.log(JSON.stringify({id, checked, worst, failures: failures.slice(-3)}))
    }
    return { stats, failures }
  })
  assert.deepEqual(result.failures.slice(0,10), [], result.failures.length + " mismatched attacks")
  assert.equal(Object.values(result.stats).reduce((n, v) => n + v.checked, 0), 557)
} finally {
  try { await browser?.close() } finally { await server.close() }
}
