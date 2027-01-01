'use client'

// Act 3: where to put the levels. A bell curve and draggable levels, then the
// Lloyd-Max loop that finds the best places from any start.

import React, { useMemo, useRef, useState } from 'react'
import { palette } from '@/components/story/palette'
import { cx, useWidth } from '@/components/story/util'
import { bellError, bellLevels, boundariesOf, evenLevels, lloydStep, pdf } from './math'
import { fmt } from './example'

const X = 3.6
const BITS = 3

/** The evenly spaced levels with the smallest error, found by search. */
function bestEvenReach() {
  let best = 2
  let be = Infinity
  for (let r = 1.2; r <= 4; r += 0.01) {
    const e = bellError(evenLevels(BITS, r))
    if (e < be) {
      be = e
      best = r
    }
  }
  return best
}
let evenReachCache = 0
export const bestEven = () => (evenReachCache ||= bestEvenReach())
const half = (l: number[]) => l.slice(l.length / 2)
const mirror = (pos: number[]) => [...pos.map((x) => -x).reverse(), ...pos]

type PlotProps = {
  levels: number[]
  ghost?: number[]
  bounds?: boolean
  errorCurve?: boolean
  handles?: { onMove: (i: number, v: number) => void }
  height?: number
  label: string
}

function BellPlot({ levels, ghost, bounds, errorCurve, handles, height = 210, label }: PlotProps) {
  const [ref, w] = useWidth<HTMLDivElement>(560)
  const svgRef = useRef<SVGSVGElement>(null)
  const drag = useRef<number | null>(null)
  const left = 8
  const bottom = 26
  const plotW = w - left - 8
  const plotH = height - bottom - 10
  const sx = (x: number) => left + ((x + X) / (2 * X)) * plotW
  const sy = (y: number) => 6 + plotH - y * (plotH / 0.44)
  const sorted = [...levels].sort((a, b) => a - b)
  const bnd = boundariesOf(sorted)
  const n = 140
  let area = ''
  let errLine = ''
  const near = (x: number) => {
    let b = sorted[0]
    for (const c of sorted) if (Math.abs(x - c) < Math.abs(x - b)) b = c
    return b
  }
  for (let i = 0; i <= n; i++) {
    const x = -X + (2 * X * i) / n
    area += `${i ? 'L' : 'M'} ${sx(x).toFixed(1)} ${sy(pdf(x)).toFixed(1)} `
    const e = (x - near(x)) ** 2 * pdf(x) * 3
    errLine += `${i ? 'L' : 'M'} ${sx(x).toFixed(1)} ${sy(e).toFixed(1)} `
  }
  const pos = half(sorted)
  const toX = (clientX: number) => {
    const r = svgRef.current!.getBoundingClientRect()
    return ((clientX - r.left - left) / plotW) * 2 * X - X
  }
  const move = (i: number, v: number) => handles?.onMove(i, v)
  return (
    <div ref={ref} className="tq-bars">
      <svg
        ref={svgRef}
        width={w}
        height={height}
        viewBox={`0 0 ${w} ${height}`}
        role="group"
        aria-label={label}
        onPointerMove={(e) => {
          if (drag.current !== null && handles) move(drag.current, toX(e.clientX))
        }}
        onPointerUp={() => (drag.current = null)}
        onPointerLeave={() => (drag.current = null)}
        style={{ touchAction: handles ? 'pan-y' : undefined }}
      >
        <path d={`${area} L ${sx(X)} ${sy(0)} L ${sx(-X)} ${sy(0)} Z`} fill="rgba(255,255,255,0.05)" />
        <path d={area} fill="none" stroke={palette.text} strokeWidth={1.5} />
        {errorCurve ? <path d={errLine} fill="none" stroke={palette.warn} strokeWidth={1.8} /> : null}
        <line x1={left} x2={w - 8} y1={sy(0)} y2={sy(0)} stroke={palette.ruleStrong} />
        {bounds
          ? bnd.slice(1, -1).map((b, i) => (
              <line key={i} x1={sx(b)} x2={sx(b)} y1={6} y2={sy(0)} stroke={palette.muted} strokeDasharray="3 3" />
            ))
          : null}
        {ghost?.map((g, i) => {
          const c = levels[i]
          return Math.abs(g - c) > 0.005 ? (
            <g key={i}>
              <line x1={sx(g)} x2={sx(c)} y1={sy(0) + 8} y2={sy(0) + 8} stroke={palette.ink} markerEnd="none" strokeWidth={1.5} />
              <circle cx={sx(g)} cy={sy(0) + 8} r={3} fill="none" stroke={palette.muted} />
              <path d={`M ${sx(c)} ${sy(0) + 8} l ${c > g ? -6 : 6} -4 v 8 z`} fill={palette.ink} />
            </g>
          ) : null
        })}
        {sorted.map((c, i) => (
          <line key={i} x1={sx(c)} x2={sx(c)} y1={Math.min(sy(pdf(c)) - 16, sy(0) - 36)} y2={sy(0) + 2} stroke={palette.accent} strokeWidth={2.2} />
        ))}
        {handles
          ? pos.map((c, i) => (
              <g
                key={i}
                role="slider"
                tabIndex={0}
                aria-label={`Level ${i + 1} of 4 on the positive side`}
                aria-valuemin={0}
                aria-valuemax={X}
                aria-valuenow={Number(c.toFixed(2))}
                className="tq-handle"
                onPointerDown={(e) => {
                  drag.current = i
                  ;(e.target as Element).setPointerCapture?.(e.pointerId)
                }}
                onKeyDown={(e) => {
                  const st = e.shiftKey ? 0.1 : 0.02
                  if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
                    move(i, c + st)
                    e.preventDefault()
                  }
                  if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
                    move(i, c - st)
                    e.preventDefault()
                  }
                }}
                style={{ touchAction: 'none', cursor: 'ew-resize' }}
              >
                <circle cx={sx(c)} cy={Math.min(sy(pdf(c)) - 16, sy(0) - 36)} r={22} fill="transparent" />
                <circle cx={sx(c)} cy={Math.min(sy(pdf(c)) - 16, sy(0) - 36)} r={9} fill={palette.accent} stroke="#06120a" strokeWidth={2} />
              </g>
            ))
          : null}
        {[-3, -2, -1, 0, 1, 2, 3].map((x) => (
          <text key={x} x={sx(x)} y={height - 6} textAnchor="middle" className="tq-axis">
            {x > 0 ? `+${x}` : x < 0 ? `−${-x}` : '0'}
          </text>
        ))}
      </svg>
    </div>
  )
}

