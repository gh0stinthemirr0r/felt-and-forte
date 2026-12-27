import type { Lesson } from "./course.ts"
import { noteName, validRange, type Range } from "./instruments.ts"

type PlayedNote = Lesson["bars"][number][number] & { writtenMidi?: number }
export type Adaptation = {
  kind: "original" | "shifted" | "folded" | "unavailable"
  lesson: Lesson
  /** Minimum and maximum written notes in the selected passage. */
  low: number
  high: number
  /** Nonzero only when the entire passage moves together. */
  octaves: number
  message: string
}

// The course uses zero for a rest, but the lowest C on a MIDI controller
// also has number zero. An adapted note retains its original written pitch.
export function writtenPitch(note: PlayedNote) {
  return note.writtenMidi ?? note.midi
}

function extremes(notes: PlayedNote[]) {
  const pitches = notes.map(writtenPitch).filter(n => n !== 0)
  return pitches.length ? { low: Math.min(...pitches), high: Math.max(...pitches) } : undefined
}

function moveFor(notes: Range, keys: Range) {
  const minimum = Math.ceil((keys.low - notes.low) / 12)
  const maximum = Math.floor((keys.high - notes.high) / 12)
  if (minimum > maximum) return undefined
  return minimum > 0 ? minimum : maximum < 0 ? maximum : 0
}

/**
 * Prefer the written register, then the closest whole-passage octave.
 * As a last resort move whole measures, keeping intervals within each bar.
 * Never clamp individual pitches or change the edition in saved history.
 * start and end are event indices with an exclusive end, as in Attempt.
 */
export function adaptLesson(lesson: Lesson, range?: Range, start = 0, end = Infinity): Adaptation {
  let index = 0
  const selected = lesson.bars.map(bar => {
    const offset = index
    index += bar.length
    return bar.slice(Math.max(0, start - offset), Math.max(0, end - offset))
  })
  const bounds = extremes(selected.flat())
  const base: Adaptation = {
    lesson, kind: "original", octaves: 0, message: "",
    low: bounds?.low ?? 0, high: bounds?.high ?? 0,
  }
  if (!bounds || !range) return base
  if (!validRange(range)) return { ...base, kind: "unavailable", message: "Check the lowest and highest notes." }
  const shift = moveFor(bounds, range)
  if (shift === 0) return base
  const shifts = selected.map(bar => {
    const pitches = extremes(bar)
    return pitches ? shift ?? moveFor(pitches, range) : 0
  })
  if (shifts.includes(undefined)) {
    return { ...base, kind: "unavailable", message: "This passage needs a wider keyboard or a different starting note." }
  }
  const bars = lesson.bars.map((bar, i) => {
    const distance = (shifts[i] ?? 0) * 12
    if (!distance) return bar
    return bar.map((note): PlayedNote => {
      if (!note.midi) return note
      return { ...note, writtenMidi: note.midi, midi: note.midi + distance }
    })
  })
  const adapted = { ...lesson, bars }
  if (shift === undefined) {
    return { ...base, kind: "folded", lesson: adapted, message: "Octaves adjusted by bar to fit your keyboard." }
  }
  const count = Math.abs(shift)
  return {
    ...base, kind: "shifted", lesson: adapted, octaves: shift,
    message: `Play ${count} octave${count === 1 ? "" : "s"} ${shift > 0 ? "higher" : "lower"}.`,
  }
}

export function feedbackText(played: number, expected: number) {
  const difference = expected - played
  if (difference === 0) return "That’s " + noteName(expected)
  const count = Math.abs(difference)
  if (count % 12 === 0) {
    return (count === 12 ? "One octave" : count / 12 + " octaves") + (difference > 0 ? " higher" : " lower")
  }
  return (count === 1 ? "One key" : count + " keys") + (difference > 0 ? " to the right" : " to the left")
}
