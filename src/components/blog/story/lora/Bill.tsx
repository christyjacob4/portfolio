'use client'

// Opening and Act 1: what the usual way changes, and what it costs.

import React, { useState } from 'react'
import { Segmented, useStep } from '@/components/story/figure'
import { palette } from '@/components/story/palette'
import { cx } from '@/components/story/util'
import { fmtInt, L7_ATTN_R16, L7_TOTAL } from './example'

// ---------------------------------------------------------------------------
// The opening: a thousand squares, each a thousandth of the model
// ---------------------------------------------------------------------------

const COLS = 40
const CELLS = 1000
/** Three scattered squares stand for the 2.5 in 1,000 that LoRA trains. */
const TRAINED = new Set([137, 512, 861])
const HALF = 861

type Mode = 'full' | 'lora' | 'merged'

export function TrainedShare() {
  const [mode, setMode] = useState<Mode>('full')
  const share = (L7_ATTN_R16 / L7_TOTAL) * 100
  const rows: Record<Mode, { trains: string; note: string }> = {
    full: {
      trains: `${fmtInt(L7_TOTAL)} numbers`,
      note: 'Every number is a dial the optimiser turns, and every dial needs memory.',
    },
    lora: {
      trains: `${fmtInt(L7_ATTN_R16)} numbers (${share.toFixed(2)}%)`,
      note: 'The rest are locked. They are used, never changed.',
    },
    merged: {
      trains: 'none left over',
      note: 'After training the small part is folded in: one set of numbers again, same size as the original.',
    },
  }
  return (
    <div className="lr-share">
      <Segmented
        label="Which numbers get trained"
        value={mode}
        onChange={setMode}
        options={[
          { value: 'full', label: 'Full fine-tuning' },
          { value: 'lora', label: 'LoRA' },
          { value: 'merged', label: 'LoRA, folded in' },
        ]}
      />
      <div
        className="lr-share__grid"
        style={{ gridTemplateColumns: `repeat(${COLS}, 1fr)` }}
        role="img"
        aria-label={
          mode === 'full'
            ? 'A thousand squares, each one thousandth of the model. All thousand are trained.'
            : mode === 'lora'
              ? 'A thousand squares, each one thousandth of the model. About two and a half are trained, the rest are locked.'
              : 'A thousand squares. After folding in, all are one set of ordinary numbers.'
        }
      >
        {Array.from({ length: CELLS }, (_, i) => {
          const on = mode === 'full' || (mode === 'lora' && TRAINED.has(i))
          const half = mode === 'lora' && i === HALF
          return (
            <i
              key={i}
              className={cx('lr-share__cell', on && 'is-on', mode === 'merged' && 'is-merged', half && 'is-half')}
            />
          )
        })}
      </div>
      <p className="lr-share__line">
        <span>Trained</span> <strong>{rows[mode].trains}</strong>
      </p>
      <p className="lr-share__note">{rows[mode].note}</p>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Act 1: the bill, built up one line at a time
// ---------------------------------------------------------------------------

const SCALE_GB = 100
const A100_GB = 80
const PART_COLOR: Record<string, string> = {
  weights: palette.k,
  grads: palette.q,
  adam: palette.v,
}
/** The four lines of the bill, in the order the steps reveal them. */
const LINES = [
  { id: 'weights', label: 'Weights', how: '2 bytes each', gb: 14, color: PART_COLOR.weights },
  { id: 'grads', label: 'Gradients', how: '2 bytes each', gb: 14, color: PART_COLOR.grads },
  { id: 'm', label: 'Adam, first average', how: '4 bytes each', gb: 28, color: PART_COLOR.adam },
  { id: 'v', label: 'Adam, second average', how: '4 bytes each', gb: 28, color: palette.v },
]

export function MemoryBill() {
  const { step } = useStep(0)
  const shown = Math.min(step + 1, 4) // lines shown
  const total = LINES.slice(0, shown).reduce((s, l) => s + l.gb, 0)
  const over = total > A100_GB && step >= 4
  return (
    <div className={cx('lr-bill', step >= 5 && 'is-last')}>
      <p className="lr-bill__title">
        Fine-tuning a 7-billion-number model, the usual way
      </p>
      <div
        className="lr-bill__bar"
        role="img"
        aria-label={`Memory so far: ${total} gigabytes. An 80 gigabyte GPU holds ${A100_GB}.`}
      >
        {LINES.slice(0, shown).map((l) => (
          <span key={l.id} className="lr-bill__seg" style={{ width: `${(l.gb / SCALE_GB) * 100}%`, background: l.color }} />
        ))}
        <span className="lr-bill__cap" style={{ left: `${(A100_GB / SCALE_GB) * 100}%` }}>
          <b>80 GB</b>
          <i>one A100</i>
        </span>
      </div>
      <p className={cx('lr-bill__total', over && 'is-over')}>
        {total} GB{over ? <> <em>too big for one 80 GB GPU</em></> : null}
      </p>
      <ul className="lr-bill__lines">
        {LINES.slice(0, shown).map((l) => (
          <li key={l.id}>
            <i style={{ background: l.color }} />
            <span>{l.label}</span>
            <span className="lr-bill__how">7 billion × {l.how}</span>
            <strong>{l.gb} GB</strong>
          </li>
        ))}
      </ul>
      {step >= 5 ? (
        <div className="lr-bill__copies" role="img" aria-label="Ten tasks, ten full copies of 14 gigabytes each, 140 gigabytes.">
          <p>Ten customers, ten full copies to store</p>
          <div>
            {Array.from({ length: 10 }, (_, i) => (
              <span key={i}>14 GB</span>
            ))}
          </div>
          <p className="lr-bill__sum">10 × 14 GB = 140 GB</p>
        </div>
      ) : null}
    </div>
  )
}
