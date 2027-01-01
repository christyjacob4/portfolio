'use client'

// Act 7: the whole pipeline on the running key, with its real numbers, and the
// paper's results as small tables.

import React, { useMemo } from 'react'
import { useStep } from '@/components/story/figure'
import { palette } from '@/components/story/palette'
import { usePoint } from '@/components/story/store'
import { cx } from '@/components/story/util'
import { CoordBars } from './Bars'
import { compress, correctedScore, D, fmt, KEY, pct, QUERY, relError, rotate, roundedScore, SEED, TRUE_SCORE } from './example'
import { dot, sumSq } from './math'

const TITLES = [
  'The key, as it is stored today',
  'Step 1: rotate',
  'Step 2: snap each number to 4 levels',
  'Step 3: keep the signs of what is left',
  'Read it back',
]

const fmtInt = (n: number) => Math.round(n).toLocaleString('en-US')

export function PipelineLive() {
  const { step } = useStep(0)
  const c = useMemo(() => compress(KEY, 2), [])
  const rotKey = useMemo(() => rotate(KEY), [])
  const rotQ = useMemo(() => rotate(QUERY), [])
  const rounded = roundedScore(c, QUERY)
  const corrected = correctedScore(c, QUERY)
  const bitsStored = D * 2 + D * 1 + 2 * 16
  const lit = usePoint('live:ledger')
  return (
    <div className="tq-live" data-step={step}>
      <p className="tq-live__title">
        <span className="tq-live__n">{step + 1}</span> {TITLES[step]}
      </p>
      {step === 0 ? (
        <>
          <CoordBars values={KEY} range={8} height={96} label="The key's 128 numbers" />
          <dl className="tq-mini">
            <div>
              <dt>Stored as</dt>
              <dd>128 × 16 bits = {fmtInt(D * 16)} bits</dd>
            </div>
            <div>
              <dt>Score with the query</dt>
              <dd>{fmt(TRUE_SCORE, 3)}</dd>
            </div>
          </dl>
        </>
      ) : null}
      {step === 1 ? (
        <>
          <CoordBars values={rotKey} range={4} height={96} label="The key's 128 numbers after rotating" />
          <dl className="tq-mini">
            <div>
              <dt>Squared length</dt>
              <dd>
                {fmt(sumSq(KEY), 1)} before, {fmt(sumSq(rotKey), 1)} after
              </dd>
            </div>
            <div>
              <dt>Score with the rotated query</dt>
              <dd>{fmt(dot(rotKey, rotQ) / D, 3)}</dd>
            </div>
            <div>
              <dt>Largest number</dt>
              <dd>
                {fmt(Math.max(...Array.from(KEY, Math.abs)), 1)} before, {fmt(Math.max(...Array.from(rotKey, Math.abs)), 1)} after
              </dd>
            </div>
          </dl>
        </>
      ) : null}
      {step === 2 ? (
        <>
          <CoordBars values={c.rotated} range={4} height={96} overlay={c.snapped} levels={c.levels} errors label="The rotated numbers and the level each one snaps to" />
          <div className="tq-live__chips" aria-label="The first ten stored level numbers">
            {Array.from(c.idx.slice(0, 10), (v, i) => (
              <span className="tq-chip" key={i}>
                {v.toString(2).padStart(2, '0')}
              </span>
            ))}
            <span className="tq-chip tq-chip--more">… 118 more pairs of bits</span>
          </div>
          <dl className="tq-mini">
            <div>
              <dt>Squared error</dt>
              <dd>{pct(relError(c.rotated, c.snapped))}</dd>
            </div>
            <div>
              <dt>Score after rounding alone</dt>
              <dd>{fmt(rounded, 3)}</dd>
            </div>
          </dl>
        </>
      ) : null}
      {step === 3 ? (
        <>
          <CoordBars values={c.residualRotated} range={1.5} height={96} color={palette.warn} label="What snapping got wrong, for each of the 128 numbers" />
          <div className="tq-live__chips" aria-label="The first sixteen sign bits">
            {Array.from(c.signs.slice(0, 16), (v, i) => (
              <span className={cx('tq-chip', v > 0 ? 'is-plus' : 'is-minus')} key={i}>
                {v > 0 ? '+' : '−'}
              </span>
            ))}
            <span className="tq-chip tq-chip--more">… 112 more signs</span>
          </div>
          <dl className="tq-mini">
            <div>
              <dt>Length of what is left</dt>
              <dd>{fmt(Math.sqrt(sumSq(c.residualRotated)), 2)} (one number, stored)</dd>
            </div>
          </dl>
        </>
      ) : null}
      {step === 4 ? (
        <>
          <div className={cx('tq-ledger', lit.active && 'is-lit')} onMouseEnter={lit.on} onMouseLeave={lit.off}>
            {[
              { k: 'Exact score', v: TRUE_SCORE, c: palette.ink },
              { k: 'Rounding alone', v: rounded, c: palette.warn },
              { k: 'With the sign bits', v: corrected, c: palette.accent },
            ].map((r) => (
              <div className="tq-ledger__row" key={r.k}>
                <span className="tq-ledger__k">{r.k}</span>
                <span className="tq-ledger__track">
                  <span className="tq-ledger__fill" style={{ width: `${(r.v / 0.62) * 100}%`, background: r.c }} />
                </span>
                <strong className="tq-ledger__v">{fmt(r.v, 3)}</strong>
              </div>
            ))}
          </div>
          <dl className="tq-mini">
            <div>
              <dt>Stored</dt>
              <dd>
                {D} × 2 + {D} × 1 + 2 × 16 = {fmtInt(bitsStored)} bits
              </dd>
            </div>
            <div>
              <dt>Against 16 bits a number</dt>
              <dd>
                {fmtInt(D * 16)} ÷ {fmtInt(bitsStored)} = {fmt((D * 16) / bitsStored, 1)} times smaller
              </dd>
            </div>
          </dl>
        </>
      ) : null}
    </div>
  )
}

