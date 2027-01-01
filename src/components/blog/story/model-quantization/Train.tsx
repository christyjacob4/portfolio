'use client'

// Act 5: why rounding blocks training, and the pretend slope that unblocks it.

import React, { useState } from 'react'
import { useStep } from '@/components/story/figure'
import { palette } from '@/components/story/palette'
import { cx, useWidth } from '@/components/story/util'
import { Readout } from './Tracks'

const STEP = 0.25
const round = (x: number) => Math.round(x / STEP) * STEP
const START = 0.24
const NUDGE = 0.05

/** The rounding function as a staircase, its slope underneath, and the pretend slope. Driven by steps. */
export function Staircase() {
  const { step } = useStep(0)
  const [ref, w] = useWidth<HTMLDivElement>(520)
  const padL = 40
  const padR = 12
  const pw = Math.max(200, w - padL - padR)
  const x0 = -0.5
  const x1 = 0.5
  const X = (v: number) => padL + ((v - x0) / (x1 - x0)) * pw
  const topY0 = 22
  const topH = 120
  const Yt = (v: number) => topY0 + topH - ((v - x0) / (x1 - x0)) * topH
  const botY0 = topY0 + topH + 56
  const botH = 60
  const Ys = (v: number) => botY0 + botH - (v / 1.2) * botH // slope 0..1.2
  const H = botY0 + botH + 44

  // Staircase path: levels at -0.5..0.5, jumps at the midpoints.
  const levels = [-0.5, -0.25, 0, 0.25, 0.5]
  const path: string[] = []
  levels.forEach((l, i) => {
    const from = i === 0 ? x0 : l - STEP / 2
    const to = i === levels.length - 1 ? x1 : l + STEP / 2
    path.push(`${i === 0 ? 'M' : 'L'}${X(from)},${Yt(l)} L${X(to)},${Yt(l)}`)
  })
  const jumps = [-0.375, -0.125, 0.125, 0.375]
  const tick = (t: number) => (t === 0 ? '0' : (t < 0 ? '−' : '') + Math.abs(t).toFixed(2))
  const say =
    step === 0
      ? 'Rounding to the nearest quarter drawn as a staircase. The weight 0.24 is stored as 0.25.'
      : step === 1
        ? 'Below the staircase, its slope: zero on every flat step, so the gradient through rounding is zero.'
        : 'The pretend slope of one, drawn over the staircase and under it, so the gradient passes straight through.'

  return (
    <div ref={ref} className="mq-stairs" data-step={step}>
      <svg viewBox={`0 0 ${w} ${H}`} width="100%" role="img" aria-label={say}>
        <text x={padL} y={12} className="mq-svg-h">What you store, for each weight you keep</text>
        <line x1={padL} x2={padL + pw} y1={Yt(0)} y2={Yt(0)} stroke={palette.rule} />
        <line x1={X(0)} x2={X(0)} y1={topY0} y2={topY0 + topH} stroke={palette.rule} />
        {jumps.map((j) => (
          <line key={j} x1={X(j)} x2={X(j)} y1={Yt(round(j - 0.01))} y2={Yt(round(j + 0.01))} stroke={palette.faint} strokeDasharray="2 3" />
        ))}
        {step >= 2 ? <line x1={X(x0)} y1={Yt(x0)} x2={X(x1)} y2={Yt(x1)} stroke={palette.accent} strokeWidth={1.75} strokeDasharray="5 4" /> : null}
        <path d={path.join(' ')} fill="none" stroke={palette.ink} strokeWidth={2.25} />
        {levels.map((l) => (
          <text key={l} x={padL - 8} y={Yt(l) + 4} textAnchor="end" className="mq-svg-t">{tick(l)}</text>
        ))}
        <circle cx={X(START)} cy={Yt(round(START))} r={5.5} fill={palette.accent} />
        {step === 0 ? (
          <text x={X(START) - 10} y={Yt(round(START)) - 12} textAnchor="end" className="mq-svg-t" fill={palette.accent}>
            weight 0.24 is stored as 0.25
          </text>
        ) : null}
        {step >= 2 ? (
          <text x={X(-0.47)} y={Yt(0.2)} className="mq-svg-t" fill={palette.accent}>pretend: a straight line</text>
        ) : null}

        <text x={padL} y={botY0 - 16} className="mq-svg-h">Its slope</text>
        <line x1={padL} x2={padL + pw} y1={Ys(0)} y2={Ys(0)} stroke={palette.rule} />
        <line x1={padL} x2={padL + pw} y1={Ys(1)} y2={Ys(1)} stroke={palette.rule} strokeDasharray="2 3" />
        <text x={padL - 8} y={Ys(0) + 4} textAnchor="end" className="mq-svg-t">0</text>
        <text x={padL - 8} y={Ys(1) + 4} textAnchor="end" className="mq-svg-t">1</text>
        {step >= 1 ? (
          <g>
            <line x1={padL} x2={padL + pw} y1={Ys(0)} y2={Ys(0)} stroke={palette.warn} strokeWidth={2.5} />
            {jumps.map((j) => (
              <circle key={j} cx={X(j)} cy={Ys(0)} r={4.5} fill="none" stroke={palette.warn} strokeWidth={1.5} />
            ))}
            <text x={X(-0.49)} y={Ys(0) - 10} className="mq-svg-t" fill={palette.warn}>true slope: 0 (undefined at the jumps)</text>
          </g>
        ) : null}
        {step >= 2 ? (
          <g>
            <line x1={padL} x2={padL + pw} y1={Ys(1)} y2={Ys(1)} stroke={palette.accent} strokeWidth={2.5} strokeDasharray="5 4" />
            <text x={X(-0.49)} y={Ys(1) - 8} className="mq-svg-t" fill={palette.accent}>pretend slope: 1</text>
          </g>
        ) : null}
        {levels.map((t) => (
          <text key={t} x={X(t)} y={botY0 + botH + 18} textAnchor="middle" className="mq-svg-t">{tick(t)}</text>
        ))}
        <text x={padL + pw} y={botY0 + botH + 36} textAnchor="end" className="mq-svg-t">the full-precision weight</text>
      </svg>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Taking steps on the staircase
// ---------------------------------------------------------------------------

function Lane({ title, sub, latent, tone }: { title: string; sub: string; latent: number; tone: 'warn' | 'accent' }) {
  const used = round(latent)
  const lo = 0
  const hi = 0.62
  const at = (v: number) => `${((Math.min(hi, Math.max(lo, v)) - lo) / (hi - lo)) * 100}%`
  return (
    <div className={cx('mq-ride', `is-${tone}`)}>
      <p className="mq-ride__title">
        {title} <em>{sub}</em>
      </p>
      <span className="mq-ride__lane" role="img" aria-label={`${title}: the weight is ${latent.toFixed(2)} and is used as ${used.toFixed(2)}`}>
        {[0.125, 0.375, 0.625].map((m) => (m <= hi ? <i key={m} className="mq-ride__half" style={{ left: at(m) }} /> : null))}
        {[0, 0.25, 0.5].map((l) => (
          <i key={l} className={cx('mq-tick', Math.abs(l - used) < 1e-9 && 'is-hit')} style={{ left: at(l) }} />
        ))}
        <i className="mq-ring" style={{ left: at(latent) }} />
        <i className="mq-dot" style={{ left: at(used) }} />
      </span>
      <span className="mq-ride__axis" aria-hidden="true">
        {[0, 0.25, 0.5].map((l) => (
          <span key={l} style={{ left: at(l) }}>{l === 0 ? '0' : l.toFixed(2)}</span>
        ))}
      </span>
      <p className="mq-ride__read">
        weight <strong>{latent.toFixed(2)}</strong> · used as <strong>{used.toFixed(2)}</strong>
      </p>
    </div>
  )
}

/** The same request, "go up by 0.05", made of a weight that is rounded. With and without the pretend slope. */
export function TrainOnStaircase() {
  const [t, setT] = useState(0)
  const ste = START + NUDGE * t
  const flipped = round(ste) !== round(START)
  return (
    <div className="mq-fig">
      <Lane title="With the true slope" sub="the update is 0 × 0.05" latent={START} tone="warn" />
      <Lane title="With the pretend slope" sub="the update is 1 × 0.05" latent={ste} tone="accent" />
      <Readout
        items={[
          { k: 'Steps taken', v: String(t) },
          { k: 'Used weight, pretend slope', v: flipped ? `jumped to ${round(ste).toFixed(2)}` : 'still 0.25', tone: flipped ? 'accent' : undefined },
        ]}
      />
      <div className="mq-actions">
        <button type="button" className="mq-btn" onClick={() => setT((n) => Math.min(8, n + 1))} disabled={t >= 8}>
          Take a step
        </button>
        <button type="button" className="mq-btn mq-btn--quiet" onClick={() => setT(0)} disabled={t === 0}>
          Start over
        </button>
      </div>
    </div>
  )
}
