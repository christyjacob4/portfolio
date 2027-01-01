'use client'

// Small drawing helpers shared by the figures: a row of 128 bars (one per
// number in a vector), and a histogram. SVG is used for marks and for axis
// labels drawn at their real size (the width is measured, never scaled).

import React from 'react'
import { palette } from '@/components/story/palette'
import { useWidth } from '@/components/story/util'

const AXIS_W = 40

/**
 * One bar per number of a vector, from a zero line. `overlay` draws a second
 * vector as short ticks (for example the snapped values), `levels` draws the
 * grid the numbers are snapped to as faint lines.
 */
export function CoordBars({
  values,
  range,
  height = 124,
  color = palette.k,
  overlay,
  overlayColor = palette.ink,
  levels,
  errors,
  label,
  marks,
}: {
  values: ArrayLike<number>
  /** The plot shows -range to +range. */
  range: number
  height?: number
  color?: string
  overlay?: ArrayLike<number> | null
  overlayColor?: string
  levels?: number[]
  /** Draw the gap between values and overlay in the warning colour. */
  errors?: boolean
  label: string
  /** Indices to call out with a small marker under the plot. */
  marks?: number[]
}) {
  const [ref, w] = useWidth<HTMLDivElement>(560)
  const n = values.length
  const plotW = Math.max(120, w - AXIS_W)
  const step = plotW / n
  const barW = Math.max(1.2, step * 0.7)
  const mid = height / 2
  const sy = (v: number) => mid - (Math.max(-range, Math.min(range, v)) / range) * (mid - 6)
  const H = height + (marks?.length ? 14 : 0)
  const ticks = [range, 0, -range]
  return (
    <div ref={ref} className="tq-bars">
      <svg width={w} height={H} viewBox={`0 0 ${w} ${H}`} role="img" aria-label={label}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={AXIS_W} x2={w} y1={sy(t)} y2={sy(t)} stroke={t === 0 ? palette.ruleStrong : palette.rule} strokeWidth={1} />
            <text x={AXIS_W - 6} y={sy(t) + 4} textAnchor="end" className="tq-axis">
              {t > 0 ? `+${t}` : t < 0 ? `−${-t}` : '0'}
            </text>
          </g>
        ))}
        {levels?.map((l, i) => (
          <line key={i} x1={AXIS_W} x2={w} y1={sy(l)} y2={sy(l)} stroke={palette.ruleStrong} strokeWidth={1} strokeDasharray="2 3" />
        ))}
        {Array.from({ length: n }, (_, i) => {
          const x = AXIS_W + i * step + (step - barW) / 2
          const v = values[i]
          const y = sy(v)
          return <rect key={i} x={x} y={Math.min(y, mid)} width={barW} height={Math.max(0.8, Math.abs(y - mid))} fill={color} opacity={errors ? 0.5 : overlay ? 0.55 : 0.95} />
        })}
        {overlay
          ? Array.from({ length: n }, (_, i) => {
              const x = AXIS_W + i * step + (step - barW) / 2
              const y = sy(overlay[i])
              return (
                <g key={i}>
                  {errors ? (
                    <line x1={x + barW / 2} x2={x + barW / 2} y1={sy(values[i])} y2={y} stroke={palette.warn} strokeWidth={Math.max(1.8, barW)} />
                  ) : null}
                  <line x1={x - 0.5} x2={x + barW + 0.5} y1={y} y2={y} stroke={overlayColor} strokeWidth={errors ? 1.5 : 2} />
                </g>
              )
            })
          : null}
        {marks?.map((i) => (
          <path key={i} d={`M ${AXIS_W + i * step + step / 2} ${height + 2} l -4 8 h 8 z`} fill={palette.muted} />
        ))}
      </svg>
    </div>
  )
}

/** Counts of `values` in bins of width `bin` from -range to range. */
export function histogram(values: ArrayLike<number>, range: number, bin: number) {
  const nb = Math.round((2 * range) / bin)
  const c = new Array(nb).fill(0)
  for (let i = 0; i < values.length; i++) {
    const k = Math.floor((values[i] + range) / bin)
    c[Math.max(0, Math.min(nb - 1, k))]++
  }
  return c
}

/**
 * A histogram of coordinates with an optional curve drawn over it (the bell
 * curve the rotated numbers should follow), counts out of the vector's size.
 */
export function Histogram({
  values,
  range = 8,
  bin = 0.5,
  maxCount,
  color,
  curve,
  label,
  height = 132,
}: {
  values: ArrayLike<number>
  range?: number
  bin?: number
  maxCount: number
  color: string
  curve?: (x: number) => number
  label: string
  height?: number
}) {
  const [ref, w] = useWidth<HTMLDivElement>(300)
  const counts = histogram(values, range, bin)
  const left = 26
  const bottom = 20
  const plotW = w - left - 4
  const plotH = height - bottom - 6
  const bw = plotW / counts.length
  const sy = (c: number) => 4 + plotH - (c / maxCount) * plotH
  const sx = (x: number) => left + ((x + range) / (2 * range)) * plotW
  const xs = [-range, -range / 2, 0, range / 2, range]
  let d = ''
  if (curve) {
    for (let i = 0; i <= 120; i++) {
      const x = -range + (2 * range * i) / 120
      d += `${i ? 'L' : 'M'} ${sx(x).toFixed(1)} ${sy(curve(x) * values.length * bin).toFixed(1)} `
    }
  }
  return (
    <div ref={ref} className="tq-bars">
      <svg width={w} height={height} viewBox={`0 0 ${w} ${height}`} role="img" aria-label={label}>
        <line x1={left} x2={w - 4} y1={4 + plotH} y2={4 + plotH} stroke={palette.ruleStrong} />
        {[0, maxCount / 2, maxCount].map((c) => (
          <text key={c} x={left - 5} y={sy(c) + 4} textAnchor="end" className="tq-axis">
            {Math.round(c)}
          </text>
        ))}
        {counts.map((c, i) => (
          <rect key={i} x={left + i * bw + 1} y={c > 0 ? Math.min(sy(c), 4 + plotH - 3) : sy(c)} width={Math.max(1, bw - 2)} height={c > 0 ? Math.max(3, 4 + plotH - sy(c)) : 0} fill={color} opacity={0.85} rx={1} />
        ))}
        {curve ? <path d={d} fill="none" stroke={palette.ink} strokeWidth={1.6} strokeDasharray="4 3" /> : null}
        {xs.map((x) => (
          <text key={x} x={sx(x)} y={height - 4} textAnchor={x === range ? 'end' : x === -range ? 'start' : 'middle'} className="tq-axis">
            {x > 0 ? `+${x}` : x < 0 ? `−${-x}` : '0'}
          </text>
        ))}
      </svg>
    </div>
  )
}
