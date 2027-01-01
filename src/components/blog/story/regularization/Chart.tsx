'use client'

// A small line chart drawn at its real pixel width, so its text never shrinks.
// Used by most figures in this post. Not exported to the MDX (see lazy.tsx).

import React from 'react'
import { useWidth } from '@/components/story/util'
import { palette } from '@/components/story/palette'

export type Series = {
  id: string
  label: string
  color: string
  points: readonly (readonly [number, number])[]
  dashed?: boolean
  width?: number
  /** Draw dots on the points. */
  dots?: boolean
  /** Write the label at the end of the line. */
  direct?: boolean
  /** Faint: context, not the subject. */
  faint?: boolean
  /** Only draw the points up to this x (for scrubbers). */
  upTo?: number
}

export type Mark = { x: number; label?: string; color?: string; dashed?: boolean }
export type Band = { from: number; to: number; label?: string; color?: string }

export type ChartProps = {
  series: Series[]
  xDomain: [number, number]
  yDomain: [number, number]
  yLog?: boolean
  xTicks?: { v: number; label?: string }[]
  yTicks?: { v: number; label: string }[]
  xLabel?: string
  yLabel?: string
  height?: number
  marks?: Mark[]
  bands?: Band[]
  /** A horizontal band of healthy values. */
  yBand?: { from: number; to: number; label?: string; side?: 'left' | 'right' }
  /** Horizontal reference line. */
  refY?: { v: number; label: string; color?: string }[]
  ariaLabel: string
  /** Room on the right for direct labels. */
  rightPad?: number
  leftPad?: number
  children?: (s: { x: (v: number) => number; y: (v: number) => number; W: number; H: number }) => React.ReactNode
}

