'use client'

// Act 4: the softmax of one row of 8 scores done in two blocks of 4, with a
// running maximum and a running sum, against the softmax done all at once.
// RunningSoftmax walks the running example by hand (driven by <Steps>).
// SoftmaxPlayground runs the same method on other rows and block sizes, live.

import React, { useState } from 'react'
import { Segmented, useStep } from '@/components/story/figure'
import { inkOn } from '@/components/story/palette'
import { useResolved } from '@/components/story/store'
import { cx } from '@/components/story/util'
import {
  fmt,
  ONE_SHOT,
  ONE_SHOT_OUT,
  ONLINE,
  onlineSoftmax,
  SCORES,
  softmax,
  tileSoftmaxThenAdd,
  TOKENS,
  VALUES,
  weightedSum,
} from './example'

const [T1, T2] = ONLINE.tiles
const vec = (v: number[], digits = 2) => `(${v.map((x) => fmt(x, digits)).join(', ')})`
const diffText = (d: number) => (d === 0 ? '0' : d.toExponential(1).replace('e-', ' × 10⁻').replace('e+', ' × 10'))

const TITLES = [
  'One row, eight scores, two blocks',
  'Block 1 on its own',
  'Block 2 arrives',
  'Re-measure the old numbers',
  'Add the new block',
  'Divide once, at the end',
]

function Strip({
  block,
  tile,
  exps,
  maxLabel,
  tone,
  showExp,
  chip,
  fresh,
}: {
  block: number
  tile: typeof T1
  exps: number[]
  maxLabel: number
  tone: 'now' | 'done' | 'wait'
  showExp: boolean
  chip?: string
  fresh?: boolean
}) {
  const from = tile.from
  return (
    <div className={cx('fa-rs__strip', `is-${tone}`)}>
      <p className="fa-rs__striphead">
        Block {block} <span>words {from + 1} to {tile.to}</span>
        {showExp ? <em>{chip ?? `max ${tile.localMax}`}</em> : null}
      </p>
      <div className="fa-rs__cols">
        <span className="fa-rs__rowname">word</span>
        {TOKENS.slice(from, tile.to).map((t, i) => (
          <span key={i} className="fa-rs__word">
            {t}
          </span>
        ))}
        <span className="fa-rs__rowname">score</span>
        {SCORES.slice(from, tile.to).map((s, i) => (
          <span key={i} className="fa-rs__num">
            {s}
          </span>
        ))}
        <span className="fa-rs__rowname">exp(s − {maxLabel})</span>
        {exps.map((e, i) => (
          <span key={i} className={cx('fa-rs__num has-bar', !showExp && 'is-blank', fresh && 'is-fresh')}>
            {showExp ? fmt(e, 3) : '–'}
            <i style={{ width: showExp ? `${Math.max(2, e * 88)}%` : '0%' }} aria-hidden="true" />
          </span>
        ))}
        <span className="fa-rs__rowname">value</span>
        {VALUES.slice(from, tile.to).map((v, i) => (
          <span key={i} className="fa-rs__num is-muted">
            {v[0]},{v[1]}
          </span>
        ))}
      </div>
    </div>
  )
}

