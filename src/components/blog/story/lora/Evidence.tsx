'use client'

// Act 3: the evidence for the bet (numbers copied from Hu et al. 2021, tables 5 and 6),
// and Act 6's budget comparison, which uses the same paper.

import React, { useState } from 'react'
import { Segmented } from '@/components/story/figure'
import { palette } from '@/components/story/palette'
import { useWidth } from './Grid'
import { cx } from '@/components/story/util'
import { NOISE, RANKS, TABLE5, TABLE6 } from './example'

type Data = 'wikisql' | 'multinli'
const DATA_OPTIONS = [
  { value: 'wikisql' as const, label: 'WikiSQL' },
  { value: 'multinli' as const, label: 'MultiNLI' },
]
const SERIES_COLOR: Record<string, string> = {
  'Wq': palette.k,
  'Wq, Wv': palette.accent,
  'Wq, Wk, Wv, Wo': palette.q,
}
const RANGE: Record<Data, [number, number, number]> = {
  wikisql: [68, 75, 1],
  multinli: [90.4, 92, 0.4],
}

/** Accuracy against rank for three choices of matrices. GPT-3 175B, validation accuracy. */
export function RankSweep() {
  const [data, setData] = useState<Data>('wikisql')
  const [box, width] = useWidth<HTMLDivElement>(300)
  const W = Math.min(width, 620)
  const H = 200
  const pad = { l: 36, r: 54, t: 12, b: 28 }
  const [lo, hi, tick] = RANGE[data]
  const xs = RANKS.map((_, i) => pad.l + (i / (RANKS.length - 1)) * (W - pad.l - pad.r))
  const y = (v: number) => pad.t + (1 - (v - lo) / (hi - lo)) * (H - pad.t - pad.b)
  const ticks: number[] = []
  for (let v = lo; v <= hi + 1e-9; v += tick) ticks.push(Math.round(v * 10) / 10)
  const sets = TABLE6[data]
  return (
    <div className="lr-sweep">
      <Segmented label="Task" value={data} onChange={setData} options={DATA_OPTIONS} />
      <ul className="lr-sweep__legend">
        {Object.keys(sets).map((k) => (
          <li key={k}>
            <i style={{ background: SERIES_COLOR[k] }} />
            {k}
          </li>
        ))}
      </ul>
      <div ref={box} className="lr-sweep__box">
      <svg
        className="lr-sweep__svg"
        width={W}
        height={H}
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={`Accuracy on ${data === 'wikisql' ? 'WikiSQL' : 'MultiNLI'} for ranks 1, 2, 4, 8 and 64. ${Object.entries(sets)
          .map(([k, v]) => `${k}: ${v.join(', ')}`)
          .join('. ')}.`}
      >
        {ticks.map((t) => (
          <g key={t}>
            <line x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} stroke={palette.rule} />
            <text x={pad.l - 6} y={y(t) + 4} fontSize="11" fill={palette.muted} textAnchor="end">
              {t}
            </text>
          </g>
        ))}
        {RANKS.map((r, i) => (
          <text key={r} x={xs[i]} y={H - 8} fontSize="11" fill={palette.muted} textAnchor="middle">
            r = {r}
          </text>
        ))}
        {Object.entries(sets).map(([k, v]) => (
          <g key={k}>
            <polyline
              points={v.map((a, i) => `${xs[i]},${y(a)}`).join(' ')}
              fill="none"
              stroke={SERIES_COLOR[k]}
              strokeWidth="2"
            />
            {v.map((a, i) => (
              <circle key={i} cx={xs[i]} cy={y(a)} r="3" fill={SERIES_COLOR[k]} />
            ))}
          </g>
        ))}
        {/* the size of run-to-run noise, to the scale of the axis */}
        <g>
          <line x1={W - 26} x2={W - 26} y1={y(lo + (hi - lo) * 0.5 + NOISE[data])} y2={y(lo + (hi - lo) * 0.5 - NOISE[data])} stroke={palette.ink} strokeWidth="2" />
          <line x1={W - 31} x2={W - 21} y1={y(lo + (hi - lo) * 0.5 + NOISE[data])} y2={y(lo + (hi - lo) * 0.5 + NOISE[data])} stroke={palette.ink} />
          <line x1={W - 31} x2={W - 21} y1={y(lo + (hi - lo) * 0.5 - NOISE[data])} y2={y(lo + (hi - lo) * 0.5 - NOISE[data])} stroke={palette.ink} />
          <text x={W - 26} y={y(lo + (hi - lo) * 0.5 + NOISE[data]) - 7} fontSize="11" fill={palette.muted} textAnchor="middle">
            noise
          </text>
        </g>
      </svg>
      </div>
      <p className="lr-sweep__note">
        The white bar at the right is drawn to the same scale: it spans the run-to-run noise (±{NOISE[data]} points). The vertical
        axis starts at {lo}, not at zero.
      </p>
      <div className="lr-sweep__gaps">
        {Object.entries(sets).map(([k, v]) => (
          <p key={k}>
            <i style={{ background: SERIES_COLOR[k] }} />
            <span>{k}</span>
            <strong>
              r = 1: {v[0].toFixed(1)}, r = 64: {v[4].toFixed(1)}
            </strong>
          </p>
        ))}
      </div>
    </div>
  )
}

/** The same 18 million trainable numbers, spread over different matrices. */
export function BudgetBars() {
  const [data, setData] = useState<Data>('wikisql')
  const [lo, hi] = data === 'wikisql' ? [68, 75] : [90.4, 92]
  const best = Math.max(...TABLE5.map((r) => r[data]))
  return (
    <div className="lr-budget">
      <Segmented label="Task" value={data} onChange={setData} options={DATA_OPTIONS} />
      <div className="lr-budget__rows" role="img" aria-label={`Accuracy with 18 million trainable numbers spread over different weight matrices, on ${data}.`}>
        {TABLE5.map((r) => (
          <div key={r.types} className={cx('lr-budget__row', r[data] === best && 'is-best')}>
            <span className="lr-budget__name">{r.types}</span>
            <span className="lr-budget__rank">r = {r.rank}</span>
            <span className="lr-budget__bar">
              <i style={{ width: `${((r[data] - lo) / (hi - lo)) * 100}%` }} />
            </span>
            <span className="lr-budget__num">{r[data].toFixed(1)}</span>
          </div>
        ))}
      </div>
      <p className="lr-sweep__note">
        Every row trains the same 18 million numbers: fewer matrices with a higher rank, or more matrices with
        a lower one. Bars start at {lo}, not at zero.
      </p>
    </div>
  )
}
