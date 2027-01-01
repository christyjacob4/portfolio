'use client'

// Act 4: squared error against bits a number, on a log scale, with the
// paper's floor and ceiling.

import React, { useMemo, useState } from 'react'
import { Slider } from '@/components/story/figure'
import { palette } from '@/components/story/palette'
import { useWidth } from '@/components/story/util'
import { fmt } from './example'
import { bellError, bellLevels, evenLevels, lowerBound, upperBound } from './math'

const BITS = [1, 2, 3, 4]

function bestEvenError(bits: number) {
  let be = Infinity
  for (let r = 0.6; r <= 4.5; r += 0.01) be = Math.min(be, bellError(evenLevels(bits, r)))
  return be
}

export function DistortionChart() {
  const [ref, w] = useWidth<HTMLDivElement>(560)
  const [b, setB] = useState(2)
  const data = useMemo(
    () =>
      BITS.map((bits) => ({
        bits,
        lo: lowerBound(bits),
        hi: upperBound(bits),
        lm: bellError(bellLevels(bits)),
        even: bestEvenError(bits),
      })),
    [],
  )
  const height = 260
  const left = 46
  const right = 14
  const top = 12
  const bottom = 30
  const plotW = w - left - right
  const plotH = height - top - bottom
  const yMax = Math.log10(0.8)
  const yMin = Math.log10(0.003)
  const sx = (x: number) => left + ((x - 0.7) / (4.3 - 0.7)) * plotW
  const sy = (v: number) => top + ((yMax - Math.log10(v)) / (yMax - yMin)) * plotH
  const line = (f: (d: (typeof data)[number]) => number) =>
    data.map((d, i) => `${i ? 'L' : 'M'} ${sx(d.bits).toFixed(1)} ${sy(f(d)).toFixed(1)}`).join(' ')
  const cur = data[b - 1]
  const prev = b > 1 ? data[b - 2] : null
  const ticks = [0.5, 0.1, 0.01]
  return (
    <div className="tq-dist">
      <p className="tq-cap tq-dist__legend">
        <span className="tq-leg"><span className="tq-tick" style={{ borderColor: palette.ink, borderTopStyle: 'dashed' }} /> floor: no method can do better</span>
        <span className="tq-leg"><span className="tq-tick" style={{ borderColor: palette.muted, borderTopStyle: 'dashed' }} /> the paper’s ceiling</span>
        <span className="tq-leg"><span className="tq-dot" style={{ background: palette.accent }} /> best levels</span>
        <span className="tq-leg"><span className="tq-dot" style={{ background: palette.v }} /> best evenly spaced levels</span>
      </p>
      <p className="tq-cap tq-dist__axis">Up: squared error, as a share of the key’s squared length (each grid line is ten times smaller). Across: bits per number.</p>
      <div ref={ref} className="tq-bars">
        <svg width={w} height={height} viewBox={`0 0 ${w} ${height}`} role="img" aria-label={`Squared error against bits per number on a log scale. At ${cur.bits} bits the best levels give ${fmt(cur.lm, 4)}, the floor is ${fmt(cur.lo, 4)} and the paper's ceiling is ${fmt(cur.hi, 4)}.`}>
          {ticks.map((t) => (
            <g key={t}>
              <line x1={left} x2={w - right} y1={sy(t)} y2={sy(t)} stroke={palette.rule} />
              <text x={left - 6} y={sy(t) + 4} textAnchor="end" className="tq-axis">
                {t}
              </text>
            </g>
          ))}
          {BITS.map((x) => (
            <text key={x} x={sx(x)} y={height - 10} textAnchor="middle" className="tq-axis">
              {x} {x === 1 ? 'bit' : 'bits'}
            </text>
          ))}
          <rect x={sx(b) - 20} y={top} width={40} height={plotH} fill="rgba(74,222,128,0.07)" />
          <path d={line((d) => d.hi)} fill="none" stroke={palette.muted} strokeWidth={1.5} strokeDasharray="5 4" />
          <path d={line((d) => d.lo)} fill="none" stroke={palette.ink} strokeWidth={1.5} strokeDasharray="5 4" />
          <path d={line((d) => d.even)} fill="none" stroke={palette.v} strokeWidth={1.5} />
          <path d={line((d) => d.lm)} fill="none" stroke={palette.accent} strokeWidth={2} />
          {data.map((d) => (
            <g key={d.bits}>
              <circle cx={sx(d.bits)} cy={sy(d.even)} r={3.5} fill={palette.v} />
              <circle cx={sx(d.bits)} cy={sy(d.lm)} r={d.bits === b ? 6 : 4.5} fill={palette.accent} />
            </g>
          ))}
        </svg>
      </div>
      <Slider label="Bits per number" value={b} min={1} max={4} onChange={setB} />
      <div className="tq-place__read">
        <div>
          <span className="tq-read__k">Error at {b} {b === 1 ? 'bit' : 'bits'}</span>
          <strong className="tq-read__v">{fmt(cur.lm, cur.lm < 0.01 ? 4 : 3)}</strong>
          <span className="tq-read__s">of the vector’s squared length</span>
        </div>
        <div>
          <span className="tq-read__k">Against one bit fewer</span>
          <strong className="tq-read__v is-plain">{prev ? `÷ ${fmt(prev.lm / cur.lm, 1)}` : 'n/a'}</strong>
          <span className="tq-read__s">{prev ? 'the error falls by this factor' : 'this is the first bit'}</span>
        </div>
        <div>
          <span className="tq-read__k">Above the floor</span>
          <strong className="tq-read__v is-plain">× {fmt(cur.lm / cur.lo, 2)}</strong>
          <span className="tq-read__s">the paper proves at most × 2.72</span>
        </div>
      </div>
    </div>
  )
}
