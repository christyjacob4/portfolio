'use client'

// Act 5: what is being minimised. The true class gets probability p. How hard does each loss push?
// For a softmax output the push on the score (logit) of the true class is
//   cross-entropy  -ln p          : push = -(1 - p)
//   squared error  (1 - p)^2      : push = -2 (1 - p) * p (1 - p)
//   absolute error |1 - p|        : push = -p (1 - p)
// (d p / d logit = p (1 - p) for the true class.)

import React, { useMemo, useState } from 'react'
import { Slider } from '@/components/story/figure'
import { palette } from '@/components/story/palette'
import { Chart } from './Chart'
import { cx } from '@/components/story/util'

const LOSSES = [
  { id: 'ce', name: 'Cross-entropy', color: palette.accent, f: (p: number) => -Math.log(p), g: (p: number) => 1 - p },
  { id: 'mse', name: 'Squared error', color: palette.q, f: (p: number) => (1 - p) ** 2, g: (p: number) => 2 * (1 - p) * p * (1 - p) },
  { id: 'mae', name: 'Absolute error', color: palette.k, f: (p: number) => Math.abs(1 - p), g: (p: number) => p * (1 - p) },
] as const

const num = (v: number) => (v >= 100 ? v.toFixed(0) : v >= 10 ? v.toFixed(1) : v >= 0.1 ? v.toFixed(2) : v.toFixed(3))

export function LossLab() {
  const [lp, setLp] = useState(Math.log10(0.2))
  const p = Math.min(0.99, 10 ** lp)
  const ps = useMemo(() => Array.from({ length: 60 }, (_, i) => 10 ** (-2 + (i / 59) * 1.996)), [])
  const rows = LOSSES.map((l) => ({ ...l, loss: l.f(p), push: l.g(p) }))
  const maxPush = Math.max(...rows.map((r) => r.push))
  return (
    <div className="op-loss">
      <Slider label="Probability the network gives the true class" value={lp} min={-2} max={-0.004} step={0.01} onChange={setLp} format={() => `${(p * 100).toFixed(p < 0.1 ? 1 : 0)}%`} />
      <div className="op-loss__presets" role="group" aria-label="Preset probabilities">
        {[0.01, 0.1, 0.5, 0.9].map((v) => (
          <button key={v} type="button" className={cx('op-chip', Math.abs(p - v) < 0.004 && 'is-on')} onClick={() => setLp(Math.log10(v))}>
            {v * 100}%
          </button>
        ))}
      </div>
      <Chart
        series={LOSSES.map((l) => ({ id: l.id, label: l.name, color: l.color, points: ps.map((x) => [x, Math.min(l.f(x), 5)] as [number, number]), endLabel: undefined }))}
        xDomain={[0.01, 1]}
        yDomain={[0, 5]}
        xLog
        xTicks={[{ v: 0.01, label: '1%' }, { v: 0.1, label: '10%' }, { v: 1, label: '100%' }]}
        yTicks={[0, 1, 2, 3, 4, 5].map((v) => ({ v }))}
        xLabel="probability given to the true class"
        marker={{ x: p }}
        height={210}
        aria="The loss against the probability of the true class, for cross-entropy, squared error and absolute error. Cross-entropy climbs without limit as the probability falls. The other two never rise above 1."
        padLeft={30}
      />
      <ul className="op-legend">
        {LOSSES.map((l) => (
          <li key={l.id}>
            <i className="op-key" style={{ background: l.color }} /> {l.name}
          </li>
        ))}
      </ul>
      <div className="op-lossgrid" role="table" aria-label="Loss and push for each loss function at the chosen probability">
        <div className="op-lossgrid__row op-lossgrid__row--head" role="row">
          <span role="columnheader">Loss</span>
          <span role="columnheader">Value</span>
          <span role="columnheader">Push on the true class’s score</span>
        </div>
        {rows.map((r) => (
          <div key={r.id} className="op-lossgrid__row" role="row">
            <span role="rowheader" className="op-lossgrid__name">
              <i className="op-key" style={{ background: r.color }} /> {r.name}
            </span>
            <span role="cell" className="op-lossgrid__val">{num(r.loss)}</span>
            <span role="cell" className="op-lossgrid__push">
              <b>{num(r.push)}</b>
              <span className="op-loss__bar">
                <i style={{ width: `${Math.max(1.5, (r.push / maxPush) * 100)}%`, background: r.color }} />
              </span>
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}
