'use client'

// Act 4: the bend. One neuron draws one straight line and cannot do XOR; two
// neurons with a ReLU fold the plane so that a line can.

import React, { useMemo, useState } from 'react'
import { Segmented, Slider } from '@/components/story/figure'
import { palette } from '@/components/story/palette'
import { cx } from '@/components/story/util'
import { fmt, XOR_POINTS } from './example'

type Act = 'none' | 'relu' | 'sigmoid' | 'tanh'
const ACT: Record<Act, { label: string; f: (z: number) => number }> = {
  none: { label: 'No bend', f: (z) => z },
  relu: { label: 'ReLU', f: (z) => Math.max(0, z) },
  sigmoid: { label: 'Sigmoid', f: (z) => 1 / (1 + Math.exp(-z)) },
  tanh: { label: 'Tanh', f: (z) => Math.tanh(z) },
}

const CLASS_COLOR = [palette.k, palette.q] // 0 = blue, 1 = amber

/** Clip a polygon to the half-plane a x + b y + c > 0. */
function clip(poly: [number, number][], a: number, b: number, c: number): [number, number][] {
  const out: [number, number][] = []
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i]
    const q = poly[(i + 1) % poly.length]
    const dp = a * p[0] + b * p[1] + c
    const dq = a * q[0] + b * q[1] + c
    if (dp >= 0) out.push(p)
    if (dp >= 0 !== dq >= 0) {
      const t = dp / (dp - dq)
      out.push([p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])])
    }
  }
  return out
}

const S = 100
const LO = -0.5
const HI = 1.5

/** The plane with the four XOR points, split by the line a x + b y + c = 0. */
function Plane({
  a,
  b,
  c,
  points,
  lo = LO,
  hi = HI,
  said,
  label,
  grid = [0, 1],
}: {
  a: number
  b: number
  c: number
  points: { x: number; y: number; label: number; wrong?: boolean; tag?: string }[]
  lo?: number
  hi?: number
  said?: boolean
  label: string
  grid?: number[]
}) {
  const k = (S - 12) / (hi - lo)
  const X = (x: number) => 6 + (x - lo) * k
  const Y = (y: number) => S - 6 - (y - lo) * k
  const square: [number, number][] = [
    [lo, lo],
    [hi, lo],
    [hi, hi],
    [lo, hi],
  ]
  const pos = clip(square, a, b, c)
  const neg = clip(square, -a, -b, -c)
  const poly = (p: [number, number][]) => p.map(([x, y]) => `${X(x)},${Y(y)}`).join(' ')
  // line endpoints inside the square
  const ends: [number, number][] = []
  const cand: [number, number][] = []
  if (Math.abs(b) > 1e-9) {
    cand.push([lo, -(a * lo + c) / b], [hi, -(a * hi + c) / b])
  }
  if (Math.abs(a) > 1e-9) {
    cand.push([-(b * lo + c) / a, lo], [-(b * hi + c) / a, hi])
  }
  for (const p of cand) if (p[0] >= lo - 1e-6 && p[0] <= hi + 1e-6 && p[1] >= lo - 1e-6 && p[1] <= hi + 1e-6) ends.push(p)
  return (
    <svg className="dl-plane" viewBox={`0 0 ${S} ${S}`} role="img" aria-label={label}>
      {said !== false && neg.length > 2 ? <polygon points={poly(neg)} fill={palette.k} fillOpacity="0.13" /> : null}
      {said !== false && pos.length > 2 ? <polygon points={poly(pos)} fill={palette.q} fillOpacity="0.13" /> : null}
      <rect x="6" y="6" width={S - 12} height={S - 12} fill="none" stroke={palette.rule} />
      {grid.map((g) => (
        <React.Fragment key={g}>
          <line x1={X(g)} y1="6" x2={X(g)} y2={S - 6} stroke={palette.rule} strokeDasharray="1 2" />
          <line x1="6" y1={Y(g)} x2={S - 6} y2={Y(g)} stroke={palette.rule} strokeDasharray="1 2" />
        </React.Fragment>
      ))}
      {ends.length >= 2 ? (
        <line x1={X(ends[0][0])} y1={Y(ends[0][1])} x2={X(ends[1][0])} y2={Y(ends[1][1])} stroke={palette.ink} strokeWidth="2" />
      ) : null}
      {points.map((p, i) => (
        <g key={i} className="dl-pt" style={{ transform: `translate(${X(p.x)}px, ${Y(p.y)}px)` }}>
          <circle r="4.6" fill={CLASS_COLOR[p.label]} stroke="#09090b" strokeWidth="1.5" />
          {p.wrong ? (
            <>
              <circle r="7.2" fill="none" stroke={palette.warn} strokeWidth="2" />
              <path d="M-2.2 -2.2L2.2 2.2M2.2 -2.2L-2.2 2.2" stroke="#09090b" strokeWidth="2" />
            </>
          ) : null}
        </g>
      ))}
    </svg>
  )
}

