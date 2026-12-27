import { strict as assert } from "node:assert"
import { test } from "node:test"
import { lessons } from "../src/course.ts"
import {
  barOf, bookmark, describe, events, finish, initial, makeAttempt, pitch, player,
  sorted, validStudio, type Attempt,
} from "../src/model.ts"
import { Transport, type Display } from "../src/transport.ts"
import { adaptLesson } from "../src/practiceRange.ts"

// The transport owns all scheduling. This clock just delivers its callbacks
// in deadline order, breaking ties like timers registered in the same turn.
function fakeClock() {
  let now = 0
  let serial = 0
  const queue = new Map<number, { at: number; callback: () => void }>()
  return {
    clock: () => now,
    later(callback: () => void, delay: number) {
      assert.ok(Number.isFinite(delay) && delay >= 0)
      queue.set(++serial, { at: now + delay, callback })
      return serial
    },
    cancel(id: number) { queue.delete(id) },
    to(ms: number) {
      assert.ok(ms >= now)
      for (;;) {
        const next = [...queue].sort((a, b) => a[1].at - b[1].at)[0]
        if (!next || next[1].at > ms) break
        now = next[1].at
        queue.delete(next[0])
        next[1].callback()
      }
      now = ms
    },
  }
}

function lesson(id: string) {
  const item = lessons.find(row => row.id === id)
  assert.ok(item)
  return item
}

function play(attempt: Attempt) {
  const clock = fakeClock()
  const frames: Display[] = []
  const sounds: [number, number, boolean][] = []
  const ticks: [number, boolean, boolean][] = []
  const completions: number[] = []
  const checkpoints: number[] = []
  const transport = new Transport(attempt, {
    render(display) { frames.push(display) },
    sound(midi, on) { sounds.push([Math.round(clock.clock()), midi, on]) },
    tick(accent, forced) { ticks.push([Math.round(clock.clock()), accent, forced]) },
    save() { checkpoints.push(attempt.cursor) },
    finish() { completions.push(clock.clock()) },
  }, clock)
  return { transport, to: clock.to, frames, sounds, ticks, checkpoints, completions }
}

test("adapted demos, rests and grading distinguish the lowest MIDI key from silence", () => {
  const attempt = makeAttempt(lesson("15"), "course", true)
  attempt.bpm = 60
  const { transport, sounds, to } = play(attempt)
  transport.setScore(adaptLesson(attempt.lesson, {low:0, high:8}).lesson)
  transport.run("demo")
  to(50)
  transport.pause()
  assert.deepEqual(sounds, [[0, 0, true], [50, 0, false]])
  transport.run("demo")
  to(9000)
  assert.deepEqual(sounds.slice(2).map(([, midi, on]) => [midi, on]), [
    [0, true], [0, false], [4, true], [4, false], [7, true], [7, false],
  ])
  assert.equal(attempt.cursor, 0)
  transport.press(60)
  assert.equal(attempt.slips, 1)
  transport.press(0)
  transport.release(0)
  assert.equal(attempt.cursor, 1)
  transport.press(0)
  transport.release(0)
  assert.equal(attempt.hits, 1)
  assert.equal(attempt.cursor, 1)
  to(10000)
  assert.equal(attempt.cursor, 2)
  transport.press(4)
  transport.release(4)
  assert.equal(attempt.hits, 2)
  assert.equal(attempt.lesson.bars[0][0].midi, 60)
})

test("the salon, its retry and the gala leave Mira's separate guided bookmark untouched", () => {
  const mira = player("Mira")
  mira.course = "23"
  const guided = makeAttempt(lesson("23"), "course", true)
  guided.cursor = 4
  const salon = makeAttempt(lesson("1R"), "studio", true)
  salon.cursor = 4
  mira.visits.push(guided, salon)
  assert.equal(barOf(salon), 3)
  assert.equal(pitch(events(salon.lesson)[salon.cursor].midi), "E4")
  assert.equal(describe(guided), "Bar 2 of 2")

  const retry = makeAttempt(salon.lesson, "retry", true, salon, [1, 2])
  assert.deepEqual([retry.start, retry.cursor, retry.end], [3, 3, 7])
  assert.throws(() => makeAttempt(salon.lesson, "retry", true, salon, [3, 2]))
  assert.throws(() => makeAttempt(salon.lesson, "retry", true, salon, [1, 4]))
  mira.visits.push(retry)
  finish(mira, retry)
  assert.equal(salon.cursor, 4)
  finish(mira, salon)
  const gala = makeAttempt(salon.lesson, "gala", true, salon)
  mira.visits.push(gala)
  assert.notEqual(gala.id, salon.id)
  assert.equal(gala.parent, salon.id)
  assert.deepEqual([gala.start, gala.cursor, gala.end, gala.hints, gala.bpm], [0, 0, 8, false, 68])
  assert.equal(gala.lesson.bars[0][0].midi, 60)
  assert.notEqual(gala.lesson.bars[0][0], salon.lesson.bars[0][0])
  finish(mira, gala)
  assert.equal(barOf(gala), 4)
  assert.equal(mira.course, "23")
  assert.equal(bookmark(mira), guided)
  assert.equal(guided.cursor, 4)
  assert.equal(bookmark(player("Other")), undefined)
  gala.changed = salon.changed + 2000
  assert.equal(sorted(mira)[0], gala)
  assert.equal(mira.visits[0], guided)
  assert.equal(validStudio({ ...initial(), profiles: [mira] }), true)
  assert.equal(validStudio({ ...initial(), version: 99 }), false)
})

