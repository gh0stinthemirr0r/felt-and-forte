// From the project root, run node scripts/tone-preview.mjs.
// Local Salamander Grand Piano v3 samples by Alexander Holm. See licenses/piano.md.
import { strict as assert } from "node:assert"
import { once } from "node:events"
import { mkdir, writeFile } from "node:fs/promises"
import { chromium } from "playwright"
import { createServer } from "vite"

const rate = 48000
const seconds = 5
const target = "release/preview/piano-tone.wav"

// MIDI, attack, damper return, velocity. Three equal detached middle Cs,
// then a rolled C add9 with one pedal release 2.25 s after the top note.
const phrase = [
  [60, 0.160, 0.335, 76],
  [60, 0.575, 0.750, 76],
  [60, 0.990, 1.165, 76],
  [60, 1.540, 4.300, 73],
  [64, 1.710, 4.300, 67],
  [67, 1.870, 4.300, 75],
  [74, 2.050, 4.300, 83],
]

async function render({ rate, seconds, phrase }) {
  const { PianoTone, toneDefaults, bloomDelay } = await import("/src/tone.ts")
  const ctx = new OfflineAudioContext(2, 2 * seconds * rate, rate)
  const piano = new PianoTone(ctx)
  const levels = { hammer: toneDefaults.hammerNoise, resonance: toneDefaults.sustainResonance }
  const bank = new Map()

  // Match the live piano's sample trim, velocity crossfade and soft ceiling.
  // Decode both layers once so both passes have exactly the same recordings.
  async function sample(root, layer) {
    const id = root + "v" + layer
    if (!bank.has(id)) {
      const response = await fetch("/audio/" + id + ".mp3")
      if (!response.ok) throw Error("Missing local sample " + id)
      const buffer = await ctx.decodeAudioData(await response.arrayBuffer())
      const l = buffer.getChannelData(0), r = buffer.getChannelData(1)
      let peak = 0, energy = 0, first = 0
      for (let i = 0; i < rate / 4; i++) {
        peak = Math.max(peak, Math.abs(l[i]), Math.abs(r[i]))
        energy += l[i] ** 2 + r[i] ** 2
      }
      if (!(peak > 0.001)) throw Error("Empty sample " + id)
      while (Math.max(Math.abs(l[first]), Math.abs(r[first])) < 0.04 * peak) first++
      const level = Math.min(4.5, 0.39 / (0.68 * peak + 1.1 * Math.sqrt(2 * energy / rate)))
      bank.set(id, { buffer, level, offset: Math.max(0, first / rate - 0.002) })
    }
    return bank.get(id)
  }

  const bus = ctx.createGain(), ceiling = ctx.createWaveShaper()
  bus.gain.value = 0.2
  ceiling.curve = Float32Array.from({ length: 4097 }, (_, i) => {
    const x = (i / 2048 - 1) * 5
    if (Math.abs(x) <= 0.6) return x
    return Math.sign(x) * (0.6 + 0.34 * Math.tanh((Math.abs(x) - 0.6) / 0.34))
  })
  bus.connect(ceiling).connect(ctx.destination)

  for (const pass of [0, 1]) {
    for (const [note, start, release, velocity] of phrase) {
      const time = start + pass * seconds
      const end = release + pass * seconds
      const envelope = ctx.createGain()
      const strike = 0.035 + 0.965 * (velocity / 127) ** 1.35
      envelope.gain.setValueAtTime(0, time)
      envelope.gain.linearRampToValueAtTime(strike, time + 0.0015)
      envelope.gain.setTargetAtTime(0, end, 0.37 / 7)
      envelope.connect(bus)
      const sources = []
      function attach(source, level, kind) {
        const gain = ctx.createGain()
        gain.gain.value = level
        source.connect(gain)
        if (kind) {
          const mix = ctx.createGain()
          mix.gain.value = levels[kind]
          gain.connect(mix).connect(envelope)
        } else gain.connect(envelope)
        sources.push(source)
        return gain.gain
      }
      if (pass) piano.play(note, time, velocity, attach)
      const root = Math.round(note / 3) * 3
      const blend = Math.max(0, Math.min(1, (velocity - 55) / 36)) * Math.PI / 2
      for (const [layer, weight] of [[5, Math.cos(blend)], [13, Math.sin(blend)]]) {
        const { buffer, level, offset } = await sample(root, layer)
        const source = ctx.createBufferSource()
        source.buffer = buffer
        source.playbackRate.value = 2 ** ((note - root) / 12)
        attach(source, level * weight)
        source.start(time, offset)
      }
      for (const source of sources) source.stop(end + 0.37)
    }
  }
  const result = await ctx.startRendering()
  const samples = new Float32Array(result.length * 2)
  for (let c = 0; c < 2; c++) {
    const channel = result.getChannelData(c)
    for (let i = 0; i < channel.length; i++) samples[2 * i + c] = channel[i]
  }
  const bytes = new Uint8Array(samples.buffer)
  let raw = ""
  for (let i = 0; i < bytes.length; i += 8192) raw += String.fromCharCode(...bytes.subarray(i, i + 8192))
  return { data: btoa(raw), levels, bloomDelay }
}

