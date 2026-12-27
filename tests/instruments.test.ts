import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { initial, validStudio } from '../src/model.ts'
import { keyCount, noteName, portNames, presets, rangeName, remember, remembered, validRange } from '../src/instruments.ts'

test('keyboard presets have inclusive bounds and preserve the starting pitch', () => {
  assert.ok(presets.every(validRange))
  assert.deepEqual(presets.map(keyCount), [25, 32, 37, 49, 61, 61, 73, 76, 88, 97])
  const sixtyOne = presets.find(row => keyCount(row) === 61)!
  assert.equal(rangeName(sixtyOne), '61 keys · C2–C7')
  assert.ok(presets.some(p => rangeName(p) === '61 keys · G1–G6'))
  assert.equal(rangeName({ low: 37, high: 85 }), '49 keys · C♯2–C♯6')
  assert.equal(noteName(60), 'C4')
  assert.equal(rangeName({ low: 0, high: 127 }), '128 keys · C-1–G9')
})

test('out-of-order, fractional, duplicate and out-of-MIDI endpoints cannot corrupt a save', () => {
  const studio = initial()
  for (const [low, high] of [[60, 60], [103, 16], [-1, 21], [60, 128], [0.25, 60], [12, Infinity], [NaN, 88]]) {
    assert.throws(() => remember(studio, 'Piano', { low, high }), RangeError)
    assert.equal(validStudio({ ...studio, instruments: [{ device: 'Piano', low, high }] }), false)
  }
  const piano = { low: 0, high: 127, device: 'Piano' }
  for (const instruments of [null, {}, 'Piano', [null], [piano, piano], [{ low: 1, high: 20 }]]) {
    assert.equal(validStudio({ ...studio, instruments }), false)
  }
  assert.equal(validStudio({ ...studio, instruments: [piano] }), true)
})

test('manual settings, device recall and temporary guest changes stay separate', () => {
  const studio = initial()
  const manual = { low: 36, high: 96 }
  const concert = { low: 12, high: 108 }
  const controller = { low: 1, high: 49 }
  assert.equal(remembered(studio, ''), undefined)
  remember(studio, '', manual)
  remember(studio, 'Concert', concert)
  remember(studio, '__proto__', controller)
  assert.deepEqual(remembered(studio, 'Concert'), concert)
  assert.deepEqual(remembered(studio, '__proto__'), controller)
  assert.deepEqual(remembered(studio, ''), manual)
  assert.equal(remembered(studio, 'New instrument'), undefined)
  const beforeGuest = studio.instruments
  remember(studio, 'Concert', controller)
  assert.deepEqual(remembered(studio, 'Concert'), controller)
  assert.equal(studio.instruments?.length, 3)
  studio.instruments = beforeGuest
  assert.deepEqual(remembered(studio, 'Concert'), concert)
})

test('duplicate MIDI names stay selectable without shadowing a real port name', () => {
  assert.deepEqual(portNames([' MIDI A ', 'MIDI A', 'MIDI A (2)', 'MIDI A', null, ' ']),
    ['MIDI A', 'MIDI A (3)', 'MIDI A (2)', 'MIDI A (4)', 'MIDI input', 'MIDI input (2)'])
})

test('the storage bridge reads earlier snapshots without writing and restores calibrated ranges on restart', async t => {
  const old = initial()
  delete old.instruments
  let data = JSON.stringify(old), revision = 3
  const core = {
    async invoke(name: string, args?: { data: string, expected: number }) {
      if (name === 'read_studio') return { data, revision }
      assert.equal(name, 'write_studio')
      assert.equal(args?.expected, revision)
      data = args!.data
      return ++revision
    },
  }
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'window')
  Object.defineProperty(globalThis, 'window', { value: { __TAURI__: { core } }, configurable: true })
  t.after(() => {
    if (previous) Object.defineProperty(globalThis, 'window', previous)
    else Reflect.deleteProperty(globalThis, 'window')
  })
  const { loadStudio, save } = await import('../src/bridge.ts')
  const { state } = await loadStudio()
  assert.deepEqual(state.instruments, [])
  assert.equal(revision, 3)
  assert.equal(data, JSON.stringify(old))
  remember(state, '', { low: 36, high: 96 })
  remember(state, 'Stage', { low: 0, high: 127 })
  await save(state, () => {})
  assert.equal(revision, 4)
  const { state: reopened } = await loadStudio()
  assert.deepEqual(remembered(reopened, ''), { low: 36, high: 96 })
  assert.deepEqual(remembered(reopened, 'Stage'), { low: 0, high: 127 })
})
