'use client'

// Act 6 and the edge case: memory against length for both methods (arithmetic
// on the sizes, one head), the speed-ups Dao et al. report with their
// settings, the utilisation numbers from the three papers, and what doubling
// the length does to each quantity.

import React, { useState } from 'react'
import { Segmented, Slider } from '@/components/story/figure'
import { palette } from '@/components/story/palette'
import { cx, useWidth } from '@/components/story/util'
import {
  BYTES,
  fmt,
  fmtBytes,
  fmtInt,
  HBM_GB_HIGH,
  HBM_GB_LOW,
  LENGTHS,
  lenLabel,
  standardGridTraffic,
  thinBytes,
  tiledTraffic,
} from './example'

/** Bytes held in far memory for one head: Q, K, V and O, plus the grids (standard) or the two running numbers (tiled). */
const standardMem = (n: number) => 4 * thinBytes(n) + 2 * n * n * BYTES
const tiledMem = (n: number) => 4 * thinBytes(n) + n * 2 * 4

const TOP = LENGTHS[LENGTHS.length - 1]

/** Memory against length, for both methods. */
export function MemoryVsLength() {
  const [ref, w] = useWidth<HTMLDivElement>(520)
  const [mode, setMode] = useState<'linear' | 'log'>('linear')
  const [exp, setExp] = useState(14)
  const n = 2 ** exp
  const H = w < 420 ? 230 : 260
  const M = { l: 52, r: 14, t: 12, b: 28 }
  const pw = w - M.l - M.r
  const ph = H - M.t - M.b
  const log = mode === 'log'
  const xMin = log ? 1024 : 0
  const X = (x: number) => M.l + (log ? Math.log2(x / xMin) / Math.log2(TOP / xMin) : x / TOP) * pw
  const yLo = 1e5
  const yHi = log ? 2e11 : 90e9
  const Y = (b: number) =>
    M.t + ph - (log ? Math.log10(Math.max(b, yLo) / yLo) / Math.log10(yHi / yLo) : b / yHi) * ph
  const samples: number[] = []
  for (let k = 0; k <= 64; k++) samples.push(log ? 1024 * Math.pow(TOP / 1024, k / 64) : 1024 + ((TOP - 1024) * k) / 64)
  const path = (f: (x: number) => number) => samples.map((x, k) => `${k ? 'L' : 'M'}${X(x).toFixed(1)} ${Y(f(x)).toFixed(1)}`).join(' ')
  const yTicks = log ? [1e5, 1e6, 1e7, 1e8, 1e9, 1e10, 1e11] : [0, 20e9, 40e9, 60e9, 80e9]
  const xTicks = log ? LENGTHS.filter((_, k) => (w < 420 ? k % 2 === 0 : true)) : [0, 32768, 65536, 98304, 131072]
  const yLabel = (b: number) => (b === 0 ? '0' : fmtBytes(b).replace('.0', ''))
  const std = standardMem(n)
  const fl = tiledMem(n)

  return (
    <div className="fa-mvl">
      <div className="fa-mvl__controls">
        <Segmented
          label="Axes"
          value={mode}
          onChange={setMode}
          options={[
            { value: 'linear', label: 'Straight axes' },
            { value: 'log', label: 'Log axes' },
          ]}
        />
        <Slider label="Length N" value={exp} min={10} max={17} onChange={setExp} format={(v) => fmtInt(2 ** v)} />
      </div>

      <ul className="fa-mvl__legend">
        <li>
          <span style={{ background: palette.warn }} /> Standard: Q, K, V, O and the two grids
        </li>
        <li>
          <span style={{ background: palette.accent }} /> Tiled: Q, K, V, O and two running numbers per row
        </li>
      </ul>

      <div ref={ref} className="fa-mvl__chart">
        <svg
          width={w}
          height={H}
          viewBox={`0 0 ${w} ${H}`}
          role="img"
          aria-label={`Memory held in far memory against length. At ${fmtInt(n)} tokens: standard ${fmtBytes(std)}, tiled ${fmtBytes(fl)}.`}
        >
          {yTicks.map((t) => (
            <g key={t}>
              <line x1={M.l} x2={w - M.r} y1={Y(t)} y2={Y(t)} stroke={palette.rule} />
              <text x={M.l - 8} y={Y(t) + 4} textAnchor="end" fontSize="12" fill={palette.muted}>
                {yLabel(t)}
              </text>
            </g>
          ))}
          {xTicks.map((t) => (
            <text key={t} x={X(t)} y={H - 8} textAnchor="middle" fontSize="12" fill={palette.muted}>
              {t === 0 ? '0' : lenLabel(t)}
            </text>
          ))}
          {[HBM_GB_LOW, HBM_GB_HIGH].map((g) => (
            <g key={g}>
              <line x1={M.l} x2={w - M.r} y1={Y(g * 1e9)} y2={Y(g * 1e9)} stroke={palette.faint} strokeDasharray="4 4" />
              <text
                x={M.l + 6}
                y={Y(g * 1e9) - 5}
                textAnchor="start"
                fontSize="12"
                fill={palette.muted}
              >
                {g} GB of far memory
              </text>
            </g>
          ))}
          <line x1={X(n)} x2={X(n)} y1={M.t} y2={M.t + ph} stroke={palette.ruleStrong} />
          <path d={path(standardMem)} fill="none" stroke={palette.warn} strokeWidth="2.5" />
          <path d={path(tiledMem)} fill="none" stroke={palette.accent} strokeWidth="2.5" />
          <circle cx={X(n)} cy={Y(std)} r="4.5" fill={palette.warn} />
          <circle cx={X(n)} cy={Y(fl)} r="4.5" fill={palette.accent} />
        </svg>
      </div>

      <dl className="fa-mvl__read">
        <div>
          <dt>Standard at {fmtInt(n)}</dt>
          <dd className="is-warn">{fmtBytes(std)}</dd>
        </div>
        <div>
          <dt>Tiled at {fmtInt(n)}</dt>
          <dd className="is-good">{fmtBytes(fl)}</dd>
        </div>
        <div>
          <dt>Ratio</dt>
          <dd>{fmtInt(std / fl)} times</dd>
        </div>
      </dl>
    </div>
  )
}

