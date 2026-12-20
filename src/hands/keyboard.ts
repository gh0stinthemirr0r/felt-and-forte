import { shortcuts } from "../keys.ts"

export interface Key {
  note: number
  x: number
  black: boolean
  label: string
}

// Coordinates are in white-key widths, from the left edge of A0.
export const WHITE_LENGTH = 5.8
export const BLACK_LENGTH = 3.65
export const BLACK_WIDTH = 0.55

// Crop by the full key bounds. The center of C♯6 alone falls inside studio.
export const windows = {
  studio: { start: 9, width: 29 }, // C2 through C6
  full: { start: 0, width: 52 }, // A0 through C8
} as const

const firstNote = 21
const lastNote = 108
const labels = new Map(Object.entries(shortcuts).map(([key, note]) => [note, key.toUpperCase()]))

// Shift each accidental from the seam between its two neighboring white keys.
const offsets = new Map([[1, -0.08], [3, 0.08], [6, -0.1], [8, 0], [10, 0.1]])

function buildKeys(): Key[] {
  const result: Key[] = []
  let edge = 0
  for (let note = firstNote; note <= lastNote; note++) {
    const offset = offsets.get(note % 12)
    const black = offset !== undefined
    result.push({ note, x: edge + (offset ?? 0.5), black, label: labels.get(note) ?? "" })
    if (!black) edge++
  }
  return result
}

export const keys: Key[] = buildKeys()

export function keyAt(note: number): Key {
  if (!Number.isInteger(note) || note < firstNote || note > lastNote) {
    throw new RangeError("Expected an integer piano note from 21 to 108")
  }
  return keys[note - firstNote]
}
