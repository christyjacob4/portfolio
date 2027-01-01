'use client'

// Act 7: where the memory goes for full fine-tuning, LoRA and QLoRA; and what 4-bit storage does.

import React, { useState } from 'react'
import { Segmented, useStep } from '@/components/story/figure'
import { palette, withAlpha } from '@/components/story/palette'
import {
  adapterParams,
  BLOCK,
  INT4,
  LLAMA65,
  LLAMA7,
  memory,
  MODS,
  NF4,
  nearest,
  sumGb,
  type Method,
  type MemoryPart,
} from './example'

const PART_COLOR: Record<MemoryPart['id'], string> = {
  weights: palette.k,
  quant: withAlpha(palette.k, 0.55),
  grads: palette.q,
  adam: palette.v,
  adapter: palette.accent,
}
const METHODS: { id: Method; name: string }[] = [
  { id: 'full', name: 'Full fine-tuning' },
  { id: 'lora', name: 'LoRA' },
  { id: 'qlora', name: 'QLoRA' },
]

/** Memory for the three methods at 7B or 65B. Adapter: rank 16 on all seven matrices. */
export function MemoryCompare() {
  const [size, setSize] = useState<'7' | '65'>('65')
  const arch = size === '7' ? LLAMA7 : LLAMA65
  const adapter = adapterParams(arch, 16, MODS)
  const rows = METHODS.map((m) => {
    const parts = memory(m.id, Number(size), adapter)
    return { ...m, parts, total: sumGb(parts) }
  })
  const scale = rows[0].total
  const marks = size === '65' ? [48, 80] : [24, 80]
  return (
    <div className="lr-mem">
      <Segmented
        label="Model size"
        value={size}
        onChange={setSize}
        options={[
          { value: '7', label: '7 billion' },
          { value: '65', label: '65 billion' },
        ]}
      />
      <div className="lr-mem__rows">
        {rows.map((r) => (
          <div key={r.id} className="lr-mem__row">
            <p className="lr-mem__name">
              <span>{r.name}</span>
              <strong>{r.total < 10 ? r.total.toFixed(1) : Math.round(r.total)} GB</strong>
            </p>
            <div
              className="lr-mem__bar"
              role="img"
              aria-label={`${r.name}: ${r.parts.map((p) => `${p.label} ${p.gb.toFixed(1)} GB`).join(', ')}. Total ${r.total.toFixed(1)} GB.`}
            >
              {r.parts.map((p) => (
                <span key={p.id} style={{ width: `${(p.gb / scale) * 100}%`, background: PART_COLOR[p.id] }} />
              ))}
              {marks.map((g) => (
                <b key={g} className="lr-mem__mark" style={{ left: `${(g / scale) * 100}%` }} aria-hidden="true" />
              ))}
            </div>
            <ul className="lr-mem__parts">
              {r.parts.map((p) => (
                <li key={p.id}>
                  <i style={{ background: PART_COLOR[p.id] }} />
                  {p.label} <strong>{p.gb < 10 ? p.gb.toFixed(1) : Math.round(p.gb)} GB</strong>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <p className="lr-mem__foot">
        Tick marks: {marks[0]} GB and {marks[1]} GB GPUs. Adapter: rank 16 on all seven matrices of every block (
        {(adapter / 1e6).toFixed(0)} million numbers). Weights, gradients and optimiser state only; activations
        come on top.
      </p>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Four steps inside a 4-bit model
// ---------------------------------------------------------------------------

function levelsOn(levels: number[], color: string, label: string) {
  return (
    <div className="lr-fb__lane">
      <span className="lr-fb__lanelabel">{label}</span>
      <span className="lr-fb__ticks">
        {levels.map((l, i) => (
          <i key={i} style={{ left: `${((l + 1) / 2) * 100}%`, background: color }} />
        ))}
      </span>
    </div>
  )
}

const ABSMAX = Math.max(...BLOCK.map(Math.abs))
const f3 = (x: number) => (x === 0 ? '0' : x.toFixed(3))

export function FourBit() {
  const { step } = useStep(0)
  const bell = Array.from({ length: 41 }, (_, i) => {
    const x = -1 + (i / 40) * 2
    return `${(i / 40) * 100},${100 - 90 * Math.exp(-(x * x) / (2 * 0.35 * 0.35))}`
  }).join(' ')
  return (
    <div className="lr-fb" data-step={step}>
      {step === 0 ? (
        <>
          <p className="lr-fb__title">Sixteen places to land</p>
          <div className="lr-fb__lanes">
            <svg className="lr-fb__bell" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
              <polyline points={bell} fill="none" stroke={palette.faint} strokeWidth="1.2" vectorEffect="non-scaling-stroke" />
            </svg>
            {levelsOn(INT4, palette.muted, 'Evenly spaced')}
            {levelsOn(NF4, palette.accent, 'NF4')}
            <p className="lr-fb__axis">
              <span>−1</span>
              <span>0</span>
              <span>1</span>
            </p>
          </div>
          <p className="lr-fb__foot">
            The curve is the rough shape of weights after rescaling (most are near 0). NF4 puts its levels where
            the weights are.
          </p>
        </>
      ) : null}
      {step === 1 ? (
        <>
          <p className="lr-fb__title">One block of eight weights</p>
          <div className="lr-fb__tab" role="table" aria-label="Quantising one block of eight weights">
            <div role="row" className="lr-fb__head">
              <span role="columnheader">weight</span>
              <span role="columnheader">÷ {ABSMAX}</span>
              <span role="columnheader">nearest level</span>
              <span role="columnheader">stored</span>
              <span role="columnheader">read back</span>
            </div>
            {BLOCK.map((w, i) => {
              const n = w / ABSMAX
              const k = nearest(NF4, n)
              return (
                <div role="row" key={i}>
                  <span role="cell">{w}</span>
                  <span role="cell">{f3(n)}</span>
                  <span role="cell">{f3(NF4[k])}</span>
                  <span role="cell" className="lr-fb__code">
                    {k.toString(2).padStart(4, '0')}
                  </span>
                  <span role="cell">{f3(NF4[k] * ABSMAX)}</span>
                </div>
              )
            })}
          </div>
          <p className="lr-fb__foot">
            Divide by the block’s largest size ({ABSMAX}), pick the closest of the 16 levels, store its 4-bit
            number. Reading back multiplies by {ABSMAX} again. The largest weight is stored exactly.
          </p>
        </>
      ) : null}
      {step === 2 ? (
        <>
          <p className="lr-fb__title">The cost of the rescaling number</p>
          <div className="lr-fb__bits" role="img" aria-label="Bits per weight: 4 for the weight, plus 0.5 for the rescaling numbers, or 0.127 once those are quantised too.">
            <div>
              <span>One 32-bit number per 64 weights</span>
              <span className="lr-fb__bitbar">
                <i style={{ width: `${(4 / 4.5) * 100}%`, background: palette.k }} />
                <i style={{ width: `${(0.5 / 4.5) * 100}%`, background: palette.warn }} />
              </span>
              <strong>4 + 32 ÷ 64 = 4.5 bits</strong>
            </div>
            <div>
              <span>Quantise those numbers too</span>
              <span className="lr-fb__bitbar">
                <i style={{ width: `${(4 / 4.5) * 100}%`, background: palette.k }} />
                <i style={{ width: `${(0.127 / 4.5) * 100}%`, background: palette.warn }} />
              </span>
              <strong>4 + 8 ÷ 64 + 32 ÷ (64 × 256) = 4.127 bits</strong>
            </div>
          </div>
          <p className="lr-fb__foot">
            Red: the rescaling numbers. Quantising them saves 0.373 bits per weight, about 3 GB on a 65B model.
          </p>
        </>
      ) : null}
      {step === 3 ? (
        <>
          <p className="lr-fb__title">Forward and backward through a 4-bit layer</p>
          <ol className="lr-fb__flow">
            <li className="is-frozen">
              <b>Stored</b>
              <span>4-bit weights, frozen. Never updated.</span>
            </li>
            <li className="is-temp">
              <b>Used</b>
              <span>One layer at a time is read back to 16 bits for the multiplication, then dropped.</span>
            </li>
            <li className="is-train">
              <b>Trained</b>
              <span>The adapter B and A, in 16 bits. The gradient passes back <em>through</em> the layer to reach them.</span>
            </li>
          </ol>
        </>
      ) : null}
    </div>
  )
}
