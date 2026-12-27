import { BLACK_LENGTH, BLACK_WIDTH, WHITE_LENGTH, keyAt } from './keyboard.ts'

// OpenPiano solves in millimetres, relative to the midpoint of an 88-key
// keyboard. The front edge of a white key is z=0. Crops never move this origin.
export const MM = 23.5
export const SLOPE = .175
export const worldX = (x:number) => (x - 26) * MM

// The renderer and the hand rig share the measured positions of this
// keyboard, including the thinner white stems between adjacent sharps.
export function keyGeometry(pitch:number) {
  const key = keyAt(pitch)
  const x = worldX(key.x)
  const before = pitch > 0 ? keyAt(pitch - 1) : undefined
  const after = pitch < 127 ? keyAt(pitch + 1) : undefined
  const lo = before?.black ? worldX(before.x + BLACK_WIDTH/2) : x-MM/2
  const hi = after?.black ? worldX(after.x - BLACK_WIDTH/2) : x+MM/2
  return {x, dark:key.black, stem:[lo,hi]}
}

export function keyScale(black:boolean,pressure:number) {
  return 1 + SLOPE * pressure * (black ? .27/BLACK_LENGTH : .35/WHITE_LENGTH)
}
