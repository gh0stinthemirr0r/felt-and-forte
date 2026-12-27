import {isMidiNote} from '../instruments.ts'
import {handSplit, keyAt, windows} from './keyboard.ts'

export type Contact = {note:number, left:boolean, finger:number}

// Illustrative adult-hand limits, in white-key widths. Each row starts at
// the thumb side. Check *every* pair, not just the overall octave reach.
const reach = [
  [],
  [0,0,3.8,5.1,6.4,7.1],
  [0,0,0,2.35,3.6,5.1],
  [0,0,0,0,1.95,3.15],
  [0,0,0,0,0,2.05],
]
const minimum = [0,0.26,0.82,1.4,1.98]
type Key = ReturnType<typeof keyAt> & {order:number}
type Pose = {contacts:Contact[], palm:number, inside:number, score:number}

function valid(c:Contact) {
  return Number.isInteger(c.finger) && c.finger >= 1 && c.finger <= 5 &&
    isMidiNote(c.note) && typeof c.left === 'boolean'
}

// Two non-overlapping five-white-key runs guarantee ten reachable contacts.
// In a dense MIDI burst this lets us discard every partial fingering up front.
function canFillBoth(keys:Key[]) {
  let last = -1, length = 0, runs = 0
  for (const key of keys) {
    if (key.black) continue
    length = key.x === last+1 ? length+1 : 1
    last = key.x
    if (length === 5) {
      if (++runs === 2) return true
      length = 0
    }
  }
  return false
}

export type HandBounds = {start:number, width:number}

// Give the thumb most of the work in a spread chord. The ring and little
// fingers can separate by two keys at the limit, but prefer not to.
const stretchCost = [0, 1.8, 7, 10, 16]

// A raised key and the white beside it can share less than half a key
// of lateral room. If the finger on the white also leans toward the
// black, their middle joints collide before either pad reaches its key.
function crowding(path:Contact[], positions:number[], raised:boolean[], depth:number, palm:number, direction:number) {
  let cost = 0
  for (let i=1; i<=depth; i++) {
    const inner = path[i-1].finger
    if (inner === 1 || Math.abs(positions[i]-positions[i-1]) >= .7) continue
    const white = raised[i] ? i-1 : i
    const lean = direction*(positions[white]-palm) - (path[white].finger-3)
    // There is less room for the little finger to reach over the ring
    // finger than for it to curl back onto the white beside the ring.
    const towardBlack = raised[i] ? lean+.22*(inner-3) : -lean-(inner === 4 ? 1.1 : .5)
    cost += Math.max(0,towardBlack-.1)*75
  }
  return cost
}

// With no look-ahead, use the released finger and the layout of raised
// keys to pick a crossing. The thumb slips under a long finger onto a
// white key. In reverse, a long finger passes over the thumb.
function crossing(previous:Contact, key:Key) {
  const step = (key.note-previous.note)*(previous.left ? -1 : 1)
  if (!step || Math.abs(step)>2) return 0
  if (step > 0 && previous.finger === 5) return key.black ? 2 : 1
  if (previous.finger === 1) {
    if (key.black && Math.abs(step) === 1) return 3
    if (step < 0) return previous.note%12 === 0 ? 4 : 3
  }
  if (!key.black && previous.finger >= 3) {
    // On the natural keys, the gap between groups of two and three
    // accidentals leaves room to tuck the thumb onto F (RH) or G (LH).
    const turn = previous.left ? 7 : 5
    if (step > 0 && key.note%12 === turn) return 1
    if (keyAt(previous.note).black && (step>0 || step === -1)) return 1
  }
  return 0
}

