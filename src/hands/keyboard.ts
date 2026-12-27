import { shortcuts } from "../keys.ts"
import { isMidiNote, type Range } from "../instruments.ts"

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

const labels = new Map(Object.entries(shortcuts).map(([key, note]) => [note, key.toUpperCase()]))

// Shift each accidental from the seam between its two neighboring white keys.
const offsets = new Map([[1, -0.08], [3, 0.08], [6, -0.1], [8, 0], [10, 0.1]])

function buildKeys(): Key[] {
  const result: Key[] = []
  // Twelve natural notes precede A0. Keep the grand's original world
  // coordinates so the same hand pose can be viewed through any crop.
  let edge = -12
  for (let note = 0; note <= 127; note++) {
    const offset = offsets.get(note % 12)
    const black = offset !== undefined
    result.push({ note, x: edge + (offset ?? 0.5), black, label: labels.get(note) ?? "" })
    if (!black) edge++
  }
  return result
}

const midiKeys = buildKeys()
export const keys = midiKeys.slice(21, 109)

export function keyAt(note: number): Key {
  if (!isMidiNote(note)) {
    throw new RangeError("Expected a MIDI note from 0 to 127")
  }
  return midiKeys[note]
}

export const keyWidth = (key: Key) => key.black ? BLACK_WIDTH : 1

// If a transposed controller has no room for five fingers on each side
// of middle C, put the resting hands near its own midpoint instead.
export function handSplit({start,width}:{start:number,width:number}){
  const middle=keyAt(60).x-.5
  return middle-start<5||start+width-middle<5 ? Math.round(start+width/2) : middle
}

export function keyboardView({ low, high }: Range) {
  if (low > high) throw new RangeError("The low note must come first")
  const first = keyAt(low), last = keyAt(high)
  const start = first.x - keyWidth(first) / 2
  const width = last.x + keyWidth(last) / 2 - start
  // Filter by MIDI endpoints, not key centers. Accidentals hang slightly
  // over adjacent whites and can be the first or last key of a controller.
  return { start, width, visible: midiKeys.slice(low, high + 1) }
}

// Size the camera frustum at key height in white-key widths. When the player
// resizes the pane, crop or reveal the backs of the keys rather than
// stretching the hand mesh. A close-up can show just the fingertips.
export const minimumDepth=(detail:boolean)=>detail ? 3.55 : 5.35
export function stageProjection(keySize:number,height:number,detail:boolean){
  const depth=Math.max(minimumDepth(detail),height/keySize)
  // Frame some forearm as well as the wrist where the pane has room.
  const back=detail ? Math.max(-2.35,Math.min(0,depth-8.5))+Math.max(0,depth-13)
    : Math.max(-2.05,Math.min(0,depth-11.4))+Math.max(0,depth-13)
  return {depth,back}
}
