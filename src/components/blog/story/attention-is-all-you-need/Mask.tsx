'use client'

// Act 7: the causal mask (built by the reader), teacher forcing, and the
// warm-up learning-rate schedule.

import React from 'react'
import { palette, withAlpha } from '@/components/story/palette'
import { usePick } from '@/components/story/questions/context'
import { cx } from '@/components/story/util'
import { SHORT } from './example'

/** Cells "r-c" a word may not use: every column after its own row. */
export function futureCells(n: number, row?: number): string[] {
  const out: string[] = []
  for (let r = 0; r < n; r++) {
    if (row != null && r !== row) continue
    for (let c = r + 1; c < n; c++) out.push(`${r}-${c}`)
  }
  return out
}

/**
 * The attention grid for a sentence being written. Inside a <Pick>, the
 * reader clicks the cells the model must not use (only row `focusRow` if set).
 * Outside a question, `show="mask"` draws the finished triangle.
 */
export function MaskGrid({
  tokens = SHORT,
  focusRow,
  show = 'none',
}: {
  tokens?: string[]
  focusRow?: number
  show?: 'none' | 'mask'
}) {
  const pick = usePick()
  const n = tokens.length
  const resolved = !pick || pick.resolved
  const showMask = show === 'mask' || (pick?.resolved ?? false)
  return (
    <div className="tf-mask">
      <p className="tf-wgrid__coltitle">may look at →</p>
      <div
        className="tf-mask__grid"
        style={{ gridTemplateColumns: `minmax(3.6rem, auto) repeat(${n}, minmax(0, 1fr))` }}
        role="group"
        aria-label={
          showMask
            ? 'The mask: each word may look at itself and the words before it, never the words after it.'
            : 'Grid of which words each word may look at. Rows are the word being written.'
        }
      >
        <span aria-hidden="true" />
        {tokens.map((t, c) => (
          <span key={c} className="tf-mask__col" aria-hidden="true">
            {t}
          </span>
        ))}
        {tokens.map((rowTok, r) => (
          <React.Fragment key={r}>
            <span
              className={cx('tf-mask__row', focusRow === r && 'is-focus')}
              aria-hidden="true"
            >
              {focusRow === r ? '→ ' : ''}
              {rowTok}
            </span>
            {tokens.map((_, c) => {
              const value = `${r}-${c}`
              const future = c > r
              const clickable = !!pick && !resolved && (focusRow == null || focusRow === r)
              const selected = pick?.selected.includes(value) ?? false
              const wrong = pick?.wrong.includes(value) ?? false
              const masked = showMask && future
              const cls = cx(
                'tf-mask__cell',
                masked && 'is-masked',
                selected && !showMask && 'is-selected',
                wrong && 'is-wrong',
                focusRow != null && focusRow !== r && !showMask && 'is-dim',
              )
              const label = `${rowTok} looking at ${tokens[c]}`
              return clickable ? (
                <button
                  key={c}
                  type="button"
                  className={cls}
                  aria-pressed={selected}
                  aria-label={label}
                  onClick={() => pick!.pick(value)}
                />
              ) : (
                <span key={c} className={cls} aria-hidden="true">
                  {masked ? <span aria-hidden="true">−∞</span> : null}
                </span>
              )
            })}
          </React.Fragment>
        ))}
      </div>
    </div>
  )
}

/** Teacher forcing: the decoder's input is the target shifted one place right. */
export function ShiftedRows() {
  const input = ['‹start›', ...SHORT.slice(0, -1)]
  return (
    <div className="tf-shift" role="table" aria-label="Decoder input and target during training">
      <div className="tf-shift__row" role="row">
        <span className="tf-shift__label" role="rowheader">
          sees
        </span>
        {input.map((t, i) => (
          <span key={i} className="tf-shift__tok" role="cell">
            {t}
          </span>
        ))}
      </div>
      <div className="tf-shift__arrows" aria-hidden="true">
        <span />
        {input.map((_, i) => (
          <span key={i}>↓</span>
        ))}
      </div>
      <div className="tf-shift__row" role="row">
        <span className="tf-shift__label" role="rowheader">
          must write
        </span>
        {SHORT.map((t, i) => (
          <span key={i} className="tf-shift__tok tf-shift__tok--target" role="cell">
            {t}
          </span>
        ))}
      </div>
    </div>
  )
}

/** The paper's learning-rate schedule (d_model 512, 4,000 warm-up steps). */
export function WarmupChart() {
  const d = 512
  const warm = 4000
  const lr = (s: number) => Math.pow(d, -0.5) * Math.min(Math.pow(Math.max(s, 1), -0.5), s * Math.pow(warm, -1.5))
  const maxStep = 40000
  const peak = lr(warm)
  const W = 320
  const H = 140
  const pad = { l: 8, r: 8, t: 14, b: 26 }
  const pts = Array.from({ length: 161 }, (_, i) => {
    const s = (i / 160) * maxStep
    const x = pad.l + (s / maxStep) * (W - pad.l - pad.r)
    const y = H - pad.b - (lr(s) / peak) * (H - pad.t - pad.b)
    return `${x.toFixed(1)},${y.toFixed(1)}`
  })
  const xw = pad.l + (warm / maxStep) * (W - pad.l - pad.r)
  return (
    <svg
      className="tf-warm"
      viewBox={`0 0 ${W} ${H}`}
      role="img"
      aria-label="Learning rate rises in a straight line for the first 4,000 steps, peaks, then falls off as one over the square root of the step."
    >
      <line x1={pad.l} x2={W - pad.r} y1={H - pad.b} y2={H - pad.b} stroke={palette.rule} />
      <line x1={xw} x2={xw} y1={pad.t - 6} y2={H - pad.b} stroke={withAlpha(palette.q, 0.6)} strokeDasharray="3 3" />
      <polyline points={pts.join(' ')} fill="none" stroke={palette.accent} strokeWidth="2" />
      <text x={xw + 5} y={pad.t + 2} fill={palette.q} fontSize="12">
        warm-up ends (step 4,000)
      </text>
      <text x={pad.l} y={H - 8} fill={palette.muted} fontSize="12">
        0
      </text>
      <text x={W - pad.r} y={H - 8} fill={palette.muted} fontSize="12" textAnchor="end">
        step 40,000
      </text>
    </svg>
  )
}
