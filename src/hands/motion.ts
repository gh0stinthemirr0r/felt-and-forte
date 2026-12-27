import { keyGeometry, MM, worldX } from './action.ts'
import type { Contact, HandBounds } from './assignment.ts'
import { handSplit } from './keyboard.ts'
import { depression, home, limit, type Strike } from './openpiano/action.ts'
import { Performer, type PoseSnapshot, type Flight } from './openpiano/performer.ts'

export interface HandFrame {
  contacts: Contact[]
  attacks: ReadonlyMap<number, number>
  velocities: ReadonlyMap<number, number>
  bounds: HandBounds
  cue?: Contact
  still: boolean
  at: number
  session: {motion?: LiveMotion}
}

// All times in the solver are seconds relative to the most recent input.
// Freeze a settled grip until the next real input, even if a key is held
// for minutes. Never ask the audio path to wait for a speculative note.
const settled = .32
const rebound = .042
const hands = ['left','right'] as const
function flight(duration = 0): Flight { return {duration, elapsed:0} }
const handOf = (c: Contact) => c.left ? 'left' : 'right'
function strike(c: Contact, velocity: number, down: number, time: number): Strike {
  const {x, dark} = keyGeometry(c.note)
  return {
    pitch:c.note, hand:handOf(c), finger:c.finger, velocity, x, dark,
    down, time, release:1, leave:1, up:1, touchZ:0, center:0,
  }
}

function idle(bounds: HandBounds, previous?: Performer): [number,number] {
  const split = handSplit(bounds)
  const low = worldX(bounds.start + 2.5), high = worldX(bounds.start + bounds.width - 2.5)
  let left = limit(previous ? -previous.left.origin.x : worldX(split - 4.5), low, high)
  let right = limit(previous ? previous.right.origin.x : worldX(split + 3), low, high)
  const gap = Math.min(6.5*MM, high-low)
  if (right-left < gap) {
    left = limit((left+right-gap)/2, low, high-gap)
    right = left+gap
  }
  return [left,right]
}

export class LiveMotion {
  private frame?: HandFrame
  private player!: Performer
  private previous?: PoseSnapshot
  private transition = {left:flight(), right:flight()}
  private strikes = new Map<number,Strike>()
  private lastAttack = new Map<Strike['hand'],{at:number, note:Strike}>()
  private releases = new Map<number,{at:number, depth:number}>()
  private lastSample = -1
  readonly travel = new Map<number,number>()
  time = 0
  moving = false

