'use client'

// A small line chart drawn at its real width, so its text never shrinks.
// Shared by the figures of this post (not a figure itself).

import React from 'react'
import { palette } from '@/components/story/palette'
import { useWidth } from '@/components/story/util'

export interface ChartSeries {
  id: string
  label: string
  color: string
  /** [x, y] pairs. */
  points: [number, number][]
  dash?: string
  width?: number
  dots?: boolean
  /** Put the label at the end of the line. */
  endLabel?: 'above' | 'below' | 'right' | 'left'
  opacity?: number
}

export interface ChartBand {
  from: number
  to: number
  label?: string
  color?: string
}

export interface ChartProps {
  series: ChartSeries[]
  xDomain: [number, number]
  yDomain: [number, number]
  xLog?: boolean
  yLog?: boolean
  xTicks: { v: number; label?: string }[]
  yTicks: { v: number; label?: string }[]
  xLabel?: string
  yLabel?: string
  /** A vertical marker, for the reader's current value. */
  marker?: { x: number; label?: string; color?: string }
  /** A horizontal reference line. */
  hline?: { y: number; label: string; color?: string }
  bands?: ChartBand[]
  height?: number
  maxWidth?: number
  aria: string
  /** Extra marks drawn in data coordinates, e.g. a dot. */
  dotsAt?: { x: number; y: number; color: string; r?: number; label?: string }[]
  /** Left padding (room for tick labels). */
  padLeft?: number
}

export function Chart(p: ChartProps) {
  const [box, width] = useWidth<HTMLDivElement>(320)
  const W = Math.min(width, p.maxWidth ?? 860)
  const H = p.height ?? 220
  const pad = { l: p.padLeft ?? 44, r: 14, t: 12, b: p.xLabel ? 44 : 28 }
  const tx = (x: number) => (p.xLog ? Math.log10(x) : x)
  const ty = (y: number) => (p.yLog ? Math.log10(Math.max(y, 1e-12)) : y)
  const [x0, x1] = [tx(p.xDomain[0]), tx(p.xDomain[1])]
  const [y0, y1] = [ty(p.yDomain[0]), ty(p.yDomain[1])]
  const X = (x: number) => pad.l + ((tx(x) - x0) / (x1 - x0)) * (W - pad.l - pad.r)
  const Y = (y: number) => {
    const v = Math.max(y0, Math.min(y1, ty(y)))
    return pad.t + (1 - (v - y0) / (y1 - y0)) * (H - pad.t - pad.b)
  }
  return (
    <div ref={box} className="op-chart">
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={p.aria}>
        {(p.bands ?? []).map((b, i) => (
          <g key={i}>
            <rect x={X(b.from)} y={pad.t} width={Math.max(0, X(b.to) - X(b.from))} height={H - pad.t - pad.b} fill={b.color ?? 'rgba(239,106,79,0.09)'} />
            {b.label ? (
              <text x={(X(b.from) + X(b.to)) / 2} y={pad.t + 14} fontSize="12" textAnchor="middle" fill={palette.warn}>
                {b.label}
              </text>
            ) : null}
          </g>
        ))}
        {p.yTicks.map((t) => (
          <g key={`y${t.v}`}>
            <line x1={pad.l} x2={W - pad.r} y1={Y(t.v)} y2={Y(t.v)} stroke={palette.rule} />
            <text x={pad.l - 6} y={Y(t.v) + 4} fontSize="12" fill={palette.muted} textAnchor="end">
              {t.label ?? t.v}
            </text>
          </g>
        ))}
        {p.xTicks.map((t) => (
          <g key={`x${t.v}`}>
            <line x1={X(t.v)} x2={X(t.v)} y1={H - pad.b} y2={H - pad.b + 4} stroke={palette.ruleStrong} />
            <text x={X(t.v)} y={H - pad.b + 17} fontSize="12" fill={palette.muted} textAnchor="middle">
              {t.label ?? t.v}
            </text>
          </g>
        ))}
        <line x1={pad.l} x2={W - pad.r} y1={H - pad.b} y2={H - pad.b} stroke={palette.ruleStrong} />
        {p.xLabel ? (
          <text x={(pad.l + W - pad.r) / 2} y={H - 6} fontSize="12" fill={palette.text} textAnchor="middle">
            {p.xLabel}
          </text>
        ) : null}
        {p.hline ? (
          <g>
            <line x1={pad.l} x2={W - pad.r} y1={Y(p.hline.y)} y2={Y(p.hline.y)} stroke={p.hline.color ?? palette.muted} strokeDasharray="4 4" />
            <text x={W - pad.r - 4} y={Y(p.hline.y) - 5} fontSize="12" fill={p.hline.color ?? palette.muted} textAnchor="end">
              {p.hline.label}
            </text>
          </g>
        ) : null}
        {p.series.map((s) => {
          const pts = s.points.filter((q) => Number.isFinite(q[0]) && Number.isFinite(q[1]))
          if (!pts.length) return null
          const last = pts[pts.length - 1]
          const lx = X(last[0])
          const ly = Y(last[1])
          const pos = s.endLabel
          return (
            <g key={s.id} opacity={s.opacity ?? 1}>
              <polyline points={pts.map((q) => `${X(q[0]).toFixed(1)},${Y(q[1]).toFixed(1)}`).join(' ')} fill="none" stroke={s.color} strokeWidth={s.width ?? 2} strokeDasharray={s.dash} strokeLinejoin="round" />
              {s.dots ? pts.map((q, i) => <circle key={i} cx={X(q[0])} cy={Y(q[1])} r="3" fill={s.color} />) : null}
              {pos ? (
                <text
                  x={pos === 'right' ? lx + 6 : pos === 'left' ? lx - 6 : lx}
                  y={pos === 'above' ? ly - 8 : pos === 'below' ? ly + 16 : ly + 4}
                  fontSize="12"
                  fill={s.color}
                  textAnchor={pos === 'right' ? 'start' : pos === 'left' ? 'end' : 'end'}
                >
                  {s.label}
                </text>
              ) : null}
            </g>
          )
        })}
        {(p.dotsAt ?? []).map((d, i) => (
          <g key={i}>
            <circle cx={X(d.x)} cy={Y(d.y)} r={d.r ?? 4.5} fill={d.color === 'none' ? 'none' : d.color} stroke={d.color === 'none' ? palette.ink : undefined} strokeWidth={d.color === 'none' ? 2 : undefined} />
            {d.label ? (
              <text x={X(d.x)} y={Y(d.y) - 9} fontSize="12" fill={d.color} textAnchor="middle">
                {d.label}
              </text>
            ) : null}
          </g>
        ))}
        {p.marker ? (
          <g>
            <line x1={X(p.marker.x)} x2={X(p.marker.x)} y1={pad.t} y2={H - pad.b} stroke={p.marker.color ?? palette.ink} strokeWidth="1.5" />
            {p.marker.label ? (
              <text x={X(p.marker.x) + (X(p.marker.x) > W * 0.7 ? -6 : 6)} y={pad.t + 12} fontSize="12" fill={p.marker.color ?? palette.ink} textAnchor={X(p.marker.x) > W * 0.7 ? 'end' : 'start'}>
                {p.marker.label}
              </text>
            ) : null}
          </g>
        ) : null}
      </svg>
    </div>
  )
}
