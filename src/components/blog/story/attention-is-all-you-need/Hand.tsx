'use client'

// Act 2 and Act 3 figures built on the hand-computation numbers.

import React, { useMemo, useState } from 'react'
import { Segmented, Slider, useStep } from '@/components/story/figure'
import { palette, weightFill, withAlpha } from '@/components/story/palette'
import { usePoint, useResolved, useStoryValue } from '@/components/story/store'
import { cx } from '@/components/story/util'
import {
  D_K,
  dot,
  EMBED,
  fmt,
  HAND_TOKENS,
  KEYS,
  normals,
  OUTPUT,
  QUERY_IT,
  RAW_SCORES,
  SCALED_SCORES,
  softmax,
  cellInk,
  VALUES,
  WEIGHTS,
  type HandToken,
} from './example'

type Role = 'x' | 'q' | 'k' | 'v' | 'out'
const ROLE_COLOR: Record<Role, string> = {
  x: palette.text,
  q: palette.q,
  k: palette.k,
  v: palette.v,
  out: palette.accent,
}

/** A short vector drawn as a row of number cells in its role's colour. */
export function Vec({
  values,
  role,
  point,
  digits = 0,
  label,
}: {
  values: (number | null)[]
  role: Role
  point?: string
  digits?: number
  label?: string
}) {
  const p = usePoint(point ?? '__none')
  const c = ROLE_COLOR[role]
  return (
    <span
      className={cx('tf-vec', point && p.active && 'is-lit')}
      style={{ ['--c' as string]: c, ['--c-soft' as string]: withAlpha(c, 0.12) }}
      onMouseEnter={point ? p.on : undefined}
      onMouseLeave={point ? p.off : undefined}
      aria-label={label ? `${label}: ${values.map((v) => (v == null ? 'blank' : fmt(v, digits))).join(', ')}` : undefined}
    >
      {values.map((v, i) => (
        <span key={i} className="tf-vec__n">
          {v == null ? '?' : fmt(v, digits)}
        </span>
      ))}
    </span>
  )
}

function Lit({ k, children, className }: { k: string; children: React.ReactNode; className?: string }) {
  const p = usePoint(k)
  return (
    <span className={cx(className, p.active && 'is-lit')} onMouseEnter={p.on} onMouseLeave={p.off}>
      {children}
    </span>
  )
}

const STEP_TITLES = [
  'Each word starts as a vector',
  'Three vectors per word',
  'Scores: how well each key fits the query',
  'Softmax turns scores into weights',
  'The output: a weighted sum of values',
]

/**
 * The five steps of attention for the word "it", with numbers small enough to
 * check by hand. Driven by <Steps> (or <Stepper>). The blank score for
 * "street" fills in once question `blankId` is settled or the reader moves on.
 */