function poses(keys:Key[], left:boolean, previous:Contact[], hints:Map<number,Contact>, full:boolean,
  continuing:ReadonlySet<number>|undefined, bounds:HandBounds) {
  const direction = left ? -1 : 1
  const split = handSplit(bounds)
  const high = keys.at(-1)!.x
  const span = high - keys[0].x
  const sameSide = keys[0].x >= split || high < split || (keys.length > 2 && high === split+.5)
  // A rolled triad can start under the pinky or thumb in either direction.
  // Prefer rebalancing that hand to moving the other one across the piano.
  const compact = keys.length <= 5 && (span <= 4.1 || sameSide && span <= reach[1][5])
  // When a second register enters, keep the original bass under its
  // fingers. Otherwise a new middle C can steal a held left thumb.
  const regrip = compact && (span<=4.1 || high<split || keys[0].x>=split)
  const keepHand = regrip ? 5 : 10
  const keepFinger = regrip ? 7 : 55
  const motionWeight = compact && keys.length > 1 ? .25 : 1
  const repeat = keys.length === previous.length && keys.every(k => previous.some(c => c.note === k.note))
  const prior = previous.filter(c => c.left === left)
  const center = prior.reduce((sum,c) => sum + keyAt(c.note).x + direction * (3-c.finger),0) / Math.max(1,prior.length)
  const contacts = keys.map(({note}) => Array.from({length:6},(_,finger) => ({note,left,finger})))
  const weights = keys.map(key => {
    const {note,x,black,order} = key
    const last = previous.find(c => c.note === note)
    // A repeated pitch in its own register can use the same finger even
    // after note-off. Do not inherit a crossover from a released chord.
    const sameGrip = repeat && last?.left === (x < split)
    const reattack = last && continuing && !continuing.has(note) && !sameGrip
    const held = reattack ? undefined : last
    const hint = hints.get(note)
    const wrongSide = left ? x >= split : x < split
    const region = wrongSide ? Math.min(15, 4 + Math.abs(x-split)*1.2) : 0
    const fromC = (x-keyAt(0).x)%7
    const rest = fromC <= 4 ? 3+direction*(fromC-2) : 3
    const nearby = !reattack && prior.length && Math.abs(x-center) < 6
    const from = prior.length === 1 && keys.length === 1 ? prior[0] : undefined
    const pass = from ? crossing(from,key) : 0
    return Array.from({length:6},(_,finger) => {
      // Priorities: coverage, valid score hints, continuity, then comfort.
      const hinted = hint?.left === left ? (hint.finger === finger ? 2000 : 25) : 0
      const retained = held?.left === left ? (held.finger === finger ? keepFinger : keepHand) : 0
      const depth = black && (finger === 1 || finger === 5) ? 6 : 0
      const palm = x + direction * (3-finger)
      const edge = Math.max(0,bounds.start+2.5-palm,palm-(bounds.start+bounds.width-2.5))*3
      const motion = pass ? (finger === pass ? -5 : 1)
        : nearby ? Math.min(10,Math.abs(palm-center)*2) - 5 : Math.abs(finger-rest)*0.8
      // A raised key can be closer to the previous pad than its neighbor.
      // Don't slide a single finger back and forth through a chromatic run.
      const slide = from && from.finger === finger && note !== from.note && Math.abs(note-from.note)<=2 ? 5 : 0
      return 100000 + hinted + retained - region - depth - edge - slide - motion*motionWeight - Math.min(20,order*3)
    })
  })

  // Anchor at each hand's innermost note and grow toward the pinky. All
  // reachable subsets fit in a 13-key window, even in a full MIDI burst.
  const candidates:Pose[] = []
  const path:Contact[] = []
  const positions:number[] = []
  const raised:boolean[] = []
  for (let edge=0; edge<keys.length; edge++) {
    const frontier:Pose[] = []
    function extend(index:number, firstFinger:number, sum:number, score:number, depth:number, allRaised:boolean) {
      const {x} = keys[index]
      allRaised &&= keys[index].black
      const lastFinger = full ? firstFinger : 5
      fingerLoop: for (let finger=firstFinger; finger<=lastFinger; finger++) {
        for (let j=0; j<depth; j++) {
          const other = path[j].finger
          const distance = Math.abs(x-positions[j])
          if (distance > reach[other][finger] || distance < minimum[finger-other]) continue fingerLoop
        }
        const gap = finger-firstFinger+1
        const excess = depth ? Math.abs(x-positions[depth-1])-gap : 0
        const cost = excess > 0 && gap === 1 ? stretchCost[firstFinger-1] : 1.8
        const value = score + weights[index][finger] - excess*excess*cost
        const total = sum + x + direction*(3-finger)
        const palm = total / (depth+1)
        path[depth] = contacts[index][finger]
        positions[depth] = x
        raised[depth] = keys[index].black
        // A higher scoring pose can only replace this one if it leaves
        // at least as much room for the opposite palm and unused fingers.
        if (!full || depth === 4) {
          // A thumb reaching past the white key fronts has less lateral
          // travel. Prefer a different grip over reaching beyond a centered
          // octave, or curling the index back over the thumb onto a natural.
          // Score this completed grip only: the next finger moves the palm.
          let grip = value - crowding(path,positions,raised,depth,palm,direction)
          // Sharing a four-note octave avoids pinning both inner digits
          // while the outer pair is at full extension. A dyad or a written
          // fingering should still be playable at the same span.
          const width = Math.abs(positions[0]-x)
          if (depth>=3) grip -= 48*Math.max(0,width-6)
          if (depth && path[0].finger>1 && !raised[0]) grip -= 6*Math.max(0,width-3)
          // In a three-note spread, give the middle note to the index
          // when it leaves a third or more for the two outer fingers.
          if (depth===2 && finger===5 && path[0].finger===1 && width>=4.75 &&
              Math.abs(positions[1]-x)>=3 && path[1].finger>2) grip -= 5
          // A whole grip on raised keys can move farther up the keyboard.
          // Let the short fingers share spans beyond fingers 2–4.
          if (allRaised && Math.abs(positions[0]-x) > reach[2][4]) {
            if (path[0].finger === 1) grip += 5
            if (finger === 5) grip += 5
          }
          if (path[0].finger === 1 && keys[edge].black) {
            // One tenth of a key beyond the reach costs more than keeping
            // one finger in place, but much less than an explicit score hint.
            grip -= 600*Math.max(0,Math.abs(palm-positions[0])-3.5)
            if (depth && path[1].finger === 2 && Math.abs(positions[1]-positions[0]) < .7) grip -= 70
          }
          let dominated = false
          for (const p of frontier) {
            if (p.score >= grip && direction*(p.palm-palm) >= 0 && p.contacts[0].finger <= path[0].finger) {
              dominated = true
              break
            }
          }
          if (!dominated) {
            for (let i=frontier.length-1; i>=0; i--) {
              const p = frontier[i]
              if (p.score <= grip && direction*(palm-p.palm) >= 0 && p.contacts[0].finger >= path[0].finger) frontier.splice(i,1)
            }
            // Leave space between the hands for each unplayed digit from
            // the innermost contact through the thumb.
            const inside = positions[0]-direction*(path[0].finger-1)*.78
            frontier.push({contacts:path.slice(0,depth+1), palm, inside, score:grip})
          }
        }
        if (finger < 5) {
          for (let i=index+direction; i>=0 && i<keys.length; i+=direction) {
            if (Math.abs(keys[i].note-keys[edge].note) > 12) break
            if (full && Math.abs(keys[i].x-x) > reach[finger][finger+1]) break
            extend(i,finger+1,total,value,depth+1,allRaised)
          }
        }
      }
    }
    // Prefer one hand for a compact figure instead of splitting it at C4.
    extend(edge,1,0,-23,0,true)
    candidates.push(...frontier)
  }
  return candidates.sort((a,b) => b.score-a.score)
}

