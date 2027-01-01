'use client'

// Act 5: three ways to start, worked on a one-number adapter; and the alpha over r knob.

import React, { useMemo, useState } from 'react'
import { Segmented } from '@/components/story/figure'
import { palette, withAlpha } from '@/components/story/palette'
import { cx } from '@/components/story/util'
import { useWidth } from './Grid'

// The toy: one input x = 1, one frozen weight W = 3, an adapter of two single
// numbers b and a (so b × a stands in for B A), and a target output of 5.
const X = 1
const W = 3
const TARGET = 5
const LR = 0.1
const STEPS = 40

type Start = 'random' | 'zero' | 'half'
const STARTS: Record<Start, { b: number; a: number; name: string; short: string }> = {
  random: { b: 0.6, a: 0.8, name: 'Both random', short: 'Both random' },
  zero: { b: 0, a: 0, name: 'Both zero', short: 'Both zero' },
  half: { b: 0, a: 0.8, name: 'B zero, A random', short: 'B zero, A random' },
}

function simulate(b0: number, a0: number) {
  let b = b0
  let a = a0
  const out: number[] = []
  for (let t = 0; t <= STEPS; t++) {
    const h = W * X + b * a * X
    out.push(h)
    const g = h - TARGET
    const gb = g * a * X
    const ga = g * b * X
    b -= LR * gb
    a -= LR * ga
  }
  return out
}

/** Gradients at step 0 for a start, for loss ½ (h − target)². */
function gradients(b: number, a: number) {
  const h = W * X + b * a * X
  const g = h - TARGET
  return { h, gb: g * a * X, ga: g * b * X }
}

const f = (x: number) => (Math.abs(x) < 1e-9 ? '0' : x.toFixed(2).replace(/\.?0+$/, ''))

export function ThreeStarts() {
  const [start, setStart] = useState<Start>('half')
  const runs = useMemo(
    () => (Object.keys(STARTS) as Start[]).map((k) => ({ k, h: simulate(STARTS[k].b, STARTS[k].a) })),
    [],
  )
  const s = STARTS[start]
  const g = gradients(s.b, s.a)
  const stuck = s.b === 0 && s.a === 0
  const [box, width] = useWidth<HTMLDivElement>(300)
  const W_ = Math.min(width, 620)
  const H_ = 160
  const pad = { l: 30, r: 8, t: 8, b: 24 }
  const x = (t: number) => pad.l + (t / STEPS) * (W_ - pad.l - pad.r)
  const y = (v: number) => pad.t + (1 - (v - 2.6) / (5.4 - 2.6)) * (H_ - pad.t - pad.b)
  return (
    <div className="lr-start">
      <Segmented
        label="How the two small matrices start"
        value={start}
        onChange={setStart}
        options={[
          { value: 'random', label: 'Both random' },
          { value: 'zero', label: 'Both zero' },
          { value: 'half', label: 'B zero, A random' },
        ]}
      />
      <p className="lr-start__setup">
        One input x = 1. Frozen weight W = 3, so the pretrained output is <strong>3</strong>. The task wants
        <strong> 5</strong>. The adapter is two single numbers, b and a, and adds b × a.
      </p>
      <div className="lr-start__tab" role="table" aria-label="What happens at step 0">
        <div role="row">
          <span role="rowheader">Starts at</span>
          <span role="cell">
            b = {f(s.b)}, a = {f(s.a)}
          </span>
        </div>
        <div role="row">
          <span role="rowheader">Output at step 0</span>
          <span role="cell" className={cx(g.h !== W && 'is-bad')}>
            3 + {f(s.b)} × {f(s.a)} = <strong>{f(g.h)}</strong>
            {g.h !== W ? <em> not the pretrained 3</em> : <em> exactly the pretrained 3</em>}
          </span>
        </div>
        <div role="row">
          <span role="rowheader">Gradient on b</span>
          <span role="cell" className={cx(g.gb === 0 && 'is-bad')}>
            (output − 5) × a = {f(g.h - TARGET)} × {f(s.a)} = <strong>{f(g.gb)}</strong>
          </span>
        </div>
        <div role="row">
          <span role="rowheader">Gradient on a</span>
          <span role="cell" className={cx(g.ga === 0 && s.b === 0 && !stuck && 'is-note', stuck && 'is-bad')}>
            (output − 5) × b = {f(g.h - TARGET)} × {f(s.b)} = <strong>{f(g.ga)}</strong>
          </span>
        </div>
      </div>
      <div ref={box} className="lr-sweep__box">
      <svg
        className="lr-start__chart"
        width={W_}
        height={H_}
        viewBox={`0 0 ${W_} ${H_}`}
        role="img"
        aria-label={`The output over ${STEPS} training steps for the start "${s.name}". ${
          stuck ? 'It stays at 3 and never reaches 5.' : 'It climbs from the start value to 5.'
        }`}
      >
        {[3, 4, 5].map((v) => (
          <g key={v}>
            <line x1={pad.l} x2={W_ - pad.r} y1={y(v)} y2={y(v)} stroke={v === 5 ? withAlpha(palette.accent, 0.55) : palette.rule} strokeDasharray={v === 5 ? '4 3' : undefined} />
            <text x={pad.l - 6} y={y(v) + 4} fontSize="11" fill={palette.muted} textAnchor="end">
              {v}
            </text>
          </g>
        ))}
        <text x={W_ - pad.r} y={y(5) - 5} fontSize="11" fill={palette.accent} textAnchor="end">
          what the task wants
        </text>
        <text x={W_ - pad.r} y={y(3) + 14} fontSize="11" fill={palette.muted} textAnchor="end">
          pretrained output
        </text>
        {runs.map((r) => (
          <polyline
            key={r.k}
            points={r.h.map((v, t) => `${x(t)},${y(v)}`).join(' ')}
            fill="none"
            stroke={r.k === start ? (stuck ? palette.warn : palette.accent) : palette.faint}
            strokeWidth={r.k === start ? 2.5 : 1}
            opacity={r.k === start ? 1 : 0.6}
          />
        ))}
        <text x={pad.l} y={H_ - 6} fontSize="11" fill={palette.muted}>
          step 0
        </text>
        <text x={W_ - pad.r} y={H_ - 6} fontSize="11" fill={palette.muted} textAnchor="end">
          step {STEPS}
        </text>
      </svg>
      </div>
      <p className={cx('lr-start__verdict', stuck && 'is-bad')}>
        {start === 'random'
          ? 'It trains, but it starts by adding 0.48 of noise that has nothing to do with the task. In a real model that noise is added in every layer.'
          : stuck
            ? 'Both gradients are zero, so neither number ever moves. This adapter is stuck at 3 for ever.'
            : 'Output starts exactly at 3. The gradient on b is not zero, so b moves first. Then a has a gradient too, and both follow.'}
      </p>
    </div>
  )
}

