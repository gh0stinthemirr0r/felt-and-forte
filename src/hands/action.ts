import { BLACK_LENGTH, WHITE_LENGTH } from './keyboard.ts'

// One unit is the width of a white key. The keyboard is drawn in screen
// space, the hands in world space. Screen depth = z - elevation * SLOPE.
export const SLOPE=.175
export const BLACK_RISE=.52
export const padRadius=[.374,.304,.315,.295,.265]

export const keyRise=(black:boolean)=>black?BLACK_RISE:0
const length=(black:boolean)=>black?BLACK_LENGTH:WHITE_LENGTH
const travel=(black:boolean)=>black?.27:.35

// A key pivots at its back. Its front travels farther than a contact at
// mid-key. Project that same travel onto the on-screen key and the pad.
export function keyScale(black:boolean,pressure:number){
  return 1-SLOPE*keyGradient(black,pressure)
}
export function keyGradient(black:boolean,pressure:number){
  return -travel(black)*pressure/length(black)
}
export function surfaceY(black:boolean,z:number,pressure:number){
  return keyRise(black)+keyGradient(black,pressure)*(z-SLOPE*keyRise(black))
}
