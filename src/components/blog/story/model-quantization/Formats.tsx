'use client'

// Act 2: what the bits of a number can mean.

import React, { useMemo, useState } from 'react'
import { Segmented } from '@/components/story/figure'
import { palette } from '@/components/story/palette'
import { cx } from '@/components/story/util'
import { Readout } from './Tracks'
import {
  BF16,
  decodeFloat,
  encodeFloat,
  FLOAT_TABLE,
  FP16,
  FP32,
  sgn,
  type FloatFormat,
} from './example'

const FORMATS: FloatFormat[] = [FP16, BF16]

function show(x: number): string {
  if (Number.isNaN(x)) return 'not a number'
  if (!Number.isFinite(x)) return x < 0 ? '−infinity' : 'infinity'
  if (x === 0) return Object.is(x, -0) ? '−0' : '0'
  const a = Math.abs(x)
  if (a >= 1e9 || a < 1e-6) return sgn(x.toExponential(4).replace('e', ' × 10^').replace('^+', '^'))
  // up to 10 significant digits, trailing zeros trimmed
  return sgn(String(Number(x.toPrecision(10))))
}

const smallest = (f: FloatFormat) => [0, ...Array(f.exp).fill(0), ...Array.from({ length: f.man }, (_, i) => (i === f.man - 1 ? 1 : 0))]

/** Sixteen switches. Flip them and watch the number. */
export function BitFlipper() {
  const [fmtId, setFmtId] = useState('fp16')
  const f = FORMATS.find((x) => x.id === fmtId)!
  const [bits, setBits] = useState<number[]>(() => encodeFloat(1, FP16))
  const { value, kind } = useMemo(() => decodeFloat(bits, f), [bits, f])
  const bias = 2 ** (f.exp - 1) - 1
  const e = bits.slice(1, 1 + f.exp).reduce((a, b) => a * 2 + b, 0)
  const m = bits.slice(1 + f.exp).reduce((a, b) => a * 2 + b, 0)

  const switchFormat = (id: string) => {
    const nf = FORMATS.find((x) => x.id === id)!
    // Keep the same number, as near as the new format can hold it.
    const v = decodeFloat(bits, f).value
    setFmtId(id)
    setBits(Number.isFinite(v) ? encodeFloat(v, nf) : bits.slice(0, 1 + nf.exp + nf.man))
  }
  const flip = (i: number) => setBits((b) => b.map((x, k) => (k === i ? 1 - x : x)))
  const set = (v: number) => setBits(encodeFloat(v, f))

  const groups = [
    { id: 'sign', label: 'sign', from: 0, to: 1, color: palette.muted },
    { id: 'exp', label: `exponent, ${f.exp} bits`, from: 1, to: 1 + f.exp, color: palette.q },
    { id: 'man', label: `fraction, ${f.man} bits`, from: 1 + f.exp, to: 1 + f.exp + f.man, color: palette.k },
  ]
  const fracText =
    kind === 'subnormal' ? `0 + ${m} ÷ ${2 ** f.man}` : `1 + ${m} ÷ ${2 ** f.man}`
  const expText = kind === 'subnormal' ? `2^${1 - bias}` : `2^(${e} − ${bias})`
  const formula =
    kind === 'normal' || kind === 'subnormal'
      ? `${bits[0] ? '−' : '+'} ${expText} × (${fracText})`
      : kind === 'zero'
        ? 'every bit but the sign is 0'
        : kind === 'inf'
          ? 'exponent all ones, fraction zero'
          : 'exponent all ones, fraction not zero'

  return (
    <div className="mq-fig">
      <Segmented
        label="Format"
        value={fmtId}
        onChange={switchFormat}
        options={FORMATS.map((x) => ({ value: x.id, label: `${x.name} (${x.exp} + ${x.man})` }))}
      />
      <div className="mq-bits" role="group" aria-label={`The ${bits.length} bits of a ${f.name} number`}>
        {groups.map((g) => (
          <div key={g.id} className="mq-bits__group" style={{ ['--c' as string]: g.color }}>
            <p className="mq-bits__label">{g.label}</p>
            <div className="mq-bits__row">
              {bits.slice(g.from, g.to).map((b, k) => {
                const i = g.from + k
                return (
                  <button
                    key={i}
                    type="button"
                    className={cx('mq-bit', b === 1 && 'is-on')}
                    aria-pressed={b === 1}
                    aria-label={`${g.id === 'sign' ? 'sign bit' : g.id === 'exp' ? `exponent bit ${k + 1}` : `fraction bit ${k + 1}`}, ${b}`}
                    onClick={() => flip(i)}
                  >
                    {b}
                  </button>
                )
              })}
            </div>
          </div>
        ))}
      </div>
      <div className="mq-value" aria-live="polite">
        <p className="mq-value__num">{show(value)}</p>
        <p className="mq-value__how">{formula}</p>
      </div>
      <div className="mq-actions" role="group" aria-label="Set the bits to">
        <span className="mq-actions__label">Set to</span>
        <button type="button" className="mq-btn" onClick={() => set(1)}>
          1
        </button>
        <button type="button" className="mq-btn" onClick={() => set(0.1)}>
          0.1
        </button>
        <button type="button" className="mq-btn" onClick={() => setBits(smallest(f))}>
          smallest above 0
        </button>
      </div>
      <Readout
        items={[
          { k: 'Distance from 0.1', v: Number.isFinite(value) ? show(Math.abs(value - 0.1)) : 'n/a' },
          { k: 'Gap to the next number up', v: Number.isFinite(value) && kind !== 'zero' ? show(2 ** (Math.floor(Math.log2(Math.abs(value) || 1)) - f.man)) : 'n/a' },
        ]}
      />
    </div>
  )
}

