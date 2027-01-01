'use client'

// Acts 3 and 4: quantising the running row by hand. One engine (Tracks) and
// figures on it: the opening teaser, the row worked by hand, the grid you drag,
// the zero-point, errors that add up, and groups with their own scales.

import React, { useMemo, useState } from 'react'
import { Segmented, Slider, useStep } from '@/components/story/figure'
import { cx } from '@/components/story/util'
import { Readout, Tracks, type TrackRow } from './Tracks'
import {
  absmaxScale,
  bestScale,
  bitsWithScales,
  f2,
  f3,
  fmtGB,
  gb,
  INPUTS,
  levelRange,
  levelsFor,
  OUTLIER,
  POSITIVE_ROW,
  quantise,
  quantiseGroups,
  ROW,
  ROW_OUT,
  sgn,
} from './example'

const CLEAN_AXIS = [-1, -0.5, 0, 0.5, 1]
const OUT_AXIS = [-6, -3, 0, 3, 6]

// ---------------------------------------------------------------------------
// The opening: try it yourself
// ---------------------------------------------------------------------------

/** The row, stored with 16, 8, 4, 3 or 2 bits. The puzzle of the post, made tangible. */
export function TryBits() {
  const [bits, setBits] = useState(4)
  const s = absmaxScale(ROW, bits)
  const q = quantise(ROW, s, bits)
  const many = bits > 5
  const rows: TrackRow[] = ROW.map((w, i) => ({
    value: w,
    back: q.back[i],
    levels: many ? [] : levelsFor(s, bits),
    stored: many ? undefined : String(q.ints[i]),
  }))
  return (
    <div className="mq-fig">
      <Segmented
        label="Bits per weight"
        value={String(bits)}
        onChange={(v) => setBits(Number(v))}
        options={[16, 8, 4, 3, 2].map((b) => ({ value: String(b), label: `${b} bits` }))}
      />
      <Tracks
        rows={rows}
        range={[-1, 1]}
        axis={CLEAN_AXIS}
        digits={bits >= 8 ? 3 : 2}
        storedHead={many ? 'reads back' : undefined}
        label={`Eight weights stored with ${bits} bits each. The largest miss is ${f3(q.maxErr)}.`}
        tickNote={many ? `${(2 ** bits).toLocaleString('en-US')} levels: too close together to draw` : undefined}
      />
      <Readout
        items={[
          { k: 'Levels to choose from', v: (2 ** bits).toLocaleString('en-US') },
          { k: 'Biggest miss', v: f3(q.maxErr), tone: q.maxErr > 0.1 ? 'warn' : undefined },
          { k: '7 billion weights', v: `${fmtGB(gb(7, bits))} GB` },
        ]}
      />
    </div>
  )
}

// ---------------------------------------------------------------------------
// Act 3: the arithmetic, a column at a time
// ---------------------------------------------------------------------------

const HAND_TITLES = [
  'Eight weights',
  'Find the step size',
  'Divide by the step',
  'Round to a whole number',
  'Multiply back, and look at the miss',
]

