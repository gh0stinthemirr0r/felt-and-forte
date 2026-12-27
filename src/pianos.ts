import { feltTuning } from "./feltTuning.ts"
import { uprightMap, electricMap } from "./sampleLoops.ts"

export const pianos = [
  { id: "house", name: "House grand", description: "Yamaha C5 · Clear, balanced stereo grand." },
  { id: "concert", name: "Concert grand", description: "Steinway Model B · A full bass and a long, open ring." },
  { id: "felt", name: "Felt piano", description: "Fuchs & Möhr upright · Soft, intimate felt hammers." },
  { id: "upright", name: "Studio upright", description: "Kawai upright · Close and lively from the player’s seat." },
  { id: "electric", name: "Electric piano", description: "Wurlitzer EP203W · Warm reeds with a bite on hard strikes." },
] as const

export type PianoId = typeof pianos[number]["id"]
export const defaultPiano = "house" as const
export function isPianoId(value: unknown): value is PianoId {
  return pianos.some(piano => piano.id === value)
}

export type Recording = {
  piano: PianoId
  file: string
  slot: number
  layer: number
  root: number
  cents: number
  loopStart: number
  loopEnd: number
}

function bank(id: PianoId, format: string, rows: number[][]): Recording[] {
  // The packed attacks use the same order as the recordings, by layer then pitch.
  return rows.map(([layer, root, cents = 0, start = 0, end = 0], slot) => ({
    piano: id, layer, root, cents, slot,
    file: (id === "house" ? "" : id + "/") + root + "v" + layer + "." + format,
    loopStart: start / 44100, loopEnd: end / 44100,
  }))
}

export const banks: Record<PianoId, Recording[]> = {
  house: bank("house", "mp3", [5, 13].flatMap(v => Array.from({ length: 30 }, (_, i) => [v, 21 + i*3]))),
  concert: bank("concert", "ogg", [2, 3, 4].flatMap(v => Array.from({ length: 42 }, (_, i) => [v, 22 + i*2]))),
  felt: bank("felt", "ogg", feltTuning.flatMap((row, i) => row.map((cents, j) => [i+1, j+21, cents]))),
  upright: bank("upright", "flac", uprightMap),
  electric: bank("electric", "flac", electricMap),
}

function closest(id: PianoId, layer: number, midi: number) {
  let match: Recording | undefined
  for (const r of banks[id]) {
    if (r.layer !== layer) continue
    if (!match || Math.abs(r.root - midi) <= Math.abs(match.root - midi)) match = r
  }
  return match!
}

// Recordings of different strikes need not be in phase. Select a single
// physical strike for the new banks and keep dynamics continuous with gain.
export function pianoStrike(id: PianoId, midi: number, velocity: number) {
  const damper = midi >= 89 ? 1.8 : midi < 48 ? .55 : .37
  switch (id) {
    case "concert":
      return { layer: velocity < 55 ? 2 : velocity < 98 ? 3 : 4, power: 1.35, release: damper * 1.38 }
    case "felt":
      return { layer: velocity < 52 ? 1 : velocity < 97 ? 2 : 3, power: 1.2, release: damper * .9 }
    case "upright":
      return { layer: velocity <= 80 ? 1 : 2, power: 1.3, release: damper * .8 }
    case "electric": {
      // The instrument was sampled at fewer dynamics in the highest register.
      const layer = velocity <= 37 ? 1 : velocity <= 65 ? 2 : velocity <= 89 ? 3 : 4
      const available = midi >= 81 ? Math.min(3, layer) : layer
      return { layer: midi >= 75 ? Math.max(2, available) : available, power: 1.28, release: midi < 48 ? .34 : .24 }
    }
    case "house":
      return { layer: velocity, power: 1.35, release: damper }
  }
}

export function samplesFor(id: PianoId, midi: number, velocity: number): [Recording, number][] {
  const { layer } = pianoStrike(id, midi, velocity)
  if (id !== "house") return [[closest(id, layer, midi), 1]]
  const blend = Math.max(0, Math.min(1, (velocity - 55) / 36))
  const strikes: [Recording, number][] = []
  if (blend < 1) strikes.push([closest(id, 5, midi), Math.cos(blend * Math.PI / 2)])
  if (blend > 0) strikes.push([closest(id, 13, midi), Math.sin(blend * Math.PI / 2)])
  return strikes
}

export function playbackRate(sample: Recording, midi: number) {
  return 2 ** ((midi - sample.root + sample.cents / 100) / 12)
}
