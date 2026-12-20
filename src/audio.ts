// Alexander Holm's Salamander Grand Piano v3. See licenses/piano.md.
import { PianoTone, toneDefaults, bloomDelay } from './tone.ts'
type Layer = 5 | 13
type Sample = {
  root: number
  layer: Layer
  buffer: AudioBuffer
  offset: number
  level: number
}

const cache = new Map<number, Sample>()
const pending = new Set<number>()
const failed = new Set<number>()
const queue: number[] = []
let decoder: OfflineAudioContext | undefined
let decoding = 0
let memory = 0
const budget = 112 * 1024 * 1024

// Both layers have different hammer lead-ins. Trim silence, preserving a
// short attack ramp. Match the layers by the energy of the first strike.
function prepare(buffer: AudioBuffer, root: number, layer: Layer): Sample {
  const left = buffer.getChannelData(0)
  const right = buffer.numberOfChannels > 1 ? buffer.getChannelData(1) : left
  const end = Math.min(left.length, Math.round(0.25 * buffer.sampleRate))
  let peak = 0
  let energy = 0
  for (let i = 0; i < end; i++) {
    peak = Math.max(peak, Math.abs(left[i]), Math.abs(right[i]))
    energy += left[i] ** 2 + right[i] ** 2
  }
  if (!(peak > 0.001)) throw new Error("Empty piano recording")
  let first = 0
  while (Math.max(Math.abs(left[first]), Math.abs(right[first])) < 0.04 * peak) first++
  const rms = Math.sqrt(energy / (2 * end))
  const level = Math.min(4.5, 0.39 / (0.68 * peak + 1.1 * rms))
  const offset = Math.max(0, first / buffer.sampleRate - 0.002)
  return { root, layer, buffer, offset, level }
}

const byteLength = (b: AudioBuffer) => b.length * b.numberOfChannels * Float32Array.BYTES_PER_ELEMENT

async function load(key: number) {
  const root = Math.floor(key / 100)
  const layer = key % 100 as Layer
  try {
    decoder ??= new OfflineAudioContext(2, 1, 48000)
    const res = await fetch(new URL(`audio/${root}v${layer}.mp3`, document.baseURI))
    if (!res.ok) throw new Error("Piano recording unavailable")
    const buffer = await decoder.decodeAudioData(await res.arrayBuffer())
    const sample = prepare(buffer, root, layer)
    cache.set(key, sample)
    memory += byteLength(buffer)
    // Playing sources retain their own reference, so eviction cannot cut a note.
    while (memory > budget && cache.size > 1) {
      const [oldKey, old] = cache.entries().next().value!
      memory -= byteLength(old.buffer)
      cache.delete(oldKey)
    }
  } catch {
    failed.add(key)
  } finally {
    pending.delete(key)
    decoding--
    drain()
  }
}

function drain() {
  while (decoding < 3 && queue.length) {
    decoding++
    void load(queue.shift()!)
  }
}

function request(root: number, layer: Layer, urgent = false) {
  const key = root * 100 + layer
  if (cache.has(key) || failed.has(key)) return
  if (pending.has(key)) {
    const index = queue.indexOf(key)
    if (!urgent || index < 1) return
    queue.splice(index, 1)
  }
  pending.add(key)
  if (urgent) queue.unshift(key)
  else queue.push(key)
  drain()
}

// Warm the first melody without opening an output device. Decode other
// pitches on demand. A cold strike is never queued or replayed after loading.
if (typeof document !== "undefined" && typeof OfflineAudioContext !== "undefined") {
  for (const root of [60, 63, 66, 69, 72, 57]) request(root, 13)
  for (const root of [60, 63, 66]) request(root, 5)
}

function recordings(midi: number, velocity: number) {
  const root = Math.round(midi / 3) * 3
  const blend = Math.max(0, Math.min(1, (velocity - 55) / 36))
  if (blend > 0) request(root, 13, true)
  if (blend < 1) request(root, 5, true)
  // A neighbouring recording is a better temporary match than a synthetic
  // tone. Use the other dynamic at this pitch before reaching further away.
  let nearest: number | undefined
  for (const { root: pitch } of cache.values()) {
    if (nearest === undefined || Math.abs(midi - pitch) < Math.abs(midi - nearest)) nearest = pitch
  }
  if (nearest === undefined || Math.abs(midi - nearest) > 6) return []
  const soft = cache.get(nearest * 100 + 5)
  const loud = cache.get(nearest * 100 + 13)
  const layers: [Sample, number][] = []
  if (soft && (!loud || blend < 1)) layers.push([soft, loud ? Math.cos(blend * Math.PI / 2) : 1])
  if (loud && (!soft || blend > 0)) layers.push([loud, soft ? Math.sin(blend * Math.PI / 2) : 1])
  for (const [sample] of layers) {
    const key = sample.root * 100 + sample.layer
    cache.delete(key)
    cache.set(key, sample)
  }
  return layers
}

