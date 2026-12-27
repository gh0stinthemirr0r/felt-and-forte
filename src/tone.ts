import { isMidiNote } from "./instruments.ts"

type Layer = "hammer" | "resonance"
type Attach = (source: AudioScheduledSourceNode, level: number, kind: Layer) => AudioParam
const both = { hammer: true, resonance: true }
export const toneDefaults = {hammerNoise:0.24,sustainResonance:0.20} as const
export const bloomDelay = .13

// Precompute a few strikes per context. Two low-pass stages soften the felt
// noise, then subtract the low end to leave room for the wooden action.
function hammer(ctx: BaseAudioContext, variant: number) {
  const rate = ctx.sampleRate
  const buffer = ctx.createBuffer(1, Math.ceil(rate * 0.09), rate)
  const samples = buffer.getChannelData(0)
  const tau = 2 * Math.PI
  const treble = 1 - Math.exp(-tau * (1900 + 135 * variant) / rate)
  const bass = 1 - Math.exp(-tau * 410 / rate)
  let seed = 173 + 929 * variant
  let first = 0, second = 0, low = 0, peak = 0
  for (let i = 0; i < samples.length; i++) {
    const t = i / rate
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    first += treble * (seed / 2147483648 - 1 - first)
    second += treble * (first - second)
    low += bass * (second - low)
    const felt = (second - low) * Math.exp(-t * 101)
    const wood = 0.10 * Math.sin(tau * (174 + variant * 4) * t)
               + 0.05 * Math.sin(tau * (363 - variant * 5) * t)
    const attack = 1 - Math.exp(-t * 720)
    const tail = Math.min(1, (samples.length - 1 - i) / (rate * 0.01))
    samples[i] = (felt + wood * Math.exp(-t * 77)) * attack * attack * tail
    peak = Math.max(peak, Math.abs(samples[i]))
  }
  for (let i = 0; i < samples.length; i++) samples[i] /= peak
  return buffer
}

// The caller owns voice release, sustain and the two user mix controls.
// Attach supplies a separate gain initialized to each layer's maximum.
export class PianoTone {
  private readonly ctx: BaseAudioContext
  private readonly strikes: AudioBuffer[]
  private readonly string: PeriodicWave
  private readonly previous = new Int8Array(128).fill(-1)
  private seed = 41833

  constructor(ctx: BaseAudioContext) {
    this.ctx = ctx
    this.strikes = Array.from({ length: 5 }, (_, i) => hammer(ctx, i))
    this.string = ctx.createPeriodicWave(new Float32Array(4), new Float32Array([0, 1, 0.09, 0.035]))
  }

  play(note: number, now: number, velocity: number, attach: Attach, enabled = both): void {
    if (!isMidiNote(note) || !Number.isFinite(velocity) || velocity <= 0) return
    if (enabled.hammer) {
      const strength = Math.min(velocity / 127, 1)
      const source = this.ctx.createBufferSource()
      // Vary each pitch independently, including repeated five-note
      // chords. Keep the sequence reproducible for offline recordings.
      this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0
      const previous = this.previous[note]
      let index = this.seed % (this.strikes.length - (previous < 0 ? 0 : 1))
      if (previous >= 0 && index >= previous) index++
      this.previous[note] = index
      source.buffer = this.strikes[index]
      // A faster impact has a shorter, brighter attack. The voice envelope
      // already accounts for the large change of loudness with velocity.
      const variation = (this.seed / 4294967296 - .5) * .04
      source.playbackRate.value = 0.78 + 0.35 * strength + 0.0015 * (note - 60) + variation
      attach(source, 0.044 + 0.024 * strength, "hammer")
      source.start(now)
    }
    if (!enabled.resonance) return

    const hz = 220 * 2 ** ((note - 69) / 12)
    const low = Math.min(1, Math.max(0, (hz - 20) / 36))
    const level = 0.029 * low * low * Math.min(1, 320 / hz)
    if (level < 0.0001) return

    // Let the piano speak first. The lower octave enters gradually and
    // settles a few cents toward pitch as the string loses energy.
    const source = this.ctx.createOscillator()
    source.setPeriodicWave(this.string)
    const start = now + bloomDelay
    const bloom = start + 0.22
    const decay = Math.max(0.35, Math.min(1.5, Math.sqrt(135 / hz)))
    source.frequency.setValueAtTime(hz * 1.002, start)
    source.frequency.exponentialRampToValueAtTime(hz, start + 0.85)
    const amplitude = attach(source, level, "resonance")
    amplitude.setValueAtTime(0, start)
    amplitude.linearRampToValueAtTime(level, bloom)
    amplitude.setTargetAtTime(0, bloom, decay)
    source.start(start)
    source.stop(bloom + 8 * decay)
  }
}
