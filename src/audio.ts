// Instrument sources, licenses and sampling details are in licenses/piano.md.
import { PianoTone, toneDefaults, bloomDelay } from './tone.ts'
import { isMidiNote } from './instruments.ts'
import { defaultPiano, isPianoId, pianos, pianoStrike, playbackRate, samplesFor, type PianoId, type Recording } from './pianos.ts'
import { attackSeconds, getTake, loadFull, preparePiano, ready, type Take } from './recordings.ts'

type Voice = {
  envelope: GainNode
  layers: Partial<Record<'hammer'|'resonance', GainNode>>
  sources: Set<AudioScheduledSourceNode>
  stopping: boolean
  release: number
  held: boolean
  attackEnd: number
}
const keys = new Map<number, Voice>()
const tails = new Set<Voice>()
let sustaining = false
let masterVolume = 0.8
let selected: PianoId = defaultPiano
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

function makeVoice(midi?: number, release = .37): Voice {
  const { ctx, bus } = mixer!
  const envelope = ctx.createGain()
  envelope.connect(bus)
  const voice: Voice = {
    envelope, release, layers: {}, sources: new Set(), stopping: false, held: true, attackEnd: ctx.currentTime,
  }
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
  voice.stopping = true
  // An immediate key-up must not cancel the velocity ramp and expose
  // the GainNode's default full volume, even within one render quantum.
  const start = Math.max(voice.attackEnd, voice.envelope.context.currentTime)
  // A short unpedalled tap should never start a low note after key-up.
  if (start < voice.attackEnd - attackTime + bloomDelay) voice.layers.resonance?.disconnect()
  voice.envelope.gain.setTargetAtTime(0, start, seconds / 7)
  for (const source of voice.sources) source.stop(start + seconds)
}

// Only the initial attack is resident for every note. Continue from the
// same timestamp in the full recording, without ever re-triggering an attack.
function playRecording(voice: Voice, take: Take, weight: number, midi: number, now: number) {
  const { ctx } = mixer!
  const { recording: r, offset } = take
  const rate = playbackRate(r, midi)
  const start = ctx.createBufferSource()
  start.buffer = take.buffer
  start.playbackRate.value = rate
  const level = take.level * weight
  const gain = attach(voice, start, level, midi)
  if (!take.packed) {
    playFull(start, r, gain, now, offset, rate)
    return
  }

  // Never let a packed attack run into the next note, even on decode failure.
  const seconds = attackSeconds[r.piano]
  const end = now + (seconds - offset) / rate
  const fadeAt = end - Math.min(.065, (end - now) * .25)
  gain.setValueAtTime(level, fadeAt)
  gain.linearRampToValueAtTime(0, end)
  start.start(now, r.slot * seconds + offset)
  start.stop(end)
  void loadFull(r).then(tail => {
    if (!tail || !voice.sources.has(start) || voice.stopping) return
    // Web Audio schedules starts at frame boundaries. Align both recordings
    // and crossfade at unity gain, since their waveforms are correlated.
    const when = Math.ceil(Math.max(now + .15 / rate, ctx.currentTime + .012) * ctx.sampleRate) / ctx.sampleRate
    const elapsed = (when - now) * rate
    const crossfade = Math.min(.025, .04 / rate)
    if (when + crossfade >= fadeAt || elapsed + tail.offset >= (r.loopEnd || tail.buffer.duration)) return
    const source = ctx.createBufferSource()
    source.buffer = tail.buffer
    source.playbackRate.value = rate
    const sustain = attach(voice, source, 0, midi)
    gain.cancelScheduledValues(fadeAt)
    gain.setValueAtTime(level, when)
    gain.linearRampToValueAtTime(0, when + crossfade)
    sustain.setValueAtTime(0, when)
    sustain.linearRampToValueAtTime(level / 2, when + crossfade)
    playFull(source, r, sustain, when, elapsed + tail.offset, rate)
  })
}

function playFull(source: AudioBufferSourceNode, r: Recording, gain: AudioParam, now: number, offset: number, rate: number) {
  if (r.loopEnd) {
    source.loop = true
    source.loopStart = r.loopStart
    source.loopEnd = r.loopEnd
    const decay = r.piano === "electric" ? 1.6 : 2.4
    const loopAt = now + Math.max(.05, (r.loopStart - offset) / rate)
    gain.setTargetAtTime(0, loopAt, decay)
    source.start(now, offset)
    source.stop(loopAt + 9 * decay)
  } else {
    source.start(now, offset)
  }
}

function setVoice(id: PianoId) {
  if (!isPianoId(id) || id === selected) return
  selected = id
  void preparePiano(id)
}

function on(midi: number, velocity = 80) {
  if (!isMidiNote(midi) || !Number.isFinite(velocity)) return
  if (velocity <= 0) return off(midi)
  velocity = Math.min(127, velocity)
  if (!mixer) void unlock()
  if (!mixer || unavailable || mixer.ctx.state === "closed") return
  const { ctx } = mixer
  if (ctx.state !== "running" && !navigator.userActivation?.isActive) return

  const previous = keys.get(midi)
  if (previous) fade(previous, sustaining ? 0.12 : 0.04)
  const { power, release } = pianoStrike(selected, midi, velocity)
  const voice = makeVoice(midi, release)
  const layers = samplesFor(selected, midi, velocity)
  const now = ctx.currentTime
  const strength = velocity / 127
  const strike = 0.035 + 0.965 * strength ** power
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
  const takes = layers.map(([sample, weight]) => ({ take: getTake(sample), weight }))
  const first = takes[0].take
  const second = takes[1]?.take
  if (first || second) {
    if (first && second && first !== second) {
      playRecording(voice, first, takes[0].weight, midi, now)
      playRecording(voice, second, takes[1].weight, midi, now)
    } else {
      playRecording(voice, (first ?? second)!, 1, midi, now)
    }
    return
  }

  // A startup or damaged-file fallback only. Never delay a live MIDI note.
  const hz = 440 * 2 ** ((midi - 69) / 12)
  const partials = [
    { frequency: hz, level: .19, decay: 1.6 },
    { frequency: 2.001 * hz, level: .075, decay: .55 },
    { frequency: 3.006 * hz, level: .04, decay: .17 },
  ]
  for (const { frequency, level, decay } of partials) {
    if (frequency >= ctx.sampleRate / 2) continue
    const oscillator = ctx.createOscillator()
    oscillator.frequency.value = frequency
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
  fade(voice, voice.release)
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
  if (ready(selected)) return pianos.find(p => p.id === selected)!.name
  return "Loading piano"
}

export const piano = { unlock, on, off, pedal, stop, volume, tone, voice: setVoice, click, status }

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
