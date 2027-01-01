'use client'

// Pieces several figures share: probability bars over the six example replies,
// a reply card, and a small line chart that draws at its real pixel size.

import React from 'react'
import { palette } from '@/components/story/palette'
import { cx, useWidth } from '@/components/story/util'
import { ORDER, REPLY, type Reply, type ReplyId } from './example'

/** Colour for a reply's bar: useful replies green, the scorer's blind spot red, the rest grey. */
export function replyColour(id: ReplyId): string {
  if (id === 'X' || id === 'U') return palette.accent
  if (id === 'H') return palette.warn
  return 'rgba(196, 192, 186, 0.45)'
}

/**
 * One row per reply: name, a bar for how likely the policy is to write it, and
 * the percentage. An optional tick on each bar marks where it started.
 */
export function ProbRows({
  values,
  ghost,
  label,
  emphasis,
}: {
  values: number[]
  ghost?: number[]
  label: string
  emphasis?: ReplyId
}) {
  const top = Math.max(0.5, ...values, ...(ghost ?? []))
  const scale = Math.ceil(top * 10) / 10
  return (
    <div
      className="rf rf-prob"
      role="img"
      aria-label={`${label}: ${ORDER.map((id, i) => `${REPLY[id].name} ${Math.round(values[i] * 100)}%`).join(', ')}`}
    >
      {ORDER.map((id, i) => (
        <div key={id} className={cx('rf-prob__row', emphasis === id && 'is-emph')}>
          <span className="rf-prob__name">{REPLY[id].name}</span>
          <span className="rf-prob__track">
            <span
              className="rf-prob__bar"
              style={{ width: `${(values[i] / scale) * 100}%`, background: replyColour(id) }}
            />
            {ghost ? (
              <span className="rf-prob__ghost" style={{ left: `${(ghost[i] / scale) * 100}%` }} />
            ) : null}
          </span>
          <span className="rf-prob__pct">{Math.round(values[i] * 100)}%</span>
        </div>
      ))}
    </div>
  )
}

/** A reply shown as a small card: its text, with code in monospace. */
export function ReplyText({ reply }: { reply: Reply }) {
  return (
    <div className="rf rf-reply">
      {reply.lines.map((l, i) =>
        l.code ? (
          <span key={i} className="rf-reply__code">
            {l.text}
          </span>
        ) : (
          <p key={i} className="rf-reply__text">
            {l.text}
          </p>
        ),
      )}
    </div>
  )
}

export type Series = {
  xs: number[]
  ys: number[]
  color: string
  dash?: string
  /** Text drawn near the last point, inside the plot. */
  label?: string
  labelAt?: 'start' | 'end'
  labelDy?: number
  width?: number
}

/**
 * A small line chart drawn at its real size, so its text never shrinks.
 * Labels stay inside the plot. `marker` is an x value drawn as a dot on each series.
 */
export function LineChart({
  series,
  x,
  y,
  marker,
  xLabel,
  yLabel,
  height = 120,
  xTicks,
  yTicks,
  bands,
  label,
}: {
  series: Series[]
  x: [number, number]
  y: [number, number]
  marker?: number
  xLabel?: string
  yLabel?: string
  height?: number
  xTicks?: { v: number; text: string }[]
  yTicks?: { v: number; text: string }[]
  /** Vertical dotted guides, with a short label each. */
  bands?: { v: number; text: string }[]
  label: string
}) {
  const [ref, w] = useWidth<HTMLDivElement>(300)
  const padL = 40
  const padR = 10
  const padT = 10
  const padB = xLabel ? 42 : 22
  const iw = Math.max(60, w - padL - padR)
  const ih = height - padT - padB
  const sx = (v: number) => padL + ((v - x[0]) / (x[1] - x[0])) * iw
  const sy = (v: number) => padT + (1 - (v - y[0]) / (y[1] - y[0])) * ih
  const path = (s: Series) =>
    s.xs.map((xv, i) => `${i ? 'L' : 'M'}${sx(xv).toFixed(1)},${sy(s.ys[i]).toFixed(1)}`).join(' ')
  const at = (s: Series, xv: number) => {
    // y of the series at x = xv, by linear interpolation
    for (let i = 1; i < s.xs.length; i++) {
      if (xv <= s.xs[i]) {
        const t = (xv - s.xs[i - 1]) / (s.xs[i] - s.xs[i - 1] || 1)
        return s.ys[i - 1] + t * (s.ys[i] - s.ys[i - 1])
      }
    }
    return s.ys[s.ys.length - 1]
  }
  return (
    <div ref={ref} className="rf rf-chart">
      <svg width={w} height={height} role="img" aria-label={label}>
        {yTicks?.map((t) => (
          <g key={t.v}>
            <line x1={padL} x2={padL + iw} y1={sy(t.v)} y2={sy(t.v)} stroke={palette.rule} />
            <text x={padL - 6} y={sy(t.v) + 4} textAnchor="end" className="rf-chart__tick">
              {t.text}
            </text>
          </g>
        ))}
        {xTicks?.map((t) => (
          <text
            key={t.v}
            x={sx(t.v)}
            y={height - padB + 15}
            textAnchor={t.v <= x[0] ? 'start' : t.v >= x[1] ? 'end' : 'middle'}
            className="rf-chart__tick"
          >
            {t.text}
          </text>
        ))}
        {bands?.map((b) => (
          <g key={b.v}>
            <line
              x1={sx(b.v)}
              x2={sx(b.v)}
              y1={padT}
              y2={padT + ih}
              stroke={palette.ruleStrong}
              strokeDasharray="3 4"
            />
            <text x={sx(b.v) + 4} y={padT + 11} className="rf-chart__tick">
              {b.text}
            </text>
          </g>
        ))}
        <line x1={padL} x2={padL + iw} y1={padT + ih} y2={padT + ih} stroke={palette.ruleStrong} />
        <line x1={padL} x2={padL} y1={padT} y2={padT + ih} stroke={palette.ruleStrong} />
        {series.map((s, i) => (
          <g key={i}>
            <path
              d={path(s)}
              fill="none"
              stroke={s.color}
              strokeWidth={s.width ?? 2.5}
              strokeDasharray={s.dash}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {s.label ? (
              <text
                x={s.labelAt === 'start' ? sx(s.xs[0]) + 6 : sx(s.xs[s.xs.length - 1]) - 6}
                y={sy(s.labelAt === 'start' ? s.ys[0] : s.ys[s.ys.length - 1]) + (s.labelDy ?? -8)}
                textAnchor={s.labelAt === 'start' ? 'start' : 'end'}
                className="rf-chart__label"
                fill={s.color}
              >
                {s.label}
              </text>
            ) : null}
            {marker !== undefined ? (
              <circle
                cx={sx(marker)}
                cy={sy(at(s, marker))}
                r={5}
                fill={s.color}
                stroke="hsl(240 10% 3.9%)"
                strokeWidth={2}
              />
            ) : null}
          </g>
        ))}
        {xLabel ? (
          <text x={padL + iw / 2} y={height - 4} textAnchor="middle" className="rf-chart__axis">
            {xLabel}
          </text>
        ) : null}
        {yLabel ? (
          <text x={padL + 6} y={padT + 11} className="rf-chart__axis">
            {yLabel}
          </text>
        ) : null}
      </svg>
    </div>
  )
}