/** The little curve of an activation function. */
function Curve({ act }: { act: Act }) {
  const f = ACT[act].f
  const pts: string[] = []
  for (let i = 0; i <= 40; i++) {
    const z = -3 + (i / 40) * 6
    const y = Math.max(-1.3, Math.min(3, f(z)))
    pts.push(`${(i / 40) * 60 + 2},${34 - y * 9}`)
  }
  return (
    <svg className="dl-curve" viewBox="0 0 64 64" aria-hidden="true">
      <line x1="2" y1="34" x2="62" y2="34" stroke={palette.rule} />
      <line x1="32" y1="2" x2="32" y2="62" stroke={palette.rule} />
      <polyline points={pts.join(' ')} fill="none" stroke={palette.accent} strokeWidth="2" />
    </svg>
  )
}

/** One neuron, one straight line: you cannot get all four XOR points right. */
export function LineTry() {
  const [w1, setW1] = useState(0.8)
  const [w2, setW2] = useState(0.8)
  const [bias, setBias] = useState(-0.4)
  const [act, setAct] = useState<Act>('none')
  const f = ACT[act].f
  const rows = XOR_POINTS.map((p) => {
    const z = w1 * p.x + w2 * p.y + bias
    const out = f(z)
    const said = z > 0 ? 1 : 0
    return { ...p, z, out, said, wrong: said !== p.label }
  })
  const right = rows.filter((r) => !r.wrong).length
  const best = useMemo(() => {
    let m = 0
    let n = 0
    const vals: number[] = []
    for (let v = -3; v <= 3.001; v += 0.25) vals.push(v)
    for (const a of vals)
      for (const b of vals)
        for (const c of vals) {
          n++
          let r = 0
          for (const p of XOR_POINTS) if ((a * p.x + b * p.y + c > 0 ? 1 : 0) === p.label) r++
          if (r > m) m = r
        }
    return { m, n }
  }, [])
  return (
    <div className="dl-linetry">
      <div className="dl-linetry__plot">
        <Plane
          a={w1}
          b={w2}
          c={bias}
          points={rows}
          label={`The four XOR points and the line from one neuron. ${right} of 4 are on the right side.`}
        />
        <p className="dl-legend">
          <span style={{ ['--c' as string]: palette.q }}>should say 1</span>
          <span style={{ ['--c' as string]: palette.k }}>should say 0</span>
          <span style={{ ['--c' as string]: palette.warn }}>✕ wrong</span>
        </p>
      </div>
      <div className="dl-linetry__side">
        <p className="dl-linetry__eq">
          output = {ACT[act].label === 'No bend' ? '' : ACT[act].label.toLowerCase() + '('}
          <span>{fmt(w1, 1)}</span> × x₁ {w2 < 0 ? '−' : '+'} <span>{fmt(Math.abs(w2), 1)}</span> × x₂ {bias < 0 ? '−' : '+'} <span>{fmt(Math.abs(bias), 1)}</span>
          {ACT[act].label === 'No bend' ? '' : ')'}
        </p>
        <div className="dl-linetry__act">
          <Segmented
            label="Activation"
            value={act}
            onChange={setAct}
            options={(Object.keys(ACT) as Act[]).map((k) => ({ value: k, label: ACT[k].label }))}
          />
          <Curve act={act} />
        </div>
        <Slider label="Weight on x₁" value={w1} min={-3} max={3} step={0.1} onChange={setW1} format={(v) => fmt(v, 1)} />
        <Slider label="Weight on x₂" value={w2} min={-3} max={3} step={0.1} onChange={setW2} format={(v) => fmt(v, 1)} />
        <Slider label="Bias" value={bias} min={-3} max={3} step={0.1} onChange={setBias} format={(v) => fmt(v, 1)} />
        <p className={cx('dl-linetry__score', right === 4 && 'is-win')}>
          <b>{right} of 4</b> right
          <span>
            Best of {best.n.toLocaleString('en-US')} settings tried: <b>{best.m} of 4</b>
          </span>
        </p>
      </div>
    </div>
  )
}