// ---------------------------------------------------------------------------
// alpha over r
// ---------------------------------------------------------------------------

type Rule = 'fixed' | 'twice' | 'root'
const RULES: Record<Rule, { label: string; scale: (r: number) => number; alpha: (r: number) => string; note: string }> = {
  fixed: {
    label: 'α fixed at 16',
    scale: (r) => 16 / r,
    alpha: () => 'α = 16',
    note: 'Raise r and the scale drops in proportion, so a bigger adapter is turned down more.',
  },
  twice: {
    label: 'α = 2r',
    scale: () => 2,
    alpha: (r) => `α = ${2 * r}`,
    note: 'The scale stays 2 whatever the rank. This is the default in many implementations.',
  },
  root: {
    label: 'α / √r (rsLoRA)',
    scale: (r) => 16 / Math.sqrt(r),
    alpha: () => 'α = 16',
    note: 'A 2023 proposal (Kalajdzievski): it argues that dividing by r shrinks high-rank adapters too much, and that dividing by √r keeps learning steady.',
  },
}
const RANK_ROWS = [4, 8, 16, 32, 64]

export function ScaleKnob() {
  const [rule, setRule] = useState<Rule>('twice')
  const R = RULES[rule]
  const max = 8
  return (
    <div className="lr-knob">
      <Segmented
        label="How alpha is chosen"
        value={rule}
        onChange={setRule}
        options={[
          { value: 'fixed', label: 'α fixed at 16' },
          { value: 'twice', label: 'α = 2r' },
          { value: 'root', label: 'α / √r' },
        ]}
      />
      <div className="lr-knob__rows" role="img" aria-label={`Scale applied to the adapter for ranks 4 to 64: ${RANK_ROWS.map((r) => `r ${r}: ${R.scale(r).toFixed(2)}`).join(', ')}`}>
        {RANK_ROWS.map((r) => (
          <div key={r} className="lr-knob__row">
            <span>r = {r}</span>
            <span className="lr-knob__alpha">{R.alpha(r)}</span>
            <span className="lr-knob__bar">
              <i style={{ width: `${(R.scale(r) / max) * 100}%` }} />
            </span>
            <strong>× {R.scale(r).toFixed(R.scale(r) % 1 === 0 ? 0 : 2)}</strong>
          </div>
        ))}
      </div>
      <p className="lr-sweep__note">{R.note}</p>
    </div>
  )
}