/** The row worked by hand, one column per step. Driven by <Steps> or <Stepper>. */
export function HandRow() {
  const { step } = useStep(0)
  const s = absmaxScale(ROW, 4)
  const q = quantise(ROW, s, 4)
  const top = Math.max(...ROW.map(Math.abs))
  const cols = [
    { id: 'w', head: 'weight', on: true },
    { id: 'div', head: `÷ ${s.toFixed(4)}`, on: step >= 2 },
    { id: 'int', head: 'round', on: step >= 3 },
    { id: 'back', head: `× ${s.toFixed(4)}`, on: step >= 4 },
    { id: 'miss', head: 'miss', on: step >= 4 },
  ].filter((c) => c.on)
  const cell = (id: string, i: number) => {
    switch (id) {
      case 'w':
        return sgn(ROW[i].toFixed(2))
      case 'div':
        return sgn((ROW[i] / s).toFixed(2))
      case 'int':
        return sgn(String(q.ints[i]))
      case 'back':
        return sgn(q.back[i].toFixed(3))
      default:
        return sgn((q.err[i] >= 0 ? '+' : '') + q.err[i].toFixed(3))
    }
  }
  return (
    <div className="mq-hand" data-step={step}>
      <p className="mq-hand__title">
        <span>{step + 1}</span> {HAND_TITLES[step]}
      </p>
      {step === 1 ? (
        <p className="mq-hand__calc">
          largest size: <b>{top.toFixed(2)}</b>
          <br />
          biggest whole number: <b>7</b>
          <br />
          step size: {top.toFixed(2)} ÷ 7 = <b>{s.toFixed(4)}</b>
        </p>
      ) : null}
      <div className="mq-hand__tab" role="table" aria-label={HAND_TITLES[step]} style={{ ['--cols' as string]: cols.length }}>
        <div className="mq-hand__row mq-hand__row--head" role="row">
          {cols.map((c) => (
            <span key={c.id} role="columnheader">
              {c.head}
            </span>
          ))}
        </div>
        {ROW.map((_, i) => (
          <div key={i} className={cx('mq-hand__row', step === 1 && i === 2 && 'is-top')} role="row">
            {cols.map((c) => (
              <span key={c.id} role="cell" className={cx(c.id === 'int' && 'is-int', c.id === 'miss' && 'is-miss')}>
                {cell(c.id, i)}
              </span>
            ))}
          </div>
        ))}
      </div>
      {step === 4 ? (
        <p className="mq-hand__foot">
          Total squared error <b>{f3(q.sse)}</b>. Biggest miss <b>{f3(q.maxErr)}</b>, under half a step ({f3(s / 2)}).
        </p>
      ) : null}
      {step === 2 ? <p className="mq-hand__foot">How many steps of {s.toFixed(4)} fit in each weight.</p> : null}
      {step === 3 ? <p className="mq-hand__foot">The whole number is what gets stored, in 4 bits.</p> : null}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Act 3: drag the grid
// ---------------------------------------------------------------------------

/**
 * The centrepiece. The reader sets how far the 16 levels reach; every weight
 * snaps to the nearest level and the misses show. `outlier` starts with the
 * big weight in the row (Act 4); `toggle` lets the reader switch it.
 */
export function SnapToGrid({ outlier = false, toggle = false }: { outlier?: boolean; toggle?: boolean }) {
  const [withOut, setWithOut] = useState(outlier)
  const [bits, setBits] = useState(4)
  const row = withOut ? ROW_OUT : ROW
  const top = Math.max(...row.map(Math.abs))
  const { hi } = levelRange(bits)
  const [reach, setReach] = useState(withOut ? top : 1.2)
  const [revealed, setRevealed] = useState(false)

  const s = reach / hi
  const q = quantise(row, s, bits)
  const best = useMemo(() => bestScale(row, bits), [row, bits])
  const bestQ = quantise(row, best, bits)
  const ordinaryZero = row.reduce((n, _, i) => n + (withOut && i === 2 ? 0 : q.ints[i] === 0 ? 1 : 0), 0)

  const rows: TrackRow[] = row.map((w, i) => ({
    value: w,
    back: q.back[i],
    levels: levelsFor(s, bits),
    stored: String(q.ints[i]),
    flag: withOut && i === 2 ? 'outlier' : undefined,
  }))

  const setRow = (v: string) => {
    const o = v === 'out'
    setWithOut(o)
    setReach(o ? Math.max(...ROW_OUT.map(Math.abs)) : 1.2)
    setRevealed(false)
  }

  return (
    <div className="mq-fig">
      {toggle ? (
        <Segmented
          label="Which row"
          value={withOut ? 'out' : 'plain'}
          onChange={setRow}
          options={[
            { value: 'plain', label: 'Ordinary row' },
            { value: 'out', label: `With a ${OUTLIER.toFixed(1)}` },
          ]}
        />
      ) : null}
      <div className="mq-controls">
        <Slider
          label="How far the grid reaches"
          value={reach}
          min={withOut ? 0.5 : 0.1}
          max={withOut ? 7 : 1.6}
          step={withOut ? 0.05 : 0.01}
          onChange={(v) => {
            setReach(v)
            setRevealed(false)
          }}
          format={(v) => `±${v.toFixed(2)}`}
        />
        <Segmented
          label="Bits"
          value={String(bits)}
          onChange={(v) => setBits(Number(v))}
          options={[2, 3, 4, 8].map((b) => ({ value: String(b), label: `${b} bits` }))}
        />
      </div>
      <Tracks
        rows={rows}
        range={withOut ? [-6.6, 6.6] : [-1.1, 1.1]}
        axis={withOut ? OUT_AXIS : CLEAN_AXIS}
        digits={bits >= 8 ? 3 : 2}
        tickNote={bits >= 8 ? '256 levels: too close together to draw' : undefined}
        label={`Eight weights on a ${2 ** bits}-level grid with step ${f3(s)}. Total squared error ${f3(q.sse)}.`}
      />
      <Readout
        items={[
          { k: 'Step size', v: f3(s) },
          { k: 'Total error', v: f3(q.sse), tone: revealed && Math.abs(q.sse - bestQ.sse) < 1e-4 ? 'accent' : undefined },
          { k: 'Biggest miss', v: f3(q.maxErr) },
          ...(withOut ? [{ k: 'Ordinary weights stored as 0', v: `${ordinaryZero} of 7`, tone: (ordinaryZero > 3 ? 'warn' : undefined) as 'warn' | undefined }] : []),
        ]}
      />
      <div className="mq-actions">
        <button
          type="button"
          className="mq-btn"
          onClick={() => {
            setReach(top)
            setRevealed(false)
          }}
        >
          Largest weight at the edge
        </button>
        <button
          type="button"
          className="mq-btn"
          onClick={() => {
            setReach(best * hi)
            setRevealed(true)
          }}
        >
          Show the least error
        </button>
      </div>
      {revealed ? (
        <p className="mq-note" aria-live="polite">
          The least total error for {bits} bits is {f3(bestQ.sse)}, with a step of {f3(best)} (the grid reaches ±
          {f2(best * hi)}).
          {Math.abs(best * hi - top) > 0.01 && !withOut
            ? ` That is a little inside the largest weight, ${f2(top)}.`
            : ''}
        </p>
      ) : null}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Act 3: the zero-point
// ---------------------------------------------------------------------------

/** A row that is all positive: a grid centred on zero wastes half its levels. */
export function ZeroPoint() {
  const [mode, setMode] = useState<'sym' | 'asym'>('sym')
  const mx = Math.max(...POSITIVE_ROW)
  const mn = Math.min(...POSITIVE_ROW)
  const data = useMemo(() => {
    if (mode === 'sym') {
      const s = mx / 7
      const q = quantise(POSITIVE_ROW, s, 4)
      return { s, z: 0, levels: levelsFor(s, 4), ints: q.ints.map(String), back: q.back, sse: q.sse }
    }
    const s = (mx - mn) / 15
    const z = Math.round(-mn / s)
    const ints = POSITIVE_ROW.map((x) => Math.min(15, Math.max(0, Math.round(x / s) + z)))
    const back = ints.map((k) => (k - z) * s)
    const sse = back.reduce((a, b, i) => a + (b - POSITIVE_ROW[i]) ** 2, 0)
    return { s, z, levels: Array.from({ length: 16 }, (_, k) => (k - z) * s), ints: ints.map(String), back, sse }
  }, [mode, mx, mn])
  const inside = data.levels.filter((l) => l >= mn - data.s / 2 && l <= mx + data.s / 2).length
  const rows: TrackRow[] = POSITIVE_ROW.map((w, i) => ({
    value: w,
    back: data.back[i],
    levels: data.levels,
    stored: data.ints[i],
  }))
  return (
    <div className="mq-fig">
      <Segmented
        label="Grid"
        value={mode}
        onChange={setMode}
        options={[
          { value: 'sym', label: 'Centred on zero' },
          { value: 'asym', label: 'With a zero-point' },
        ]}
      />
      <Tracks
        rows={rows}
        range={[-1.35, 1.35]}
        axis={[-1, 0, 1]}
        label={`Eight positive numbers on a 16-level grid. ${inside} of the 16 levels fall inside the range of the numbers. Total squared error ${f3(data.sse)}.`}
      />
      <Readout
        items={[
          { k: 'Step size', v: f3(data.s) },
          { k: 'Levels inside the data', v: `${inside} of 16`, tone: inside < 10 ? 'warn' : 'accent' },
          { k: 'Total error', v: f3(data.sse) },
          { k: 'Extra number to store', v: mode === 'sym' ? 'none' : `zero-point ${sgn(String(data.z))}` },
        ]}
      />
    </div>
  )
}

// ---------------------------------------------------------------------------
// Act 3: errors that add
// ---------------------------------------------------------------------------

/** One output is a sum over all the weights, so the misses add. Whether they cancel depends on the inputs. */
export function ErrorsAdd() {
  const [mode, setMode] = useState<'typical' | 'lined'>('typical')
  const s = absmaxScale(ROW, 4)
  const q = quantise(ROW, s, 4)
  const typical = INPUTS
  const lined = INPUTS.map((x, i) => Math.abs(x) * (q.err[i] < 0 ? -1 : 1))
  const x = mode === 'typical' ? typical : lined
  const prod = q.err.map((e, i) => e * x[i])
  const total = prod.reduce((a, b) => a + b, 0)
  const totalTypical = q.err.reduce((a, e, i) => a + e * typical[i], 0)
  const totalLined = q.err.reduce((a, e, i) => a + e * lined[i], 0)
  const scale = 0.06
  const sg = (v: number, d = 3) => sgn((v >= 0 ? '+' : '') + v.toFixed(d))
  return (
    <div className="mq-fig">
      <Segmented
        label="Inputs"
        value={mode}
        onChange={setMode}
        options={[
          { value: 'typical', label: 'Typical inputs' },
          { value: 'lined', label: 'Lined up with the misses' },
        ]}
      />
      <div className="mq-add" role="table" aria-label="Each weight's miss times its input">
        <div className="mq-add__row mq-add__row--head" role="row">
          <span role="columnheader">miss</span>
          <span role="columnheader">input</span>
          <span role="columnheader">miss × input</span>
          <span role="columnheader" />
        </div>
        {q.err.map((e, i) => (
          <div className="mq-add__row" role="row" key={i}>
            <span role="cell">{sg(e)}</span>
            <span role="cell">{sgn(x[i].toFixed(1))}</span>
            <span role="cell" className="mq-add__bar">
              <i className="mq-add__axis" />
              <i
                className={cx('mq-add__fill', prod[i] < 0 && 'is-neg')}
                style={{
                  width: `${(Math.min(Math.abs(prod[i]), scale) / scale) * 50}%`,
                  [prod[i] < 0 ? 'right' : 'left']: '50%',
                }}
              />
            </span>
            <span role="cell">{sg(prod[i])}</span>
          </div>
        ))}
        <div className="mq-add__row mq-add__row--sum" role="row">
          <span role="cell" />
          <span role="cell" />
          <span role="cell" className="mq-add__total">
            Error in the output
          </span>
          <span role="cell">{sg(total)}</span>
        </div>
      </div>
      <p className="mq-key" aria-hidden="true">
        <span>
          <i className="mq-swatch" style={{ background: 'var(--sb-q)' }} /> pushes the output up
        </span>
        <span>
          <i className="mq-swatch" style={{ background: 'var(--sb-k)' }} /> pushes it down
        </span>
      </p>
      <Readout
        items={[
          { k: 'Typical inputs', v: sg(totalTypical, 3) },
          { k: 'Lined up', v: sg(totalLined, 3), tone: 'warn' },
        ]}
      />
    </div>
  )
}

// ---------------------------------------------------------------------------
// Act 4: groups
// ---------------------------------------------------------------------------

/** The row with the outlier, stored with one scale, two, or four. */
export function SplitRow() {
  const [size, setSize] = useState(8)
  const r = quantiseGroups(ROW_OUT, size, 4)
  const rows: TrackRow[] = ROW_OUT.map((w, i) => {
    const g = r.groups.find((gr) => i >= gr.start && i < gr.end)!
    return {
      value: w,
      back: r.back[i],
      levels: levelsFor(g.s, 4),
      stored: String(r.ints[i]),
      heading: i === g.start && size < 8 ? `Group ${r.groups.indexOf(g) + 1}: step ${f3(g.s)}` : undefined,
      flag: i === 2 ? 'outlier' : undefined,
    }
  })
  const n = r.groups.length
  const totalBits = 8 * 4 + n * 16
  const ordinaryZero = ROW_OUT.reduce((c, _, i) => c + (i !== 2 && r.ints[i] === 0 ? 1 : 0), 0)
  return (
    <div className="mq-fig">
      <Segmented
        label="Group size"
        value={String(size)}
        onChange={(v) => setSize(Number(v))}
        options={[
          { value: '8', label: 'One scale' },
          { value: '4', label: 'Groups of 4' },
          { value: '2', label: 'Groups of 2' },
        ]}
      />
      <Tracks
        rows={rows}
        range={[-6.6, 6.6]}
        axis={OUT_AXIS}
        label={`The row with the outlier, stored with ${n} scale${n > 1 ? 's' : ''}. Total squared error ${f3(r.sse)}.`}
      />
      <Readout
        items={[
          { k: 'Total error', v: f3(r.sse), tone: size === 8 ? 'warn' : 'accent' },
          { k: 'Ordinary weights stored as 0', v: `${ordinaryZero} of 7` },
          { k: 'Storage', v: `32 + ${n} × 16 = ${totalBits} bits` },
          { k: 'Per weight', v: `${bitsWithScales(4, size).toFixed(0)} bits` },
        ]}
      />
    </div>
  )
}
