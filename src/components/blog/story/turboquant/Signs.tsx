'use client'

// Act 6: one sign bit per random direction. First in two dimensions, where
// the directions can be drawn, then on the running key.

import React, { useMemo, useState } from 'react'
import { Segmented, Slider } from '@/components/story/figure'
import { palette } from '@/components/story/palette'
import { useWidth } from '@/components/story/util'
import { normals } from '@/components/story/seeded'
import { compress, D, fmt, KEY, QUERY, rotate, SEED, TRUE_SCORE } from './example'
import { dot, sumSq } from './math'

// ---------------------------------------------------------------------------
// In two dimensions
// ---------------------------------------------------------------------------

const R2: [number, number] = [1.2, 0.7] // what rounding left over
const Q2: [number, number] = [-0.4, 1.3] // the query
const MAXM = 64
const DRAWS = 120
const STATS = 1000
const TRUE2 = dot(R2, Q2)
const LEN_R = Math.hypot(R2[0], R2[1])

/** One draw: MAXM random directions in the plane. */
const draws = Array.from({ length: STATS }, (_, j) => normals(700 + j, 2 * MAXM))

function estimate(g: number[], m: number) {
  let s = 0
  for (let i = 0; i < m; i++) {
    const sx = g[2 * i]
    const sy = g[2 * i + 1]
    const sign = sx * R2[0] + sy * R2[1] >= 0 ? 1 : -1
    s += sign * (sx * Q2[0] + sy * Q2[1])
  }
  return (Math.sqrt(Math.PI / 2) / m) * LEN_R * s
}

