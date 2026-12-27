<script lang="ts">
  import { untrack } from 'svelte'
  import { Check, Piano, RotateCcw } from '@lucide/svelte'
  import { keyboardView, keyWidth } from './hands/keyboard.ts'
  import { isMidiNote, keyCount, noteName, presets, rangeName, validRange, type Range } from './instruments.ts'

  let { initial, device, save, cancel, connect }: {
    initial?: Range
    device: string
    save: (range: Range) => void
    cancel: () => void
    connect?: () => void
  } = $props()

  const seed = untrack(() => initial ?? presets.find(r => keyCount(r) === 61)!)
  const notes = Array.from({ length: 128 }, (_, i) => i)
  let low = $state(seed.low)
  let high = $state(seed.high)
  let learning = $state(untrack(() => !!device && !initial))
  let first = $state<number>()
  let last = $state<number>()
  let warning = $state('')
  let custom = $state(false)
  let manual = $derived({ low, high })
  let preset = $derived(presets.find(r => r.low === low && r.high === high))
  let range = $derived(learning
    ? first !== undefined && last !== undefined ? { low: first, high: last } : undefined
    : validRange(manual) ? manual : undefined)
  let diagram = $derived(range && keyboardView(range))

  function startOver() {
    first = last = undefined
    warning = ''
  }
  function learn(value: boolean) {
    if (value === learning) return
    if (!value && range) {
      low = range.low
      high = range.high
      custom = false
    }
    startOver()
    learning = value
  }
  // A second layout of the same size also needs a unique menu value.
  function optionValue(item: Range) {
    const count = keyCount(item)
    return presets.find(r => keyCount(r) === count)?.low === item.low ? String(count) : count + '-' + item.low
  }
  function choose(size: string) {
    custom = size === 'custom'
    const match = presets.find(r => optionValue(r) === size)
    if (!match) return
    low = match.low
    high = match.high
  }
  // The parent sends positive-velocity note-ons only. Ignore stray events
  // after the pair is complete until the player explicitly starts over.
  export function receive(note: number) {
    if (!learning || !device || last !== undefined || !isMidiNote(note)) return
    if (first === undefined) {
      if (note === 127) {
        warning = 'That is the highest MIDI note. Try the key at the far left.'
        return
      }
      first = note
    } else if (note <= first) {
      warning = 'Play a higher note at the far right, or start over.'
      return
    } else {
      last = note
      low = first
      high = last
    }
    warning = ''
  }
</script>