export function AttentionByHand({ blankId = 'a2-dot' }: { blankId?: string }) {
  const { step } = useStep(0)
  const blankDone = useResolved(blankId)
  const showStreet = blankDone || step > 2

  return (
    <div className="tf-hand" data-step={step}>
      <p className="tf-hand__title">
        <span className="tf-hand__n">{step + 1}</span> {STEP_TITLES[step]}
      </p>

      {step >= 1 ? (
        <p className="tf-hand__query">
          <span className="tf-hand__qlabel">
            <em>it</em> asks with its query
          </span>
          <Vec values={QUERY_IT} role="q" point="hand:q" label="query of it" />
        </p>
      ) : null}

      <div className="tf-hand__rows" role="table" aria-label={STEP_TITLES[step]}>
        <div className="tf-hand__row tf-hand__row--head" role="row">
          <span role="columnheader">word</span>
          {step === 0 ? <span role="columnheader">embedding</span> : null}
          {step === 1 ? (
            <>
              <span role="columnheader" style={{ color: palette.k }}>key</span>
              <span role="columnheader" style={{ color: palette.v }}>value</span>
            </>
          ) : null}
          {step === 2 ? (
            <>
              <span role="columnheader" style={{ color: palette.k }}>key</span>
              <span role="columnheader">q · k</span>
              <span role="columnheader">÷ √3</span>
            </>
          ) : null}
          {step === 3 ? (
            <>
              <span role="columnheader">score</span>
              <span role="columnheader">weight</span>
            </>
          ) : null}
          {step === 4 ? (
            <>
              <span role="columnheader">weight</span>
              <span role="columnheader" style={{ color: palette.v }}>× value</span>
            </>
          ) : null}
        </div>

        {HAND_TOKENS.map((t, j) => {
          const blank = t === 'street' && !showStreet
          return (
            <div className={cx('tf-hand__row', t === 'it' && 'is-self')} role="row" key={t}>
              <span className="tf-hand__word" role="rowheader">
                {t}
              </span>
              {step === 0 ? (
                <span role="cell">
                  <Vec values={EMBED[t]} role="x" point={`hand:x:${t}`} label={`embedding of ${t}`} />
                </span>
              ) : null}
              {step === 1 ? (
                <>
                  <span role="cell">
                    <Vec values={KEYS[t]} role="k" point={`hand:k:${t}`} label={`key of ${t}`} />
                  </span>
                  <span role="cell">
                    <Vec values={VALUES[t]} role="v" point={`hand:v:${t}`} label={`value of ${t}`} />
                  </span>
                </>
              ) : null}
              {step === 2 ? (
                <>
                  <span role="cell">
                    <Vec values={KEYS[t]} role="k" point={`hand:k:${t}`} label={`key of ${t}`} />
                  </span>
                  <span role="cell">
                    <Lit k={`hand:score:${t}`} className={cx('tf-num', blank && 'is-blank')}>
                      {blank ? '?' : RAW_SCORES[j]}
                    </Lit>
                  </span>
                  <span role="cell" className="tf-num tf-num--muted">
                    {blank ? '?' : fmt(SCALED_SCORES[j])}
                  </span>
                </>
              ) : null}
              {step === 3 ? (
                <>
                  <span role="cell" className="tf-num tf-num--muted">
                    {fmt(SCALED_SCORES[j])}
                  </span>
                  <span role="cell" className="tf-hand__bar">
                    <Lit k={`hand:weight:${t}`} className="tf-bar">
                      <span
                        className="tf-bar__fill"
                        style={{ width: `${WEIGHTS[j] * 100}%`, background: palette.accent }}
                      />
                      <span className="tf-bar__label">{fmt(WEIGHTS[j])}</span>
                    </Lit>
                  </span>
                </>
              ) : null}
              {step === 4 ? (
                <>
                  <span role="cell" className="tf-num">
                    {fmt(WEIGHTS[j])}
                  </span>
                  <span role="cell">
                    <Vec values={VALUES[t].map((v) => v * WEIGHTS[j])} role="v" digits={2} label={`weighted value of ${t}`} />
                  </span>
                </>
              ) : null}
            </div>
          )
        })}

        {step === 3 ? (
          <div className="tf-hand__row tf-hand__row--sum" role="row">
            <span role="rowheader">sum</span>
            <span role="cell" />
            <span role="cell" className="tf-num">
              1.00
            </span>
          </div>
        ) : null}
        {step === 4 ? (
          <div className="tf-hand__row tf-hand__row--sum" role="row">
            <span role="rowheader">output</span>
            <span role="cell" />
            <span role="cell">
              <Vec values={OUTPUT} role="out" digits={2} point="hand:out" label="new vector for it" />
            </span>
          </div>
        ) : null}
      </div>

      {step === 2 ? (
        <p className="tf-hand__foot">
          {showStreet ? (
            <>
              animal: 1·2 + 2·1 + 0·1 = <strong>4</strong>
            </>
          ) : (
            <>
              animal: 1·2 + 2·1 + 0·1 = <strong>4</strong>. The score for <em>street</em> is left
              for you.
            </>
          )}
        </p>
      ) : null}
      {step === 3 ? (
        <p className="tf-hand__foot">e to the power of each score, divided by their total.</p>
      ) : null}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Act 3: attention with one vector per word
// ---------------------------------------------------------------------------

/** Every word scores every word with its single vector (x · x). The diagonal wins. */
export function SingleVectorGrid() {
  const rows = HAND_TOKENS.map((a) => softmax(HAND_TOKENS.map((b) => dot(EMBED[a], EMBED[b]))))
  return (
    <div className="tf-grid-wrap">
      <WeightGrid
        rowLabels={HAND_TOKENS as unknown as string[]}
        colLabels={HAND_TOKENS as unknown as string[]}
        rows={rows}
        showNumbers
        rowTitle="word looking"
        colTitle="word looked at"
        caption="Each row sums to 1"
      />
    </div>
  )
}

/** A grid of weights (rows sum to 1), the look the old AttentionMatrix used. */
export function WeightGrid({
  rowLabels,
  colLabels,
  rows,
  showNumbers = false,
  rowTitle,
  colTitle,
  caption,
  pointPrefix,
  small = false,
  renderCell,
}: {
  rowLabels: string[]
  colLabels: string[]
  rows: number[][]
  showNumbers?: boolean
  rowTitle?: string
  colTitle?: string
  caption?: string
  pointPrefix?: string
  small?: boolean
  renderCell?: (r: number, c: number, w: number) => React.ReactNode
}) {
  return (
    <div className={cx('tf-wgrid', small && 'tf-wgrid--small')}>
      {colTitle ? <p className="tf-wgrid__coltitle">{colTitle} →</p> : null}
      <table className="tf-wgrid__table">
        <thead>
          <tr>
            <th scope="col">
              {rowTitle ? <span className="sb-visually-hidden">{rowTitle}</span> : null}
            </th>
            {colLabels.map((c, i) => (
              <th scope="col" key={i}>
                <span>{c}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, r) => (
            <tr key={r}>
              <th scope="row">{rowLabels[r]}</th>
              {row.map((w, c) =>
                renderCell ? (
                  <td key={c}>{renderCell(r, c, w)}</td>
                ) : (
                  <GridCell
                    key={c}
                    w={w}
                    showNumber={showNumbers}
                    point={pointPrefix ? `${pointPrefix}:${r}:${c}` : undefined}
                    label={`${rowLabels[r]} to ${colLabels[c]}: ${fmt(w)}`}
                  />
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
      {caption ? <p className="tf-wgrid__caption">{caption}</p> : null}
    </div>
  )
}

function GridCell({
  w,
  showNumber,
  point,
  label,
}: {
  w: number
  showNumber: boolean
  point?: string
  label: string
}) {
  const p = usePoint(point ?? '__none')
  return (
    <td
      className={cx('tf-cell', point && p.active && 'is-lit')}
      style={{ background: weightFill(w), color: cellInk(w) }}
      aria-label={label}
    >
      {showNumber ? fmt(w) : null}
    </td>
  )
}

// ---------------------------------------------------------------------------
// Act 3: the scale slider
// ---------------------------------------------------------------------------

const SCALE_WORDS = ['The', 'animal', 'was', 'too', 'tired']

/**
 * One row of softmax weights as the vector size d grows. Without the √d scale
 * the row collapses onto one word; with it, it holds steady. The scores are
 * seeded random draws with the spread real dot products have, not a trained model.
 */
export function ScaleSlider() {
  const [d, setD] = useStoryValue('d', 16)
  const [mode, setMode] = useState<'off' | 'on'>('off')
  const row = useMemo(() => {
    // A dot product of two random vectors with d unit-sized numbers has a
    // spread of about √d. So the five scores are fixed random draws times √d;
    // dividing by √d brings them back to the draws themselves.
    const base = normals(3, SCALE_WORDS.length)
    const scores = base.map((c) => c * Math.sqrt(d))
    return softmax(scores.map((s) => (mode === 'on' ? s / Math.sqrt(d) : s)))
  }, [d, mode])
  const max = Math.max(...row)
  return (
    <div className="tf-scale">
      <div className="tf-scale__controls">
        <Segmented
          label="Divide the scores by the square root of d"
          value={mode}
          onChange={setMode}
          options={[
            { value: 'off', label: 'Scale off' },
            { value: 'on', label: 'Scale on: ÷ √d' },
          ]}
        />
      </div>
      <Slider label="Vector size d" value={d} min={4} max={512} step={4} onChange={setD} />
      <div className="tf-scale__bars" role="img" aria-label={`Softmax weights with d = ${d}, scale ${mode}: ${row.map((w, i) => `${SCALE_WORDS[i]} ${Math.round(w * 100)}%`).join(', ')}`}>
        {row.map((w, i) => (
          <div className="tf-scale__col" key={i}>
            <div className="tf-scale__track">
              <div
                className="tf-scale__fill"
                style={{
                  height: `${Math.max(1.5, w * 100)}%`,
                  background: w === max && w > 0.9 ? palette.warn : palette.accent,
                }}
              />
            </div>
            <span className="tf-scale__pct">{Math.round(w * 100)}%</span>
            <span className="tf-scale__word">{SCALE_WORDS[i]}</span>
          </div>
        ))}
      </div>
      <p className="tf-scale__note">
        {max > 0.9
          ? 'One word takes almost everything. The others get almost no weight, so almost nothing reaches them when the model learns.'
          : 'The weight is spread across several words.'}
      </p>
    </div>
  )
}

export { D_K, type HandToken }