/** Keep the last nonempty result for movement context. When available,
 * continuing contains only pitches with the same uninterrupted attack. */
export function assign(held:readonly number[], previous:readonly Contact[], hints:readonly Contact[]=[],
  continuing?:ReadonlySet<number>,bounds:HandBounds=windows.full):Contact[] {
  if (!held.length) return []
  const order = new Map<number,number>()
  held.forEach((note,i) => {
    if (isMidiNote(note) && !order.has(note)) order.set(note,i)
  })
  const keys = [...order].map(([note,order]) => ({...keyAt(note),order})).sort((a,b) => a.x-b.x)
  if (!keys.length) return []
  const scoreHints = new Map(hints.filter(valid).map(c => [c.note,c]))
  const prior = previous.filter(valid)
  // Lifting one finger cannot require moving a surviving fingertip. Keep
  // the previous assignment unless a new attack or score hint needs solving.
  if (continuing && prior.length) {
    const survivors = prior.filter(c => order.has(c.note) && continuing.has(c.note))
    if (survivors.length === keys.length && survivors.every(c => {
      const hint = scoreHints.get(c.note)
      return !hint || (hint.left === c.left && hint.finger === c.finger)
    })) return survivors.sort((a,b) => order.get(a.note)!-order.get(b.note)!)
  }
  const full = keys.length >= 10 && canFillBoth(keys)
  const bass = poses(keys,true,prior,scoreHints,full,continuing,bounds)
  const treble = poses(keys,false,prior,scoreHints,full,continuing,bounds)
  const single = bass[0].score > treble[0].score ? bass[0] : treble[0]
  let best = single.contacts, score = single.score
  // Sorted scores bound every remaining pairing, before the clearance cost.
  for (const l of bass) {
    if (l.score+treble[0].score <= score) break
    for (const r of treble) {
      if (l.score+r.score <= score) break
      if (l.contacts[0].note >= r.contacts[0].note) continue
      const separation = r.palm-l.palm
      if (separation < 2.75) continue
      // A quarter key of overlap outweighs keeping one finger in place.
      const overlap = Math.max(0,.82-(r.inside-l.inside))
      const value = l.score + r.score - 6*Math.max(0,4.5-separation)**2 - 225*overlap
      if (value > score) { best = l.contacts.concat(r.contacts); score = value }
    }
  }
  return best.sort((a,b) => order.get(a.note)!-order.get(b.note)!)
}

