'use client'

// Act 7 and the edge case: the block that puts the remedies together, the scoreboard,
// and what happens when dropout comes right before a layer norm.

import React, { useMemo, useState } from 'react'
import { Slider, useStep } from '@/components/story/figure'
import { palette, withAlpha } from '@/components/story/palette'
import { cx } from '@/components/story/util'
import { rng } from '@/components/story/seeded'
import { DATA, NET7 } from './example'

// ---------------------------------------------------------------------------
// The block, piece by piece
// ---------------------------------------------------------------------------

type Piece = 'x' | 'norm' | 'layer' | 'drop' | 'add' | 'stack'
const STEP_PIECE: Piece[] = ['x', 'norm', 'layer', 'drop', 'add', 'stack']

const PROTECTS: Record<Piece, { head: string; line: string; act?: string; href?: string }> = {
  x: { head: 'The input x', line: 'A vector for each position, coming up from the layer below.' },
  norm: { head: 'Normalise', line: 'Protects against: numbers drifting too big or too small as they pass through many layers.', act: 'Act 6', href: '#keeping-numbers-in-range' },
  layer: { head: 'The layer', line: 'The work: attention, or a feed-forward layer. Nothing here protects anything.' },
  drop: { head: 'Dropout', line: 'Protects against: memorising. Only switched on while training.', act: 'Act 3', href: '#training-with-units-missing' },
  add: { head: 'Add the input back', line: 'Protects against: the gradient fading on its way back down.', act: 'Act 5', href: '#the-plus-sign' },
  stack: { head: 'Repeat, and tax the weights', line: 'The same block again and again, with weight decay in the optimiser shrinking every weight. Protects against: memorising.', act: 'Act 2', href: '#a-tax-on-large-weights' },
}