type Voice = {
  envelope: GainNode
  layers: Partial<Record<'hammer'|'resonance', GainNode>>
  sources: Set<AudioScheduledSourceNode>
  held: boolean
  attackEnd: number
}
const keys = new Map<number, Voice>()
const tails = new Set<Voice>()
let sustaining = false
let masterVolume = 0.8
const levels: Record<'hammer'|'resonance', number> = {
  hammer: toneDefaults.hammerNoise, resonance: toneDefaults.sustainResonance,
}
const attackTime = .0015
let unavailable = false
let mixer: { ctx: AudioContext, bus: GainNode, master: GainNode, tone: PianoTone } | undefined

function open() {
  const ctx = new AudioContext({ latencyHint: "interactive" })
  const bus = ctx.createGain()
  const master = ctx.createGain()
  const ceiling = ctx.createWaveShaper()
  // Leave quiet chords unaltered and round off large peaks without adding
  // compressor lookahead to the live instrument.
  bus.gain.value = 0.2
  ceiling.curve = Float32Array.from({ length: 4097 }, (_, i) => {
    const x = (i / 2048 - 1) * 5
    const level = Math.abs(x)
    return level <= 0.6 ? x : Math.sign(x) * (0.6 + 0.34 * Math.tanh((level - 0.6) / 0.34))
  })
  master.gain.value = masterVolume
  bus.connect(ceiling).connect(master).connect(ctx.destination)
  if (!room) void prepareAudience(ctx)
  ctx.onstatechange = () => {
    if (ctx === mixer?.ctx && ctx.state !== "running") stop()
  }
  // A few widely spaced anchors allow immediate transposition while the
  // exact register loads. No background fetches leave the application.
  for (const root of [54, 48, 78, 42, 84, 36, 90, 30, 96, 24, 102, 108]) request(root, 13)
  return { ctx, bus, master, tone: new PianoTone(ctx) }
}

async function unlock(): Promise<void> {
  try {
    if (!mixer || mixer.ctx.state === "closed") mixer = open()
    unavailable = false
    if (mixer.ctx.state !== "running") {
      // Some blocked WebViews leave resume pending until another gesture.
      await Promise.race([mixer.ctx.resume(), new Promise<void>(done => setTimeout(done, 250))])
    }
  } catch {
    unavailable = true
  }
}

function makeVoice(midi?: number): Voice {
  const { ctx, bus } = mixer!
  const envelope = ctx.createGain()
  envelope.connect(bus)
  const voice: Voice = { envelope, layers: {}, sources: new Set(), held: true, attackEnd: ctx.currentTime }
  tails.add(voice)
  if (midi !== undefined) keys.set(midi, voice)
  return voice
}

function attach(voice: Voice, source: AudioScheduledSourceNode, level: number, midi?: number, destination = voice.envelope) {
  const gain = mixer!.ctx.createGain()
  gain.gain.value = level
  source.connect(gain).connect(destination)
  voice.sources.add(source)
  source.onended = () => {
    source.disconnect()
    gain.disconnect()
    voice.sources.delete(source)
    if (voice.sources.size === 0) {
      for (const layer of Object.values(voice.layers)) layer.disconnect()
      voice.envelope.disconnect()
      tails.delete(voice)
      if (midi !== undefined && keys.get(midi) === voice) keys.delete(midi)
    }
  }
  return gain.gain
}

function fade(voice: Voice, seconds: number) {
  // An immediate key-up must not cancel the velocity ramp and expose
  // the GainNode's default full volume, even within one render quantum.
  const start = Math.max(voice.attackEnd, voice.envelope.context.currentTime)
  // A short unpedalled tap should never start a low note after key-up.
  if (start < voice.attackEnd - attackTime + bloomDelay) voice.layers.resonance?.disconnect()
  voice.envelope.gain.setTargetAtTime(0, start, seconds / 7)
  for (const source of voice.sources) source.stop(start + seconds)
}

function on(midi: number, velocity = 80) {
  if (!Number.isInteger(midi) || midi < 21 || midi > 108 || !Number.isFinite(velocity)) return
  if (velocity <= 0) return off(midi)
  velocity = Math.min(127, velocity)
  if (!mixer) void unlock()
  if (!mixer || unavailable || mixer.ctx.state === "closed") return
  const { ctx } = mixer
  if (ctx.state !== "running" && !navigator.userActivation?.isActive) return

  const previous = keys.get(midi)
  if (previous) fade(previous, sustaining ? 0.12 : 0.04)
  const voice = makeVoice(midi)
  const layers = recordings(midi, velocity)
  const now = ctx.currentTime
  const strike = 0.035 + 0.965 * (velocity / 127) ** 1.35
  voice.attackEnd = now + attackTime
  voice.envelope.gain.setValueAtTime(0, now)
  voice.envelope.gain.linearRampToValueAtTime(strike, voice.attackEnd)
  // One mechanical attack per strike, even during a two-sample velocity
  // crossfade. All layers share the key's damper, pedal and stop events.
  if (levels.hammer || levels.resonance) {
    mixer.tone.play(midi, now, velocity, (source, level, kind) => {
      let layer = voice.layers[kind]
      if (!layer) {
        layer = voice.layers[kind] = ctx.createGain()
        layer.gain.value = levels[kind]
        layer.connect(voice.envelope)
      }
      return attach(voice, source, level, midi, layer)
    }, { hammer: levels.hammer > 0, resonance: levels.resonance > 0 })
  }
  if (layers.length) {
    for (const [sample, weight] of layers) {
      const source = ctx.createBufferSource()
      source.buffer = sample.buffer
      source.playbackRate.value = 2 ** ((midi - sample.root) / 12)
      attach(voice, source, sample.level * weight, midi)
      source.start(now, sample.offset)
    }
    return
  }

  // A brief additive piano-like fallback when all nearby samples are cold
  // or unavailable. Its overtones decay faster than the fundamental.
  const hz = 440 * 2 ** ((midi - 69) / 12)
  for (const [multiple, level, decay] of [[1, 0.19, 1.6], [2.001, 0.075, 0.55], [3.006, 0.04, 0.17]]) {
    if (multiple * hz >= ctx.sampleRate / 2) continue
    const oscillator = ctx.createOscillator()
    oscillator.frequency.value = hz * multiple
    const amplitude = attach(voice, oscillator, level, midi)
    amplitude.setTargetAtTime(0, now, decay)
    oscillator.start(now)
    oscillator.stop(now + decay * 7)
  }
}

