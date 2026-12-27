// Adapted from OpenPiano packages/motion, © 2026 OpenPiano Contributors (MIT).
import { Vector3 } from 'three'
import { keyGeometry } from '../action.ts'

type Hand = 'left' | 'right'
export const limit = (x: number, a = 0, b = 1) => Math.max(a, Math.min(x, b))
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export function ease(x: number) {
  const t = limit(x)
  return t * t * (3 - 2 * t)
}
/** C^2-smooth minimum-jerk step (zero velocity and acceleration at both endpoints). */
export function smoother(x: number) {
  const t = limit(x)
  return t * t * t * (t * (t * 6 - 15) + 10)
}
export function pulse(t: number, center: number, width: number) {
  return Math.exp(-(((t - center) / width) ** 2))
}

export interface Strike {
  anchored?: boolean
  run?: {direction:number, crossing:boolean}
  pitch: number
  finger: number
  hand: Hand
  velocity: number
  time: number
  release: number
  x: number
  dark: boolean
  down: number
  up: number
  leave: number
  touchZ: number
  center: number
}

export function after(notes: Strike[], t: number) {
  let l = 0
  let r = notes.length
  while (l < r) {
    const m = (l + r) >> 1
    if (notes[m].time > t) r = m
    else l = m + 1
  }
  return l
}

export function depression(a: Strike, t: number) {
  if (t < a.down || t > a.up) return 0
  if (t < a.time) return ease((t - a.down) / (a.time - a.down))
  if (t > a.release) return 1 - ease((t - a.release) / (a.up - a.release))
  return 1
}

export const KEY_TRAVEL = 0.0454
export const BALANCE = 222

export function surface(dark: boolean, z: number, depression: number) {
  const angle = KEY_TRAVEL * depression
  return ((dark ? 12.5 : 0) + 15 - Math.sin(angle) * (z + BALANCE)) / Math.cos(angle) - 15
}

// Solve in a right hand frame. Reflect the completed left hand at the end.
export const home = [-54, -28, -5, 17, 39]
const reaches = [112, 160, 174, 165, 146]
const offsetsBlack = [63.5, 75, 82, 77, 68]
const reachMinOffset = [-7, 12, 36, 63, 93]
const reachMaxOffset = [-103, -75, -46, -18, 1]

interface Cluster {
  time: number
  down: number
  release: number
  leave: number
  x: number
  low: number
  high: number
  z: number
  yOffset: number
  depth: number
  thumb: number
  across: number
  outer: number
  inside: number
  wide: number
  roll: number
  notes: Strike[]
}

export class Part {
  readonly side: number
  readonly all: Strike[]
  readonly fingers: Strike[][]
  private readonly clusters: Cluster[]
  private readonly idleX: number
  constructor(events: Strike[], hand: Hand, idleX: number) {
    this.idleX = idleX
    this.side = hand === 'right' ? 1 : -1
    this.all = events.filter((n) => n.hand === hand)
    this.fingers = Array.from({ length: 5 }, (_, i) => this.all.filter((n) => n.finger === i + 1))
    for (const n of this.all) n.center = n.x * this.side - home[n.finger - 1]
    this.clusters = this.buildClusters()
    // Pick a point on the key once. A held finger must not slide with the wrist.
    for (const n of this.all) {
      const landing = this.phrase(n.time)
      const z = 0.5 * (landing.position.z + this.phrase(n.release).position.z)
      const natural = limit(
        reaches[n.finger - 1] - z,
        n.finger === 1 ? 8 : 36,
        n.finger === 1 ? 12 : 42.3,
      )
      const deeper = n.finger === 1 ? 0 : limit(83 - z, 0, 28) * 0.77
      const wide = landing.wide
      n.touchZ = -(n.dark ? offsetsBlack[n.finger - 1] + deeper : natural)
      if (!n.dark && n.finger !== 1) {
        // In an octave the little finger lands further forward. This leaves
        // the wrist back and lets the long fingers curve onto the white caps.
        if (n.finger === 5) this.place(n, mix(limit(natural - 14, 22, 28), 35, wide))
        else this.place(n, Math.min(n.finger === 3 ? 36.5 : 39.0, natural))
      } else if (!n.dark) {
        // Play the inside of the two end keys on a wide stretch.
        // Leave at least half a pad between the contact and the seam.
        n.x += this.side * 5 * wide
        n.touchZ = -mix(9, 7, wide)
      }
    }
  }