/** The softmax of the running example in two blocks, a step at a time. Driven by <Steps>. */
export function RunningSoftmax() {
  const { step } = useStep(0)
  const i = Math.min(step, TITLES.length - 1)
  const sumDone = useResolved('a4-sum') || i > 1
  const factorDone = useResolved('a4-factor') || i > 2
  const totalDone = useResolved('a4-total') || i > 4
  const scale = T2.scale
  const q = (shown: boolean, v: string) => (shown ? v : '?')

  // The first block's numbers, measured from its own maximum (3) or the new one (4).
  const old = T1.exps
  const oldRemeasured = T1.exps.map((e) => e * scale)

  const compare = i === 5
  return (
    <div className="fa-rs" data-step={i}>
      <p className="fa-title">
        <span className="fa-title__n">{i + 1}</span> {TITLES[i]}
      </p>

      {!compare ? (
        <>
          <Strip
            block={1}
            tile={T1}
            exps={i >= 3 ? oldRemeasured : old}
            maxLabel={i >= 3 ? T2.mAfter : T1.localMax}
            tone={i === 1 || i === 3 ? 'now' : i === 0 ? 'wait' : 'done'}
            showExp={i >= 1}
            chip={i >= 3 ? `× ${fmt(scale, 3)}` : undefined}
            fresh={i === 3}
          />
          <Strip
            block={2}
            tile={T2}
            exps={T2.exps}
            maxLabel={T2.localMax}
            tone={i === 2 || i === 4 ? 'now' : i < 2 ? 'wait' : 'done'}
            showExp={i >= 2}
          />

          {i === 0 ? (
            <p className="fa-rs__goal">
              We want two things: the softmax weights of all eight scores, and the output, each weight times its
              value, added up. Block 2 has not arrived yet.
            </p>
          ) : (
            <div className="fa-rs__state" role="table" aria-label="The running maximum, sum and output">
              <div className="fa-rs__srow is-head" role="row">
                <span role="columnheader" />
                <span role="columnheader">max</span>
                <span role="columnheader">sum</span>
                <span role="columnheader">output so far</span>
              </div>
              {i === 1 ? (
                <div className="fa-rs__srow" role="row">
                  <span role="rowheader">block 1</span>
                  <span role="cell">{T1.localMax}</span>
                  <span role="cell" className={cx(!sumDone && 'is-blank')}>
                    {q(sumDone, fmt(T1.localSum, 3))}
                  </span>
                  <span role="cell">{vec(T1.localOut)}</span>
                </div>
              ) : null}
              {i === 2 ? (
                <>
                  <div className="fa-rs__srow" role="row">
                    <span role="rowheader">kept so far</span>
                    <span role="cell">{T1.localMax}</span>
                    <span role="cell">{fmt(T1.localSum, 3)}</span>
                    <span role="cell">{vec(T1.localOut)}</span>
                  </div>
                  <div className="fa-rs__srow is-new" role="row">
                    <span role="rowheader">block 2</span>
                    <span role="cell" className="is-warn">
                      {T2.localMax}
                    </span>
                    <span role="cell">{fmt(T2.localSum, 3)}</span>
                    <span role="cell">{vec(T2.localOut)}</span>
                  </div>
                </>
              ) : null}
              {i >= 3 ? (
                <>
                  <div className="fa-rs__srow" role="row">
                    <span role="rowheader">old × {q(factorDone, fmt(scale, 3))}</span>
                    <span role="cell">{T2.mAfter}</span>
                    <span role="cell">{fmt(T2.lRescaled, 3)}</span>
                    <span role="cell">{vec(T2.oRescaled)}</span>
                  </div>
                  <div className="fa-rs__srow" role="row">
                    <span role="rowheader">block 2</span>
                    <span role="cell">{T2.mAfter}</span>
                    <span role="cell">{fmt(T2.localSum, 3)}</span>
                    <span role="cell">{vec(T2.localOut)}</span>
                  </div>
                </>
              ) : null}
              {i === 4 ? (
                <div className="fa-rs__srow is-total" role="row">
                  <span role="rowheader">running total</span>
                  <span role="cell">{T2.mAfter}</span>
                  <span role="cell" className={cx(!totalDone && 'is-blank')}>
                    {q(totalDone, fmt(T2.lAfter, 3))}
                  </span>
                  <span role="cell">{vec(T2.oAfter)}</span>
                </div>
              ) : null}
            </div>
          )}
        </>
      ) : (
        <Compare />
      )}
    </div>
  )
}

/** A weight as a fill, kept dark enough that the number on it stays readable (at least 4.5:1). */
const cellFill = (w: number, role: 'accent' | 'warn') => {
  const rgb = role === 'warn' ? '239, 106, 79' : '74, 222, 128'
  return `rgba(${rgb}, ${(0.05 + w * 0.7).toFixed(3)})`
}

function WeightRow({
  label,
  weights,
  out,
  role = 'accent',
  block,
}: {
  label: string
  weights: number[]
  out: number[]
  role?: 'accent' | 'warn'
  block?: number
}) {
  return (
    <div className="fa-cmp__row">
      <p className="fa-cmp__label">{label}</p>
      <div className="fa-cmp__cells">
        {weights.map((w, k) => (
          <span key={k} className={cx('fa-cmp__cell', !!block && k > 0 && k % block === 0 && 'is-edge')} style={{ background: cellFill(Math.min(1, w), role), color: w > 0.8 ? '#06120a' : inkOn(0) }}>
            {fmt(w)}
          </span>
        ))}
      </div>
      <p className="fa-cmp__out">
        output <strong>{vec(out)}</strong>
      </p>
    </div>
  )
}