type Line = {last:Contact, at:number, moving:boolean}

// A block chord needs ordered fingers. A scale briefly has two keys down
// in the opposite order as the thumb passes under a long finger. Only allow
// that exception within an established, stepwise line on the same hand.
function runFinger(line:Line, note:number, overlap:boolean, bounds:HandBounds) {
  const {last}=line
  const key={...keyAt(note),order:0}
  const step=(note-last.note)*(last.left ? -1 : 1)
  // Without lookahead an octave can end on the little finger, then go
  // higher. Change position once instead of sliding 4–5 up every key.
  if (overlap && !keyAt(last.note).black && !key.black &&
      ((step>0 && last.finger===5) || (step<0 && last.finger===1 && !line.moving))) {
    const finger=step>0 ? 1 : 5
    return {from:{...last,finger},to:{note,left:last.left,finger:finger+Math.sign(step)}}
  }
  const candidate=poses([key],last.left,[last],new Map(),false,new Set(),bounds)[0].contacts[0]
  const pair={from:last,to:candidate}
  if (!overlap || step*(candidate.finger-last.finger)>0) return pair
  const thumb=last.finger===1 ? last : candidate
  const long=thumb===last ? candidate : last
  if (line.moving && thumb.finger===1 && !keyAt(thumb.note).black &&
      long.finger>=2 && long.finger<=4) return pair
}