function off(midi: number) {
  const voice = keys.get(midi)
  if (!voice) return
  voice.held = false
  if (sustaining) return
  keys.delete(midi)
  // The top strings of a grand ring more freely after key-up.
  fade(voice, midi >= 89 ? 1.8 : midi < 48 ? 0.55 : 0.37)
}

function pedal(down: boolean) {
  sustaining = down
  if (!down) for (const [midi, voice] of keys) if (!voice.held) off(midi)
}

function stop() {
  audience = undefined
  sustaining = false
  keys.clear()
  for (const voice of tails) fade(voice, 0.018)
}

function volume(gain: number) {
  if (!Number.isFinite(gain)) return
  masterVolume = Math.max(0, Math.min(1, gain))
  if (!mixer) return
  // End the ramp explicitly. Web Audio can skip silent nodes, leaving a
  // target-only fade to begin on the first attack after muting an idle piano.
  const level = mixer.master.gain
  const now = mixer.ctx.currentTime
  level.cancelAndHoldAtTime(now)
  level.setTargetAtTime(masterVolume, now, 0.006)
  level.setValueAtTime(masterVolume, now + 0.04)
}

function tone(hammer: number, resonance: number) {
  for (const kind of ['hammer','resonance'] as const) {
    const value = kind === 'hammer' ? hammer : resonance
    if (!Number.isFinite(value)) continue
    const level = Math.min(1, Math.max(0, value))
    if (level === levels[kind]) continue
    levels[kind] = level
    for (const voice of tails) {
      const layer = voice.layers[kind]
      if (layer) layer.gain.setTargetAtTime(level, layer.context.currentTime, .008)
    }
  }
}

function click(accent: boolean) {
  if (!mixer) void unlock()
  if (!mixer || unavailable || mixer.ctx.state !== "running") return
  const { ctx } = mixer
  const voice = makeVoice()
  const now = ctx.currentTime
  const tick = ctx.createOscillator()
  tick.type = "triangle"
  tick.frequency.setValueAtTime(accent ? 1450 : 1030, now)
  tick.frequency.exponentialRampToValueAtTime(accent ? 1140 : 820, now + 0.025)
  const gain = attach(voice, tick, accent ? 0.09 : 0.065)
  gain.exponentialRampToValueAtTime(0.0001, now + 0.04)
  tick.start(now)
  tick.stop(now + 0.045)
}

function status(): string {
  if (unavailable || typeof AudioContext === "undefined") return "Audio unavailable"
  if (!mixer) return "Ready to play"
  if (mixer.ctx.state !== "running") return "Audio paused"
  if (!masterVolume) return "Muted"
  if (cache.size) return "House grand"
  return pending.size ? "Loading piano" : "Practice tone"
}

export const piano = { unlock, on, off, pedal, stop, volume, tone, click, status }

// An optional CC0 concert recording, independent of pedal and keys. A failed
// or late load stays silent so it can never start after leaving the review.
let audience: Voice | undefined
let room: AudioBuffer | undefined

async function prepareAudience(ctx: AudioContext) {
  try {
    const res = await fetch(new URL("audio/audience.wav", document.baseURI))
    if (res.ok) room = await ctx.decodeAudioData(await res.arrayBuffer())
  } catch {
    // The visual response still works when this asset is absent.
  }
}

export function silenceAudience(): void {
  if (audience) fade(audience, 0.045)
  audience = undefined
}

export function applause(): void {
  if (!room || !mixer || unavailable || !masterVolume || mixer.ctx.state !== "running") return
  silenceAudience()
  const source = mixer.ctx.createBufferSource()
  source.buffer = room
  const voice = makeVoice()
  audience = voice
  attach(voice, source, 0.18)
  source.addEventListener("ended", () => {
    if (audience === voice) audience = undefined
  })
  source.start()
}
