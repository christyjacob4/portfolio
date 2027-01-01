'use client'

// A small grid of numbers drawn as a heat map. Used by most figures in this post.

import React, { useEffect, useRef, useState } from 'react'
import { divergingFill, palette, weightFill } from '@/components/story/palette'
import { cx } from '@/components/story/util'

/** Page colour under a cell (the plate is a faint white over the page). */
const UNDER: [number, number, number] = [14, 14, 17]

function channel(c: number) {
  const x = c / 255
  return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4)
}

function luminance([r, g, b]: number[]) {
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b)
}

function rgbOf(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

/** Light or dark text, whichever reads better on a cell filled with `hex` at opacity `a`. */
function inkFor(hex: string, a: number): string {
  const c = rgbOf(hex)
  const mixed = c.map((v, i) => v * a + UNDER[i] * (1 - a))
  const lb = luminance(mixed)
  const contrast = (t: string) => {
    const lt = luminance(rgbOf(t))
    return (Math.max(lb, lt) + 0.05) / (Math.min(lb, lt) + 0.05)
  }
  // Pure white and black: the best worst case (about 4.6:1) for cells of middle brightness.
  const light = '#ffffff'
  const dark = '#000000'
  return contrast(light) >= contrast(dark) ? light : dark
}

export function HeatGrid({
  m,
  signed = false,
  numbers = true,
  size = 'md',
  label,
  max,
  mark,
  onCell,
  frozen = false,
}: {
  m: number[][]
  /** Values can be negative: draw with the two-sided scale. */
  signed?: boolean
  numbers?: boolean
  size?: 'xs' | 'sm' | 'md'
  /** Accessible name. */
  label: string
  /** Value that gets the strongest colour (defaults to the largest absolute value). */
  max?: number
  /** One cell to ring: [row, column]. */
  mark?: [number, number] | null
  /** Makes each cell a button; called with (row, column). */
  onCell?: (r: number, c: number) => void
  /** Draw in grey, as a frozen matrix. */
  frozen?: boolean
}) {
  const hi = max ?? Math.max(1e-9, ...m.flat().map((x) => Math.abs(x)))
  return (
    <div
      className={cx('lr-grid', `lr-grid--${size}`, frozen && 'is-frozen')}
      style={{ gridTemplateColumns: `repeat(${m[0].length}, 1fr)` }}
      role={onCell ? 'group' : 'img'}
      aria-label={label}
    >
      {m.map((row, r) =>
        row.map((v, c) => {
          const w = Math.abs(v) / hi
          const bg = frozen
            ? `rgba(196, 192, 186, ${0.05 + w * 0.2})`
            : signed
              ? divergingFill(v / hi)
              : weightFill(w)
          const fg = frozen
            ? palette.muted
            : signed
              ? inkFor(v < 0 ? palette.k : palette.q, 0.08 + Math.min(1, Math.abs(v / hi)) * 0.82)
              : inkFor(palette.accent, 0.06 + Math.min(1, w) * 0.86)
          const isMark = mark && mark[0] === r && mark[1] === c
          const cls = cx('lr-grid__cell', isMark && 'is-mark', v === 0 && 'is-zero')
          const content = numbers ? v : null
          return onCell ? (
            <button
              key={`${r}-${c}`}
              type="button"
              className={cls}
              style={{ background: bg, color: fg }}
              onClick={() => onCell(r, c)}
              aria-label={`Row ${r + 1}, column ${c + 1}: ${v}`}
            >
              {content}
            </button>
          ) : (
            <span key={`${r}-${c}`} className={cls} style={{ background: bg, color: fg }}>
              {content}
            </span>
          )
        }),
      )}
    </div>
  )
}

/** A column or row of numbers drawn as cells. */
export function Strip({
  values,
  vertical = false,
  color,
  label,
}: {
  values: number[]
  vertical?: boolean
  color: string
  label: string
}) {
  return (
    <div
      className={cx('lr-strip', vertical && 'is-vertical')}
      role="img"
      aria-label={`${label}: ${values.join(', ')}`}
      style={{ ['--c' as string]: color }}
    >
      {values.map((v, i) => (
        <span key={i}>{v}</span>
      ))}
    </div>
  )
}

/** Width of an element in pixels (a fallback until it is measured), so a chart can draw its text at a fixed size. */
export function useWidth<T extends HTMLElement>(fallback: number) {
  const ref = useRef<T>(null)
  const [w, setW] = useState(fallback)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const set = () => setW(Math.max(220, Math.round(el.getBoundingClientRect().width)))
    set()
    const ro = new ResizeObserver(set)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return [ref, w] as const
}