export function SignsTwoD() {
  const [m, setM] = useState(8)
  const [draw, setDraw] = useState(0)
  const [ref, w] = useWidth<HTMLDivElement>(560)
  const all = useMemo(() => draws.map((g) => estimate(g, m)), [m])
  const est = all.slice(0, DRAWS)
  const mean = all.reduce((a, b) => a + b, 0) / all.length
  const sd = Math.sqrt(all.reduce((a, b) => a + (b - mean) ** 2, 0) / all.length)
  const g = draws[draw]
  const S = 230
  const c = S / 2
  const R = 2.4
  const P = (x: number, y: number) => [c + (x / R) * (c - 10), c - (y / R) * (c - 10)] as const
  const [rx, ry] = P(R2[0], R2[1])
  const [qx, qy] = P(Q2[0], Q2[1])

  // strip plot
  const stripW = Math.max(220, w)
  const lo = -3
  const hi = 3.4
  const sxp = (v: number) => 10 + ((Math.max(lo, Math.min(hi, v)) - lo) / (hi - lo)) * (stripW - 20)
  const jitter = (j: number) => 16 + ((j * 37) % 53)
  return (
    <div className="tq-signs">
      <div className="tq-signs__top">
        <div className="tq-dial__plot">
          <svg viewBox={`0 0 ${S} ${S}`} className="tq-signs__svg" role="img" aria-label={`${m} random directions. Each is green if the leftover error is on its positive side and red if not.`}>
            <line x1={6} x2={S - 6} y1={c} y2={c} stroke={palette.rule} />
            <line x1={c} x2={c} y1={6} y2={S - 6} stroke={palette.rule} />
            {Array.from({ length: m }, (_, i) => {
              const sx = g[2 * i]
              const sy = g[2 * i + 1]
              const pos = sx * R2[0] + sy * R2[1] >= 0
              const [ex, ey] = P((sx / Math.hypot(sx, sy)) * 1.9, (sy / Math.hypot(sx, sy)) * 1.9)
              return <line key={i} x1={c} y1={c} x2={ex} y2={ey} stroke={pos ? palette.accent : palette.warn} strokeWidth={2} opacity={0.9} />
            })}
            <line x1={c} y1={c} x2={qx} y2={qy} stroke={palette.q} strokeWidth={2.5} />
            <circle cx={qx} cy={qy} r={4.5} fill={palette.q} />
            <line x1={c} y1={c} x2={rx} y2={ry} stroke={palette.ink} strokeWidth={3} />
            <circle cx={rx} cy={ry} r={5} fill={palette.ink} />
          </svg>
          <p className="tq-dial__legend">
            <span className="tq-leg"><span className="tq-dot" style={{ background: palette.ink }} /> leftover</span>
            <span className="tq-leg"><span className="tq-dot" style={{ background: palette.q }} /> query</span>
          </p>
          <p className="tq-dial__legend">
            <span className="tq-leg"><span className="tq-tick" style={{ borderColor: palette.accent }} /> direction that agrees with the leftover</span>
            <span className="tq-leg"><span className="tq-tick" style={{ borderColor: palette.warn }} /> one that does not</span>
          </p>
        </div>
        <div className="tq-dial__side">
          <Slider label="Random directions (one bit each)" value={m} min={1} max={MAXM} onChange={setM} />
          <dl className="tq-mini">
            <div>
              <dt>True leftover · query</dt>
              <dd>{fmt(TRUE2)}</dd>
            </div>
            <div>
              <dt>Estimate from these {m} signs</dt>
              <dd>{fmt(est[draw])}</dd>
            </div>
            <div>
              <dt>Average over {STATS.toLocaleString('en-US')} draws</dt>
              <dd>{fmt(mean)}</dd>
            </div>
            <div>
              <dt>Spread of the draws</dt>
              <dd>± {fmt(sd)}</dd>
            </div>
          </dl>
          <div className="tq-place__btns">
            <button type="button" className="sb-btn" onClick={() => setDraw((d) => (d + 1) % DRAWS)}>
              Draw new directions
            </button>
          </div>
        </div>
      </div>
      <p className="tq-bell__title">The estimate, for {DRAWS} different sets of directions</p>
      <div ref={ref} className="tq-bars">
        <svg width={stripW} height={96} viewBox={`0 0 ${stripW} 96`} role="img" aria-label={`Estimates from ${DRAWS} random draws with ${m} directions. Their average over ${STATS} draws is ${fmt(mean)}; the true value is ${fmt(TRUE2)}.`}>
          <line x1={10} x2={stripW - 10} y1={84} y2={84} stroke={palette.ruleStrong} />
          {[-2, -1, 0, 1, 2, 3].map((t) => (
            <text key={t} x={sxp(t)} y={95} textAnchor="middle" className="tq-axis">
              {t < 0 ? `−${-t}` : t}
            </text>
          ))}
          <line x1={sxp(TRUE2)} x2={sxp(TRUE2)} y1={6} y2={84} stroke={palette.ink} strokeDasharray="4 3" strokeWidth={1.4} />
          {est.map((v, j) => (
            <circle key={j} cx={sxp(v)} cy={jitter(j)} r={j === draw ? 5.5 : 3.2} fill={j === draw ? palette.ink : palette.accent} opacity={j === draw ? 1 : 0.5} />
          ))}
          <line x1={sxp(mean)} x2={sxp(mean)} y1={6} y2={84} stroke={palette.accent} strokeWidth={2.2} />
        </svg>
      </div>
      <p className="tq-cap">
        <span className="tq-leg"><span className="tq-tick" style={{ borderColor: palette.ink, borderTopStyle: 'dashed' }} /> the true value</span>
        <span className="tq-leg"><span className="tq-tick" style={{ borderColor: palette.accent }} /> the average of {STATS.toLocaleString('en-US')} estimates</span>
      </p>
    </div>
  )
}

// ---------------------------------------------------------------------------
// On the running key
// ---------------------------------------------------------------------------

const TRIALS = 300

