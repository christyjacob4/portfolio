'use client'

// Act 2: what a rotation does. In two dimensions first, then to the running
// key, then to four different vectors.

import React, { useMemo, useState } from 'react'
import { Segmented, Slider } from '@/components/story/figure'
import { palette } from '@/components/story/palette'
import { cx } from '@/components/story/util'
import { CoordBars, Histogram } from './Bars'
import {
  bellLevels,
  D,
  fitToVector,
  fmt,
  KEY,
  pct,
  QUERY,
  relError,
  rotate,
  SEED,
  TRUE_SCORE,
  VECTORS,
} from './example'
import { dot, pdf, snapAll } from './math'

// ---------------------------------------------------------------------------
// In two dimensions
// ---------------------------------------------------------------------------

const A: [number, number] = [2.4, 0.3]
const B: [number, number] = [1.2, 1.9]
const rot2 = (v: [number, number], deg: number): [number, number] => {
  const t = (deg * Math.PI) / 180
  return [v[0] * Math.cos(t) - v[1] * Math.sin(t), v[0] * Math.sin(t) + v[1] * Math.cos(t)]
}
const len = (v: number[]) => Math.hypot(v[0], v[1])

export function RotateDial() {
  const [deg, setDeg] = useState(0)
  const a = rot2(A, deg)
  const b = rot2(B, deg)
  const R = 3
  const S = 240
  const c = S / 2
  const px = (v: [number, number]) => [c + (v[0] / R) * (c - 14), c - (v[1] / R) * (c - 14)] as const
  const [ax, ay] = px(a)
  const [bx, by] = px(b)
  return (
    <div className="tq-dial">
      <div className="tq-dial__plot">
        <svg viewBox={`0 0 ${S} ${S}`} role="img" aria-label={`A key and a query rotated by ${deg} degrees. The key is ${fmt(a[0])} across and ${fmt(a[1])} up.`}>
          <circle cx={c} cy={c} r={(len(A) / R) * (c - 14)} fill="none" stroke={palette.rule} strokeDasharray="3 4" />
          <line x1={8} x2={S - 8} y1={c} y2={c} stroke={palette.ruleStrong} />
          <line x1={c} x2={c} y1={8} y2={S - 8} stroke={palette.ruleStrong} />
          <text x={S - 8} y={c + 16} textAnchor="end" className="tq-axis">
            first number
          </text>
          <text x={c + 8} y={16} className="tq-axis">
            second number
          </text>
          {/* the key's two numbers as drops onto the axes */}
          <line x1={ax} x2={ax} y1={ay} y2={c} stroke={palette.k} strokeDasharray="3 3" opacity={0.7} />
          <line x1={ax} x2={c} y1={ay} y2={ay} stroke={palette.k} strokeDasharray="3 3" opacity={0.7} />
          <line x1={c} y1={c} x2={bx} y2={by} stroke={palette.q} strokeWidth={2.5} />
          <circle cx={bx} cy={by} r={4.5} fill={palette.q} />
          <line x1={c} y1={c} x2={ax} y2={ay} stroke={palette.k} strokeWidth={3} />
          <circle cx={ax} cy={ay} r={5} fill={palette.k} />
        </svg>
        <p className="tq-dial__legend">
          <span className="tq-leg"><span className="tq-dot" style={{ background: palette.k }} /> key</span>
          <span className="tq-leg"><span className="tq-dot" style={{ background: palette.q }} /> query</span>
        </p>
      </div>
      <div className="tq-dial__side">
        <Slider label="Rotate both by" value={deg} min={0} max={180} step={1} onChange={setDeg} format={(v) => `${v}°`} />
        <dl className="tq-mini">
          <div>
            <dt>Key’s two numbers</dt>
            <dd>
              {fmt(a[0])} and {fmt(a[1])}
            </dd>
          </div>
          <div>
            <dt>Key’s length</dt>
            <dd>{fmt(len(a))}</dd>
          </div>
          <div>
            <dt>Query’s length</dt>
            <dd>{fmt(len(b))}</dd>
          </div>
          <div>
            <dt>Key · query</dt>
            <dd>{fmt(dot(a, b))}</dd>
          </div>
        </dl>
        <p className="tq-dial__hint">
          {deg === 0
            ? 'At the start the key lives almost entirely on one axis: one big number, one tiny one.'
            : Math.abs(Math.abs(a[0]) - Math.abs(a[1])) < 0.35
              ? 'Now the key’s two numbers are about the same size. The length and the dot product are the same as at the start.'
              : 'The two numbers trade size as the key turns. The length and the dot product do not move.'}
        </p>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// The running key on a grid, rotated or not
// ---------------------------------------------------------------------------

export function SnapDemo({ bits = 3, initialRotated = false }: { bits?: number; initialRotated?: boolean }) {
  const [rotated, setRotated] = useState(initialRotated ? 'yes' : 'no')
  const [grid, setGrid] = useState<'fit' | 'fixed'>('fit')
  const rot = rotated === 'yes'
  const vals = useMemo(() => (rot ? rotate(KEY) : KEY), [rot])
  const qv = useMemo(() => (rot ? rotate(QUERY) : QUERY), [rot])
  const levels = grid === 'fit' ? fitToVector(vals, bits) : bellLevels(bits)
  const { out } = snapAll(vals, levels)
  const err = relError(vals, out)
  const s = dot(qv, out) / D
  const range = rot ? 3 : 8
  return (
    <div className="tq-snap">
      <div className="tq-snap__controls">
        <Segmented
          label="The key"
          value={rotated}
          onChange={setRotated}
          options={[
            { value: 'no', label: 'As it is' },
            { value: 'yes', label: 'Rotated' },
          ]}
        />
        <Segmented
          label="The levels"
          value={grid}
          onChange={setGrid}
          options={[
            { value: 'fit', label: 'Fitted to this key' },
            { value: 'fixed', label: 'Fixed for all keys' },
          ]}
        />
      </div>
      <p className="tq-snap__cap">
        <span className="tq-leg"><span className="tq-dot" style={{ background: palette.k }} /> the key’s 128 numbers</span>
        <span className="tq-leg"><span className="tq-tick" /> snapped to one of the {2 ** bits} levels (dotted lines)</span>
        <span className="tq-leg"><span className="tq-dot" style={{ background: palette.warn }} /> what snapping got wrong</span>
      </p>
      <CoordBars
        values={vals}
        range={range}
        height={210}
        overlay={out}
        levels={levels}
        errors
        label={`The key's 128 numbers, ${rot ? 'rotated' : 'as they are'}, and where each snaps on ${2 ** bits} levels`}
      />
      <div className="tq-snap__read">
        <div>
          <span className="tq-read__k">Squared error</span>
          <strong className={cx('tq-read__v', err > 0.2 && 'is-bad')}>{pct(err)}</strong>
          <span className="tq-meter" aria-hidden="true">
            <span style={{ width: `${Math.min(100, err * 100)}%` }} />
          </span>
          <span className="tq-read__s">of the key’s squared length is lost</span>
        </div>
        <div>
          <span className="tq-read__k">Score with this key</span>
          <strong className="tq-read__v">{fmt(s)}</strong>
          <span className="tq-read__s">exact: {fmt(TRUE_SCORE)}</span>
        </div>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Four different vectors, one bell curve
// ---------------------------------------------------------------------------

export function SameBell({ initial = 'spiky' }: { initial?: string }) {
  const [id, setId] = useState(initial)
  const [seedI, setSeedI] = useState('1')
  const v = VECTORS.find((x) => x.id === id) ?? VECTORS[0]
  const seed = [SEED.rot, SEED.rot2, SEED.rot3][Number(seedI) - 1]
  const after = useMemo(() => rotate(v.values, seed), [v, seed])
  const big = Math.max(...Array.from(v.values, Math.abs))
  return (
    <div className="tq-bell">
      <Segmented
        label="Which key"
        value={id}
        onChange={setId}
        options={VECTORS.map((x) => ({ value: x.id, label: x.label }))}
      />
      <div className="tq-bell__pair">
        <div>
          <p className="tq-bell__title">Before</p>
          <Histogram values={v.values} range={12} bin={0.75} maxCount={128} color={palette.k} label={`Histogram of the key's numbers before rotating. The largest is ${fmt(big, 1)}.`} />
          <p className="tq-bell__sub">Largest number: {fmt(big, 1)}. Every key gets a different shape.</p>
        </div>
        <div>
          <p className="tq-bell__title">After a random rotation</p>
          <Histogram
            values={after}
            range={4}
            bin={0.25}
            maxCount={16}
            color={palette.accent}
            curve={pdf}
            label="Histogram of the key's numbers after rotating, with the bell curve drawn over it"
          />
          <p className="tq-bell__sub">Largest number: {fmt(Math.max(...Array.from(after, Math.abs)), 1)}. The dashed line is the bell curve.</p>
        </div>
      </div>
      <Segmented
        label="Which random rotation"
        value={seedI}
        onChange={setSeedI}
        options={[
          { value: '1', label: 'Rotation 1' },
          { value: '2', label: 'Rotation 2' },
          { value: '3', label: 'Rotation 3' },
        ]}
      />
    </div>
  )
}
