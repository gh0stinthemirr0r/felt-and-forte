import { strict as assert } from "node:assert"
import { test } from "node:test"
import { BLACK_LENGTH, BLACK_WIDTH, WHITE_LENGTH, keyAt, keys, windows, keyboardView, keyWidth, minimumDepth, stageProjection } from "../src/hands/keyboard.ts"
import { keyScale } from "../src/hands/action.ts"
import { naturals, sharps, shortcuts } from "../src/keys.ts"

test("all 88 piano keys run from A0 through C8 in ascending order", () => {
  assert.equal(keys.length, 88)
  assert.equal(keys.filter(key => !key.black).length, 52)
  assert.equal(keys.filter(key => key.black).length, 36)
  let white = 0
  for (const [i, key] of keys.entries()) {
    assert.equal(key.note, 21 + i)
    assert.equal(keyAt(key.note), key)
    assert.equal(key.black, [1, 3, 6, 8, 10].includes(key.note % 12))
    if (key.black) {
      assert.ok(key.x - BLACK_WIDTH / 2 > keys[i - 1].x)
      assert.ok(key.x + BLACK_WIDTH / 2 < keys[i + 1].x)
    } else {
      assert.equal(key.x, white + 0.5)
      white++
    }
    if (key.note <= 96) assert.ok(Math.abs(keyAt(key.note + 12).x - key.x - 7) < 1e-10)
  }
  assert.equal(keyAt(21).x, 0.5)
  assert.equal(keyAt(22).x, 1.1)
  assert.equal(keyAt(60).x, 23.5)
  assert.equal(keyAt(108).x, 51.5)
  assert.deepEqual([WHITE_LENGTH, BLACK_LENGTH, BLACK_WIDTH], [5.8, 3.65, 0.55])
})

test("both windows start and end at exact white key edges", () => {
  for (const [window, first, last, whiteCount] of [
    [windows.studio, 36, 84, 29],
    [windows.full, 21, 108, 52],
  ] as const) {
    assert.equal(window.start, keyAt(first).x - 0.5)
    assert.equal(window.width, whiteCount)
    assert.equal(window.start + window.width, keyAt(last).x + 0.5)
    // C sharp above C6 overhangs the right edge despite its inset center.
    const visible = keys.filter(key => {
      const radius = key.black ? BLACK_WIDTH / 2 : 0.5
      return key.x - radius >= window.start && key.x + radius <= window.start + window.width
    })
    assert.equal(visible.length, last - first + 1)
    assert.equal(visible.filter(key => !key.black).length, whiteCount)
  }
  assert.equal(keyAt(60).x - windows.studio.start, 14.5)
})

test("the practice keyboard and hand geometry share centers and shortcuts", () => {
  const start = keyAt(naturals[0]).x - 0.5
  naturals.forEach((note, i) => assert.equal(keyAt(note).x, start + i + 0.5))
  for (const sharp of sharps) {
    assert.ok(Math.abs(keyAt(sharp.n).x - start - sharp.i) < 1e-10)
  }
  for (const { note, label } of keys) {
    const shortcut = Object.keys(shortcuts).find(key => shortcuts[key] === note)
    assert.equal(label, shortcut?.toUpperCase() ?? "")
  }
  assert.equal(keyAt(60).label, "A")
  assert.equal(keyAt(61).label, "W")
})

test("keyAt rejects invalid MIDI piano indices", () => {
  for (const note of [-1, 128, 60.5, Infinity, NaN]) assert.throws(() => keyAt(note), RangeError)
})

test("calibrated ranges include exactly the requested keys, with accidental edge keys fully visible", () => {
  for (let low = 0; low < 127; low++) for (let high = low+1; high <= 127; high++) {
    const { visible, start, width } = keyboardView({low, high})
    assert.equal(visible.length, high-low+1)
    const first = visible[0], last = visible.at(-1)!
    assert.equal(first.note, low)
    assert.equal(last.note, high)
    assert.equal(first.x - keyWidth(first)/2, start)
    assert.ok(Math.abs(last.x + keyWidth(last)/2 - start - width) < 1e-8)
    assert.ok(visible.every((key,i) => key.note === low+i))
  }
  assert.throws(() => keyboardView({low:80,high:64}), RangeError)
})

test("the same camera scale fits black and depressed white key faces when resizing or magnifying", () => {
  assert.ok(minimumDepth(true) < minimumDepth(false))
  for (const detail of [true,false]) {
    for (const height of [119,192,389,612]) for (const width of [12,36,52,75]) {
      const unit=Math.min(1200/width,height/minimumDepth(detail))
      const {depth,back}=stageProjection(unit,height,detail)
      assert.ok(Math.abs(depth*unit-height)<1e-8)
      assert.ok(BLACK_LENGTH+back>1)
      assert.ok(WHITE_LENGTH*keyScale(false,1)+back<depth)
      assert.ok(depth-back<=13)
    }
  }
})