// ---------------------------------------------------------------------------

type Result = { id: string; title: string; detail: string; factor: number; value: string }
const ATTENTION: Result[] = [
  {
    id: 'gpt2-attn',
    title: 'The attention step of GPT-2',
    detail: 'Against the PyTorch implementation, on an A100.',
    factor: 7.6,
    value: '7.6 times',
  },
  {
    id: 'bench',
    title: 'Attention, lengths 128 to 2,048',
    detail: 'Forward and backward pass, against the PyTorch implementation. The paper’s “up to”.',
    factor: 3,
    value: 'up to 3 times',
  },
]
const TRAINING: Result[] = [
  {
    id: 'gpt2s',
    title: 'Training GPT-2 small',
    detail: '9.5 days with HuggingFace, 2.7 days with FlashAttention. 8 A100s, length 1,024.',
    factor: 3.5,
    value: '3.5 times',
  },
  {
    id: 'gpt2m',
    title: 'Training GPT-2 medium',
    detail: '21.0 days with HuggingFace, 6.9 days with FlashAttention. 8 A100s, length 1,024.',
    factor: 3.0,
    value: '3.0 times',
  },
  {
    id: 'lra',
    title: 'Long-range arena, lengths 1,024 to 4,096',
    detail: 'Against standard attention.',
    factor: 2.4,
    value: '2.4 times',
  },
  {
    id: 'bert',
    title: 'Training BERT-large, length 512',
    detail: '20.0 minutes with the MLPerf 1.1 record, 17.4 minutes with FlashAttention. 8 A100s.',
    factor: 20.0 / 17.4,
    value: '15% faster',
  },
]

function ResultRows({ rows }: { rows: Result[] }) {
  return (
    <div className="fa-res__rows">
      {rows.map((r) => (
        <div className="fa-res__row" key={r.id}>
          <p className="fa-res__title">
            {r.title}
            <strong>{r.value}</strong>
          </p>
          <span className="fa-res__track" aria-hidden="true">
            <span className="fa-res__one" />
            <span className="fa-res__fill" style={{ width: `${(r.factor / 8) * 100}%` }} />
          </span>
          <p className="fa-res__detail">{r.detail}</p>
        </div>
      ))}
    </div>
  )
}

