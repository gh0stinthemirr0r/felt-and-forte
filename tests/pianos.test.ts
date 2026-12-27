import { strict as assert } from "node:assert"
import { test } from "node:test"
import { existsSync, readFileSync } from 'node:fs'
import { banks, defaultPiano, isPianoId, pianos, pianoStrike, playbackRate, samplesFor } from "../src/pianos.ts"

test("piano selections use stable IDs and only accept an existing instrument", () => {
  assert.equal(defaultPiano, "house")
  assert.deepEqual(pianos.map(p => p.id), ["house", "concert", "felt", "upright", "electric"])
  assert.equal(new Set(pianos.map(p => p.name)).size, pianos.length)
  for (const {id, description} of pianos) {
    assert.ok(isPianoId(id))
    assert.ok(description.length)
  }
  for (const value of [0, null, true, "__proto__", "House grand", "none", {id: "house"}])
    assert.equal(isPianoId(value), false)
})

test("the house piano keeps its original layer mapping, velocity curve and damper times", () => {
  for (const [midi, release] of [[0,.55],[47,.55],[48,.37],[88,.37],[89,1.8],[127,1.8]]) {
    for (const velocity of [1, 55, 76, 91, 127]) {
      assert.deepEqual(pianoStrike("house", midi, velocity), {layer: velocity, power: 1.35, release})
    }
  }
})

test("every layer maps to its own real recordings with no missing keys or orphaned samples", () => {
  const seen = new Set<string>()
  const assets = new URL("../public/audio/", import.meta.url)
  for (const {id} of pianos) {
    const played = new Set<string>()
    const attack = readFileSync(new URL(id + "-attacks.flac", assets))
    assert.equal(attack.toString("ascii", 0, 4), "fLaC")
    for (let midi = 0; midi <= 127; midi++) {
      for (const velocity of [1, 38, 56, 69, 80, 88, 100, 127]) {
        const takes = samplesFor(id, midi, velocity)
        assert.ok(takes.length && takes.length <= 2)
        assert.ok(Math.abs(takes.reduce((sum, [, weight]) => sum + weight ** 2, 0) - 1) < 1e-9)
        for (const [sample] of takes) {
          assert.equal(sample.piano, id)
          assert.ok(playbackRate(sample, midi) > 0)
          if (id === "felt" && midi >= 21 && midi <= 108) assert.equal(sample.root, midi)
          played.add(sample.file)
        }
      }
    }
    assert.equal(played.size, banks[id].length, id + " has unused recordings")
    for (const [index, sample] of banks[id].entries()) {
      assert.equal(sample.slot, index)
      assert.ok(!seen.has(sample.file))
      seen.add(sample.file)
      assert.ok(existsSync(new URL(sample.file, assets)), sample.file)
      if (sample.loopEnd) assert.ok(sample.loopEnd > sample.loopStart && sample.loopStart > 0)
    }
  }
  assert.equal(seen.size, 557)
})

test("MIDI velocity selects recorded strikes including four electric dynamics", () => {
  for (const [i, {id}] of pianos.entries()) {
    const layers = new Set<number>()
    for (let velocity = 1; velocity <= 127; velocity++)
      for (const [recording] of samplesFor(id, 60, velocity)) layers.add(recording.layer)
    assert.equal(layers.size, [2,3,3,2,4][i])
  }
  assert.equal(samplesFor("concert", 60, 85)[0][0].file, "concert/60v3.ogg")
  assert.equal(samplesFor("upright", 60, 85)[0][0].file, "upright/59v2.flac")
  assert.equal(samplesFor("electric", 60, 85)[0][0].file, "electric/61v3.flac")
  assert.equal(samplesFor("felt", 69, 85)[0][0].cents, -18.5)
})