/**
 * Two neurons with a ReLU: the plane folds. Left, the inputs. Right, the same
 * four points as seen by the two hidden neurons h1 = f(x1 − x2), h2 = f(x2 − x1).
 */
export function FoldPlane() {
  const [bend, setBend] = useState<'none' | 'relu'>('relu')
  const [angle, setAngle] = useState(45)
  const [offset, setOffset] = useState(0.5)
  const f = ACT[bend].f
  const hidden = XOR_POINTS.map((p) => ({ ...p, h1: f(p.x - p.y), h2: f(p.y - p.x) }))
  const r = (angle * Math.PI) / 180
  const ua = Math.cos(r)
  const ub = Math.sin(r)
  const pts = hidden.map((p) => {
    const said = ua * p.h1 + ub * p.h2 - offset > 0 ? 1 : 0
    return { x: p.h1, y: p.h2, label: p.label, wrong: said !== p.label }
  })
  const right = pts.filter((p) => !p.wrong).length
  const input = XOR_POINTS.map((p) => ({ x: p.x, y: p.y, label: p.label }))
  return (
    <div className="dl-fold">
      <div className="dl-fold__ctl">
        <Segmented
          label="Bend between the layers"
          value={bend}
          onChange={setBend}
          options={[
            { value: 'none', label: 'No bend' },
            { value: 'relu', label: 'ReLU' },
          ]}
        />
        <p className="dl-fold__eq">
          h₁ = {bend === 'relu' ? 'relu(' : ''}x₁ − x₂{bend === 'relu' ? ')' : ''}
          {'   '}h₂ = {bend === 'relu' ? 'relu(' : ''}x₂ − x₁{bend === 'relu' ? ')' : ''}
        </p>
      </div>
      <div className="dl-fold__panels">
        <div>
          <p className="dl-fold__title">What goes in: x₁, x₂</p>
          <Plane a={0} b={0} c={0} said={false} points={input} label="The four XOR points as inputs." />
        </div>
        <div className="dl-fold__arrow" aria-hidden="true">
          →
        </div>
        <div>
          <p className="dl-fold__title">What the two neurons make: h₁, h₂</p>
          <Plane
            a={ua}
            b={ub}
            c={-offset}
            lo={-1.5}
            hi={1.5}
            grid={[-1, 0, 1]}
            points={pts}
            label={
              bend === 'relu'
                ? 'After the bend, the two points that should say 0 sit together at the corner and the two that should say 1 sit apart on the two axes. A line separates them.'
                : 'Without the bend, all four points fall on one line, with the two 0 points in the middle and the 1 points at the ends.'
            }
          />
        </div>
      </div>
      <div className="dl-fold__line">
        <Slider label="Output line: direction" value={angle} min={0} max={180} step={5} onChange={setAngle} format={(v) => `${v}°`} />
        <Slider label="Output line: where it cuts" value={offset} min={-1.5} max={1.5} step={0.1} onChange={setOffset} format={(v) => fmt(v, 1)} />
        <p className={cx('dl-linetry__score', right === 4 && 'is-win')}>
          <b>{right} of 4</b> right
          <span>
            {bend === 'relu' ? 'Try 45° and 0.5.' : 'Move the line anywhere: you will not get past 3.'}
          </span>
        </p>
      </div>
    </div>
  )
}
