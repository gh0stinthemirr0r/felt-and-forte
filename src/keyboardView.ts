import type {Range} from './instruments.ts'

export const fullGrand:Range={low:21,high:108}
export const homeKeys:Range={low:36,high:96}
export const contains=(r:Range,n:number)=>r.low<=n&&n<=r.high

// Only the unconfigured virtual keyboard expands. An instrument with a
// confirmed range is a fixed frame of reference, even on stray MIDI input.
export function virtualRange(extended:boolean, pitches:number[]):Range{
  const r=extended?fullGrand:homeKeys
  if(pitches.every(n=>contains(r,n)))return r
  return {low:Math.min(fullGrand.low,...pitches),high:Math.max(fullGrand.high,...pitches)}
}

// Follow a phrase by measures, or the last strike in free play. Keep the
// enlarged keyboard stable as long as all the important notes still fit.
export function passageRange(board:Range, anchor:number, notes:number[], previous?:Range):Range{
  const width=Math.min(19,board.high-board.low)
  const center=Math.max(board.low,Math.min(board.high,anchor))
  const group=[center,...notes.filter(n=>contains(board,n))]
  let lo=Math.min(...group),hi=Math.max(...group)
  if(hi-lo>width)lo=hi=center
  if(previous&&contains(board,previous.low)&&contains(board,previous.high)&&
    previous.high-previous.low>=width-2&&contains(previous,lo)&&contains(previous,hi))return previous
  const black=(n:number)=>[1,3,6,8,10].includes(n%12)
  let left=Math.max(board.low,Math.min(board.high-width,Math.round((lo+hi-width)/2)))
  let right=left+width
  if(black(left)&&left>board.low)left--
  if(black(right)&&right<board.high)right++
  return {low:left,high:right}
}