/** The block, with the piece the text is talking about lit and what it protects against written beside it. */
export function BlockFlow() {
  const { step } = useStep(0)
  const piece = STEP_PIECE[Math.min(step, STEP_PIECE.length - 1)]
  const info = PROTECTS[piece]
  const on = (p: Piece) => piece === p
  return (
    <div className="rg-bf" data-piece={piece}>
      <div className="rg-bf__stage">
        <div className={cx('rg-bf__box rg-bf__x', on('x') && 'is-on')}>
          <strong>x</strong>
          <span>in</span>
        </div>
        <div className="rg-bf__col">
          <div className="rg-bf__arrow" aria-hidden="true" />
          <div className={cx('rg-bf__box', on('norm') && 'is-on')}>
            <strong>Normalise</strong>
            <span>layer norm</span>
          </div>
          <div className="rg-bf__arrow" aria-hidden="true" />
          <div className={cx('rg-bf__box', on('layer') && 'is-on')}>
            <strong>Layer</strong>
            <span>attention or feed-forward</span>
          </div>
          <div className="rg-bf__arrow" aria-hidden="true" />
          <div className={cx('rg-bf__box', on('drop') && 'is-on')}>
            <strong>Dropout</strong>
            <span>training only</span>
          </div>
          <div className="rg-bf__arrow" aria-hidden="true" />
          <div className={cx('rg-bf__box rg-bf__plus', on('add') && 'is-on')}>
            <strong>+</strong>
            <span>add x back</span>
          </div>
        </div>
        <div className={cx('rg-bf__skip', (on('add') || on('x')) && 'is-on')} aria-hidden="true">
          <span>x goes around</span>
        </div>
      </div>
      <p className="rg-bf__out">
        y = x + dropout(layer(norm(x)))
        <span className={cx('rg-bf__stack', on('stack') && 'is-on')}> × N blocks, trained with weight decay</span>
      </p>
      <div className="rg-bf__note" aria-live="polite">
        <strong>{info.head}</strong>
        <span>{info.line}</span>
        {info.act ? (
          <a href={info.href}>
            Where it was explained: {info.act}
          </a>
        ) : null}
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// The scoreboard
// ---------------------------------------------------------------------------

const RUNGS: { id: keyof typeof DATA.LADDER; name: string; what: string; href?: string; note?: string }[] = [
  { id: 'sgd', name: 'Plain network, SGD', what: 'the network of the first post', href: '/blog/deep-learning-from-first-principles' },
  { id: 'adam', name: 'Adam', what: 'a better optimizer', href: '/blog/optimizers' },
  { id: 'adamw', name: 'AdamW', what: 'weight decay, decoupled', href: '#a-tax-on-large-weights' },
  { id: 'cosine', name: '+ cosine schedule', what: 'a learning rate that falls smoothly', href: '/blog/optimizers' },
  { id: 'block', name: '+ the block', what: 'norm, dropout and plus signs, two blocks', href: '#the-block' },
]

/** Test accuracy after five epochs on all 60,000 digits, each change added to the one before. Mean of three runs. */
export function Ladder() {
  const lo = 90
  const hi = 99
  return (
    <div className="rg-ladder" role="table" aria-label="Test accuracy after each change">
      <div className="rg-rung rg-rung--axis" aria-hidden="true">
        <span />
        <span className="rg-rung__ticks">
          {[90, 95, 99].map((t) => (
            <em key={t} style={{ left: `${((t - lo) / (hi - lo)) * 100}%` }}>
              {t}%
            </em>
          ))}
        </span>
        <span />
      </div>
      {RUNGS.map((r, i) => {
        const d = DATA.LADDER[r.id]
        const last = i === RUNGS.length - 1
        return (
          <div className={cx('rg-rung', last && 'is-last')} role="row" key={r.id}>
            <span className="rg-rung__name" role="rowheader">
              <a href={r.href}>{r.name}</a>
              <small>{r.what}</small>
            </span>
            <span className="rg-rung__bar" role="cell">
              <i style={{ width: `${((d.mean - lo) / (hi - lo)) * 100}%`, background: last ? palette.accent : palette.muted }} />
            </span>
            <strong className="rg-rung__num" role="cell" style={{ color: last ? palette.accent : palette.ink }}>
              {d.mean.toFixed(1)}%
            </strong>
          </div>
        )
      })}
      <p className="rg-rule rg-rule--small">The bars start at 90%, not at zero. Each number is the mean of three runs; the runs of one row differ by about 0.1 to 0.2 points.</p>
    </div>
  )
}

// ---------------------------------------------------------------------------
// The toolbox
// ---------------------------------------------------------------------------

const TOOLS = [
  { tool: 'Weight decay', against: 'Memorising', how: 'Shrinks every weight a little, every step', href: '#a-tax-on-large-weights', act: 2 },
  { tool: 'Dropout', against: 'Memorising', how: 'Switches off random units while training', href: '#training-with-units-missing', act: 3 },
  { tool: 'Gradient clipping', against: 'A gradient that blows up', how: 'Caps the size of the whole gradient', href: '#the-signal-that-fades', act: 4 },
  { tool: 'Residual connection', against: 'A gradient that fades', how: 'Adds the input back around each layer', href: '#the-plus-sign', act: 5 },
  { tool: 'Layer norm, RMSNorm', against: 'Numbers drifting out of range', how: 'Re-centres and rescales each example', href: '#keeping-numbers-in-range', act: 6 },
]

export function Toolbox() {
  return (
    <div className="rg-tools" role="table" aria-label="The five tools">
      {TOOLS.map((t) => (
        <div className="rg-tool" role="row" key={t.tool}>
          <span className="rg-tool__n" role="cell">
            {t.act}
          </span>
          <span className="rg-tool__name" role="rowheader">
            <a href={t.href}>{t.tool}</a>
            <small>{t.how}</small>
          </span>
          <span className="rg-tool__against" role="cell">
            <em>protects against</em>
            {t.against}
          </span>
        </div>
      ))}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Edge case: dropout right before a layer norm
// ---------------------------------------------------------------------------

function layerNorm(x: number[]): number[] {
  const m = x.reduce((s, v) => s + v, 0) / x.length
  const v = x.reduce((s, a) => s + (a - m) ** 2, 0) / x.length
  const sd = Math.sqrt(v + 1e-5)
  return x.map((a) => (a - m) / sd)
}
const cosine = (a: number[], b: number[]) => {
  let d = 0
  let na = 0
  let nb = 0
  for (let i = 0; i < a.length; i++) {
    d += a[i] * b[i]
    na += a[i] * a[i]
    nb += b[i] * b[i]
  }
  return d / Math.sqrt(na * nb)
}

function SignedGrid({ v, label }: { v: number[]; label: string }) {
  return (
    <div className="rg-units" role="img" aria-label={label} style={{ gridTemplateColumns: 'repeat(16, 1fr)' }}>
      {v.map((a, i) => (
        <span key={i} className="rg-unit" style={{ background: a >= 0 ? withAlpha(palette.accent, 0.06 + Math.min(1, a / 3) * 0.8) : withAlpha(palette.v, 0.06 + Math.min(1, -a / 3) * 0.8) }} />
      ))}
    </div>
  )
}

/** The hidden units of the 7, dropout with scaling, then a layer norm. The scale-up is undone; the noise is not. */
export function DropNormLab() {
  const [p, setP] = useState(0.5)
  const [draw, setDraw] = useState(1)
  const x = NET7.dropout.acts as number[]
  const base = layerNorm(x)
  const masked = (seed: number) => {
    const r = rng(seed * 104729 + 7)
    return x.map((v) => (r() < p ? 0 : v / (1 - p)))
  }
  const cur = masked(draw)
  const normCur = layerNorm(cur)
  const stats = useMemo(() => {
    const cs: number[] = []
    for (let d = 100; d < 300; d++) cs.push(cosine(layerNorm(masked(d)), base))
    const mean = cs.reduce((s, v) => s + v, 0) / cs.length
    return { mean, min: Math.min(...cs), max: Math.max(...cs) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p])
  const scaleDiff = Math.max(...x.map((v, i) => Math.abs(layerNorm(x.map((a) => a * 2))[i] - base[i])))
  return (
    <div className="rg-lab">
      <div className="rg-lab__row">
        <button type="button" className="rg-btn" onClick={() => setDraw((d) => d + 1)}>
          Draw a new mask
        </button>
        <div className="rg-lab__grow">
          <Slider label="Chance a unit is switched off" value={p} min={0.1} max={0.9} step={0.1} onChange={setP} format={(v) => `${Math.round(v * 100)}%`} />
        </div>
      </div>
      <div className="rg-dn__pair">
        <div>
          <p className="rg-nc__title">Layer norm of the units, no dropout</p>
          <SignedGrid v={base} label="The 128 hidden units after layer norm, with no dropout" />
        </div>
        <div>
          <p className="rg-nc__title">Layer norm after dropout and scaling up</p>
          <SignedGrid v={normCur} label="The 128 hidden units after dropout, scaling and layer norm" />
        </div>
      </div>
      <p className="rg-wp__legend rg-rule--small">
        <i style={{ background: palette.accent }} /> above zero <i style={{ background: palette.v }} /> below zero. In the right-hand grid every switched-off unit lands on the same value.
      </p>
      <div className="rg-gap__cards">
        <div className="rg-stat">
          <span>Scale up by 2, then norm</span>
          <strong style={{ color: palette.accent }}>{scaleDiff < 1e-4 ? 'no change' : scaleDiff.toFixed(3)}</strong>
          <em>the two results differ by less than 0.0001</em>
        </div>
        <div className="rg-stat">
          <span>Similarity of the two grids</span>
          <strong style={{ color: palette.warn }}>{stats.mean.toFixed(2)}</strong>
          <em>1 would be identical; mean of 200 masks</em>
        </div>
        <div className="rg-stat">
          <span>Range over 200 masks</span>
          <strong>
            {stats.min.toFixed(2)} to {stats.max.toFixed(2)}
          </strong>
          <em>from the luck of the mask</em>
        </div>
      </div>
    </div>
  )
}
