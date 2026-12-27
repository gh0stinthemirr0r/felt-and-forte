import { strict as assert } from "node:assert"
import { test } from "node:test"
import { PianoTone, bloomDelay } from "../src/tone.ts"

const now = 7.5
const feltOnly = { hammer: true, resonance: false }
const stringOnly = { hammer: false, resonance: true }

function parameter() {
  const events: [string, number, number, number?][] = []
  return {
    events,
    setValueAtTime: (v:number, t:number) => events.push(["set", v, t]),
    linearRampToValueAtTime: (v:number, t:number) => events.push(["linear", v, t]),
    exponentialRampToValueAtTime: (v:number, t:number) => events.push(["exponential", v, t]),
    setTargetAtTime: (v:number, t:number, decay:number) => events.push(["target", v, t, decay]),
  }
}

// Use the real synthesized samples. Only capture the Web Audio scheduling
// surface, so the tests need neither a browser nor an output device.
function instrument(sampleRate = 48000) {
  let created = 0
  function source() {
    created++
    return {
      buffer: null as AudioBuffer | null, playbackRate: { value: 1 },
      frequency: parameter(), wave: new Float32Array(0),
      setPeriodicWave(wave: Float32Array) { this.wave = wave },
      startTime: NaN, stopTime: NaN,
      start(t:number) { this.startTime = t },
      stop(t:number) { this.stopTime = t },
    }
  }
  const tone = new PianoTone({
    sampleRate,
    createBuffer(_channels:number, length:number) {
      const samples = new Float32Array(length)
      return { getChannelData: () => samples }
    },
    createPeriodicWave: (_real:Float32Array, imaginary:Float32Array) => imaginary,
    createBufferSource: source,
    createOscillator: source,
  } as unknown as BaseAudioContext)

  type Layer = { node: ReturnType<typeof source>, level: number, gain: ReturnType<typeof parameter> }
  return (note:number, velocity = 85, enabled?:typeof feltOnly) => {
    const layers: Partial<Record<"hammer" | "resonance", Layer>> = {}
    const before = created
    tone.play(note, now, velocity, (node, level, kind) => {
      assert.equal(layers[kind], undefined, "one source per layer per attack")
      const gain = parameter()
      layers[kind] = { node: node as unknown as ReturnType<typeof source>, level, gain }
      return gain as unknown as AudioParam
    }, enabled)
    assert.equal(created - before, Object.keys(layers).length, "no unused sources")
    return layers
  }
}

test("felt starts immediately with a finite, short, decaying signal and tracks velocity", () => {
  for (const rate of [44100, 48000]) {
    const play = instrument(rate)
    const soft = play(60, 1, feltOnly).hammer!
    const loud = play(60, 127, feltOnly).hammer!
    assert.equal(soft.node.startTime, now)
    assert.ok(soft.level > 0 && soft.level < loud.level)
    assert.ok(soft.node.playbackRate.value < loud.node.playbackRate.value)
    const samples = loud.node.buffer!.getChannelData(0)
    assert.equal(samples.length, Math.ceil(rate * 0.09))
    assert.ok(samples.every(v => Number.isFinite(v) && Math.abs(v) <= 1.00001))
    assert.ok(samples.some(v => Math.abs(v) > 0.9))
    assert.ok(samples[0] === 0 && samples.at(-1) === 0)
    const energy = (a:Float32Array) => a.reduce((sum, v) => sum + v*v, 0)
    const window = Math.floor(samples.length / 4)
    assert.ok(energy(samples.slice(0, window)) > 100 * energy(samples.slice(-window)))
  }
})

test("each pitch changes its felt sample on repeated notes and repeated five-note chords", () => {
  for (const notes of [[60], [48, 55, 60, 64, 67]]) {
    const play = instrument()
    const previous = new Map<number, Float32Array>()
    for (let repeat = 0; repeat < 32; repeat++) {
      for (const note of notes) {
        const samples = play(note, 90, feltOnly).hammer!.node.buffer!.getChannelData(0)
        const last = previous.get(note)
        if (last) assert.ok(samples.some((v,i) => v !== last[i]), `repeated felt at MIDI ${note}, attack ${repeat}`)
        previous.set(note, samples.slice())
      }
    }
  }
})

test("the sustained layer blooms after the strike and settles one octave below pitch", () => {
  const play = instrument()
  assert.equal(bloomDelay, 0.13)
  const start = now + bloomDelay
  for (const note of [60, 69, 81]) {
    const { hammer, resonance } = play(note)
    assert.equal(hammer!.node.startTime, now)
    const { node, level, gain } = resonance!
    assert.ok(level > 0 && level < hammer!.level)
    assert.ok(node.wave[1] > 0)
    assert.equal(node.startTime, start)
    const octave = (440 * 2 ** ((note - 69) / 12)) / 2
    assert.deepEqual(node.frequency.events, [
      ["set", octave * 1.002, start],
      ["exponential", octave, start + 0.85],
    ])
    const peak = start + 0.22
    assert.deepEqual(gain.events.slice(0, 2), [["set", 0, start], ["linear", level, peak]])
    const [shape, target, time, decay] = gain.events[2]
    assert.deepEqual([shape, target, time], ["target", 0, peak])
    assert.ok(decay! > 0 && Number.isFinite(node.stopTime) && node.stopTime > peak + decay!)
  }
})

test("disabled layers, sub-audible octaves and invalid input do not schedule unwanted sources", () => {
  const play = instrument()
  assert.deepEqual(Object.keys(play(60, 80, feltOnly)), ["hammer"])
  assert.deepEqual(Object.keys(play(60, 80, stringOnly)), ["resonance"])
  assert.deepEqual(play(60, 80, { hammer: false, resonance: false }), {})
  assert.deepEqual(Object.keys(play(21)), ["hammer"])
  assert.ok(play(108).resonance)
  for (const note of [0, 12, 20, 109, 127]) assert.ok(play(note).hammer)
  for (const note of [-1, 128, 60.5, NaN]) assert.deepEqual(play(note), {})
  for (const velocity of [-1, 0, NaN, Infinity]) assert.deepEqual(play(60, velocity), {})
  assert.equal(play(60, 200).hammer!.level, play(60, 127).hammer!.level)
})