  private change(frame: HandFrame) {
    const old = this.frame
    const animate = old && !frame.still
    // A MIDI packet can fall between two display refreshes. Carry the pose
    // at the time of the packet, including any key still on its way down.
    if (animate && this.moving && frame.at > old.at + this.time * 1000)
      this.sample(old,frame.at)
    const start = idle(frame.bounds,this.player)
    this.previous = animate ? this.player.snapshot() : undefined
    const current = new Map<number,Strike>()
    const retained = new Map<Strike,Strike>()
    const events: Strike[] = []
    const previousFlight = this.transition
    this.transition = {left:flight(), right:flight()}
    const elapsed = old ? Math.max(this.time,(frame.at - old.at)/1000) : 0
    for (const c of frame.contacts) {
      const prior = this.strikes.get(c.note)
      const held = prior && old?.attacks.get(c.note) === frame.attacks.get(c.note)
      const velocity = limit((frame.velocities.get(c.note) ?? 85)/127)
      const duration = .060 - .034 * velocity
      // A restrike on the same pitch needs a moment to clear the key.
      const down = held ? Math.max(-.4,prior.down-elapsed) : prior ? .015 : 0
      const bottom = held ? Math.max(-.32,prior.time-elapsed) : down+duration
      const n = strike(c,velocity,down,bottom)
      if (held && prior.hand === n.hand && prior.finger === n.finger) {
        n.run = prior.run
        retained.set(n,prior)
      }
      else {
        const before = this.previous?.[n.hand]
        const target = n.x * (c.left ? -1 : 1) - home[c.finger-1]
        const distance = before ? Math.abs(before.origin.x-target) : 0
        // A bass jump must not slow down a treble strike (or vice versa).
        const landing = duration + Math.min(.055, distance*.00024)
        const move = this.transition[n.hand]
        move.duration = Math.max(move.duration, landing)
      }
      current.set(c.note,n)
      events.push(n)
    }

    for (const hand of hands) {
      if (this.transition[hand].duration) {
        const group = events.filter(n=>n.hand===hand)
        const fresh = group.filter(n=>!retained.has(n))
        const last = this.lastAttack.get(hand)
        this.lastAttack.delete(hand)
        if (fresh.length===1 && !frame.still) {
          const n = fresh[0]
          if (last && frame.at-last.at>=30 && frame.at-last.at<=260 &&
              group.every(k=>k===n || k.pitch===last.note.pitch)) {
            const step = (n.pitch-last.note.pitch)*(hand==='left' ? -1 : 1)
            if (step && Math.abs(step)<=2) {
              n.run={direction:Math.sign(step),crossing:step*(n.finger-last.note.finger)<0}
            }
          }
          if (group.length===1 || n.run) this.lastAttack.set(hand,{at:frame.at,note:n})
        }
        continue
      }
      const prior = previousFlight[hand]
      // The other hand playing or a legato note lifting must not restart
      // a strike mid-flight. Preserve the remaining time AND approach speed.
      const age = prior.elapsed + elapsed
      this.transition[hand] = age < prior.duration && events.some(n=>n.hand===hand)
        ? {duration:prior.duration,elapsed:age} : flight(.085)
    }
    for (const [pitch,release] of this.releases)
      if (current.has(pitch) || frame.at-release.at>=1000*rebound) this.releases.delete(pitch)
    for (const [pitch,prior] of this.strikes) {
      if (current.has(pitch)) continue
      this.releases.set(pitch,{at:frame.at, depth:this.travel.get(pitch) ?? 1})
      // A held grip follows the key up. In a run the releasing finger
      // leaves earlier, letting the palm pass over the thumb.
      if (!frame.still && !(frame.cue && handOf(frame.cue)===prior.hand) &&
          !events.some(n=>n.hand===prior.hand && !retained.has(n))) {
        const leaving = events.some(n=>n.hand===prior.hand && n.run?.crossing)
        const released = {...prior, down:-.4, time:-.3, release:0, leave:leaving ? .018 : rebound, up:rebound}
        events.push(released)
        retained.set(released,prior)
      }
    }
    const cue = frame.cue
    if (cue && !events.some(n=>n.hand===handOf(cue)) && !current.has(cue.note)) {
      // Hover over the written finger's next key. It cannot enter key travel.
      events.push(strike(cue,.5,settled+.04,settled+.08))
    }
    const player = new Performer(events.sort((a,b)=>a.time-b.time),start)
    // A change of grip must not make a continuing finger slide along the key.
    for (const [n,anchor] of retained) {
      // MIDI packets for a single chord often arrive a few ms apart.
      // A finger still in flight must finish its arc, not snap to the key.
      const move = previousFlight[n.hand]
      n.anchored = (anchor.anchored || move.elapsed+elapsed>=move.duration) &&
        (this.travel.get(n.pitch) ?? 0) >= .999
      if(n.anchored){
        n.x = anchor.x
        n.touchZ = anchor.touchZ
      }
    }
    this.strikes = current
    this.player = player
    this.frame = frame
    this.lastSample = -1
  }

  // Both the full board and magnifier sample one shared performer on the
  // same animation clock. Repainting a resized canvas cannot retrigger a note.
  sample(frame: HandFrame, now: number) {
    if (this.frame !== frame) this.change(frame)
    const t = frame.still || !this.previous ? settled : limit((now-frame.at)/1000,0,settled)
    if (t === this.lastSample) return this.player
    this.time = this.lastSample = t
    this.moving = t < settled
    this.player.at(t)
    if (this.previous) this.player.blendFrom(this.previous,this.transition,t)
    this.travel.clear()
    for (const [pitch,n] of this.strikes) this.travel.set(pitch,depression(n,t))
    if (t < rebound) {
      for (const [pitch,{at,depth}] of this.releases) {
        const age = t+(frame.at-at)/1000
        if (age<rebound) this.travel.set(pitch,depth*(.5 + .5*Math.cos(Math.PI*age/rebound)))
      }
    }
    return this.player
  }
}