export function Chart({
  series,
  xDomain,
  yDomain,
  yLog,
  xTicks,
  yTicks,
  xLabel,
  yLabel,
  height = 220,
  marks = [],
  bands = [],
  refY = [],
  yBand,
  ariaLabel,
  rightPad = 8,
  leftPad = 44,
  children,
}: ChartProps) {
  const [ref, width] = useWidth<HTMLDivElement>(320)
  const W = Math.min(width, 900)
  const pad = { l: leftPad, r: rightPad, t: yLabel ? 26 : 10, b: xLabel ? 42 : 26 }
  const H = height
  const f = (v: number) => (yLog ? Math.log10(Math.max(v, 1e-300)) : v)
  const [y0, y1] = [f(yDomain[0]), f(yDomain[1])]
  const x = (v: number) => pad.l + ((v - xDomain[0]) / (xDomain[1] - xDomain[0])) * (W - pad.l - pad.r)
  const y = (v: number) => {
    const t = (Math.max(Math.min(f(v), Math.max(y0, y1)), Math.min(y0, y1)) - y0) / (y1 - y0)
    return pad.t + (1 - t) * (H - pad.t - pad.b)
  }
  const endLabels = series
    .filter((s) => s.direct)
    .map((s) => {
      const pts = s.upTo == null ? s.points : s.points.filter((p) => p[0] <= s.upTo!)
      const last = pts[pts.length - 1]
      return { s, y: last ? y(last[1]) : 0 }
    })
    .sort((a, b) => a.y - b.y)
  // push end labels apart so they never overlap
  for (let i = 1; i < endLabels.length; i++) if (endLabels[i].y - endLabels[i - 1].y < 15) endLabels[i].y = endLabels[i - 1].y + 15

  return (
    <div ref={ref} className="rg-chart">
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={ariaLabel} className="rg-chart__svg">
        {bands.map((b, i) => (
          <g key={i}>
            <rect x={x(b.from)} y={pad.t} width={Math.max(0, x(b.to) - x(b.from))} height={H - pad.t - pad.b} fill={b.color ?? 'rgba(255,255,255,0.035)'} />
            {b.label ? (
              <text x={(x(b.from) + x(b.to)) / 2} y={pad.t + 13} fontSize="12" fill={palette.muted} textAnchor="middle">
                {b.label}
              </text>
            ) : null}
          </g>
        ))}
        {yBand ? (
          <g>
            <rect x={pad.l} y={y(yBand.to)} width={W - pad.l - pad.r} height={Math.max(0, y(yBand.from) - y(yBand.to))} fill="rgba(74,222,128,0.08)" />
            {yBand.label ? (
              <text
                x={yBand.side === 'right' ? W - pad.r - 6 : pad.l + 6}
                y={y(yBand.to) + 13}
                fontSize="12"
                fill={palette.accent}
                opacity="0.85"
                textAnchor={yBand.side === 'right' ? 'end' : 'start'}
              >
                {yBand.label}
              </text>
            ) : null}
          </g>
        ) : null}
        {(yTicks ?? []).map((t) => (
          <g key={t.label}>
            <line x1={pad.l} x2={W - pad.r} y1={y(t.v)} y2={y(t.v)} stroke={palette.rule} />
            <text x={pad.l - 6} y={y(t.v) + 4} fontSize="12" fill={palette.muted} textAnchor="end">
              {t.label}
            </text>
          </g>
        ))}
        {(xTicks ?? []).map((t) => (
          <g key={t.v}>
            <line x1={x(t.v)} x2={x(t.v)} y1={H - pad.b} y2={H - pad.b + 4} stroke={palette.ruleStrong} />
            <text x={x(t.v)} y={H - pad.b + 17} fontSize="12" fill={palette.muted} textAnchor="middle">
              {t.label ?? t.v}
            </text>
          </g>
        ))}
        <line x1={pad.l} x2={W - pad.r} y1={H - pad.b} y2={H - pad.b} stroke={palette.ruleStrong} />
        {xLabel ? (
          <text x={(pad.l + W - pad.r) / 2} y={H - 6} fontSize="12" fill={palette.muted} textAnchor="middle">
            {xLabel}
          </text>
        ) : null}
        {yLabel ? (
          <text x={4} y={12} fontSize="12" fill={palette.muted} textAnchor="start">
            {yLabel}
          </text>
        ) : null}
        {refY.map((r) => (
          <g key={r.label}>
            <line x1={pad.l} x2={W - pad.r} y1={y(r.v)} y2={y(r.v)} stroke={r.color ?? palette.ruleStrong} strokeDasharray="4 4" />
            <text x={W - pad.r - 2} y={y(r.v) + 15} fontSize="12" fill={r.color ?? palette.muted} textAnchor="end">
              {r.label}
            </text>
          </g>
        ))}
        {marks.map((m, i) => (
          <g key={i}>
            <line x1={x(m.x)} x2={x(m.x)} y1={pad.t} y2={H - pad.b} stroke={m.color ?? palette.ink} strokeWidth="1.25" strokeDasharray={m.dashed ? '4 3' : undefined} />
            {m.label ? (
              <text x={x(m.x) + (x(m.x) > W - 90 ? -5 : 5)} y={pad.t + 12} fontSize="12" fill={m.color ?? palette.ink} textAnchor={x(m.x) > W - 90 ? 'end' : 'start'}>
                {m.label}
              </text>
            ) : null}
          </g>
        ))}
        {series.map((s) => {
          const pts = s.upTo == null ? s.points : s.points.filter((p) => p[0] <= s.upTo!)
          if (!pts.length) return null
          return (
            <g key={s.id} opacity={s.faint ? 0.55 : 1}>
              <polyline
                points={pts.map((p) => `${x(p[0]).toFixed(1)},${y(p[1]).toFixed(1)}`).join(' ')}
                fill="none"
                stroke={s.color}
                strokeWidth={s.width ?? 2.25}
                strokeDasharray={s.dashed ? '5 4' : undefined}
                strokeLinejoin="round"
                strokeLinecap="round"
              />
              {s.dots
                ? pts.map((p, i) => <circle key={i} cx={x(p[0])} cy={y(p[1])} r="3.2" fill={s.color} />)
                : null}
              {s.upTo != null ? (
                <circle cx={x(pts[pts.length - 1][0])} cy={y(pts[pts.length - 1][1])} r="4" fill={s.color} stroke="#09090b" strokeWidth="1.5" />
              ) : null}
            </g>
          )
        })}
        {endLabels.map(({ s, y: yy }) => (
          <text key={s.id} x={W - pad.r - 4} y={yy - 6} fontSize="12" fontWeight="600" fill={s.color} textAnchor="end" paintOrder="stroke" stroke="#0d0d10" strokeWidth="3">
            {s.label}
          </text>
        ))}
        {children ? children({ x, y, W, H }) : null}
      </svg>
    </div>
  )
}

export function Legend({ items }: { items: { label: string; color: string; dashed?: boolean }[] }) {
  return (
    <ul className="rg-legend">
      {items.map((i) => (
        <li key={i.label}>
          <i style={{ background: i.dashed ? 'transparent' : i.color, borderTop: i.dashed ? `2px dashed ${i.color}` : undefined }} />
          {i.label}
        </li>
      ))}
    </ul>
  )
}