/** The speed-ups reported by Dao et al. (2022), with their settings. */
export function PaperResults() {
  return (
    <div className="fa-res" role="group" aria-label="Speed-ups reported for FlashAttention, with settings">
      <p className="fa-res__group">The attention step alone</p>
      <ResultRows rows={ATTENTION} />
      <p className="fa-res__group">Whole training runs</p>
      <ResultRows rows={TRAINING} />
      <p className="fa-res__axis" aria-hidden="true">
        <span>The line marks 1 time: no faster</span>
        <span>8 times</span>
      </p>
    </div>
  )
}

// ---------------------------------------------------------------------------

type Version = { id: string; name: string; chip: string; low: number; high: number; text: string }
const VERSIONS: Version[] = [
  { id: 'v1', name: 'FlashAttention', chip: 'A100, 2022', low: 25, high: 40, text: '25 to 40%' },
  { id: 'v2', name: 'FlashAttention-2', chip: 'A100, 2023', low: 50, high: 73, text: '50 to 73%' },
  { id: 'v2h', name: 'FlashAttention-2', chip: 'H100', low: 35, high: 35, text: '35%' },
  { id: 'v3', name: 'FlashAttention-3', chip: 'H100, 2024', low: 75, high: 75, text: '75%, 740 TFLOPs/s' },
]

/** How much of the chip's peak arithmetic speed each version reaches. */
export function Versions() {
  return (
    <div className="fa-ver" role="group" aria-label="Share of the chip's peak arithmetic speed reached by each version">
      {VERSIONS.map((v) => (
        <div className="fa-ver__row" key={v.id}>
          <p className="fa-ver__title">
            {v.name}
            <span>{v.chip}</span>
            <strong>{v.text}</strong>
          </p>
          <span className="fa-ver__track" aria-hidden="true">
            <span className="fa-ver__low" style={{ width: `${v.low}%` }} />
            {v.high > v.low ? <span className="fa-ver__high" style={{ left: `${v.low}%`, width: `${v.high - v.low}%` }} /> : null}
          </span>
        </div>
      ))}
      <p className="fa-ver__axis" aria-hidden="true">
        <span>0</span>
        <span>the chip’s peak arithmetic speed</span>
        <span>100%</span>
      </p>
    </div>
  )
}

// ---------------------------------------------------------------------------

const GROWTH_FROM = 16384
const GROWTH_BLOCK = 128

/** What happens to each quantity when the length doubles. */
export function GrowthByDoubling() {
  const a = GROWTH_FROM
  const b = a * 2
  const r = (f: (n: number) => number) => `× ${fmt(f(b) / f(a), 1)}`
  const rows = [
    { id: 'mem', label: 'Memory held', std: r(standardMem), tiled: r(tiledMem), changed: true },
    { id: 'math', label: 'Scores calculated', std: r((n) => n * n), tiled: r((n) => n * n), changed: false },
    {
      id: 'trips',
      label: 'Data moved to and from far memory',
      std: r(standardGridTraffic),
      tiled: r((n) => tiledTraffic(n, GROWTH_BLOCK)),
      changed: false,
    },
  ]
  return (
    <div className="fa-gd" role="table" aria-label={`What each quantity is multiplied by when the length doubles from ${fmtInt(a)} to ${fmtInt(b)}`}>
      <div className="fa-gd__row is-head" role="row">
        <span role="columnheader">Length doubles</span>
        <span role="columnheader">Standard</span>
        <span role="columnheader">Tiled</span>
      </div>
      {rows.map((row) => (
        <div className="fa-gd__row" role="row" key={row.id}>
          <span role="rowheader" className="fa-gd__label">
            {row.label}
          </span>
          <span role="cell" className="fa-gd__cell">
            {row.std}
          </span>
          <span role="cell" className={cx('fa-gd__cell', row.changed && 'is-changed')}>
            {row.tiled}
          </span>
        </div>
      ))}
    </div>
  )
}

