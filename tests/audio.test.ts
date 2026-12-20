import { strict as assert } from "node:assert"
import { readFileSync } from "node:fs"
import { test } from "node:test"
import { applause, piano, silenceAudience } from "../src/audio.ts"

test("both recorded layers cover the full piano, including A0 and C8", () => {
  const folder = new URL("../public/audio/", import.meta.url)
  for (let midi = 21; midi <= 108; midi++) {
    const root = 3 * Math.round(midi / 3)
    assert.ok(Math.abs(midi - root) <= 1)
    if (midi !== root) continue
    for (const layer of [5, 13]) {
      const name = `${root}v${layer}.mp3`
      const bytes = readFileSync(new URL(name, folder))
      assert.equal(bytes.toString("ascii", 0, 3), "ID3", name)
      assert.ok(bytes.length > 10000, name)
    }
  }
  const credits = readFileSync(new URL("credits.txt", folder), "utf8")
  assert.match(credits, /Salamander Grand Piano v3 by Alexander Holm/)
  assert.ok(credits.includes("https://creativecommons.org/licenses/by/3.0/"))
  const applause = readFileSync(new URL("audience.wav", folder))
  assert.equal(applause.toString("ascii", 8, 12), "WAVE")
  assert.equal(applause.readUInt16LE(22), 2)
  assert.equal(applause.readUInt32LE(40), applause.length - 44)
  assert.ok(credits.includes("Amada44"))
})

test("a missing Web Audio device leaves all piano controls safe to use", async () => {
  await piano.unlock()
  assert.equal(piano.status(), "Audio unavailable")
  piano.volume(0.5)
  piano.on(60)
  piano.on(60, 0)
  piano.on(67, 90)
  piano.pedal(true)
  piano.off(67)
  piano.click(true)
  applause()
  silenceAudience()
  piano.pedal(false)
  piano.stop()
})
