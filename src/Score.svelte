<script lang="ts">
  import type { Lesson } from "./course.ts"
  import { engrave, stemX, topLine } from "./engrave.ts"

  let {
    lesson, index, hints, mark = true, large = false,
  }: {
    lesson: Lesson
    index: number
    hints: boolean
    mark?: boolean
    large?: boolean
  } = $props()

  let width = $state(960)
  const score = $derived(engrave(lesson, index, width, large, hints, mark))
  const center = topLine + 2
</script>

<div class="score" bind:clientWidth={width}>
  <svg
    role="img"
    aria-label={score.label}
    width="100%"
    height={score.height}
    viewBox={"0 0 " + score.viewWidth + " " + score.viewHeight}
    fill="#251920"
  >
    {#each score.measures as bar}
      {#each bar.heads as head}
        {#if head.selected}
          <rect
            x={head.x - head.cueWidth / 2} y="1.45" width={head.cueWidth} height="12"
            rx="0.42" fill="#fae1ce" stroke="#daaa8c" stroke-width="0.065"
          />
          <line x1={head.x - 0.56} x2={head.x + 0.56} y1="13.36" y2="13.36"
            stroke="#78243f" stroke-width="0.18" stroke-linecap="round" />
        {/if}
      {/each}
    {/each}

    <g stroke="#251920" stroke-width="0.082">
      {#each [0, 1, 2, 3, 4] as line}
        <line x1="0.55" x2={score.viewWidth - 0.95} y1={topLine + line} y2={topLine + line} />
      {/each}
      <line x1="0.55" x2="0.55" y1={topLine} y2={topLine + 4} />
    </g>

    {#each score.measures as bar, i}
      <text class="bar-number" x={bar.left + 0.1} y="1.5">{bar.number}{bar.octave ? ' · ' + bar.octave : ''}</text>
      {#if bar.showClef}
        <text class="glyph" x={bar.left + 0.52} y={topLine + (bar.bass ? 1 : 3)}>
          {bar.bass ? "\ue062" : "\ue050"}
        </text>
      {/if}
      {#if i === 0}
        <g text-anchor="middle" class="glyph">
          <text x={bar.left + 4.94} y={topLine + 1}>{lesson.meter === 3 ? "\ue083" : "\ue084"}</text>
          <text x={bar.left + 4.94} y={topLine + 3}>{"\ue084"}</text>
        </g>
      {/if}

      {#each bar.heads as head}
        {@const ink = head.selected ? "#78243f" : "#251920"}
        {@const stem = stemX(head)}
        {@const dotted = head.beats === 3 || head.beats === 1.5}
        {@const whole = head.beats === 4}
        {@const notehead = whole ? "\ue0a2" : head.beats >= 2 ? "\ue0a3" : "\ue0a4"}
        {#each head.ledgers as line}
          <line x1={head.x - 1} x2={head.x + 1} y1={line} y2={line} stroke="#251920" stroke-width="0.14" />
        {/each}
        {#if head.rest}
          <text class="glyph" x={head.x} y={center} text-anchor="middle" fill={ink}>{"\ue4e5"}</text>
        {:else}
          <text class="glyph" x={head.x} y={head.y} text-anchor="middle" fill={ink}>{notehead}</text>
          {#if !whole}
            <line x1={stem} x2={stem} y1={head.y} y2={head.stemEnd} stroke={ink} stroke-width="0.12" />
          {/if}
          {#if dotted}
            <circle cx={head.x + 1.11} cy={head.y - (Number.isInteger(head.y - topLine) ? 0.5 : 0)}
              r="0.18" fill={ink} />
          {/if}
          {#if head.beats === 0.5 && !head.beamed}
            <text class="glyph" x={stem - 0.06} y={head.stemEnd} fill={ink}>
              {head.up ? "\ue240" : "\ue241"}
            </text>
          {/if}
          {#if hints}
            <g class="guides" text-anchor="middle" fill={head.selected ? ink : "#654b46"}>
              {#if head.finger}
                <text x={head.x} y="3.05">{head.finger}</text>
              {/if}
              <text x={head.x} y="12.62">{head.label[0]}</text>
            </g>
          {/if}
        {/if}
      {/each}

      {#each bar.beams as beam}
        {@const inset = beam.up ? 0.22 : -0.22}
        <line x1={beam.x1 - 0.06} y1={beam.y1 + inset} x2={beam.x2 + 0.06} y2={beam.y2 + inset}
          stroke="#251920" stroke-width="0.46" />
      {/each}

      <line x1={bar.right} x2={bar.right} y1={topLine} y2={topLine + 4}
        stroke="#251920" stroke-width={bar.final ? 0.42 : 0.13} />
      {#if bar.final}
        <line x1={bar.right - 0.64} x2={bar.right - 0.64} y1={topLine} y2={topLine + 4}
          stroke="#251920" stroke-width="0.14" />
      {/if}
    {/each}
  </svg>
</div>

<style>
  .score {
    width: 100%;
    min-width: 0;
    background: white;
  }
  svg {
    display: block;
    width: 100%;
    font-family: "DM Sans Variable", "DM Sans", system-ui, sans-serif;
    text-transform: none;
    letter-spacing: 0;
    font-weight: 400;
  }
  .glyph {
    font-family: Bravura;
    font-size: 4px;
    font-weight: 400;
    font-style: normal;
  }
  .bar-number {
    font-size: 0.96px;
    font-weight: 600;
    fill: #765e55;
  }
  .guides {
    font-size: 1.16px;
    font-weight: 600;
  }
</style>
