// Run with node tests/mixer.mjs. Exercise the actual Web Audio mixer in an
// isolated browser, without opening a sound device or touching player data.
import { strict as assert } from "node:assert"
import { once } from "node:events"
import { chromium } from "playwright"
import { createServer } from "vite"

const server = await createServer({
  server: { host: "127.0.0.1", port: 0, open: false, watch: null, hmr: false },
})
let browser
try {
  const listening = once(server.httpServer, "listening")
  server.httpServer.listen(0, "127.0.0.1")
  await listening
  const root = "http://127.0.0.1:" + server.httpServer.address().port + "/"
  browser = await chromium.launch({ channel: "msedge", headless: true, args: ["--mute-audio"] })
  const page = await browser.newPage()
  await page.route(root, route => route.fulfill({
    contentType: "text/html", body: '<!doctype html><link rel="icon" href="data:,"><title>Audio test</title>',
  }))
  // Pin the recording across takes. A decoder finishing a second velocity
  // layer mid-render would make waveform subtraction compare different pianos.
  const requests = new Set()
  await page.route("**/audio/*.mp3", route => {
    const url = new URL(route.request().url())
    requests.add(url.pathname)
    return url.pathname === "/audio/60v13.mp3"
      ? route.continue() : route.fulfill({ status: 404, body: "" })
  })
  await page.route("**/*-attacks.flac", route => route.fulfill({ status: 404, body: "" }))
  await page.goto(root)
  // An offline render can finish before Playwright has seen the last two
  // asynchronous requests. Wait for the intercepted responses, not a timer.
  const endpoints = Promise.all([21,108].map(n => page.waitForResponse(root + "audio/" + n + "v13.mp3")))
  const readings = await page.evaluate(async () => {
    const rate = 48000, span = 1.6, frames = span * rate
    // Repeat the same 80 ms C4, then exercise both MIDI endpoints with
    // only the fallback voice enabled so mechanical noise cannot mask silence.
    const takes = [
      {}, { sub: true },
      { pedal: true }, { pedal: true, sub: true },
      { pedal: true, hammer: true }, { pedal: true, sub: true, stop: true },
      { pedal: true, sub: true, hammer: true, mute: true },
      { pedal: true, sub: true, adjust: true },
      { pedal: true, note: 0 }, { pedal: true, note: 127 },
    ]
    const ctx = new OfflineAudioContext(2, frames * takes.length, rate)
    // Manual sample-accurate pauses should not trigger device-loss cleanup.
    Object.defineProperty(ctx, "state", { value: "running" })
    window.AudioContext = class { constructor() { return ctx } }
    const { piano } = await import("/src/audio.ts")
    const { toneDefaults } = await import("/src/tone.ts")
    await piano.unlock()
    for (let i = 0; i < 300 && piano.status() !== "House grand"; i++)
      await new Promise(done => setTimeout(done, 50))
    if (piano.status() !== "House grand") throw Error("Piano samples did not load")

    const calls = []
    takes.forEach((take, i) => {
      const at = span * i
      const note = take.note ?? 60
      if (take.mute || takes[i-1]?.mute) calls.push([at - .08, () => piano.volume(take.mute ? 0 : .8)])
      calls.push([at + .04, () => {
        piano.tone(take.hammer ? toneDefaults.hammerNoise : 0, take.sub ? toneDefaults.sustainResonance : 0)
        if (take.pedal) piano.pedal(true)
        piano.on(note, 95)
      }])
      calls.push([at + .12, () => piano.off(note)])
      if (take.stop) calls.push([at + .48, () => piano.stop()])
      if (take.adjust) calls.push([at + .48, () => piano.tone(0, 0)])
      calls.push([at + .92, () => piano.pedal(false)])
    })
    const waits = calls.map(([at]) => ctx.suspend(Math.round(at * rate / 128) * 128 / rate))
    const out = ctx.startRendering()
    for (let i = 0; i < calls.length; i++) {
      await waits[i]
      calls[i][1]()
      await ctx.resume()
    }
    const wave = (await out).getChannelData(0)
    function rms(take, reference, start, duration) {
      const from = Math.round(rate * (.04 + start))
      const count = Math.round(rate * duration)
      let energy = 0
      for (let j = from; j < from + count; j++) {
        const delta = wave[take * frames + j] - (reference >= 0 ? wave[reference * frames + j] : 0)
        energy += delta * delta
      }
      return Math.sqrt(energy / count)
    }
    return {
      signal: rms(0, -1, .001, .04), quickTapDifference: rms(1, 0, 0, .75),
      beforeBloom: rms(3, 2, 0, .125), pedaledResonance: rms(3, 2, .32, .5),
      hammer: rms(4, 2, 0, .045), afterHammer: rms(4, 2, .15, .5),
      afterPedalUp: rms(3, -1, 1.31, .12), stopped: rms(5, -1, .51, .32),
      mutedAttack: rms(6, -1, 0, .015), mutedSustain: rms(6, -1, .06, .7),
      sliderDown: rms(7, 2, .63, .18),
      lowestHeld: rms(8, -1, .4, .35), lowestReleased: rms(8, -1, 1.45, .07),
      highestHeld: rms(9, -1, .4, .35),
    }
  })
  console.log(readings)
  await endpoints
  for (const [name, value] of Object.entries(readings)) {
    if (["signal", "pedaledResonance", "hammer", "lowestHeld", "highestHeld"].includes(name)) assert.ok(value > .0002, name)
    else assert.ok(value < .00001, name + " RMS " + value)
  }
  assert.ok(requests.has("/audio/21v13.mp3") && requests.has("/audio/108v13.mp3"))
  for (const path of requests) {
    const sample = Number(path.match(/(\d+)v/)?.[1])
    assert.ok(sample >= 21 && sample <= 108 && sample % 3 === 0, path)
  }
  console.log("Piano mixer passed for taps, pedal, hammer attack, live adjustment, stop, mute and MIDI endpoints.")
} finally {
  try { await browser?.close() } finally { await server.close() }
}