// ---------------------------------------------------------------------------

export function PlaceLevels() {
  const start = useMemo(() => [0.25, 0.55, 0.85, 1.15], [])
  const [pos, setPos] = useState<number[]>(start)
  const levels = mirror(pos)
  const err = bellError(levels)
  const best = bellError(bellLevels(BITS))
  const evenErr = bellError(evenLevels(BITS, bestEven()))
  const over = err / best - 1
  const onMove = (i: number, v: number) =>
    setPos((p) => {
      const lo = i === 0 ? 0.02 : p[i - 1] + 0.03
      const hi = i === p.length - 1 ? X - 0.05 : p[i + 1] - 0.03
      const next = [...p]
      next[i] = Math.max(lo, Math.min(hi, v))
      return next
    })
  return (
    <div className="tq-place">
      <p className="tq-cap">
        <span className="tq-leg"><span className="tq-tick" style={{ borderColor: palette.text }} /> the bell curve: how many values sit where</span>
        <span className="tq-leg"><span className="tq-dot" style={{ background: palette.accent }} /> a level (drag the dots)</span>
        <span className="tq-leg"><span className="tq-tick" style={{ borderColor: palette.warn }} /> where the error comes from</span>
      </p>
      <BellPlot
        levels={levels}
        errorCurve
        handles={{ onMove }}
        label={`A bell curve with eight levels at ${levels.map((l) => fmt(l)).join(', ')}`}
      />
      <div className="tq-place__read">
        <div>
          <span className="tq-read__k">Your error</span>
          <strong className="tq-read__v">{fmt(err, 4)}</strong>
          <span className="tq-read__s">{over < 0.0005 ? 'as low as it goes' : `${(over * 100).toFixed(1)}% more than the best`}</span>
        </div>
        <div>
          <span className="tq-read__k">Evenly spaced</span>
          <strong className="tq-read__v is-plain">{fmt(evenErr, 4)}</strong>
          <span className="tq-read__s">the best of those</span>
        </div>
        <div>
          <span className="tq-read__k">Best possible</span>
          <strong className="tq-read__v is-plain">{fmt(best, 4)}</strong>
          <span className="tq-read__s">levels {half(bellLevels(BITS)).map((x) => fmt(x)).join(', ')}</span>
        </div>
      </div>
      <div className="tq-place__btns">
        <button type="button" className="sb-btn" onClick={() => setPos(half(evenLevels(BITS, bestEven())))}>
          Evenly spaced
        </button>
        <button type="button" className="sb-btn" onClick={() => setPos(half(bellLevels(BITS)))}>
          Show the best
        </button>
        <button type="button" className="sb-btn" onClick={() => setPos(start)}>
          Reset
        </button>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------

const STARTS: Record<string, number[]> = {
  even: half(evenLevels(BITS, 2.4)),
  bunched: [0.08, 0.16, 0.24, 0.32],
  far: [2.2, 2.6, 3.0, 3.4],
}

export function LloydLoop() {
  const [start, setStart] = useState('far')
  const [state, setState] = useState(() => ({ levels: mirror(STARTS.far), prev: null as number[] | null, phase: 0, round: 0, hist: [bellError(mirror(STARTS.far))] }))
  const best = bellError(bellLevels(BITS))
  const reset = (s: string) => {
    setStart(s)
    setState({ levels: mirror(STARTS[s]), prev: null, phase: 0, round: 0, hist: [bellError(mirror(STARTS[s]))] })
  }
  const next = () =>
    setState((s) => {
      if (s.phase === 0) return { ...s, phase: 1, prev: null }
      const nl = lloydStep(s.levels)
      return { levels: nl, prev: s.levels, phase: 0, round: s.round + 1, hist: [...s.hist, bellError(nl)] }
    })
  const run = (k: number) =>
    setState((s) => {
      let l = s.levels
      const hist = [...s.hist]
      for (let i = 0; i < k; i++) {
        l = lloydStep(l)
        hist.push(bellError(l))
      }
      return { levels: l, prev: null, phase: 0, round: s.round + k, hist }
    })
  const err = bellError(state.levels)
  return (
    <div className="tq-place">
      <div className="tq-place__btns">
        {[
          ['far', 'Start far out'],
          ['bunched', 'Start bunched up'],
          ['even', 'Start evenly spaced'],
        ].map(([v, l]) => (
          <button key={v} type="button" className={cx('sb-btn', start === v && 'is-on')} aria-pressed={start === v} onClick={() => reset(v)}>
            {l}
          </button>
        ))}
      </div>
      <p className="tq-cap">
        {state.phase === 0
          ? 'Step 1, assign: every value goes to its nearest level. The dashed lines are halfway between neighbouring levels.'
          : 'Step 2, move: each level jumps to the average of the values that chose it.'}
      </p>
      <BellPlot
        levels={state.levels}
        bounds
        ghost={state.prev ?? undefined}
        label={`Bell curve with eight levels at ${state.levels.map((l) => fmt(l)).join(', ')} after ${state.round} rounds`}
        height={190}
      />
      <div className="tq-place__read">
        <div>
          <span className="tq-read__k">Rounds</span>
          <strong className="tq-read__v is-plain">{state.round}</strong>
          <span className="tq-read__s">{state.phase === 0 ? 'next: assign' : 'next: move'}</span>
        </div>
        <div>
          <span className="tq-read__k">Error now</span>
          <strong className="tq-read__v">{fmt(err, 4)}</strong>
          <span className="tq-read__s">best possible {fmt(best, 4)}</span>
        </div>
        <div>
          <span className="tq-read__k">Levels so far</span>
          <strong className="tq-read__v is-plain is-small">{half(state.levels).map((x) => fmt(x)).join(' ')}</strong>
          <span className="tq-read__s">the positive side</span>
        </div>
      </div>
      <div className="tq-place__btns">
        <button type="button" className="sb-btn" onClick={next}>
          {state.phase === 0 ? 'Assign' : 'Move'}
        </button>
        <button type="button" className="sb-btn" onClick={() => run(10)}>
          Run 10 rounds
        </button>
        <button type="button" className="sb-btn" onClick={() => run(200)}>
          Run to the end
        </button>
      </div>
    </div>
  )
}