<section class="meet">
  <div class="eyebrow" title={device}>{device ? 'MIDI · ' + device : 'Instrument setup'}</div>
  <h2>Meet your piano</h2>
  {#if device}
    <div class="modes">
      <button aria-pressed={learning} onclick={() => learn(true)}>Play the ends</button>
      <button aria-pressed={!learning} onclick={() => learn(false)}>Choose manually</button>
    </div>
  {/if}
  {#if learning}
    <small>Set transpose and octave shift to zero. Play one key at a time.</small>
    <div class="steps">
      {#each [first, last] as note, index}
        {@const current = note === undefined && (index === 0 || first !== undefined)}
        <div class:current class:done={note !== undefined}>
          <span class="number">
            {#if note === undefined}{index + 1}{:else}<Check size={15} aria-hidden="true"/>{/if}
          </span>
          <div>{index === 0 ? 'Lowest key' : 'Highest key'}
            <strong>{note !== undefined ? noteName(note) : current ? 'Play now' : 'Waiting'}</strong>
          </div>
        </div>
      {/each}
    </div>
  {:else}
    <small>Choose a size and check both ends. Middle C is C4 (MIDI 60).</small>
    <div class="settings">
      <label>Keyboard size
        <select aria-label="Keyboard size" value={custom || !preset ? 'custom' : optionValue(preset)} onchange={e => choose(e.currentTarget.value)}>
          {#each presets as item}
            <option value={optionValue(item)}>{rangeName(item)}</option>
          {/each}
          <option value="custom">Custom</option>
        </select>
      </label>
      <label>Lowest note
        <select aria-label="Lowest note" bind:value={low}>
          {#each notes as n}<option value={n}>{noteName(n)} · {n}</option>{/each}
        </select>
      </label>
      <label>Highest note
        <select aria-label="Highest note" bind:value={high}>
          {#each notes as n}<option value={n}>{noteName(n)} · {n}</option>{/each}
        </select>
      </label>
    </div>
  {/if}

  <div class="result" aria-live="polite" aria-atomic="true">
    {#if range && diagram}
      <strong>{rangeName(range)}</strong>
      <div class="mini" aria-hidden="true">
        <div>
          {#each diagram.visible as key (key.note)}
            {@const w = keyWidth(key)}
            <i class:black={key.black} class:edge={key.note === range.low || key.note === range.high}
              style:left={(key.x - diagram.start - w / 2) / diagram.width * 100 + '%'}
              style:width={w / diagram.width * 100 + '%'}></i>
          {/each}
        </div>
      </div>
    {:else if learning}
      <strong>{first === undefined ? 'Play the lowest key' : 'Now play the highest key'}</strong>
      <span class:error={!!warning}>{warning || (first === undefined
        ? 'Start at the far left of your keyboard.'
        : noteName(first) + ' received. Play the key at the far right.')}</span>
    {:else}
      <span class="error">The highest note must be above {noteName(low)}.</span>
    {/if}
  </div>

  <div class="footer">
    {#if learning}
      <button class="plain" onclick={startOver} disabled={first === undefined && !warning}><RotateCcw/>Start over</button>
    {:else if !device && connect}
      <button class="plain" onclick={connect}><Piano/>Connect MIDI</button>
    {/if}
    <button class="plain cancel" onclick={cancel}>Cancel</button>
    <button class="primary" disabled={!range} onclick={() => range && save(range)}>Save keyboard</button>
  </div>
</section>

<style>
  :global(dialog:has(.meet)) { max-width:min(94vw,610px) }
  .meet { --space:18px }
  .eyebrow { margin-right:38px; text-overflow:ellipsis; overflow:hidden; white-space:nowrap }
  h2 { margin-bottom:var(--space) }
  small { margin-bottom:12px }
  .modes,.steps,.settings,.footer { display:flex; align-items:center; gap:12px }
  .modes { padding:3px; border:1px solid var(--hair); border-radius:6px; background:var(--sheet); gap:4px; margin-bottom:var(--space) }
  .modes button { flex:1; border-radius:4px; padding:0 6px; color:var(--accent) }
  .modes button[aria-pressed=true] { color:var(--on); background:var(--active) }
  .steps>div { flex:1; display:flex; gap:12px; padding:13px; border:1px solid var(--hair); background:var(--sheet); border-radius:5px; font-size:14px; color:var(--muted); align-items:center }
  .steps .current { border-color:var(--accent); color:var(--accent) }
  .steps .done { color:var(--green); background:var(--positive); border-color:var(--green) }
  .steps strong { display:block; font-family:var(--serif); font-size:20px; font-weight:500 }
  .number { display:grid; place-items:center; font-size:14px; font-weight:700; border-radius:50%; border:1px solid currentColor; height:30px; width:30px; flex:none }
  .current .number { background:var(--active); color:var(--on) }
  .settings label { flex:1; min-width:0; font-size:14px }
  .settings label:first-child { flex:1.5 }
  .settings select { display:block; width:100%; margin-top:5px; padding:0 9px; font-size:15px; cursor:pointer }
  .result { margin:var(--space) 0; display:grid; align-content:center; justify-items:center; gap:10px; min-height:126px; text-align:center; color:var(--muted); font-size:15px }
  .result strong { font:500 23px/1.2 var(--serif); color:var(--ink) }
  .result .error { color:var(--accent); font-weight:650 }
  .mini { width:100%; padding:11px 6px 8px; position:relative; background:linear-gradient(#443135,#181011 9%,#29191b 94%,#0a0809); border-radius:4px; box-shadow:0 3px 8px #21050833 }
  .mini:before { content:''; position:absolute; inset:3px 3px auto; background:var(--metal); height:2px }
  .mini div { position:relative; height:70px; border-top:3px solid #9d3440 }
  .mini i { position:absolute; top:0; height:100%; border-radius:0 0 2px 2px; background:linear-gradient(#a49388,#fffdfa 18%,#f8f2eb); box-shadow:inset -1px 0 #705a51,inset 0 -4px #c6bcb3 }
  .mini i.edge { background:linear-gradient(#9d5141,#ffcbaf 35%,#e29678); box-shadow:inset -1px 0 #75362c,inset 0 -4px #bb735d }
  .mini i.black { height:61%; z-index:1; background:linear-gradient(90deg,#0e0b0d,#342b30 35%,#0e0b0d 95%); box-shadow:inset 0 -4px #130f13,inset 0 -5px #625253,0 1px 2px #0006 }
  .mini i.black.edge { background:linear-gradient(#492229,#a34f3d) }
  .footer { border-top:1px solid var(--hair); padding-top:var(--space); gap:18px; flex-wrap:wrap }
  .cancel { margin-left:auto }
  @media(max-height:700px){
    :global(dialog:has(.meet)) { padding:22px 30px }
    .meet { --space:12px }
    .result { min-height:100px }
    .steps>div { padding:9px }
    .mini div { height:50px }
    h2 { font-size:30px }
  }
  @media(max-width:590px){
    :global(dialog:has(.meet)) { padding-inline:20px }
    .settings { flex-wrap:wrap }
    .settings label:first-child { flex-basis:100% }
    .steps,.footer,.modes { gap:8px }
    .steps>div { gap:6px; padding:7px }
    .steps strong { font-size:17px }
    .number { width:21px; height:21px }
    .footer .primary { padding-inline:12px }
    .footer .plain:first-child:not(.cancel) { flex-basis:100% }
  }
</style>
