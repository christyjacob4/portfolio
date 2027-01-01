'use client'

// Act 6: the reader draws the step size they would use over training, then sees the usual answer
// (a short warm-up, then a cosine down to nearly zero) laid over it.

import React, { useRef, useState } from 'react'
import { palette, withAlpha } from '@/components/story/palette'
import { cx, useWidth } from '@/components/story/util'
import { warmCosine } from './example'

const BINS = 25
const TOTAL = 4690 // steps in five epochs of the digit network
const WARM = 200

export function DrawSchedule() {
  const [vals, setVals] = useState<(number | null)[]>(() => Array(BINS).fill(null))
  const [cursor, setCursor] = useState(0)
  const [show, setShow] = useState(false)
  const [focused, setFocused] = useState(false)
  const [box, width] = useWidth<HTMLDivElement>(320)
  const svgRef = useRef<SVGSVGElement>(null)
  const drawing = useRef(false)
  const W = Math.min(width, 860)
  const H = 250
  const pad = { l: 40, r: 12, t: 14, b: 40 }
  const pw = W - pad.l - pad.r
  const ph = H - pad.t - pad.b
  const bw = pw / BINS
  const X = (s: number) => pad.l + (s / TOTAL) * pw
  const Y = (v: number) => pad.t + (1 - v) * ph

  const paint = (e: React.PointerEvent) => {
    const r = svgRef.current!.getBoundingClientRect()
    const px = ((e.clientX - r.left) / r.width) * W
    const py = ((e.clientY - r.top) / r.height) * H
    const bin = Math.max(0, Math.min(BINS - 1, Math.floor((px - pad.l) / bw)))
    const v = Math.max(0.02, Math.min(1, Math.round((1 - (py - pad.t) / ph) * 20) / 20))
    setVals((a) => a.map((x, i) => (i === bin ? v : x)))
    setCursor(bin)
  }
  const key = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault()
      setCursor((c) => Math.min(BINS - 1, c + 1))
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault()
      setCursor((c) => Math.max(0, c - 1))
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault()
      const d = e.key === 'ArrowUp' ? 0.05 : -0.05
      setVals((a) => a.map((x, i) => (i === cursor ? Math.max(0.02, Math.min(1, Math.round(((x ?? 0.5) + d) * 20) / 20)) : x)))
    }
  }
  const drawn = vals.filter((v) => v != null).length
  const peakBin = vals.reduce<number>((best, v, i) => (v != null && (best < 0 || v > (vals[best] ?? 0)) ? i : best), -1)
  const std = Array.from({ length: 240 }, (_, i) => {
    const s = (i / 239) * (TOTAL - 1)
    return [X(s), Y(warmCosine(s, TOTAL, WARM))] as const
  })
  return (
    <div className="op-draw">
      <div ref={box}>
        <svg
          ref={svgRef}
          width={W}
          height={H}
          viewBox={`0 0 ${W} ${H}`}
          className="op-draw__svg"
          tabIndex={0}
          role="application"
          aria-label="Drawing area for the step size over training. Drag across it to draw, or use the left and right arrow keys to pick a column and the up and down arrow keys to set its height."
          onPointerDown={(e) => {
            drawing.current = true
            svgRef.current?.setPointerCapture(e.pointerId)
            paint(e)
          }}
          onPointerMove={(e) => drawing.current && paint(e)}
          onPointerUp={() => (drawing.current = false)}
          onPointerCancel={() => (drawing.current = false)}
          onKeyDown={key}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
        >
          <rect x={pad.l} y={pad.t} width={pw} height={ph} fill="rgba(255,255,255,0.02)" stroke={palette.rule} />
          {[0, 0.5, 1].map((v) => (
            <g key={v}>
              <line x1={pad.l} x2={W - pad.r} y1={Y(v)} y2={Y(v)} stroke={palette.rule} />
              <text x={pad.l - 6} y={Y(v) + 4} fontSize="12" fill={palette.muted} textAnchor="end">
                {v === 1 ? 'peak' : v === 0 ? '0' : '½'}
              </text>
            </g>
          ))}
          {[0, 1, 2, 3, 4, 5].map((e) => (
            <text key={e} x={X((e / 5) * TOTAL)} y={H - pad.b + 16} fontSize="12" fill={palette.muted} textAnchor="middle">
              {e}
            </text>
          ))}
          <text x={pad.l + pw / 2} y={H - 6} fontSize="12" fill={palette.text} textAnchor="middle">
            epochs of training
          </text>
          {drawn === 0 ? (
            <text x={pad.l + pw / 2} y={pad.t + ph / 2} fontSize="14" fill={palette.muted} textAnchor="middle">
              Drag here to draw
            </text>
          ) : null}
          {drawn === 0 ? (
            <text x={pad.l + pw / 2} y={pad.t + ph / 2 + 20} fontSize="12" fill={palette.muted} textAnchor="middle">
              or Tab here and use the arrow keys
            </text>
          ) : null}
          {vals.map((v, i) =>
            v != null ? <rect key={i} x={pad.l + i * bw + 1} y={Y(v)} width={bw - 2} height={Y(0) - Y(v)} fill={withAlpha(palette.q, 0.55)} /> : null,
          )}
          {drawn > 0 || focused ? <rect x={pad.l + cursor * bw} y={pad.t} width={bw} height={ph} fill="none" stroke={palette.ink} strokeOpacity="0.4" strokeDasharray="3 3" /> : null}
          {show ? (
            <g>
              <polyline points={std.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ')} fill="none" stroke={palette.accent} strokeWidth="3" />
              <text x={X(WARM) + 6} y={Y(1) - 8} fontSize="12" fill={palette.accent}>
                warm-up, then cosine down
              </text>
            </g>
          ) : null}
        </svg>
      </div>
      <div className="op-controls">
        <button type="button" className="op-btn op-btn--go" disabled={drawn === 0} onClick={() => setShow(true)}>
          Show the usual answer
        </button>
        <button
          type="button"
          className="op-btn"
          onClick={() => {
            setVals(Array(BINS).fill(null))
            setShow(false)
          }}
        >
          Clear
        </button>
      </div>
      <p className="op-note">With a keyboard: Tab to the chart, then left and right pick one of 25 columns and up and down set its height.</p>
      <ul className="op-legend">
        <li>
          <i className="op-key" style={{ background: withAlpha(palette.q, 0.7) }} /> your schedule
        </li>
        {show ? (
          <li>
            <i className="op-key" style={{ background: palette.accent }} /> warm-up over the first {WARM} steps, then cosine to zero
          </li>
        ) : null}
      </ul>
      {show && peakBin >= 0 ? (
        <p className={cx('op-note')} aria-live="polite">
          Your tallest bar is in epoch {(((peakBin + 0.5) / BINS) * 5).toFixed(1)}. The usual schedule peaks at the end of the first {WARM} steps, which is {((WARM / TOTAL) * 100).toFixed(0)}% of the way in.
        </p>
      ) : null}
    </div>
  )
}
