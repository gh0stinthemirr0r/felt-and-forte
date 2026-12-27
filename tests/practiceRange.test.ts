import { strict as assert } from "node:assert"
import { test } from "node:test"
import { lessons } from "../src/course.ts"
import { events } from "../src/model.ts"
import { engrave } from "../src/engrave.ts"
import { presets } from "../src/instruments.ts"
import { adaptLesson, feedbackText, writtenPitch } from "../src/practiceRange.ts"

const piece = (id: string) => lessons.find(lesson => lesson.id === id)!

test("matching keyboards leave the original score, register and fingering intact", () => {
  for (const lesson of lessons) {
    assert.equal(adaptLesson(lesson).lesson, lesson)
    for (const range of presets.filter(p => p.low <= 48 && p.high >= 76)) {
      const result = adaptLesson(lesson, range)
      assert.equal(result.kind, "original")
      assert.equal(result.lesson, lesson)
    }
  }
})

test("short keyboards move a whole passage before moving individual bars", () => {
  const original = piece("23")
  const saved = structuredClone(original)
  const moved = adaptLesson(original, { low: 60, high: 84 })
  assert.equal(moved.kind, "shifted")
  assert.equal(moved.octaves, 1)
  assert.deepEqual(events(moved.lesson).map(e => e.midi), [60, 62, 64, 62, 72, 76, 74, 72])
  const folded = adaptLesson(original, { low: 60, high: 72 })
  assert.equal(folded.kind, "folded")
  assert.deepEqual(events(folded.lesson).map(e => e.midi), [60, 62, 64, 62, 60, 64, 62, 60])
  const retry = adaptLesson(original, { low: 60, high: 72 }, 4, 8)
  assert.equal(retry.kind, "original")
  assert.deepEqual([retry.low, retry.high], [60, 64])
  assert.deepEqual(original, saved)
})

test("unreachable measures remain unchanged and are flagged for an alternate keyboard", () => {
  const original = piece("52")
  const result = adaptLesson(original, { low: 48, high: 60 })
  assert.equal(result.kind, "unavailable")
  assert.equal(result.lesson, original)
  assert.deepEqual([result.low, result.high], [60, 76])
})

test("adapted pitches stay in range, retaining time, rests, fingers and within-bar intervals", () => {
  for (const original of lessons) {
    const source = events(original)
    for (let low = 0; low <= 120; low++) {
      for (const count of [8, 13, 17, 25, 32, 61, 88, 97]) {
        const high = Math.min(127, low + count - 1)
        const result = adaptLesson(original, { low, high })
        if (result.kind === "unavailable" || result.kind === "original") continue
        const played = events(result.lesson)
        assert.equal(played.length, source.length)
        const offsets = new Map<number, number>()
        for (const [i, event] of played.entries()) {
          const prior = source[i]
          assert.equal(event.finger, prior.finger)
          assert.equal(event.start, prior.start)
          assert.equal(event.beats, prior.beats)
          assert.equal(event.bar, prior.bar)
          assert.equal(writtenPitch(event), prior.midi)
          if (!prior.midi) {
            assert.equal(event.midi, 0)
            continue
          }
          assert.ok(low <= event.midi && event.midi <= high)
          const offset = (event.midi - prior.midi) / 12
          assert.ok(Number.isInteger(offset))
          if (offsets.has(event.bar)) assert.equal(offsets.get(event.bar), offset)
          offsets.set(event.bar, offset)
        }
      }
    }
  }
})

test("the lowest MIDI C remains a note in print and speech alongside a rest", () => {
  const original = piece("15")
  const { lesson } = adaptLesson(original, { low: 0, high: 8 })
  const score = engrave(lesson, 0, 860, false, true, true)
  const first = score.measures[0]
  assert.equal(first.octave, "5 oct. down")
  assert.match(score.label, /Current, C-1 quarter note/)
  assert.equal(first.heads[0].rest, false)
  assert.equal(first.heads[1].rest, true)
  assert.equal(first.heads[0].y, engrave(original, 0, 860, false, true, true).measures[0].heads[0].y)
})

test("feedback directs the student from the played pitch toward the target", () => {
  assert.equal(feedbackText(65, 64), "One key to the left")
  assert.equal(feedbackText(63, 64), "One key to the right")
  assert.equal(feedbackText(52, 64), "One octave higher")
  assert.equal(feedbackText(76, 64), "One octave lower")
  assert.equal(feedbackText(88, 64), "2 octaves lower")
  assert.equal(feedbackText(64, 64), "That’s E4")
  assert.equal(feedbackText(0, 0), "That’s C-1")
})