test("waiting advances only on the matching release, even after a long hold", () => {
  const attempt = makeAttempt(lesson("1R"), "studio", true)
  attempt.cursor = 4
  const { transport, to, checkpoints, completions } = play(attempt)
  to(30_000)
  assert.equal(attempt.cursor, 4)
  assert.equal(attempt.slips, 0)
  transport.press(62)
  transport.release(62)
  assert.equal(transport.d.missed, true)
  assert.equal(attempt.slips, 1)
  transport.press(64)
  transport.press(64)
  transport.release(60)
  assert.equal(attempt.hits, 1)
  assert.equal(attempt.cursor, 4)
  transport.release(64)
  transport.press(62)
  transport.release(62)
  transport.press(64)
  transport.release(64)
  assert.deepEqual(checkpoints, [5, 6, 7])
  transport.press(60)
  to(31_765)
  assert.equal(transport.d.beat, 3)
  to(36_000)
  assert.deepEqual(completions, [])
  transport.release(60)
  transport.release(60)
  assert.equal(attempt.lastHold, 6.8)
  assert.deepEqual(completions, [36_000])
})

test("a loop restarts its selected range and leaves the parent attempt unchanged", () => {
  const original = makeAttempt(lesson("1R"), "studio", true)
  original.bpm = 60
  original.cursor = 4
  const attempt = makeAttempt(original.lesson, "retry", true, original, [1, 2])
  assert.equal(attempt.bpm, 60)
  assert.equal(attempt.lesson.bpm, 68)
  attempt.loop = true
  const { transport, to, completions } = play(attempt)
  for (const [i, midi] of [65, 64, 62, 64].entries()) {
    transport.press(midi)
    to((3 + i) * 1000)
    transport.release(midi)
  }
  assert.equal(attempt.loops, 1)
  assert.equal(attempt.cursor, 3)
  assert.equal(transport.d.index, 3)
  assert.equal(original.cursor, 4)
  assert.equal(original.hits, 0)
  assert.deepEqual(completions, [])
})

test("only the complete guided activity advances the course", () => {
  const p = player("Mira")
  p.course = "11"
  const piece = lesson("11")
  const guided = makeAttempt(piece, "course", true)
  p.visits.push(guided)
  for (const alternate of [
    makeAttempt(piece, "course", true, guided, [1, 1]),
    makeAttempt(piece, "studio", true),
    makeAttempt(piece, "retry", true, guided),
    makeAttempt(piece, "gala", true, guided),
  ]) {
    alternate.hits = alternate.end - alternate.start
    p.visits.push(alternate)
    finish(p, alternate)
    assert.equal(p.course, "11")
    assert.equal(bookmark(p), guided)
  }
  guided.hits = guided.end
  finish(p, guided)
  assert.equal(p.course, "12")
  assert.equal(bookmark(p), undefined)
})

test("a demo sounds every written note and restores the original cursor without credit", () => {
  const attempt = makeAttempt(lesson("1R"), "studio", true)
  attempt.cursor = 4
  const before = structuredClone(attempt)
  const { transport, sounds, to, completions } = play(attempt)
  transport.run("demo")
  to(100)
  transport.press(60)
  transport.release(60)
  transport.press(61)
  to(10_589)
  assert.deepEqual(sounds.filter(event => event[2]).map(([time, midi]) => [time, midi]), [
    [0, 60], [882, 64], [1765, 67], [2647, 65],
    [5294, 64], [6176, 62], [7059, 64], [7941, 60],
  ])
  assert.equal(sounds.filter(event => !event[2]).length, 8)
  assert.equal(transport.d.index, 4)
  assert.equal(transport.d.mode, "waiting")
  assert.deepEqual(attempt, before)
  assert.deepEqual(completions, [])
})

test("stopping a preview releases its sounding note and cancels scheduled playback", () => {
  const attempt = makeAttempt(lesson("11"), "course", true)
  const { transport, sounds, to, completions } = play(attempt)
  transport.run("demo")
  to(350)
  transport.pause()
  to(20_000)
  assert.deepEqual(sounds, [[0, 60, true], [350, 60, false]])
  assert.deepEqual(completions, [])
  assert.equal(transport.d.mode, "waiting")
  assert.equal(attempt.cursor, 0)
})

