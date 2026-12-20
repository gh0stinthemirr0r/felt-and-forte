import { strict as assert } from "node:assert"
import { readFileSync } from "node:fs"
import { test } from "node:test"
import { catalog, lessons, stages, studios } from "../src/course.ts"

function source(name: string): string {
  const path = new URL("../docs/Course/" + name, import.meta.url)
  return readFileSync(path, "utf8").replaceAll("\r\n", "\n")
}

test("the six stages and all 48 activities match Lesson Plans, in order", () => {
  const plans = source("Lesson-Plans.md")
  const headings = [...plans.matchAll(/^## (\d) +(.+)$/gm)]
  assert.equal(stages.length, 6)
  assert.deepEqual(stages, headings.map(match => match[2]))

  const cards = plans.split(/^### /m).slice(1)
  assert.equal(cards.length, 48)
  assert.equal(catalog.length, cards.length)
  for (const [i, card] of cards.entries()) {
    const [heading, time, goal, play, explore, check] = card.split("\n\n")
    const stage = Math.floor(i / 8) + 1
    const suffix = "W123456R"[i % 8]
    const id = String(stage) + suffix
    const entry = catalog[i]
    assert.equal(entry.id, id)
    assert.equal(entry.stage, stage)
    assert.equal(entry.kind, suffix === "W" ? "Warmup" : suffix === "R" ? "Recital" : "Lesson")
    assert.equal(heading.replace(/ +/, " "), id + " " + entry.title)
    assert.equal(entry.minutes, Number.parseInt(time, 10))
    assert.equal(entry.goal, goal)
    assert.equal(play, "**Play**  \n" + entry.play)
    assert.equal(explore, "**Explore**  \n" + entry.variation)
    assert.equal(check, "**What to listen for**  \n" + entry.check)
  }
})

test("all 84 prompts match Studio Map and link to the named activity", () => {
  const rooms = source("Studio-Map.md").split(/^## /m).slice(1)
  assert.equal(rooms.length, 12)
  assert.equal(studios.length, 84)
  for (const [i, room] of rooms.entries()) {
    const [introduction, ...prompts] = room.split(/^### /m)
    const roomNumber = String(i + 1).padStart(2, "0")
    assert.equal(prompts.length, 7)
    for (const [j, prompt] of prompts.entries()) {
      const entry = studios[i * 7 + j]
      const activity = catalog.find(row => row.id === entry.activity)
      assert.ok(activity)
      assert.equal(entry.id, "OD" + roomNumber + "." + (j + 1))
      assert.equal(introduction.split("\n")[0], roomNumber + "  " + entry.studio)
      assert.equal(prompt.split("\n")[0], entry.title)
      assert.ok(prompt.includes("Activity " + activity.id + " · " + activity.title + " · "))
      assert.ok(prompt.includes("View [" + entry.view + "]("))
      assert.equal(prompt.split("**On demand**")[1].trim(), entry.task)
    }
  }
})

test("playable scores are complete bars with one clef, supported durations and unpitched rests", () => {
  assert.equal(lessons.length, 19)
  assert.equal(new Set(lessons.map(row => row.id)).size, lessons.length)
  for (const lesson of lessons) {
    const origin = catalog.find(row => row.id === lesson.id)
    assert.ok(origin)
    for (const key of ["title", "stage", "kind", "minutes", "goal", "variation"] as const) {
      assert.equal(lesson[key], origin[key])
    }
    assert.ok(lesson.cue.trim())
    assert.ok(lesson.bpm > 0)
    assert.ok([3, 4].includes(lesson.meter))
    assert.ok(lesson.bars.length > 0)
    for (const bar of lesson.bars) {
      assert.equal(bar.reduce((sum, event) => sum + event.beats, 0), lesson.meter, lesson.id)
      const clefs = new Set<string>()
      for (const { midi, beats, finger } of bar) {
        assert.ok([0.5, 1, 1.5, 2, 3, 4].includes(beats))
        if (midi === 0) {
          assert.equal(finger, undefined)
          assert.equal(lesson.id, "15")
          continue
        }
        assert.ok(midi >= 48 && midi <= 76)
        assert.ok([0, 2, 4, 5, 7, 9, 11].includes(midi % 12))
        if (finger !== undefined) assert.ok([1, 2, 3, 4, 5].includes(finger))
        clefs.add(midi < 60 ? "bass" : "treble")
      }
      assert.equal(clefs.size, 1, lesson.id)
    }
  }
})

function score(id: string) {
  const lesson = lessons.find(row => row.id === id)
  assert.ok(lesson, id)
  return lesson
}

// Scientific pitch and length in quarter-note beats. A single dash is a rest.
const phrases: Record<string, string> = {
  "1W": "C4 D4 E4 D4",
  "11": "C4 D4 E4:2 | D4 E4 C4:2",
  "12": "C4:2 D4 E4 | E4 D4 C4:2",
  "13": "C4 E4 D4 C4",
  "14": "C4 D4 E4 F4 | G4:4",
  "15": "C4 - E4 - | G4:4",
  "16": "C4 E4 G4 | F4:3",
  "1R": "C4 E4 G4 | F4:3 | E4 D4 E4 | C4:3",
  "2W": "C4 D4 E4 D4 | C3 D3 E3 D3",
  "21": "C3 D3 E3 D3",
  "22": "F3 G3 F3 E3",
  "23": "C3 D3 E3 D3 | C4 E4 D4 C4",
  "25": "C4:0.5 D4:0.5 E4:0.5 F4:0.5 G4 E4",
  "3W": "C4 D4 E4 F4",
  "31": "C4 D4 E4 F4 | G4 A4 B4 C5",
  "35": "C3 E3 G3 | C4 E4 G4",
  "36": "C4:1.5 D4:0.5 E4:1.5 D4:0.5",
  "52": "C4:0.5 C5:0.5 D4:0.5 D5:0.5 E4:0.5 E5:0.5 D4:0.5 D5:0.5",
  "54": "C4:0.5 E4:0.5 G4:0.5 C5:0.5 C4:0.5 E4:0.5 G4:0.5 B4:0.5 | C4:0.5 E4:0.5 G4:0.5 A4:0.5 C4:0.5 E4:0.5 G4:0.5 G4:0.5",
}

test("the displayed notes, rests, durations and bar lines match each playable phrase", () => {
  for (const lesson of lessons) {
    const bars = lesson.bars.map(bar => bar.map(({ midi, beats }) => {
      const pitch = midi === 0 ? "-" : "C D EF G A B"[midi % 12] + (Math.floor(midi / 12) - 1)
      return beats === 1 ? pitch : pitch + ":" + beats
    }).join(" "))
    assert.equal(bars.join(" | "), phrases[lesson.id], lesson.id)
  }
})

test("the hand changes and thumb crossing have the written finger sequences", () => {
  const fingers = (id: string) => score(id).bars.flat().map(event => event.finger).join("")
  assert.equal(fingers("11"), "123231")
  assert.equal(fingers("2W"), "12325434")
  assert.equal(fingers("23"), "54341321")
  assert.equal(fingers("31"), "12312345")
  assert.equal(fingers("35"), "531135")
  assert.equal(score("23").bpm, 60)
  assert.equal(score("11").bpm, 60)
})

test("Paper lanterns resumes on the first E of bar three with the correct time remaining", () => {
  const { bars, meter, bpm } = score("1R")
  assert.equal(meter, 3)
  assert.equal(bpm, 68)
  assert.deepEqual(bars.flat().map(event => event.finger), [1, 3, 5, 4, 3, 2, 3, 1])
  assert.deepEqual(bars[2][0], { midi: 64, beats: 1, finger: 3 })
  function times(startBar: number) {
    let beats = 0
    const ms = () => Math.round(beats * 60_000 / bpm)
    const attacks = bars.slice(startBar).flat().map(event => {
      const start = ms()
      beats += event.beats
      return start
    })
    return [...attacks, ms()]
  }
  assert.deepEqual(times(0), [0, 882, 1765, 2647, 5294, 6176, 7059, 7941, 10588])
  assert.deepEqual(times(2), [0, 882, 1765, 2647, 5294])
})