export function CorrectionSpread() {
  const [total, setTotal] = useState('3')
  const [ref, w] = useWidth<HTMLDivElement>(560)
  const t = Number(total)
  const run = useMemo(() => {
    const c = compress(KEY, t - 1)
    const qr = rotate(QUERY)
    const rr = c.residualRotated
    const rn = Math.sqrt(sumSq(rr))
    const c1 = dot(qr, rr) / rn
    const perp = Math.sqrt(Math.max(0, sumSq(qr) - c1 * c1))
    const base = dot(qr, c.snapped)
    const root = Math.sqrt(Math.PI / 2) / D
    const ests: number[] = []
    for (let j = 0; j < TRIALS; j++) {
      const g = normals(5000 + j + 7 * t, 2 * D)
      let s = 0
      for (let i = 0; i < D; i++) s += (g[2 * i] >= 0 ? 1 : -1) * (c1 * g[2 * i] + perp * g[2 * i + 1])
      ests.push((base + root * rn * s) / D)
    }
    return { rounded: base / D, ests }
  }, [t])
  const mean = run.ests.reduce((a, b) => a + b, 0) / TRIALS
  const sd = Math.sqrt(run.ests.reduce((a, b) => a + (b - mean) ** 2, 0) / TRIALS)
  const lo = Math.min(run.rounded, TRUE_SCORE - 0.18) - 0.03
  const hi = Math.max(TRUE_SCORE + 0.18, run.rounded) + 0.03
  const nb = 26
  const bw = (hi - lo) / nb
  const counts = new Array(nb).fill(0)
  for (const v of run.ests) counts[Math.max(0, Math.min(nb - 1, Math.floor((v - lo) / bw)))]++
  const H = 190
  const left = 10
  const pw = w - left - 10
  const sx = (v: number) => left + ((v - lo) / (hi - lo)) * pw
  const maxC = Math.max(...counts, 1)
  const ticks = [0.3, 0.4, 0.5, 0.6, 0.7, 0.8].filter((x) => x > lo && x < hi)
  return (
    <div className="tq-signs">
      <Segmented
        label="Bits per number in all"
        value={total}
        onChange={setTotal}
        options={[
          { value: '2', label: '2 bits' },
          { value: '3', label: '3 bits' },
          { value: '4', label: '4 bits' },
        ]}
      />
      <p className="tq-cap">
        The running key, {t - 1} {t - 1 === 1 ? 'bit' : 'bits'} for rounding and one sign bit. Each bar counts how many of {TRIALS} different sets of random directions gave a score in that range.
      </p>
      <div ref={ref} className="tq-bars">
        <svg width={w} height={H} viewBox={`0 0 ${w} ${H}`} role="img" aria-label={`Scores from ${TRIALS} random draws. True score ${fmt(TRUE_SCORE, 3)}, rounding alone ${fmt(run.rounded, 3)}, average with the sign bit ${fmt(mean, 3)}.`}>
          {counts.map((c, i) => (
            <rect key={i} x={sx(lo + i * bw) + 1} y={H - 30 - (c / maxC) * (H - 52)} width={Math.max(1, (pw / nb) - 2)} height={(c / maxC) * (H - 52)} fill={palette.accent} opacity={0.75} rx={1} />
          ))}
          <line x1={left} x2={w - 10} y1={H - 30} y2={H - 30} stroke={palette.ruleStrong} />
          {ticks.map((x) => (
            <text key={x} x={sx(x)} y={H - 14} textAnchor="middle" className="tq-axis">
              {x}
            </text>
          ))}
          <line x1={sx(TRUE_SCORE)} x2={sx(TRUE_SCORE)} y1={18} y2={H - 30} stroke={palette.ink} strokeDasharray="4 3" strokeWidth={1.6} />
          <line x1={sx(run.rounded)} x2={sx(run.rounded)} y1={18} y2={H - 30} stroke={palette.warn} strokeWidth={2.4} />
          <text x={sx(TRUE_SCORE) + (run.rounded < TRUE_SCORE ? 6 : -6)} y={12} textAnchor={run.rounded < TRUE_SCORE ? 'start' : 'end'} className="tq-axis" fill={palette.ink}>
            true {fmt(TRUE_SCORE)}
          </text>
          <text x={sx(run.rounded) + (run.rounded < TRUE_SCORE ? -6 : 6)} y={12} textAnchor={run.rounded < TRUE_SCORE ? 'end' : 'start'} className="tq-axis" fill={palette.warn}>
            rounded {fmt(run.rounded)}
          </text>
        </svg>
      </div>
      <div className="tq-place__read">
        <div>
          <span className="tq-read__k">Rounding alone</span>
          <strong className="tq-read__v is-bad">{fmt(run.rounded - TRUE_SCORE, 3)}</strong>
          <span className="tq-read__s">off by, every time</span>
        </div>
        <div>
          <span className="tq-read__k">With the sign bit</span>
          <strong className="tq-read__v">{fmt(mean - TRUE_SCORE, 3)}</strong>
          <span className="tq-read__s">off by, on average</span>
        </div>
        <div>
          <span className="tq-read__k">But one draw is off by</span>
          <strong className="tq-read__v is-plain">± {fmt(sd, 3)}</strong>
          <span className="tq-read__s">typically</span>
        </div>
      </div>
    </div>
  )
}
