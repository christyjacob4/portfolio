'use client'

// Act 4: a toy training run where routing collapses onto a few experts unless
// a balancing term is added, and what a capacity limit does to the overflow.

import React, { useMemo, useState } from 'react'
import { Slider } from '@/components/story/figure'
import { weightFill } from '@/components/story/palette'
import { useResolved } from '@/components/story/store'
import { cx, useWidth } from '@/components/story/util'
import { heatCell } from './example'
import { KIND_NAMES, LEVELS, N_EXPERTS, STEPS, simulate } from './toyrun'

const E = (i: number) => `E${i + 1}`
const pct = (x: number) => `${Math.round(x * 100)}%`
const levelLabel = (i: number) => LEVELS[i].label

/**
 * Share of each batch that every expert received across 1,000 training steps,
 * for four strengths of balancing. `hideUntil` is a question id: until it is
 * answered (or the reader asks), the result waits behind a button.
 */
export function CollapseSim({ hideUntil, initialLevel = 0 }: { hideUntil?: string; initialLevel?: number }) {
  const [level, setLevel] = useState(initialLevel)
  const [ref, width] = useWidth<HTMLDivElement>(560)
  const answered = useResolved(hideUntil ?? '__none')
  const [shown, setShown] = useState(false)
  const [animate, setAnimate] = useState(false)
  const hidden = !!hideUntil && !answered && !shown
  const run = useMemo(() => simulate(level), [level])
  // On a phone, 50 columns are slivers: merge pairs of steps into 25 wider ones.
  const merge = width < 440 ? 2 : 1
  const columns = useMemo(() => {
    const out: number[][] = []
    for (let c = 0; c < run.timeline.length; c += merge) {
      const group = run.timeline.slice(c, c + merge)
      out.push(group[0].map((_, e) => group.reduce((a, col) => a + col[e], 0) / group.length))
    }
    return out
  }, [run, merge])

  const reveal = () => {
    setShown(true)
    setAnimate(true)
  }

  return (
    <div className="mo-sim" ref={ref}>
      <Slider
        label="Balancing strength"
        value={level}
        min={0}
        max={LEVELS.length - 1}
        onChange={(v) => {
          setLevel(v)
          setAnimate(false)
        }}
        format={levelLabel}
      />

      {hidden ? (
        <div className="mo-sim__hidden">
          <p>Make your guess above, then the run appears.</p>
          <button type="button" className="sb-btn" onClick={reveal}>
            Show the run
          </button>
        </div>
      ) : (
        <>
          <p className="mo-sim__title">Share of each batch every expert received, over 1,000 training steps</p>
          <div
            className="mo-sim__time"
            role="img"
            aria-label={`Balancing ${levelLabel(level)}. After ${STEPS} steps the two busiest experts handle ${pct(run.topTwo)} of the tokens. Shares per expert: ${run.final.map((f, i) => `${E(i)} ${pct(f)}`).join(', ')}.`}
          >
            {run.timeline[0].map((_, e) => (
              <div className="mo-sim__line" key={e}>
                <span className="mo-sim__name">{E(e)}</span>
                <span className="mo-sim__cells" style={{ gridTemplateColumns: `repeat(${columns.length}, minmax(0, 1fr))` }}>
                  {columns.map((col, c) => (
                    <i
                      key={c}
                      className={animate ? 'is-sweep' : undefined}
                      style={{ background: weightFill(Math.min(1, col[e] * 2.4)), ['--c' as string]: c * merge } as React.CSSProperties}
                    />
                  ))}
                </span>
                <span className={cx('mo-sim__final', run.final[e] > 0.25 && 'is-hot', run.final[e] < 0.03 && 'is-dead')}>
                  {pct(run.final[e])}
                </span>
              </div>
            ))}
            <div className="mo-sim__axis" aria-hidden="true">
              <span />
              <span className="mo-sim__ticks">
                <span>step 0</span>
                <span>{(STEPS / 2).toLocaleString('en-US')}</span>
                <span>{STEPS.toLocaleString('en-US')}</span>
              </span>
              <span className="mo-sim__endlabel">end</span>
            </div>
          </div>
          <p className="mo-sim__readout" aria-live="polite">
            The two busiest experts handle <strong>{pct(run.topTwo)}</strong> of the tokens.{' '}
            {level === 0 && 'The other six are close to idle.'}
            {level === 1 && 'Some recover, but the favourites still take a lot.'}
            {level === 2 && 'Every expert gets close to its fair share, 12.5%.'}
            {level === 3 && 'Perfectly even. But look at the grid below.'}
          </p>

          <p className="mo-sim__title">Where each type of token goes, over the last 100 steps</p>
          <div className="mo-sim__kinds" role="img" aria-label="For each token type, the share of its tokens sent to each expert">
            <div className="mo-sim__kindrow mo-sim__kindrow--head" aria-hidden="true">
              <span />
              {Array.from({ length: N_EXPERTS }, (_, e) => (
                <span key={e}>{E(e)}</span>
              ))}
            </div>
            {KIND_NAMES.map((kind, k) => (
              <div className="mo-sim__kindrow" key={kind}>
                <span className="mo-sim__kindname">{kind}</span>
                {run.byKind[k].map((share, e) => (
                  <span
                    key={e}
                    className="mo-sim__kcell"
                    style={heatCell(share * 2.4)}
                  >
                    {share >= 0.1 ? Math.round(share * 100) : ''}
                  </span>
                ))}
              </div>
            ))}
          </div>
          <p className="mo-sim__note">
            {level === 0
              ? 'Every type of token goes to the same two experts: routing tells you nothing about the token.'
              : level === 3
                ? 'All four rows look the same: the router has stopped telling token types apart. Experts are balanced but nothing is specialised.'
                : 'Each type of token has its own favourites, and every expert is used.'}
          </p>
        </>
      )}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Capacity: fixed seats per expert
// ---------------------------------------------------------------------------

const BATCH_TOKENS = 32

/** Largest-remainder rounding of shares to a whole number of tokens. */
function toCounts(shares: number[], total: number): number[] {
  const raw = shares.map((s) => s * total)
  const counts = raw.map(Math.floor)
  let rest = total - counts.reduce((a, b) => a + b, 0)
  raw
    .map((r, i) => ({ f: r - Math.floor(r), i }))
    .sort((a, b) => b.f - a.f || a.i - b.i)
    .forEach(({ i }) => {
      if (rest-- > 0) counts[i]++
    })
  return counts
}

/**
 * 32 tokens arrive, each goes to one expert (as in the Switch layer). Every
 * expert has a fixed number of seats. Tokens that do not get a seat are
 * dropped: they skip the layer.
 */
export function SeatsPerExpert() {
  const [level, setLevel] = useState(0)
  const [cap, setCap] = useState(1.25)
  const run = useMemo(() => simulate(level), [level])
  const counts = useMemo(() => toCounts(run.final, BATCH_TOKENS), [run])
  const seats = Math.floor((cap * BATCH_TOKENS) / N_EXPERTS)
  const dropped = counts.reduce((s, c) => s + Math.max(0, c - seats), 0)
  const empty = counts.reduce((s, c) => s + Math.max(0, seats - c), 0)
  return (
    <div className="mo-cap">
      <div className="mo-cap__controls">
        <Slider label="Balancing during training" value={level} min={0} max={LEVELS.length - 1} onChange={setLevel} format={levelLabel} />
        <Slider
          label="Capacity factor"
          value={cap}
          min={1}
          max={2}
          step={0.25}
          onChange={setCap}
          format={(v) => `${v.toFixed(2)} (${Math.floor((v * BATCH_TOKENS) / N_EXPERTS)} seats each)`}
        />
      </div>
      <div className="mo-cap__rows" role="img" aria-label={`${BATCH_TOKENS} tokens, ${seats} seats per expert. ${dropped} tokens dropped, ${empty} seats empty. Tokens per expert: ${counts.join(', ')}.`}>
        {counts.map((c, e) => (
          <div className="mo-cap__row" key={e}>
            <span className="mo-cap__name">{E(e)}</span>
            <span className="mo-cap__seats">
              {Array.from({ length: seats }, (_, s) => (
                <i key={s} className={cx('mo-seat', s < c && 'is-full')} />
              ))}
            </span>
            <span className="mo-cap__over">
              {Array.from({ length: Math.max(0, c - seats) }, (_, s) => (
                <i key={s} className="mo-seat is-dropped" />
              ))}
            </span>
            <span className="mo-cap__n">{c}</span>
          </div>
        ))}
      </div>
      <div className="mo-cap__key" aria-hidden="true">
        <span><i className="mo-seat is-full" /> a token with a seat</span>
        <span><i className="mo-seat" /> an empty seat</span>
        <span><i className="mo-seat is-dropped" /> a dropped token</span>
      </div>
      <div className="mo-counters mo-counters--three">
        <div className={cx('mo-counter', dropped > 0 && 'is-warn')}>
          <span className="mo-counter__label">Dropped</span>
          <strong>
            {dropped} of {BATCH_TOKENS}
          </strong>
          <span className="mo-counter__ratio">skip the layer</span>
        </div>
        <div className="mo-counter">
          <span className="mo-counter__label">Empty seats</span>
          <strong>
            {empty} of {seats * N_EXPERTS}
          </strong>
          <span className="mo-counter__ratio">paid for, unused</span>
        </div>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// The balancing loss for two extreme cases
// ---------------------------------------------------------------------------

const SHAPES = [
  { label: 'Even', note: 'every expert gets 1/8 of the tokens and 1/8 of the probability', f: Array(8).fill(1 / 8) },
  { label: 'All to one expert', note: 'one expert gets every token, and probability 1', f: [1, 0, 0, 0, 0, 0, 0, 0] },
]

/** N × Σ f × P for the two extremes (f and P are equal in both). The collapsed value waits for its question. */
export function BalanceLoss({ hideUntil }: { hideUntil?: string }) {
  const answered = useResolved(hideUntil ?? '__none')
  const hidden = !!hideUntil && !answered
  return (
    <div className="mo-bal">
      {SHAPES.map((s, i) => {
        const value = N_EXPERTS * s.f.reduce((a, f) => a + f * f, 0)
        const blank = hidden && i === 1
        return (
          <div className="mo-bal__row" key={s.label}>
            <div className="mo-bal__text">
              <b>{s.label}</b>
              <span>{s.note}</span>
            </div>
            <span className="mo-bal__bars" role="img" aria-label={`Share of tokens per expert: ${s.f.map((f) => f.toFixed(3)).join(', ')}`}>
              {s.f.map((f, e) => (
                <i key={e} style={{ height: `${Math.max(f, 0.02) * 100}%` }} className={f === 0 ? 'is-zero' : undefined} />
              ))}
            </span>
            <span className="mo-bal__value">
              <small>N × Σ f × P</small>
              <strong>{blank ? '?' : value}</strong>
            </span>
          </div>
        )
      })}
    </div>
  )
}
