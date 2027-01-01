'use client'

// Act 4: choosing the range, and what groups cost on a real row.

import React, { useMemo, useState } from 'react'
import { Segmented, Slider } from '@/components/story/figure'
import { palette } from '@/components/story/palette'
import { useWidth } from '@/components/story/util'
import { Readout } from './Tracks'
import {
  bitsWithScales,
  fmtGB,
  gb,
  levelRange,
  LONG_BEST_CLIP,
  LONG_MAX,
  LONG_ROW,
  mseForClip,
} from './example'

const X0 = -0.46
const X1 = 0.46
const BIN = 0.01
const C_MIN = 0.2
const Y_MAX = 5

/**
 * 128 made-up weights and the 16 levels laid over them. Pull the edge of the
 * grid in from the largest weight and watch the error fall, then rise.
 */
export function ClipSearch() {
  const [ref, w] = useWidth<HTMLDivElement>(560)
  const [clip, setClip] = useState(LONG_MAX)
  const [shown, setShown] = useState(false)
  const { hi } = levelRange(4)
  const s = clip / hi
  const err = mseForClip(LONG_ROW, clip)
  const best = mseForClip(LONG_ROW, LONG_BEST_CLIP)
  const atMax = mseForClip(LONG_ROW, LONG_MAX)

  const bins = useMemo(() => {
    const n = Math.round((X1 - X0) / BIN)
    const c = new Array(n).fill(0)
    for (const x of LONG_ROW) c[Math.min(n - 1, Math.max(0, Math.floor((x - X0) / BIN)))]++
    return c
  }, [])
  const maxCount = Math.max(...bins.filter((_, i) => Math.abs(X0 + (i + 0.5) * BIN) < 0.2))

  // Layout, in real pixels.
  const padL = 34
  const padR = 8
  const pw = Math.max(160, w - padL - padR)
  const x = (v: number) => padL + ((v - X0) / (X1 - X0)) * pw
  const hTop = 30
  const hH = 62
  const yb = hTop + hH // baseline of the histogram
  const cTop = yb + 84
  const cH = 118
  const H = cTop + cH + 40

  const xc = (c: number) => padL + ((c - C_MIN) / (LONG_MAX - C_MIN)) * pw
  const yc = (e: number) => cTop + cH - (Math.min(Y_MAX, e * 1e4) / Y_MAX) * cH
  const curve = useMemo(() => {
    const pts: string[] = []
    for (let c = C_MIN; c <= LONG_MAX + 1e-9; c += 0.004) pts.push(`${xc(c).toFixed(1)},${yc(mseForClip(LONG_ROW, c)).toFixed(1)}`)
    return pts.join(' ')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pw])

  const levels = Array.from({ length: 16 }, (_, i) => (i - 8) * s)

  return (
    <div className="mq-fig">
      <div ref={ref} className="mq-clip">
        <svg
          viewBox={`0 0 ${w} ${H}`}
          width="100%"
          role="img"
          aria-label={`128 weights with a 16-level grid reaching ±${clip.toFixed(2)}. Average squared error ${(err * 1e4).toFixed(2)} times 10 to the minus 4. The least is ${(best * 1e4).toFixed(2)} at ±${LONG_BEST_CLIP}.`}
        >
          <text x={padL} y={14} className="mq-svg-h">The 128 weights</text>
          {bins.map((c, i) => {
            const bx = x(X0 + i * BIN)
            const bw = Math.max(1, x(X0 + (i + 1) * BIN) - bx - 1)
            const out = Math.abs(X0 + (i + 0.5) * BIN) > 0.3
            const bh = c === 0 ? 0 : out ? 12 : Math.max(3, (c / maxCount) * (hH - 6))
            return bh ? <rect key={i} x={bx} y={yb - bh} width={bw} height={bh} fill={out ? palette.v : palette.muted} opacity={out ? 1 : 0.7} /> : null
          })}
          <line x1={padL} x2={padL + pw} y1={yb} y2={yb} stroke={palette.ruleStrong} />
          {levels.map((l, i) =>
            l >= X0 && l <= X1 ? <line key={i} x1={x(l)} x2={x(l)} y1={yb} y2={yb + 9} stroke={palette.accent} strokeWidth={2} /> : null,
          )}
          {[-clip, clip].map((c, i) => (
            <line key={i} x1={x(c)} x2={x(c)} y1={hTop} y2={yb} stroke={palette.accent} strokeDasharray="3 3" />
          ))}
          <text x={x(0.4) - 6} y={yb - 18} textAnchor="end" className="mq-svg-t" fill={palette.v}>outlier</text>
          <text x={x(-0.33) + 6} y={yb - 18} textAnchor="start" className="mq-svg-t" fill={palette.v}>outlier</text>
          <text x={x(0)} y={yb + 26} textAnchor="middle" className="mq-svg-t">weight size. Green ticks: the 16 levels</text>

          <text x={padL} y={cTop - 14} className="mq-svg-h">Error (× 10,000) for each place the grid ends</text>
          {[0, 1, 2, 3, 4, 5].map((t) => (
            <g key={t}>
              <line x1={padL} x2={padL + pw} y1={yc(t / 1e4)} y2={yc(t / 1e4)} stroke={t === 0 ? palette.ruleStrong : palette.rule} />
              <text x={padL - 8} y={yc(t / 1e4) + 4} textAnchor="end" className="mq-svg-t">{t}</text>
            </g>
          ))}
          <polyline points={curve} fill="none" stroke={palette.text} strokeWidth={1.75} />
          {shown ? <circle cx={xc(LONG_BEST_CLIP)} cy={yc(best)} r={7} fill="none" stroke={palette.accent} strokeWidth={2} /> : null}
          <circle cx={xc(clip)} cy={yc(err)} r={5} fill={palette.accent} />
          {[0.2, 0.25, 0.3, 0.35, 0.4].map((t) => (
            <text key={t} x={xc(t)} y={cTop + cH + 16} textAnchor={t > 0.39 ? 'end' : 'middle'} className="mq-svg-t">{t.toFixed(2)}</text>
          ))}
          <text x={padL + pw} y={cTop + cH + 34} textAnchor="end" className="mq-svg-t">where the grid ends (±)</text>
        </svg>
      </div>
      <Slider
        label="Where the grid ends"
        value={clip}
        min={C_MIN}
        max={LONG_MAX}
        step={0.002}
        onChange={(v) => {
          setClip(v)
          setShown(false)
        }}
        format={(v) => `±${v.toFixed(3)}`}
      />
      <Readout
        items={[
          { k: 'Error × 10,000', v: (err * 1e4).toFixed(2) },
          { k: 'Grid ends at the largest weight', v: (atMax * 1e4).toFixed(2) },
          { k: 'Least error', v: shown ? `${(best * 1e4).toFixed(2)} at ±${LONG_BEST_CLIP}` : 'hidden', tone: shown ? 'accent' : undefined },
        ]}
      />
      <div className="mq-actions">
        <button
          type="button"
          className="mq-btn"
          onClick={() => {
            setClip(LONG_BEST_CLIP)
            setShown(true)
          }}
        >
          Show the least error
        </button>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// What groups cost on a real row
// ---------------------------------------------------------------------------

const SIZES = [16, 32, 64, 128, 256, 4096]

/** One 16-bit scale per group of weights: the bits per weight, and the size of a 7B model. */
export function GroupCost() {
  const [g, setG] = useState(128)
  const bpw = bitsWithScales(4, g)
  const extra = bpw - 4
  return (
    <div className="mq-fig">
      <Segmented
        label="Weights per scale"
        value={String(g)}
        onChange={(v) => setG(Number(v))}
        options={SIZES.map((n) => ({ value: String(n), label: n === 4096 ? 'whole row' : String(n) }))}
      />
      <div className="mq-stack" role="img" aria-label={`${bpw.toFixed(3)} bits per weight: 4 for the weight and ${extra.toFixed(3)} for its share of the scale`}>
        <span className="mq-stack__w" style={{ width: `${(4 / 5) * 100}%` }}>
          4 bits: the weight
        </span>
        <span className="mq-stack__x" style={{ width: `${Math.max(0.4, (extra / 5) * 100)}%` }} />
      </div>
      <p className="mq-sum">
        <span>
          4 + 16 ÷ {g === 4096 ? '4,096' : g}
        </span>
        <b>{Number(bpw.toFixed(4))} bits per weight</b>
      </p>
      <Readout
        items={[
          { k: 'Scale share', v: `${extra.toFixed(extra < 0.01 ? 4 : 3)} bits` },
          { k: '7 billion weights', v: `${(gb(7, bpw)).toFixed(2)} GB`, tone: undefined },
          { k: 'With no scales', v: `${fmtGB(gb(7, 4))} GB` },
        ]}
      />
    </div>
  )
}
