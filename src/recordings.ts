// Keep every attack playable without decoding hours of stereo tails into RAM.
// The short FLACs contain the same start as the corresponding long recordings.
import { banks, defaultPiano, pianos, samplesFor, type PianoId, type Recording } from "./pianos.ts"

// Matches scripts/import-pianos.py. A bass-heavy felt chord can require
// ten concurrent 40-second recordings. Short electric samples decode faster.
export const attackSeconds = { house: 1.2, concert: 1.5, felt: 2, upright: .9, electric: .6 }
export type Take = {
  recording: Recording
  buffer: AudioBuffer
  offset: number
  level: number
  packed: boolean
}

const starts = new Map<Recording, Take>()
const full = new Map<Recording, Take>()
const loads = new Map<Recording, Promise<Take | undefined>>()
const waiting: (() => void)[] = []
let decoding = 0
const warming = new Map<PianoId, Promise<void>>()
const decoders = new Map<number, OfflineAudioContext>()
const budget = 112 * 1024 * 1024
let memory = 0
const size = (b: AudioBuffer) => b.length * b.numberOfChannels * Float32Array.BYTES_PER_ELEMENT

// Match the source rate, including the loop points. Resampling a concatenated
// buffer could otherwise introduce samples from the preceding note.
async function decode(id: PianoId, file: string) {
  const rate = id === "felt" ? 48000 : 44100
  let decoder = decoders.get(rate)
  if (!decoder) {
    decoder = new OfflineAudioContext(2, 1, rate)
    decoders.set(rate, decoder)
  }
  const res = await fetch(new URL("audio/" + file, document.baseURI))
  if (!res.ok) throw Error("Piano recording unavailable")
  return decoder.decodeAudioData(await res.arrayBuffer())
}

function prepare(recording: Recording, buffer: AudioBuffer, packed: boolean): Take {
  const left = buffer.getChannelData(0)
  const right = buffer.numberOfChannels > 1 ? buffer.getChannelData(1) : left
  const base = packed ? recording.slot * Math.round(attackSeconds[recording.piano] * buffer.sampleRate) : 0
  const end = Math.min(left.length, base + Math.round(.25 * buffer.sampleRate))
  const scale = packed ? 2 : 1
  let peak = 0, energy = 0
  for (let i = base; i < end; i++) {
    peak = Math.max(peak, Math.abs(left[i]), Math.abs(right[i]))
    energy += left[i] ** 2 + right[i] ** 2
  }
  if (!(peak > .0001)) throw Error("Empty piano recording")
  let first = base
  while (Math.max(Math.abs(left[first]), Math.abs(right[first])) < .04 * peak) first++
  const rms = Math.sqrt(energy / (2 * (end - base)))
  // The mono electric recording sustains more energy than the acoustic
  // instruments. Match the perceived level when switching at a fixed velocity.
  const trim = recording.piano === "electric" ? .7 : recording.piano === "felt" ? .88 : 1
  const level = trim * Math.min(4.5 * scale, .39 / (.68 * peak + 1.1 * rms))
  const offset = Math.max(0, (first - base) / buffer.sampleRate - .002)
  return { recording, buffer, level, offset, packed }
}

export function warm(id: PianoId) {
  const existing = warming.get(id)
  if (existing) return existing
  const loading = decode(id, id + "-attacks.flac").then(buffer => {
    if (buffer.length !== Math.round(attackSeconds[id] * buffer.sampleRate) * banks[id].length)
      throw Error("Incorrect piano attack count")
    for (const r of banks[id]) starts.set(r, prepare(r, buffer, true))
  }).catch(() => {
    // A missing attack pack must not prevent use of the individual recordings.
    warming.delete(id)
  })
  warming.set(id, loading)
  return loading
}

// Keep a glissando from starting dozens of large decodes at the same time.
async function decodeFull(r: Recording) {
  if (decoding < 5) decoding++
  else await new Promise<void>(resume => waiting.push(resume))
  try {
    return await decode(r.piano, r.file)
  } finally {
    const next = waiting.shift()
    if (next) next()
    else decoding--
  }
}

// Decode tails only when requested. Playing sources retain their own buffer
// across LRU eviction. Concurrent strikes of the same note share one decode.
export function loadFull(r: Recording): Promise<Take | undefined> {
  const cached = full.get(r)
  if (cached) return Promise.resolve(cached)
  const pending = loads.get(r)
  if (pending) return pending
  const load = decodeFull(r).then(buffer => {
    const take = prepare(r, buffer, false)
    full.set(r, take)
    memory += size(buffer)
    while (memory > budget && full.size > 1) {
      const oldest = full.values().next().value!
      memory -= size(oldest.buffer)
      full.delete(oldest.recording)
    }
    return take
  }).catch(() => undefined).finally(() => loads.delete(r))
  loads.set(r, load)
  return load
}

export function ready(id: PianoId) {
  return banks[id].some(r => starts.has(r) || full.has(r))
}

export function getTake(r: Recording) {
  const take = full.get(r)
  if (take) {
    full.delete(r)
    full.set(r, take)
    return take
  }
  const start = starts.get(r)
  if (start) return start
  void loadFull(r)
  // During startup never borrow a note from a different piano.
  let nearest: Take | undefined
  for (const sample of full.values()) {
    const other = sample.recording
    if (other.piano !== r.piano || Math.abs(other.root - r.root) > 5) continue
    if (!nearest || Math.abs(other.root - r.root) < Math.abs(nearest.recording.root - r.root)) nearest = sample
  }
  return nearest
}

export function preparePiano(id: PianoId) {
  if (typeof document === "undefined" || typeof OfflineAudioContext === "undefined") return
  const preview = Promise.all(samplesFor(id, 60, 85).map(([r]) => loadFull(r)))
  return Promise.race([warm(id), preview])
}

const initial = preparePiano(defaultPiano)
if (initial) void initial.then(async () => {
  // Load the other instruments sequentially so the hands and audio can start first.
  for (const { id } of pianos) if (id !== defaultPiano) await warm(id)
})
