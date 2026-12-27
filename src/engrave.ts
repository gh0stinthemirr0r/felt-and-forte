import type { Lesson } from "./course.ts"
import { writtenPitch } from "./practiceRange.ts"

type Event = Lesson["bars"][number][number]
type Head = Event & {
  index: number
  label: string
  x: number
  y: number
  up: boolean
  stemEnd: number
  beamed: boolean
  selected: boolean
  cueWidth: number
  ledgers: number[]
  rest: boolean
}
type Beam = { x1: number; y1: number; x2: number; y2: number; up: boolean }

// All coordinates are in staff spaces. Bravura's em spans four spaces.
export const topLine = 5
const centerLine = topLine + 2
const bottomLine = topLine + 4
const systemHeight = 14
const letters = "C D EF G A B"

function staffPosition(midi: number, bass: boolean) {
  if (midi === 0) return { y: centerLine, label: "Rest" }
  const letter = letters[midi % 12]
  const octave = Math.floor(midi / 12) - 1
  // The lowest lines are E4 in treble and G2 in bass.
  const step = octave * 7 + "CDEFGAB".indexOf(letter) - (bass ? 18 : 30)
  return { y: bottomLine - step / 2, label: letter + octave }
}

function ledgerLines(y: number) {
  const lines: number[] = []
  for (let line = bottomLine + 1; line <= y; line++) lines.push(line)
  for (let line = topLine - 1; line >= y; line--) lines.push(line)
  return lines
}

const durations = new Map([
  [0.5, "eighth"], [1, "quarter"], [1.5, "dotted quarter"],
  [2, "half"], [3, "dotted half"], [4, "whole"],
])

function eventDescription(head: Head, hints: boolean) {
  const duration = durations.get(head.beats)
  const name = head.rest ? duration + " rest" : head.label + " " + duration + " note"
  const finger = hints && head.finger ? ", finger " + head.finger : ""
  return (head.selected ? "Current, " : "") + name + finger
}

export function stemX(head: Head) {
  return head.x + (head.up ? 0.53 : -0.53)
}

function beamGroup(group: Head[], beams: Beam[]) {
  if (group.length < 2) return
  const first = group[0]
  const last = group[group.length - 1]
  const up = group.reduce((sum, head) => sum + head.y - centerLine, 0) > 0
  const slope = Math.max(-0.08, Math.min(0.08, (last.y - first.y) / (last.x - first.x)))
  const rise = Math.max(-0.85, Math.min(0.85, slope * (last.x - first.x)))
  const offset = (head: Head) => rise * (head.x - first.x) / (last.x - first.x)
  // Fit the beam to the entire group, including leaps between the endpoints.
  const positions = group.map(head => head.y - offset(head))
  const start = up ? Math.min(...positions) - 3.2 : Math.max(...positions) + 3.2
  for (const head of group) {
    head.up = up
    head.stemEnd = start + offset(head)
    head.beamed = true
  }
  beams.push({ x1: stemX(first), y1: first.stemEnd, x2: stemX(last), y2: last.stemEnd, up })
}

function groupEighths(heads: Head[], meter: number) {
  const beams: Beam[] = []
  let group: Head[] = []
  let beat = 0
  for (const head of heads) {
    const eighth = head.beats === 0.5 && !head.rest
    if (!eighth || beat % (meter === 4 ? 2 : 1) === 0) {
      beamGroup(group, beams)
      group = []
    }
    if (eighth) group.push(head)
    beat += head.beats
  }
  beamGroup(group, beams)
  return beams
}

export function engrave(lesson: Lesson, index: number, width: number, large: boolean, hints: boolean, mark: boolean) {
  const { bars, meter, title, bpm } = lesson
  const available = Math.max(1, width)
  let cursor = 0
  const all = bars.map((notes, number) => {
    const first = cursor
    cursor += notes.length
    // Keep the original staff and hand part legible even on controllers
    // several octaves away. Mark the register change on its own measure.
    const bass = notes.every(note => writtenPitch(note) < 60)
    const moved = notes.find(note => writtenPitch(note) !== note.midi)
    const change = moved ? (moved.midi - writtenPitch(moved)) / 12 : 0
    const octave = change ? Math.abs(change) + " oct. " + (change > 0 ? "up" : "down") : ""
    const weights = notes.map((note, i) => {
      // A detached eighth needs space to its right for the curved flag.
      const single = notes[i - 1]?.beats !== 0.5 && notes[i + 1]?.beats !== 0.5
      return single && note.beats === 0.5 ? 1 : Math.sqrt(note.beats)
    })
    const weight = weights.reduce((sum, item) => sum + item, 0)
    return { notes, number, first, bass, weight, weights, octave }
  })
  const current = all.findLastIndex(bar => bar.first <= index)
  const perPage = large || available < 540 ? 1 : 4
  const start = Math.floor(Math.max(0, current) / perPage) * perPage
  const page = all.slice(start, start + perPage)
  const clefs = page.map((bar, i) => i === 0 || page[i - 1].bass !== bar.bass)
  const prefixes: number[] = clefs.map((show, i) => i === 0 ? 6.45 : show ? 3.7 : 0)
  const lastPage = start + page.length === bars.length
  const finalBarline = lastPage ? 0.7 : 0
  const fixed = prefixes.reduce((sum, item) => sum + item, 0) + 1.5 + finalBarline
  const weight = page.reduce((sum, bar) => sum + bar.weight, 0)
  const minWidth = fixed + page.reduce((sum, bar) => sum + 1.35 + 2.45 * bar.weight, 0)
  const space = Math.min(large ? 18 : 15, available / minWidth)
  const viewWidth = available / space
  const stride = (viewWidth - fixed - page.length * 1.35) / weight
  let x = 0.55
  const measures = page.map((bar, i) => {
    const left = x
    const width = 1.35 + stride * bar.weight
    x += prefixes[i]
    const right = x + width + (bar.number === bars.length - 1 ? finalBarline : 0)
    const padding = Math.min(width * 0.2, 1.45 + stride * 0.3, width * 0.78 / bar.notes.length)
    const unit = (width - padding) / bar.weight
    x += padding

    const heads: Head[] = bar.notes.map((note, j) => {
      const written = writtenPitch(note)
      const { y, label: original } = staffPosition(written, bar.bass)
      const label = written === note.midi ? original : letters[note.midi % 12] + (Math.floor(note.midi / 12) - 1)
      const up = y > centerLine
      const step = unit * bar.weights[j]
      const head = {
        ...note, label, x, y, up, rest: written === 0,
        index: bar.first + j,
        stemEnd: y + (up ? -3.5 : 3.5),
        beamed: false,
        selected: mark && bar.first + j === index,
        cueWidth: Math.min(2.65, step * 0.96, padding * 1.9),
        ledgers: ledgerLines(y),
      }
      x += step
      return head
    })
    x = right
    const beams = groupEighths(heads, meter)
    const description = "Bar " + (bar.number + 1) + ", " + (bar.bass ? "bass" : "treble") + " clef. " +
      (bar.octave ? bar.octave + ". " : "") + heads.map(head => eventDescription(head, hints)).join(". ")
    return {
      left, right, heads, beams, number: bar.number + 1, showClef: clefs[i],
      bass: bar.bass, final: bar.number === bars.length - 1, description, octave: bar.octave,
    }
  })
  const label = title + ". " + meter + "/4, " + bpm + " BPM. " + measures.map(bar => bar.description).join(". ")
  return { measures, viewWidth, viewHeight: systemHeight, height: space * systemHeight, label }
}