test("the wait player respects silent beats and restores a rest at the selected tempo", () => {
  const attempt = makeAttempt(lesson("15"), "course", true)
  attempt.bpm = 120
  const { transport, to, completions } = play(attempt)
  transport.press(60)
  to(500)
  transport.release(60)
  assert.equal(attempt.cursor, 1)
  assert.equal(pitch(transport.notes[1].midi), "Rest")
  to(999)
  assert.equal(attempt.cursor, 1)
  to(1000)
  assert.equal(attempt.cursor, 2)
  transport.press(64)
  to(1500)
  transport.release(64)
  assert.equal(attempt.cursor, 3)
  transport.pause()
  to(3000)
  transport.resumeRest()
  to(3499)
  assert.equal(attempt.cursor, 3)
  to(3500)
  assert.equal(attempt.cursor, 4)
  transport.press(67)
  to(5500)
  assert.equal(transport.d.beat, 4)
  assert.deepEqual(completions, [])
  transport.release(67)
  assert.equal(attempt.hits, 3)
  assert.deepEqual(completions, [5500])
})

test("the pulse follows eighths after four counted beats, with no credit during the count", () => {
  const attempt = makeAttempt(lesson("25"), "course", true)
  attempt.bpm = 120
  const { transport, to, completions, ticks } = play(attempt)
  transport.run("pulse")
  to(1999)
  transport.press(60)
  assert.equal(attempt.hits, 0)
  assert.equal(transport.d.count, 4)
  assert.deepEqual(ticks, [[0, true, true], [500, false, true], [1000, false, true], [1500, false, true]])
  for (const [i, time] of [2000, 2250, 2500, 2750, 3000, 3500].entries()) {
    to(time)
    assert.equal(transport.d.index, i)
    assert.equal(transport.d.count, 0)
    const midi = transport.notes[i].midi
    transport.press(midi)
    to(time + 100)
    transport.release(midi)
  }
  to(3999)
  assert.deepEqual(completions, [])
  to(4000)
  assert.deepEqual(completions, [4000])
  assert.equal(attempt.hits, 6)
})

test("the gala holds the ending past the written duration until the actual release", () => {
  const attempt = makeAttempt(lesson("1R"), "gala", true)
  const { transport, ticks, to, completions } = play(attempt)
  transport.run("recital")
  to(2647)
  assert.equal(transport.d.count, 3)
  assert.deepEqual(ticks, [[0, true, true], [882, false, true], [1765, false, true]])
  for (const [i, note] of transport.notes.entries()) {
    const attack = Math.ceil((3 + note.start) * 60_000 / 68)
    to(attack)
    assert.equal(transport.d.index, i)
    transport.press(note.midi)
    if (i < 7) {
      to(attack + 300)
      transport.release(note.midi)
    }
  }
  to(14_000)
  assert.deepEqual(completions, [])
  transport.release(64)
  assert.deepEqual(completions, [])
  transport.release(60)
  assert.deepEqual(completions, [14_000])
})

test("a paused recital keeps its bar and cannot finish from a stale timer", () => {
  const attempt = makeAttempt(lesson("1R"), "gala", true)
  const { transport, to, completions } = play(attempt)
  transport.run("recital")
  to(8000)
  transport.pause()
  assert.equal(attempt.interrupted, true)
  assert.equal(barOf(attempt), 3)
  assert.equal(describe(attempt), "Interrupted recital")
  to(22_000)
  assert.deepEqual(completions, [])
  assert.equal(attempt.cursor, 4)
  assert.equal(transport.d.mode, "paused")
})

for (const mode of ["pulse", "recital"] as const) {
  const source = mode === "pulse" ? "course" : "gala"

  test(mode + " cannot complete on silence or a missed last attack", () => {
    for (const silent of [true, false]) {
      const attempt = makeAttempt(lesson("11"), source, false)
      const { transport, to, completions } = play(attempt)
      transport.run(mode, false)
      if (!silent) {
        for (const note of transport.notes.slice(0, -1)) {
          to(note.start * 1000)
          transport.press(note.midi)
          to(note.start * 1000 + 400)
          transport.release(note.midi)
        }
      }
      to(10_000)
      assert.deepEqual(completions, [])
      assert.equal(attempt.cursor, attempt.end - 1)
      assert.equal(transport.d.missed, true)
      assert.equal(transport.d.mode, mode === "pulse" ? "waiting" : "paused")
      if (mode === "recital") assert.equal(attempt.interrupted, true)
    }
  })

  test(mode + " waits for a late release before finishing", () => {
    const attempt = makeAttempt(lesson("11"), source, false)
    const { transport, to, completions } = play(attempt)
    transport.run(mode, false)
    for (const [i, note] of transport.notes.entries()) {
      to(note.start * 1000)
      transport.press(note.midi)
      if (i < attempt.end - 1) {
        to(note.start * 1000 + 500)
        transport.release(note.midi)
      }
    }
    to(9500)
    assert.deepEqual(completions, [])
    transport.release(60)
    assert.deepEqual(completions, [9500])
  })
}