  private buildClusters(): Cluster[] {
    // Live inputs describe one current grip, even if attacks arrived separately.
    return (this.all.length ? [this.all] : []).map((notes) => {
      let sx = 0
      let sw = 0
      let blackW = 0
      let thumb = 0
      let outer = 0
      let inside = 0
      let rollSum = 0
      let low = -Infinity
      let high = Infinity
      let time = Infinity
      let down = Infinity
      let release = -Infinity
      let leave = -Infinity
      let minKeyX = Infinity
      let maxKeyX = -Infinity
      for (const n of notes) {
        if (n.x < minKeyX) minKeyX = n.x
        if (n.x > maxKeyX) maxKeyX = n.x
        if (n.time < time) time = n.time
        if (n.down < down) down = n.down
        if (n.release > release) release = n.release
        if (n.leave > leave) leave = n.leave
        const anchor = n.finger === 1 || n.finger === 5 ? 1.25 : 1.0
        const w = anchor * (0.75 + 0.45 * n.velocity)
        sx += w * n.center
        sw += w
        if (n.dark) blackW += w
        if (n.finger === 1) thumb = Math.max(thumb, n.dark ? 2 : 1)
        if (n.dark && n.finger === 5) outer = 1
        if (!n.dark && n.finger !== 1) inside = 1
        rollSum += w * (n.finger - 3) * 0.04
        const p = n.x * this.side
        low = Math.max(low, p - reachMinOffset[n.finger - 1])
        high = Math.min(high, p - reachMaxOffset[n.finger - 1])
      }
      const spanX = notes.length > 1 ? maxKeyX - minKeyX : 0
      const wide = ease((spanX - 95) / 48)
      // Balance thumb (~88 mm) vs pinky (~70.5 mm) reach on wide chords so neither extreme stretches asymmetrically.
      const meanX = sx / (sw || 1) + 9 * wide
      const x = low <= high ? limit(meanX, low, high) : (low + high) / 2
      const depth = blackW / (sw || 1)
      const across = Math.max(0, thumb - 1)
      const z =
        mix(106 - 13 * depth - 6 * Math.min(1, thumb), 47, across) + 6 * wide * (1 - across)
      return {
        time,
        down,
        release,
        leave,
        x,
        low,
        high,
        z,
        yOffset: 0,
        depth,
        thumb: Math.min(1, thumb),
        across,
        outer,
        inside,
        wide,
        roll: limit(-rollSum / (sw + 0.002), -0.12, 0.12),
        notes,
      }
    })

  }

  /**
   * Align each cluster's target pose with the actual steered IK landing pose so the wrist
   * glides directly from one real playing posture to the next without release/arrival lurches.
   */
  calibrate(sample: (t: number) => Vector3) {
    const targets = this.clusters.map((c) => {
      const base = this.phrase(c.time).position
      const landed = sample(c.time)
      return {
        x: landed.x,
        z: landed.z,
        yOffset: limit(landed.y - base.y, -12, 12),
      }
    })
    for (let k = 0; k < this.clusters.length; k++) {
      this.clusters[k].x = targets[k].x
      this.clusters[k].z = targets[k].z
      this.clusters[k].yOffset = targets[k].yOffset
    }
  }

  /**
   * Put the pad of a finger on a white key, at a depth from the front edge. Only the narrow
   * part of a white key goes between the black keys, thus a deep pad moves to its centre.
   */
  place(n: Strike, depth: number) {
    const { x, stem } = keyGeometry(n.pitch)
    // When both neighbouring sharps are occupied, use the exposed front
    // of the white key. The pad is wider than the space between them.
    if (this.all.some(k=>k.dark && k.pitch === n.pitch-1) &&
        this.all.some(k=>k.dark && k.pitch === n.pitch+1)) depth = Math.min(depth, 30)
    if (n.finger === 5 && this.all.length === 5 && this.all.some(k=>k.dark)) {
      depth = Math.min(depth, 37)
    }
    n.touchZ = -depth
    n.x = mix(x, (stem[0] + stem[1]) * 0.5, mix(0.45, 1, ease((depth - 42) / 10)))
    if(n.finger===5){
      const wide = this.clusters[0]?.wide ?? 0
      n.x = mix(n.x,x-this.side*4.5,wide*(1-ease((depth-35)/10)))
    }
  }

  // Keep the guide on the keyboard between notes. A live player may resume at any time.
  rest(_t: number) { return 0 }

