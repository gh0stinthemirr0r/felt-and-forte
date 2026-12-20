import {keyAt} from './keyboard.ts'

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
type Pose = {contacts:Contact[], palm:number, score:number}

function valid(c:Contact) {
  return Number.isInteger(c.finger) && c.finger >= 1 && c.finger <= 5 &&
    Number.isInteger(c.note) && c.note >= 21 && c.note <= 108 && typeof c.left === 'boolean'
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

function poses(keys:Key[], left:boolean, previous:Contact[], hints:Map<number,Contact>, full:boolean, continuing?:ReadonlySet<number>) {
  const direction = left ? -1 : 1
  const prior = previous.filter(c => c.left === left)
  const center = prior.reduce((sum,c) => sum + keyAt(c.note).x + direction * (3-c.finger),0) / Math.max(1,prior.length)
  const contacts = keys.map(({note}) => Array.from({length:6},(_,finger) => ({note,left,finger})))
  const weights = keys.map(({note,x,black,order}) => {
    const last = previous.find(c => c.note === note)
    const reattack = last && continuing && !continuing.has(note)
    const held = reattack ? undefined : last
    const hint = hints.get(note)
    const wrongSide = left ? note >= 60 : note < 60
    const region = wrongSide ? Math.min(15, 4 + Math.abs(note-59.5)*0.7) : 0
    const fromC = (x-keyAt(24).x+7)%7
    const rest = fromC <= 4 ? 3+direction*(fromC-2) : 3
    const nearby = !reattack && prior.length && Math.abs(x-center) < 6
    const step = prior.length === 1 && keys.length === 1 ? (x-keyAt(prior[0].note).x)*direction : 0
    // If a released fifth finger runs out of room, allow a thumb pass.
    // For the reverse move a longer finger can pass over a released thumb.
    const pass = step > 0 && step <= 1.5 && prior[0].finger === 5 ? (black ? 2 : 1)
      : step < 0 && step >= -1.5 && prior[0].finger === 1 ? 3 : 0
    return Array.from({length:6},(_,finger) => {
      // Priorities: coverage, valid score hints, continuity, then comfort.
      const hinted = hint?.left === left ? (hint.finger === finger ? 2000 : 25) : 0
      const retained = held?.left === left ? (held.finger === finger ? 55 : 10) : 0
      const depth = black && (finger === 1 || finger === 5) ? 6 : 0
      const palm = x + direction * (3-finger)
      const edge = Math.max(0,2.5-palm,palm-49.5)*3
      const motion = pass ? (finger === pass ? -5 : 1)
        : nearby ? Math.min(10,Math.abs(palm-center)*2) - 5 : Math.abs(finger-rest)*0.8
      return 100000 + hinted + retained - region - depth - edge - motion - Math.min(20,order*3)
    })
  })

  // Anchor at each hand's innermost note and grow toward the pinky. All
  // reachable subsets fit in a 13-key window, even if all 88 keys are down.
  const candidates:Pose[] = []
  const path:Contact[] = []
  const positions:number[] = []
  for (let edge=0; edge<keys.length; edge++) {
    const frontier:Pose[] = []
    function extend(index:number, firstFinger:number, sum:number, score:number, depth:number) {
      const {x} = keys[index]
      const lastFinger = full ? firstFinger : 5
      fingerLoop: for (let finger=firstFinger; finger<=lastFinger; finger++) {
        for (let j=0; j<depth; j++) {
          const other = path[j].finger
          const distance = Math.abs(x-positions[j])
          if (distance > reach[other][finger] || distance < minimum[finger-other]) continue fingerLoop
        }
        const strain = depth ? (Math.abs(x-positions[depth-1]) - (finger-firstFinger+1))**2 : 0
        const value = score + weights[index][finger] - strain*1.8
        const total = sum + x + direction*(3-finger)
        const palm = total / (depth+1)
        path[depth] = contacts[index][finger]
        positions[depth] = x
        // A higher scoring pose with at least as much palm clearance
        // dominates this one for every possible opposing hand.
        if (!full || depth === 4) {
          // A thumb reaching past the white key fronts has less lateral
          // travel. Prefer a different grip over reaching beyond a centered
          // octave, or curling the index back over the thumb onto a natural.
          // Score this completed grip only: the next finger moves the palm.
          let grip = value
          if (path[0].finger === 1 && keys[edge].black) {
            // One tenth of a key beyond the reach costs more than keeping
            // one finger in place, but much less than an explicit score hint.
            grip -= 600*Math.max(0,Math.abs(palm-positions[0])-3.5)
            if (depth && path[1].finger === 2 && Math.abs(positions[1]-positions[0]) < .7) grip -= 70
          }
          let dominated = false
          for (const p of frontier) {
            if (p.score >= grip && direction*(p.palm-palm) >= 0) { dominated = true; break }
          }
          if (!dominated) {
            for (let i=frontier.length-1; i>=0; i--) {
              const p = frontier[i]
              if (p.score <= grip && direction*(palm-p.palm) >= 0) frontier.splice(i,1)
            }
            frontier.push({contacts:path.slice(0,depth+1), palm, score:grip})
          }
        }
        if (finger < 5) {
          for (let i=index+direction; i>=0 && i<keys.length; i+=direction) {
            if (Math.abs(keys[i].note-keys[edge].note) > 12) break
            if (full && Math.abs(keys[i].x-x) > reach[finger][finger+1]) break
            extend(i,finger+1,total,value,depth+1)
          }
        }
      }
    }
    // Prefer one hand for a compact figure instead of splitting it at C4.
    extend(edge,1,0,-23,0)
    candidates.push(...frontier)
  }
  return candidates.sort((a,b) => b.score-a.score)
}

/** Keep the last nonempty result for movement context. When available,
 * continuing contains only pitches with the same uninterrupted attack. */
export function assign(held:readonly number[], previous:readonly Contact[], hints:readonly Contact[]=[], continuing?:ReadonlySet<number>):Contact[] {
  if (!held.length) return []
  const order = new Map<number,number>()
  held.forEach((note,i) => {
    if (Number.isInteger(note) && note >= 21 && note <= 108 && !order.has(note)) order.set(note,i)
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
  const bass = poses(keys,true,prior,scoreHints,full,continuing)
  const treble = poses(keys,false,prior,scoreHints,full,continuing)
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
      const value = l.score + r.score - 6*Math.max(0,4.5-separation)**2
      if (value > score) { best = l.contacts.concat(r.contacts); score = value }
    }
  }
  return best.sort((a,b) => order.get(a.note)!-order.get(b.note)!)
}