// ---------------------------------------------------------------------------
// The five formats side by side
// ---------------------------------------------------------------------------

type Field = { id: 'sign' | 'exp' | 'man' | 'int'; bits: number }
const SEGMENT_COLOR: Record<Field['id'], string> = {
  sign: palette.muted,
  exp: palette.q,
  man: palette.k,
  int: palette.v,
}
const SEGMENT_NAME: Record<Field['id'], string> = {
  sign: 'sign',
  exp: 'exponent',
  man: 'fraction',
  int: 'whole number',
}

/** 3.4 × 10^38 as text with a real superscript. */
function Sci({ x }: { x: number }) {
  const e = Math.floor(Math.log10(Math.abs(x)))
  const m = x / 10 ** e
  return (
    <>
      {m.toFixed(1)} × 10<sup>{sgn(String(e))}</sup>
    </>
  )
}

/** Where each format spends its bits, and what that buys. Computed from the field sizes. */
export function FormatBits() {
  const rows: { name: string; fields: Field[]; total: number; range: React.ReactNode; step: React.ReactNode }[] = [
    ...FLOAT_TABLE.map((t) => ({
      name: t.name,
      fields: [
        { id: 'sign', bits: 1 },
        { id: 'exp', bits: t.exp },
        { id: 'man', bits: t.man },
      ] as Field[],
      total: t.bits,
      range: t.maxValue < 1e6 ? <>largest {t.maxValue.toLocaleString('en-US')}</> : <>largest <Sci x={t.maxValue} /></>,
      step: t.stepAtOne < 0.01 ? <>gap near 1: <Sci x={t.stepAtOne} /></> : <>gap near 1: {t.stepAtOne}</>,
    })),
    {
      name: 'INT8',
      fields: [{ id: 'int', bits: 8 }] as Field[],
      total: 8,
      range: <>−128 to 127</>,
      step: <>gap: always 1, times a scale</>,
    },
    {
      name: 'INT4',
      fields: [{ id: 'int', bits: 4 }] as Field[],
      total: 4,
      range: <>−8 to 7</>,
      step: <>gap: always 1, times a scale</>,
    },
  ]
  return (
    <div className="mq-fig">
      <div className="mq-fmt" role="table" aria-label="Number formats, by how they spend their bits">
        {rows.map((r) => (
          <div key={r.name} className="mq-fmt__row" role="row">
            <span className="mq-fmt__name" role="rowheader">
              {r.name} <em>{r.total} bits</em>
            </span>
            <span className="mq-fmt__bar" style={{ width: `${(r.total / 32) * 100}%` }} aria-hidden="true">
              {r.fields.map((fl) => (
                <i key={fl.id} style={{ flexGrow: fl.bits, background: SEGMENT_COLOR[fl.id] }}>
                  {fl.bits >= 5 || r.total <= 8 ? fl.bits : ''}
                </i>
              ))}
            </span>
            <span className="mq-fmt__facts" role="cell">
              {r.range}. {r.step}
            </span>
          </div>
        ))}
      </div>
      <p className="mq-key" aria-hidden="true">
        {(['sign', 'exp', 'man', 'int'] as const).map((k) => (
          <span key={k}>
            <i className="mq-swatch" style={{ background: SEGMENT_COLOR[k] }} /> {SEGMENT_NAME[k]}
          </span>
        ))}
      </p>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Sixteen places for sixteen levels
// ---------------------------------------------------------------------------

const INT4_LEVELS = Array.from({ length: 16 }, (_, i) => (i - 8) / 7)
// A 4-bit float: 1 sign bit, 2 exponent bits, 1 fraction bit (bias 1).
const FP4_MAGNITUDES = [0, 0.5, 1, 1.5, 2, 3, 4, 6]
const FP4_LEVELS = [...FP4_MAGNITUDES.slice(1).map((v) => -v / 6).reverse(), 0, ...FP4_MAGNITUDES.slice(1).map((v) => v / 6)]

function Lane({ name, levels, color }: { name: string; levels: number[]; color: string }) {
  const near = levels.filter((l) => Math.abs(l) <= 0.25 + 1e-9).length
  return (
    <div className="mq-lane">
      <p className="mq-lane__name">
        {name} <em>{levels.length} levels</em>
        <span className="mq-lane__near">
          <strong>{near}</strong> within ±0.25 of zero
        </span>
      </p>
      <span className="mq-lane__track" role="img" aria-label={`${name}: ${levels.length} levels, ${near} of them within a quarter of the way from 0 to the edge`}>
        {levels.map((l, i) => (
          <i key={i} style={{ left: `${((l + 1.2) / 2.4) * 100}%`, background: color }} />
        ))}
        <b style={{ left: '50%' }} />
      </span>
    </div>
  )
}

/** An integer grid is evenly spaced; a float's grid bunches near zero. */
export function SixteenPlaces() {
  const bell = Array.from({ length: 49 }, (_, i) => {
    const x = -1.2 + (i / 48) * 2.4
    return `${(i / 48) * 100},${100 - 92 * Math.exp(-(x * x) / (2 * 0.3 * 0.3))}`
  }).join(' ')
  return (
    <div className="mq-fig">
      <div className="mq-lanes">
        <Lane name="INT4" levels={INT4_LEVELS} color={palette.muted} />
        <Lane name="4-bit float" levels={FP4_LEVELS} color={palette.accent} />
        <div className="mq-lane">
          <p className="mq-lane__name">
            Where the weights are <em>rough shape</em>
          </p>
          <svg className="mq-lanes__bell" viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label="A bell curve: most weights are near zero">
            <polyline points={bell} fill="none" stroke={palette.text} strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
            <line x1="50" x2="50" y1="0" y2="100" stroke={palette.ruleStrong} strokeWidth="1" vectorEffect="non-scaling-stroke" />
          </svg>
        </div>
        <p className="mq-lanes__axis" aria-hidden="true">
          {[-1, 0, 1].map((t) => (
            <span key={t} style={{ left: `${((t + 1.2) / 2.4) * 100}%` }}>
              {sgn(String(t))}
            </span>
          ))}
        </p>
      </div>
    </div>
  )
}