  // Lead a scale with the wrist, then carry the arm across the thumb.
  // Both hands use the mirrored hand frame, so positive is toward finger 5.
  // Only shape the approach. On a pause, return to the ordinary grip.
  flow(t: number) {
    const n = this.all.at(-1)
    if (!n?.run) return
    const age = t - n.down
    const weight = ease((age+.015)/.09) * (1-ease((age-.12)/.155))
    if (!weight) return
    const {direction, crossing} = n.run
    const overlap = this.all.length>1
    if (crossing) {
      // When two fingers overlap the solved wrist is already halfway
      // across. In detached playing, arrive tucked and roll through.
      const roll = overlap ? 16*ease((age-.03)/.085) : -19*(1-ease((age-.04)/.115))
      return {shift:direction*roll*(1-ease((age-.12)/.155)), tuck:0}
    }
    const turn = n.finger===3 && (n.dark || n.pitch%12===(this.side===1 ? 4 : 9))
    const lead = direction>0 ? (turn ? 15 : 4) : (n.finger===1 ? 14 : 4)
    const tuck = direction>0 && n.finger!==1 ? (turn ? 23 : n.finger===2 ? 7 : 0) : 0
    return {shift:direction*weight*lead,tuck:weight*tuck}
  }

  phrase(t: number) {
    const i = after(this.all, t)
    const recent: Strike[] = []
    let w = 0
    let accent = 0
    let raise = 0
    for (let j = Math.max(i - 22, 0); j < Math.min(this.all.length, i + 21); j++) {
      const n = this.all[j]
      if (n.time > t + 1.05) break
      const dt = Math.max(0, n.down - t, t - n.leave)
      const strength = 0.75 + 0.45 * n.velocity
      w += strength * pulse(dt, 0, 0.38)
      if (dt < 0.35) {
        recent.push(n)
        accent = Math.max(accent, pulse(t, n.time + 0.021, 0.102) * (0.4 + n.velocity))
        raise = Math.max(raise, pulse(t, n.time - 0.105, 0.106) * (0.36 + n.velocity))
      }
    }

    // Live MIDI has no next score cluster to interpolate toward. The performer
    // blends from the last rendered joint rotations when a new grip arrives.
    const c = this.clusters[0]
    let x = c?.x ?? this.idleX * this.side
    let z = c?.z ?? 109
    let wide = c?.wide ?? 0
    const { yOffset = 0, depth = 0, thumb = 0, across = 0, outer = 0, inside = 0, roll = 0 } = c ?? {}
    const leap = 0, floatArc = 0

    // Keep the wrist inside the feasible reach envelope of any simultaneously held voices.
    let low = -Infinity
    let high = Infinity
    for (const n of recent) {
      const gap = Math.max(n.down - t, t - n.release, 0)
      const p = n.x * this.side
      const move = (gap * 1.6) ** 2 * 1000
      low = Math.max(low, p - reachMinOffset[n.finger - 1] - move)
      high = Math.min(high, p - reachMaxOffset[n.finger - 1] + move)
    }
    if (Number.isFinite(low)) x = low <= high ? limit(x, low, high) : (low + high) / 2

    // Detect active overlapping/consecutive wide reaches (e.g. held bass + far top voice or rapid octave broken chord).
    if (recent.length > 1) {
      let rMin = Infinity
      let rMax = -Infinity
      for (const n of recent) {
        if (n.down - t < 0.1 && t - n.leave < 0.1) {
          if (n.x < rMin) rMin = n.x
          if (n.x > rMax) rMax = n.x
        }
      }
      if (rMax > rMin) wide = Math.max(wide, ease((rMax - rMin - 95) / 48))
    }

    const idle = 1 - smoother(w / 0.55)
    const breath = Math.sin(t * 2.9 + this.side)
    const extension = outer * (1 - 0.9 * across)
    const y =
      51.4 -
      6.5 * wide +
      yOffset +
      3.6 * depth +
      3 * extension * inside +
      2.6 * raise -
      2.6 * accent +
      1.3 * breath +
      floatArc * 4.5 +
      leap -
      // A thumb on a black key takes the hand in. A low and level hand keeps the fingers curved.
      5 * across
    z = z + 2.1 * breath + floatArc * 3.5
    return {
      position: new Vector3(x, y, z),
      idle,
      leap,
      wide,
      recent,
      roll: (roll - 0.238 * extension - 0.105 * thumb * (1 - across)) * (1 - 0.35 * wide),
      pitch:
        0.016 +
        0.034 * raise -
        0.021 * accent +
        0.02 * breath +
        0.05 * across +
        0.099 * thumb +
        0.072 * extension * inside,
      yaw: limit((135 - x) * 0.0004, -0.17, 0.16) - 0.16 * across - 0.195 * wide,
    }
  }
}
