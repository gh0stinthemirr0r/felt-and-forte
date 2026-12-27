import type { Studio } from './model.ts'

export type Range = { low: number, high: number }
export type Instrument = Range & { device: string }

// These are starting points. Even two keyboards with the same number of
// keys can start on different notes, and their octave controls can move both.
export const presets: readonly Range[] = [
  { low: 48, high: 72 },  // 25
  { low: 41, high: 72 },  // 32
  { low: 48, high: 84 },  // 37
  { low: 36, high: 84 },  // 49
  { low: 36, high: 96 },  // 61
  { low: 31, high: 91 },  // 61, G to G
  { low: 28, high: 100 }, // 73
  { low: 28, high: 103 }, // 76
  { low: 21, high: 108 }, // 88
  { low: 12, high: 108 }, // 97
]

export function isMidiNote(note: number) {
  return Number.isInteger(note) && note >= 0 && note <= 127
}

export function validRange(range: Range) {
  return isMidiNote(range.low) && isMidiNote(range.high) && range.low < range.high
}

export function keyCount({ low, high }: Range) {
  return high - low + 1
}

const names = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B']
// Unlike a rest in a written score, MIDI note 0 is a real key.
export function noteName(note: number) {
  return names[note % 12] + (Math.floor(note / 12) - 1)
}

export function rangeName(range: Range) {
  return `${keyCount(range)} keys · ${noteName(range.low)}–${noteName(range.high)}`
}

export function validInstruments(value: unknown): value is Instrument[] {
  if (!Array.isArray(value)) return false
  const seen = new Set<string>()
  for (const item of value) {
    if (!item || typeof item.device !== 'string' || !validRange(item) || seen.has(item.device)) return false
    seen.add(item.device)
  }
  return true
}

// Empty device name is reserved for a manually configured keyboard. Use
// data rows so arbitrary device names never become object property names.
export function remembered(studio: Studio, device: string): Range | undefined {
  const row = studio.instruments?.find(item => item.device === device)
  if (row) return { low: row.low, high: row.high }
}

export function remember(studio: Studio, device: string, range: Range) {
  if (!validRange(range)) throw new RangeError('Expected two ordered MIDI endpoints')
  const others = studio.instruments?.filter(item => item.device !== device) ?? []
  // Replace rather than mutate the array so a guest can restore the original.
  studio.instruments = [...others, { device, low: range.low, high: range.high }]
}

// WinMM supplies display names, not physical serial numbers. Avoid collisions
// when two inputs have the same name or the driver omits the name.
export function portNames(inputs: (string | null | undefined)[]) {
  const names = inputs.map(name => name?.trim() || 'MIDI input')
  const reserved = new Set(names)
  const used = new Set<string>()
  return names.map(name => {
    let unique = name
    if (used.has(name)) {
      let i = 2
      do { unique = `${name} (${i++})` } while (reserved.has(unique) || used.has(unique))
    }
    used.add(unique)
    return unique
  })
}
