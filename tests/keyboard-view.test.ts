import { strict as assert } from "node:assert"
import { test } from "node:test"
import { contains, fullGrand, homeKeys, passageRange, virtualRange } from "../src/keyboardView.ts"
import { presets } from "../src/instruments.ts"

test("the virtual board starts on 61, expands for a grand, and can reach either MIDI limit", () => {
  assert.deepEqual(virtualRange(false, [36, 60, 96]), homeKeys)
  assert.deepEqual(virtualRange(false, [21, 60, 108]), fullGrand)
  assert.deepEqual(virtualRange(true, []), fullGrand)
  assert.deepEqual(virtualRange(false, [0, 108, 127]), { low: 0, high: 127 })
})

test("passage stays put across a chord, moves for a new register, and follows the anchor on a wider jump", () => {
  const close = passageRange(fullGrand, 60, [60, 64, 67])
  assert.equal(passageRange(fullGrand, 64, [60, 64, 67], close), close)
  const bass = passageRange(fullGrand, 33, [33, 36, 40], close)
  for (const n of [33, 36, 40]) assert.ok(contains(bass, n))
  const treble = passageRange(fullGrand, 96, [27, 96], bass)
  assert.ok(contains(treble, 96))
  assert.ok(!contains(treble, 27))
})

test("the close-up never adds keys beyond either end and keeps the whole bar when it fits", () => {
  for (const board of [...presets, {low: 1, high: 3}, {low: 0, high: 127}, {low: 34, high: 90}]) {
    let view
    for (let anchor = board.low; anchor <= board.high; anchor++) {
      const end = Math.min(anchor + 19, board.high)
      view = passageRange(board, anchor, [anchor, end], view)
      assert.ok(contains(view, anchor) && contains(view, end))
      assert.ok(contains(board, view.low) && contains(board, view.high))
      assert.ok(view.high - view.low <= 21)
    }
  }
})