/** Per-keyboard memory. Neither MIDI delivery nor key highlighting waits for a chord. */
export class LiveFingering {
  private previous:Contact[]=[]
  private ids:ReadonlyMap<number,number>=new Map()
  private lines:Line[]=[]
  private chord?:{at:number, prior:Contact[], ids:ReadonlyMap<number,number>, lines:Line[]}

  reset() {
    this.previous=[]
    this.ids=new Map()
    this.lines=[]
    this.chord=undefined
  }

  update(notes:readonly number[], ids:ReadonlyMap<number,number>, hints:readonly Contact[],
    bounds:HandBounds, at:number) {
    const continuing=new Set(notes.filter(n=>ids.has(n) && ids.get(n)===this.ids.get(n)))
    const attack=continuing.size<notes.length
    // MIDI serializes a chord. Replan every packet from the same starting
    // position, even if the first packet briefly looked like a scale step.
    if (!notes.length) this.chord=undefined
    if (attack && (!this.chord || at-this.chord.at>=30 || !continuing.size)) {
      this.chord={at,prior:this.previous,ids:this.ids,lines:this.lines}
    }
    const chord=attack ? this.chord : undefined
    const prior=chord?.prior ?? this.previous
    const result=assign(notes,prior,hints,continuing,bounds)
    if (chord) {
      const held=prior.filter(c=>continuing.has(c.note) && ids.get(c.note)===chord.ids.get(c.note))
      const fresh=result.filter(c=>!held.some(h=>h.note===c.note))
      // Crossing the keyboard's split can give both notes to the other
      // hand. Transfer a solo line thumb-to-thumb when there is space.
      // Otherwise continue with the same hand until a thumb is free.
      if (!hints.length && notes.length===2 && held.length===1 && fresh.length===1) {
        const old=held[0], next=fresh[0]
        const line=chord.lines.find(l=>l.last.note===old.note && l.last.left===old.left && l.last.finger===old.finger)
        if (line?.moving && chord.at-line.at<=260 && old.left!==next.left &&
            (next.note-old.note)*(old.left ? 1 : -1)>0 && Math.abs(next.note-old.note)<=2) {
          const pair=old.finger===1 && !keyAt(old.note).black && !keyAt(next.note).black
            ? {from:old,to:{...next,finger:1}} : runFinger(line,next.note,true,bounds)
          if (pair) {
            result[result.findIndex(c=>c.note===old.note)]=pair.from
            result[result.indexOf(next)]=pair.to
            fresh[0]=pair.to
          }
        }
      }
      // A change of hands or a partial grip needs the full chord solver.
      // Never apply the line from a hand that gave its key to the other.
      const stable=result.length===notes.length &&
        held.every(h=>result.some(c=>c.note===h.note && c.left===h.left))
      const lines:Line[]=[]
      for (const left of [true,false]) {
        const entered=fresh.filter(c=>c.left===left)
        const line=chord.lines.find(l=>l.last.left===left)
        if (!entered.length) {
          if (line) lines.push(line)
          continue
        }
        const kept=held.filter(c=>c.left===left)
        if (entered.length!==1 || kept.length>1 || (kept.length && kept[0].note!==line?.last.note)) continue
        const next=entered[0]
        const interval=line ? Math.abs(next.note-line.last.note) : Infinity
        const moving=!!line && interval>0 && interval<=2 && chord.at-line.at<=260
        let last=next
        if (line && moving && stable && !hints.length &&
            result.every(c=>c.left===left || Math.abs(keyAt(c.note).x-keyAt(next.note).x)>=5)) {
          const pair=runFinger(line,next.note,!!kept.length,bounds)
          if (pair) {
            // A pure note-off then simply leaves the arriving finger on its key.
            if (kept.length) result[result.findIndex(c=>c.note===kept[0].note)]=pair.from
            result[result.indexOf(next)]=pair.to
            last=pair.to
          }
        }
        lines.push({last,at:chord.at,moving})
      }
      this.lines=lines
    }
    this.ids=ids
    if (result.length) this.previous=result
    return result
  }
}
