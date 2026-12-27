// Real Web Audio, isolated middle C strikes, no device or saved player data.
import { strict as assert } from "node:assert"
import { once } from "node:events"
import { mkdir,writeFile } from "node:fs/promises"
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
  await page.route(root, route => route.fulfill({ contentType: "text/html", body: "<!doctype html>" }))
  await page.goto(root)
  const result = await page.evaluate(async demo => {
    const ids = ["house", "concert", "felt", "upright", "electric"]
    const takes = [
      ...ids.map(id => ({ id })),
      ...ids.map((id, i) => ({ id, switchTo: ids[(i+1)%ids.length] })),
      { id: "electric", effects: true }, { id: "concert", mute: true },
    ]
    const rate = 48000, frames = 2 * rate
    const ctx = new OfflineAudioContext(2, frames * takes.length, rate)
    Object.defineProperty(ctx, "state", { value: "running" })
    window.AudioContext = class { constructor() { return ctx } }
    const { piano } = await import("/src/audio.ts")
    const { samplesFor } = await import("/src/pianos.ts")
    const { loadFull } = await import("/src/recordings.ts")
    await piano.unlock()
    // Pin the real C4 recordings before offline rendering. A fallback oscillator
    // or an asynchronously arriving sample would invalidate the comparison.
    const recorded = new Set()
    for (const id of ids) for (const [r] of samplesFor(id, 60, 85)) {
      const take = await loadFull(r)
      if (!take || take.recording.piano !== id || recorded.has(r.file)) throw Error("Missing or reused recording " + r.file)
      recorded.add(r.file)
    }

    // Schedule on exact 128-frame render boundaries for waveform comparisons.
    const events = []
    takes.forEach(({ id, switchTo, effects, mute }, i) => {
      const at = i * frames / rate
      events.push([at+.04, () => {
        if (mute) piano.volume(0)
        piano.tone(effects ? .5 : 0, effects ? .5 : 0)
        piano.pedal(true)
        piano.voice(id)
      }])
      events.push([at+.12, () => piano.on(60, 85)])
      events.push([at+.20, () => piano.off(60)])
      if (switchTo) events.push([at+.28, () => piano.voice(switchTo)])
      events.push([at+.80, () => piano.pedal(false)])
    })
    const pauses = events.map(([at]) => ctx.suspend(Math.round(at * rate / 128) * 128 / rate))
    const output = ctx.startRendering()
    for (const [i, [, action]] of events.entries()) {
      await pauses[i]
      action()
      await ctx.resume()
    }
    const audio = await output
    const wave = audio.getChannelData(0)
    // Optional A/B preview, preserving the stereo image and relative levels.
    let pcm
    if (demo) {
      const data = new Int16Array(frames*ids.length*2)
      const right = audio.getChannelData(1)
      for (let i=0;i<data.length/2;i++) {
        data[2*i]=Math.round(wave[i]*32767)
        data[2*i+1]=Math.round(right[i]*32767)
      }
      const bytes=new Uint8Array(data.buffer)
      let text=""
      for(let i=0;i<bytes.length;i+=16384)text+=String.fromCharCode(...bytes.subarray(i,i+16384))
      pcm=btoa(text)
    }
    function rms(i, start, end, ref = -1, gain = 1) {
      let energy = 0
      for (let j = Math.round(start * rate); j < Math.round(end * rate); j++) {
        const delta = wave[i*frames+j] - (ref < 0 ? 0 : gain * wave[ref*frames+j])
        energy += delta*delta
      }
      return Math.sqrt(energy / ((end-start)*rate))
    }
    const voices = ids.map((id, i) => ({
      id, attack: rms(i,.12,.20), sustain: rms(i,.48,.74), released: rms(i,1.7,1.98),
      switched: rms(i,.28,1.7,i+ids.length),
    }))
    // Match RMS first so a renamed preset or plain gain change cannot pass.
    const distances = {}
    ids.forEach((id, i) => ids.slice(0,i).forEach((other, j) => {
      const a = rms(i,.12,.74), b = rms(j,.12,.74)
      distances[id+" / "+other] = rms(i,.12,.74,j,a/b) / a
    }))
    const electric = ids.indexOf("electric")
    const effects = takes.findIndex(take => take.effects)
    const muted = takes.findIndex(take => take.mute)
    return {
      pcm,rate,voices, distances, hammer: rms(effects,.12,.20,electric),
      bloom: rms(effects,.45,.74,electric), mute: rms(muted,.12,.74),
    }
  },process.argv.includes("--demo"))
  console.table(result.voices)
  for (const v of result.voices) {
    assert.ok(v.attack > .0002 && v.sustain > .0002, v.id+" attack and pedal sustain")
    assert.ok(v.released < .00001, v.id+" damper release")
    assert.ok(v.switched < .00001, v.id+" changed under the pedal, RMS "+v.switched)
  }
  for (const [pair, distance] of Object.entries(result.distances))
    assert.ok(distance > .05, pair+" normalized difference "+distance)
  assert.ok(result.hammer > .0002 && result.bloom > .0002, "Mechanical and resonance controls")
  assert.ok(result.mute < .00001, "Voice selection bypassed mute")
  if(result.pcm){
    const samples=Buffer.from(result.pcm,"base64")
    const head=Buffer.alloc(44)
    head.write("RIFF")
    head.writeUInt32LE(samples.length+36,4)
    head.write("WAVEfmt ",8)
    head.writeUInt32LE(16,16)
    head.writeUInt16LE(1,20)
    head.writeUInt16LE(2,22)
    head.writeUInt32LE(result.rate,24)
    head.writeUInt32LE(result.rate*4,28)
    head.writeUInt16LE(4,32)
    head.writeUInt16LE(16,34)
    head.write("data",36)
    head.writeUInt32LE(samples.length,40)
    await mkdir("release/preview",{recursive:true})
    await writeFile("release/preview/piano-voices.wav",Buffer.concat([head,samples]))
  }
  console.log("Five distinct piano voices passed, including switching under the pedal, release, hammer, resonance and mute.")
} finally {
  try { await browser?.close() } finally { await server.close() }
}
