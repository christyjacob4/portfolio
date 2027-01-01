'use client'

// Small pictures made of numbers. A 28 by 28 image is drawn as a handful of SVG
// paths (runs of equal brightness are merged), so it renders on the server,
// stays sharp at any size, and costs a few DOM nodes instead of 784.

import React, { useMemo } from 'react'
import { palette } from '@/components/story/palette'

const LEVELS = 8

type Mode = 'grey' | 'signed'

function build(values: number[], w: number, h: number, mode: Mode, max: number, neg: number) {
  // key = sign * (100 + level)
  const paths = new Map<number, string>()
  for (let y = 0; y < h; y++) {
    let x = 0
    while (x < w) {
      const v = values[y * w + x] ?? 0
      const a = Math.min(1, (Math.abs(v) / max) * (v < 0 ? neg : 1))
      const level = Math.round(a * LEVELS)
      const sign = mode === 'signed' && v < 0 ? -1 : 1
      const key = level === 0 ? 0 : sign * (100 + level)
      let run = 1
      while (x + run < w) {
        const v2 = values[y * w + x + run] ?? 0
        const a2 = Math.min(1, (Math.abs(v2) / max) * (v2 < 0 ? neg : 1))
        const l2 = Math.round(a2 * LEVELS)
        const s2 = mode === 'signed' && v2 < 0 ? -1 : 1
        const k2 = l2 === 0 ? 0 : s2 * (100 + l2)
        if (k2 !== key) break
        run++
      }
      if (key !== 0) paths.set(key, (paths.get(key) ?? '') + `M${x} ${y}h${run}v1h-${run}z`)
      x += run
    }
  }
  return [...paths.entries()]
}

export function Pix({
  values,
  w = 28,
  h,
  mode = 'grey',
  max = 1,
  neg = 1,
  label,
  className,
  style,
  box = true,
}: {
  values: number[]
  w?: number
  h?: number
  mode?: Mode
  /** The value that gets full brightness. */
  max?: number
  /** In signed mode, how strongly negative values are drawn (1 = as strongly as positive ones). */
  neg?: number
  /** Accessible name. Pictures without one are hidden from screen readers. */
  label?: string
  className?: string
  style?: React.CSSProperties
  /** Draw a faint plate behind the picture. */
  box?: boolean
}) {
  const rows = h ?? Math.ceil(values.length / w)
  const paths = useMemo(() => build(values, w, rows, mode, max, neg), [values, w, rows, mode, max, neg])
  return (
    <svg
      className={className ? `dl-pix ${className}` : 'dl-pix'}
      style={style}
      viewBox={`0 0 ${w} ${rows}`}
      shapeRendering="crispEdges"
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      preserveAspectRatio="xMidYMid meet"
    >
      {box ? <rect width={w} height={rows} fill="rgba(255,255,255,0.035)" /> : null}
      {paths.map(([key, d]) => {
        const level = Math.abs(key) % 100
        const neg = key < 0
        const fill = mode === 'grey' ? palette.ink : neg ? palette.k : palette.q
        return <path key={key} d={d} fill={fill} fillOpacity={(level / LEVELS) * (mode === 'grey' ? 1 : 0.95)} />
      })}
    </svg>
  )
}
