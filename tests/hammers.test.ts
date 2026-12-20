import { test } from "node:test"
import { strict as assert } from "node:assert"
import { layout } from "../src/hammers/render.ts"
import { HammerBank, hammerPose } from "../src/hammers/strike.ts"
import { keys, windows } from "../src/hands/keyboard.ts"

test("each visible white or black key has one aligned hammer in every range", () => {
  for (const [lo, hi, start, width] of [[21, 108, windows.full.start, windows.full.width],
    [36, 84, windows.studio.start, windows.studio.width], [31, 91, 6, 36]]) {
    const visible = keys.filter(k => lo <= k.note && k.note <= hi)
    for (const pixels of [737, 1253, 2520]) {
      const lanes = layout(visible, start, width, pixels)
      assert.equal(lanes.length, hi - lo + 1)
      lanes.forEach(({note, cap, pivot, spacing}, i) => {
        assert.equal(note, lo + i)
        assert.ok(Math.abs(pivot / pixels * width + start - visible[i].x) < 1e-8)
        assert.ok(cap > 0 && cap < pixels)
        if (i) assert.ok(cap - lanes[i - 1].cap > .8 * spacing)
      })
    }
  }
})

test("a harder strike gets to the strings sooner, rebounds and settles while held", () => {
  const fast = { id: 1, start: 0, velocity: 127, released: Infinity }
  const slow = { ...fast, velocity: 20 }
  const hit = hammerPose(fast, 30, false)
  assert.equal(hit.lift, 1)
  assert.ok(hit.light > hammerPose(slow, 30, false).light)
  assert.ok(hammerPose(slow, 30, false).lift < .6)
  const held = hammerPose(fast, 400, false)
  assert.ok(held.lift > 0 && held.lift < hit.lift)
  assert.ok(held.light > 0 && held.light < hit.light)
  assert.equal(held.moving, false)
  assert.equal(held.vibration, 0)
  const done = hammerPose({ ...fast, released: 500 }, 700, false)
  assert.deepEqual(done, { lift: 0, light: 0, moving: false, vibration: 0 })
})

test("quick taps complete a strike, repeated notes restart independently and idle animation stops", () => {
  const bank = new HammerBank()
  const notes = new Map([[60, 1], [64, 2]])
  const velocity = new Map([[60, 127], [64, 65]])
  bank.update(notes, velocity, 0)
  notes.delete(60)
  bank.update(notes, velocity, 8)
  assert.equal(bank.sample(30, false).poses.get(60)?.lift, 1)
  notes.set(60, 3)
  bank.update(notes, velocity, 90)
  assert.equal(bank.strikes.get(60)?.start, 90)
  assert.equal(bank.strikes.get(64)?.start, 0)
  assert.equal(bank.sample(120, false).poses.get(60)?.lift, 1)
  bank.update(new Map(), velocity, 200)
  const end = bank.sample(550, false)
  assert.equal(end.moving, false)
  assert.equal(end.poses.size, 0)
  assert.equal(bank.strikes.size, 0)
})

test("reduced motion shows held pitches without travel or afterglow", () => {
  const bank = new HammerBank()
  bank.update(new Map([[61, 8]]), new Map(), 10)
  const { moving, poses } = bank.sample(10, true)
  assert.equal(moving, false)
  assert.ok(poses.get(61)!.light > 0)
  assert.equal(poses.get(61)!.lift, 0)
  assert.equal(poses.get(61)!.vibration, 0)
  bank.update(new Map(), new Map(), 11)
  assert.equal(bank.sample(11, true).poses.size, 0)
})