// ---------------------------------------------------------------------------
// The paper's tables
// ---------------------------------------------------------------------------

const LONGBENCH = [
  { m: 'Full cache', bits: '16', v: '50.06' },
  { m: 'KIVI', bits: '3', v: '48.50' },
  { m: 'KIVI', bits: '5', v: '50.16' },
  { m: 'PolarQuant', bits: '3.9', v: '49.78' },
  { m: 'TurboQuant', bits: '2.5', v: '49.44', us: true },
  { m: 'TurboQuant', bits: '3.5', v: '50.06', us: true },
]
const NEEDLE = [
  { m: 'Full cache', v: 0.997 },
  { m: 'TurboQuant', v: 0.997, us: true },
  { m: 'PolarQuant', v: 0.995 },
  { m: 'KIVI', v: 0.981 },
  { m: 'PyramidKV', v: 0.895 },
  { m: 'SnapKV', v: 0.858 },
]
const SPEED = [
  { m: 'TurboQuant', a: '0.0013', b: '0.0021', us: true },
  { m: 'Product quantisation', a: '239.75', b: '494.42' },
  { m: 'RaBitQ', a: '2,267.59', b: '3,957.19' },
]

export function PaperResults() {
  return (
    <div className="tq-paper">
      <div>
        <p className="tq-bell__title">LongBench average, 6 tasks</p>
        <div className="tq-tab" role="table" aria-label="LongBench average score by method and bits per number">
          <div className="tq-tab__row tq-tab__row--head" role="row">
            <span role="columnheader">Method</span>
            <span role="columnheader">Bits</span>
            <span role="columnheader">Score</span>
          </div>
          {LONGBENCH.map((r, i) => (
            <div className={cx('tq-tab__row', r.us && 'is-us')} role="row" key={i}>
              <span role="cell">{r.m}</span>
              <span role="cell">{r.bits}</span>
              <span role="cell">{r.v}</span>
            </div>
          ))}
        </div>
      </div>
      <div>
        <p className="tq-bell__title">Needle in a haystack, 4 times smaller cache</p>
        <div className="tq-tab" role="table" aria-label="Needle in a haystack recall by method">
          <div className="tq-tab__row tq-tab__row--head tq-tab__row--2" role="row">
            <span role="columnheader">Method</span>
            <span role="columnheader">Recall</span>
          </div>
          {NEEDLE.map((r, i) => (
            <div className={cx('tq-tab__row tq-tab__row--2', r.us && 'is-us')} role="row" key={i}>
              <span role="cell">{r.m}</span>
              <span role="cell">{r.v.toFixed(3)}</span>
            </div>
          ))}
        </div>
      </div>
      <div>
        <p className="tq-bell__title">Seconds to quantise a set of vectors at 4 bits</p>
        <div className="tq-tab" role="table" aria-label="Quantisation time in seconds by method and vector size">
          <div className="tq-tab__row tq-tab__row--head" role="row">
            <span role="columnheader">Method</span>
            <span role="columnheader">1,536 numbers</span>
            <span role="columnheader">3,072 numbers</span>
          </div>
          {SPEED.map((r, i) => (
            <div className={cx('tq-tab__row', r.us && 'is-us')} role="row" key={i}>
              <span role="cell">{r.m}</span>
              <span role="cell">{r.a}</span>
              <span role="cell">{r.b}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