const server = await createServer({
  configFile: false,
  optimizeDeps: { noDiscovery: true },
  server: { host: "127.0.0.1", watch: null, hmr: false, open: false },
})
let browser, audio
try {
  const listening = once(server.httpServer, "listening")
  server.httpServer.listen(0, "127.0.0.1")
  await listening
  browser = await chromium.launch({ channel: "msedge", headless: true, args: ["--mute-audio"] })
  const page = await browser.newPage()
  const origin = "http://127.0.0.1:" + server.httpServer.address().port
  await page.route("**/*", route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort())
  // A plain local document avoids launching the studio or opening an audio device.
  await page.goto(origin + "/audio/credits.txt")
  audio = await page.evaluate(render, { rate, seconds, phrase })
} finally {
  try { await browser?.close() } finally { await server.close() }
}

assert.deepEqual(audio.levels, { hammer: 0.24, resonance: 0.2 })
const bytes = Buffer.from(audio.data, "base64")
const pcm = new Float32Array(bytes.buffer, bytes.byteOffset, bytes.byteLength / 4)
const half = seconds * rate
assert.equal(pcm.length, half * 4)
const peak = values => values.reduce((m, n) => Math.max(m, Math.abs(n)), 0)
const rms = values => Math.sqrt(values.reduce((s, n) => s + n * n, 0) / values.length)
const maximum = peak(pcm)
assert.ok(maximum > 0.01 && Number.isFinite(maximum))

// A single gain preserves the actual difference between the two halves.
const wav = Buffer.alloc(44 + 2 * pcm.length)
wav.write("RIFF", 0)
wav.writeUInt32LE(wav.length - 8, 4)
wav.write("WAVEfmt ", 8)
wav.writeUInt32LE(16, 16)
wav.writeUInt16LE(1, 20)
wav.writeUInt16LE(2, 22)
wav.writeUInt32LE(rate, 24)
wav.writeUInt32LE(rate * 4, 28)
wav.writeUInt16LE(4, 32)
wav.writeUInt16LE(16, 34)
wav.write("data", 36)
wav.writeUInt32LE(wav.length - 44, 40)
for (let i = 0; i < pcm.length; i++) {
  const n = Math.round(pcm[i] * 0.88 / maximum * 32767)
  wav.writeInt16LE(n, 44 + i * 2)
  pcm[i] = n / 32768
}

// Check the quantized stereo delivery. Subtract the dry take sample for
// sample to isolate the short hammer texture and the late lower octave.
const dry = pcm.subarray(0, 2 * half)
const wet = pcm.subarray(2 * half)
const delta = Float32Array.from({ length: half }, (_, i) => wet[2 * i] - dry[2 * i])
const cut = (start, end) => delta.subarray(Math.round(start * rate), Math.round(end * rate))
for (const pass of [dry, wet]) {
  assert.ok(peak(pass) > 0.4 && peak(pass) < 0.89)
  assert.ok(pass.some((n, i) => i % 2 && n !== pass[i - 1]))
  assert.equal(peak(pass.subarray(-rate / 2)), 0)
}
const first = phrase[0][1]
const attack = rms(cut(first, first + 0.05))
assert.ok(attack > 0.0001)
const onset = cut(first + 0.11, first + 0.16).findIndex(x => Math.abs(x) > 1 / 32768)
assert.ok(onset >= 0)
const delay = 0.11 + onset / rate
assert.ok(Math.abs(delay - audio.bloomDelay) < 0.005)

// Measure the C3 component of the held chord against two nearby frequencies.
const held = cut(2.55, 3.95)
function amplitude(hz) {
  let real = 0, imaginary = 0
  for (let i = 0; i < held.length; i++) {
    const w = 1 - Math.cos(2 * Math.PI * i / (held.length - 1))
    const angle = 2 * Math.PI * hz * i / rate
    real += held[i] * w * Math.cos(angle)
    imaginary += held[i] * w * Math.sin(angle)
  }
  return 2 * Math.hypot(real, imaginary) / held.length
}
const c3 = 220 * 2 ** (-9 / 12)
const lower = amplitude(c3)
assert.ok(lower > 0.0001 && lower > 10 * Math.max(amplitude(c3 - 8), amplitude(c3 + 8)))
await mkdir("release/preview", { recursive: true })
await writeFile(target, wav)
const db = x => (20 * Math.log10(x)).toFixed(2)
console.log(target, wav.readUInt32LE(40) / rate / 4, "seconds, 48 kHz stereo PCM16")
console.table([dry, wet].map((pass, i) => ({
  pass: i ? "Defaults" : "Off", peakDBFS: db(peak(pass)), rmsDBFS: db(rms(pass)),
})))
console.log("Difference in dBFS", { attackRMS: db(attack), sustainedRMS: db(rms(held)),
  onsetMS: (delay * 1000).toFixed(2), lowerHz: c3.toFixed(2), lowerPeakDBFS: db(lower) })
