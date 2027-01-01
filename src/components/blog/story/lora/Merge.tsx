'use client'

// Act 8: fold the adapter into W by hand, switch adapters, and add two adapters together.

import React, { useMemo, useState } from 'react'
import { Segmented, Slider } from '@/components/story/figure'
import { palette } from '@/components/story/palette'
import { cx } from '@/components/story/util'
import { HeatGrid } from './Grid'
import { A6, ALPHA6, B6, DELTA6, MERGED6, R6, SCALE6, W6, matmul, rankOf } from './example'

type View = 'w' | 'delta' | 'merged'

/** Click any cell: see how W + (α/r) B A is worked out for it. */
export function MergeByHand() {
  const [view, setView] = useState<View>('merged')
  const [cell, setCell] = useState<[number, number]>([2, 3])
  const [r, c] = cell
  const scaled = DELTA6.map((row) => row.map((x) => x * SCALE6))
  const m = view === 'w' ? W6 : view === 'delta' ? scaled : MERGED6
  const bRow = B6[r]
  const aCol = A6.map((row) => row[c])
  const ba = DELTA6[r][c]
  return (
    <div className="lr-merge">
      <Segmented
        label="Which matrix to show"
        value={view}
        onChange={setView}
        options={[
          { value: 'w', label: 'W' },
          { value: 'delta', label: '(α/r) B A' },
          { value: 'merged', label: 'W + (α/r) B A' },
        ]}
      />
      <div className="lr-merge__body">
        <HeatGrid
          m={m}
          signed={view === 'delta'}
          frozen={view === 'w'}
          max={view === 'merged' ? 12 : undefined}
          size="md"
          mark={cell}
          onCell={(rr, cc) => setCell([rr, cc])}
          label={`The 6 by 6 matrix: ${view === 'w' ? 'frozen W' : view === 'delta' ? 'the scaled adapter' : 'merged'}. Click a cell.`}
        />
        <div className="lr-merge__work" aria-live="polite">
          <p className="lr-merge__where">
            Row {r + 1}, column {c + 1}
          </p>
          <p>
            <span>B, row {r + 1}</span> <code>[{bRow.join(', ')}]</code>
          </p>
          <p>
            <span>A, column {c + 1}</span> <code>[{aCol.join(', ')}]</code>
          </p>
          <p>
            <span>B A</span>{' '}
            <code>
              {bRow.map((b, k) => `${b} × ${aCol[k]}`).join(' + ')} = {ba}
            </code>
          </p>
          <p>
            <span>× α/r = {ALPHA6}/{R6}</span> <code>{ba} × {SCALE6} = {ba * SCALE6}</code>
          </p>
          <p className="lr-merge__sum">
            <span>W + that</span>{' '}
            <code>
              {W6[r][c]} + {ba * SCALE6} = <strong>{MERGED6[r][c]}</strong>
            </code>
          </p>
        </div>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// One base model, several adapters
// ---------------------------------------------------------------------------

const TASKS = [
  { id: 'support', label: 'Customer support' },
  { id: 'code', label: 'Code review' },
  { id: 'legal', label: 'Contract summaries' },
]
const BASE_GB = 14
const ADAPTER_MB = (16_777_216 * 2) / 1e6 // rank 16, four attention matrices, 16-bit

export function AdapterSwitcher() {
  const [task, setTask] = useState('support')
  const label = TASKS.find((t) => t.id === task)!.label
  return (
    <div className="lr-swap">
      <Segmented
        label="Task being served"
        value={task}
        onChange={setTask}
        options={TASKS.map((t) => ({ value: t.id, label: t.label }))}
      />
      <div className="lr-swap__gpu" role="img" aria-label={`On the GPU: the 14 gigabyte base model and one ${ADAPTER_MB.toFixed(0)} megabyte adapter for ${label}.`}>
        <p>On the GPU</p>
        <div className="lr-swap__base">
          <strong>Base model</strong>
          <span>{BASE_GB} GB · frozen · shared by every task</span>
        </div>
        <div className="lr-swap__ad" key={task}>
          <strong>{label} adapter</strong>
          <span>{ADAPTER_MB.toFixed(0)} MB</span>
        </div>
      </div>
      <div className="lr-swap__shelf">
        <p>On disk</p>
        <div>
          {TASKS.map((t) => (
            <span key={t.id} className={cx(t.id === task && 'is-on')}>
              {t.label}
              <small>{ADAPTER_MB.toFixed(0)} MB</small>
            </span>
          ))}
        </div>
      </div>
      <p className="lr-swap__line">
        Switching task loads <strong>{ADAPTER_MB.toFixed(0)} MB</strong> instead of {BASE_GB} GB:{' '}
        <strong>{Math.round((BASE_GB * 1000) / ADAPTER_MB)}× less</strong>. Ten tasks cost {BASE_GB} GB plus{' '}
        {(ADAPTER_MB * 10).toFixed(0)} MB, not {BASE_GB * 10} GB.
      </p>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Adding two adapters
// ---------------------------------------------------------------------------

const B2 = [
  [0, 1],
  [1, 0],
  [1, -1],
  [0, 2],
  [1, 1],
  [-1, 0],
]
const A2 = [
  [1, 1, 0, -1, 0, 0],
  [0, 0, 1, 1, -1, 1],
]
const D1 = DELTA6
const D2 = matmul(B2, A2)

export function AdapterMix() {
  const [l1, setL1] = useState(1)
  const [l2, setL2] = useState(1)
  const mix = useMemo(() => D1.map((row, i) => row.map((x, j) => l1 * x + l2 * D2[i][j])), [l1, l2])
  const rk = rankOf(mix.map((row) => row.map((x) => Math.round(x * 100))))
  return (
    <div className="lr-mix">
      <div className="lr-mix__sliders">
        <Slider label="Weight on adapter 1" value={l1} min={-1} max={1} step={0.25} onChange={setL1} format={(v) => v.toFixed(2)} />
        <Slider label="Weight on adapter 2" value={l2} min={-1} max={1} step={0.25} onChange={setL2} format={(v) => v.toFixed(2)} />
      </div>
      <div className="lr-mix__grids">
        <figure>
          <HeatGrid m={D1} signed size="xs" numbers={false} max={4} label="Adapter 1 update, rank 2" />
          <figcaption>adapter 1<br />rank {rankOf(D1)}</figcaption>
        </figure>
        <span aria-hidden="true">+</span>
        <figure>
          <HeatGrid m={D2} signed size="xs" numbers={false} max={4} label="Adapter 2 update, rank 2" />
          <figcaption>adapter 2<br />rank {rankOf(D2)}</figcaption>
        </figure>
        <span aria-hidden="true">=</span>
        <figure>
          <HeatGrid m={mix} signed size="xs" numbers={false} max={4} label="Weighted sum of the two updates" />
          <figcaption style={{ color: palette.ink }}>sum<br />rank {rk}</figcaption>
        </figure>
      </div>
      <p className="lr-sweep__note">
        The sum has the colours of both, and its rank can be up to 2 + 2 = 4. Each adapter was only ever
        tuned alone, so nothing here promises the sum does both jobs.
      </p>
    </div>
  )
}