function Compare() {
  const diff = Math.max(...ONE_SHOT.map((w, k) => Math.abs(w - ONLINE.weights[k])))
  return (
    <div className="fa-cmp">
      <p className="fa-cmp__words" aria-hidden="true">
        {TOKENS.map((t, k) => (
          <span key={k}>
            <b>{k + 1}</b> {t}
          </span>
        ))}
      </p>
      <WeightRow label="All at once" weights={ONE_SHOT} out={ONE_SHOT_OUT} />
      <WeightRow label="Two blocks, running max and sum" weights={ONLINE.weights} out={ONLINE.out} />
      <p className="fa-cmp__diff">
        Largest difference between the two: <strong>{diffText(diff)}</strong>, the last digits of ordinary rounding
      </p>
    </div>
  )
}

// ---------------------------------------------------------------------------
// The playground
// ---------------------------------------------------------------------------

type Preset = 'ours' | 'first' | 'huge' | 'equal'
const PRESETS: Record<Preset, { label: string; scores: number[]; note: string }> = {
  ours: { label: 'Our row', scores: SCORES, note: 'The row from the walk-through.' },
  first: {
    label: 'Max first',
    scores: [4, 2, 3, 1, 0, 2, 1, 3],
    note: 'The largest score is in block 1, so block 2 never raises the maximum.',
  },
  huge: {
    label: 'Huge scores',
    scores: SCORES.map((s) => s + 710),
    note: 'Our row with 710 added to every score. Softmax does not change when every score moves by the same amount.',
  },
  equal: { label: 'All equal', scores: [2, 2, 2, 2, 2, 2, 2, 2], note: 'Every score the same, so every weight is 1/8.' },
}

const BLOCK_OPTIONS = [
  { value: '1', label: '1' },
  { value: '2', label: '2' },
  { value: '4', label: '4' },
  { value: '8', label: '8' },
]

/** The same method on other rows and other block sizes, computed live. */
export function SoftmaxPlayground() {
  const [preset, setPreset] = useState<Preset>('ours')
  const [b, setB] = useState('4')
  const block = Number(b)
  const { scores, note } = PRESETS[preset]
  const ref = softmax(scores)
  const refOut = weightedSum(ref, VALUES)
  const run = onlineSoftmax(scores, VALUES, block)
  const wrong = tileSoftmaxThenAdd(scores, VALUES, block)
  const diff = Math.max(...ref.map((w, k) => Math.abs(w - run.weights[k])))
  const wrongSum = wrong.weights.reduce((a, c) => a + c, 0)
  const naiveBreaks = scores.some((s) => !Number.isFinite(Math.exp(s)))
  const tiles = run.tiles.length

  return (
    <div className="fa-pg">
      <div className="fa-pg__controls">
        <Segmented
          label="The row of scores"
          value={preset}
          onChange={setPreset}
          options={(Object.keys(PRESETS) as Preset[]).map((p) => ({ value: p, label: PRESETS[p].label }))}
        />
        <div className="fa-pg__block">
          <span>Block size</span>
          <Segmented label="Scores per block" value={b} onChange={setB} options={BLOCK_OPTIONS} />
        </div>
      </div>

      <div className="fa-cmp__row">
        <p className="fa-cmp__label">The eight scores</p>
        <div className="fa-cmp__cells">
          {scores.map((x, k) => (
            <span key={k} className={cx('fa-cmp__cell is-score', k > 0 && k % block === 0 && 'is-edge')}>
              {x}
            </span>
          ))}
        </div>
      </div>

      <div className="fa-cmp">
        <WeightRow label="All at once" weights={ref} out={refOut} />
        <WeightRow
          label={`Tile by tile: ${tiles} ${tiles === 1 ? 'block' : 'blocks'}, running max and sum`}
          weights={run.weights}
          out={run.out}
          block={block}
        />
        <div className="fa-cmp__wrong">
          <WeightRow label="Tempting shortcut: softmax each block alone, then add" weights={wrong.weights} out={wrong.out} role="warn" block={block} />
          <p className="fa-cmp__sum">
            These weights add up to <strong className={cx(Math.abs(wrongSum - 1) > 1e-9 && 'is-warn')}>{fmt(wrongSum)}</strong>, not 1.
          </p>
        </div>
      </div>

      <p className="fa-pg__verdict">
        Rows 1 and 2 differ by at most <strong>{diffText(diff)}</strong>: the last digits of ordinary rounding, nothing more.
        {naiveBreaks ? (
          <>
            {' '}
            Without the maximum, exp({Math.max(...scores)}) overflows to infinity and the answer is not a number.
          </>
        ) : null}
      </p>
      <p className="fa-pg__note">{note}</p>
    </div>
  )
}
