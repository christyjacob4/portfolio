'use client'

// Act 5: the shuffle test (attention cannot see order) and the clock dials of
// the sinusoidal position encoding.

import React, { useMemo, useState } from 'react'
import { Segmented, Slider } from '@/components/story/figure'
import { divergingFill, palette } from '@/components/story/palette'
import { SortableList } from '@/components/story/questions/Arrange'
import { useStoryValue } from '@/components/story/store'
import { cx } from '@/components/story/util'
import { normals, positionEncoding, SHORT, softmax } from './example'

const D = 8

function matrix(seed: number, rows: number, cols: number, scale = 1) {
  const z = normals(seed, rows * cols)
  return Array.from({ length: rows }, (_, r) => z.slice(r * cols, (r + 1) * cols).map((x) => x * scale))
}
const EMB: Record<string, number[]> = Object.fromEntries(
  SHORT.map((w, i) => [w, normals(100 + i, D)]),
)
const WQ = matrix(7, D, D, 1 / Math.sqrt(D))
const WK = matrix(8, D, D, 1 / Math.sqrt(D))
const WV = matrix(9, D, D, 1 / Math.sqrt(D))

const mul = (x: number[], W: number[][]) =>
  W[0].map((_, j) => x.reduce((s, xi, i) => s + xi * W[i][j], 0))
const dot = (a: number[], b: number[]) => a.reduce((s, x, i) => s + x * b[i], 0)

/** One layer of self-attention on the words in `order`, optionally with positions added. */
function selfAttention(order: string[], positions: boolean): Record<string, number[]> {
  const X = order.map((w, p) =>
    positions ? EMB[w].map((x, i) => x + positionEncoding(p, D)[i]) : EMB[w],
  )
  const Q = X.map((x) => mul(x, WQ))
  const K = X.map((x) => mul(x, WK))
  const V = X.map((x) => mul(x, WV))
  const out: Record<string, number[]> = {}
  order.forEach((w, i) => {
    const a = softmax(K.map((k) => dot(Q[i], k) / Math.sqrt(D)))
    out[w] = V[0].map((_, d) => a.reduce((s, ai, j) => s + ai * V[j][d], 0))
  })
  return out
}

const ORIGINAL = SHORT.slice()
const SCALE = (() => {
  const o = selfAttention(ORIGINAL, false)
  return 1 / (Math.max(...Object.values(o).flat().map(Math.abs)) * 1.1)
})()

function Strip({ v, label }: { v: number[]; label: string }) {
  return (
    <span className="tf-strip" role="img" aria-label={label}>
      {v.map((x, i) => (
        <span key={i} style={{ background: divergingFill(x * SCALE) }} />
      ))}
    </span>
  )
}

/**
 * Drag the words into a new order. Each word's output from one attention
 * layer is drawn as a colour strip under it. Without positions the strips
 * travel with their words unchanged; with positions they change.
 */
export function ShuffleTest({ positionsDefault = 'off' }: { positionsDefault?: 'off' | 'on' }) {
  const [order, setOrder] = useState<string[]>(ORIGINAL)
  const [pos, setPos] = useState<'off' | 'on'>(positionsDefault)
  const positions = pos === 'on'
  const now = useMemo(() => selfAttention(order, positions), [order, positions])
  const base = useMemo(() => selfAttention(ORIGINAL, positions), [positions])
  const changed = (w: string) => now[w].some((x, i) => Math.abs(x - base[w][i]) > 1e-6)
  const anyChanged = order.some(changed)
  const isOriginal = order.every((w, i) => w === ORIGINAL[i])

  return (
    <div className="tf-shuffle">
      <div className="tf-shuffle__top">
        <Segmented
          label="Position information"
          value={pos}
          onChange={setPos}
          options={[
            { value: 'off', label: 'No positions' },
            { value: 'on', label: 'Positions added' },
          ]}
        />
        <button
          type="button"
          className="sb-link-btn tf-shuffle__reset"
          onClick={() => setOrder(isOriginal ? ['tired', 'was', 'The', 'too', 'animal'] : ORIGINAL)}
        >
          {isOriginal ? 'Shuffle' : 'Put back in order'}
        </button>
      </div>
      <SortableList
        items={SHORT.map((w) => ({ id: w, label: w }))}
        order={order}
        onChange={setOrder}
        direction="horizontal"
        label="Words of the sentence, in the order the model reads them"
        className="tf-shuffle__list"
        renderItem={(item) => (
          <span className="tf-shuffle__out">
            <Strip v={now[item.id]} label={`Output for ${item.id}`} />
            <span className={cx('tf-shuffle__tag', changed(item.id) && 'is-changed')}>
              {changed(item.id) ? 'changed' : 'same'}
            </span>
          </span>
        )}
      />
      <p className="tf-shuffle__verdict" aria-live="polite">
        {isOriginal
          ? 'This is the original order. Move a word to compare.'
          : anyChanged
            ? 'With positions added, moving words changes what comes out.'
            : 'Every word comes out exactly as it did in the original order. The model cannot tell the two sentences apart.'}
      </p>
    </div>
  )
}

// ---------------------------------------------------------------------------
// The clock
// ---------------------------------------------------------------------------

const PE_D = 16
const PE_POSITIONS = 64

function periodOf(k: number) {
  return 2 * Math.PI * Math.pow(10000, (2 * k) / PE_D)
}

/**
 * A row of dials, one per pair of dimensions, each turning at its own speed
 * as the position grows; under them, the full pattern for 64 positions.
 * Drag the position (here or in the text) and every dial moves.
 */
export function PositionClock() {
  const [p, setP] = useStoryValue('pos', 3)
  const pe = positionEncoding(p, PE_D)
  const heat = useMemo(
    () => Array.from({ length: PE_POSITIONS }, (_, q) => positionEncoding(q, PE_D)),
    [],
  )
  const cell = 100 / PE_POSITIONS
  return (
    <div className="tf-clock">
      <Slider label="Position" value={p} min={0} max={PE_POSITIONS - 1} onChange={setP} />
      <div className="tf-clock__dials">
        {Array.from({ length: PE_D / 2 }, (_, k) => {
          const s = pe[2 * k]
          const c = pe[2 * k + 1]
          const period = periodOf(k)
          return (
            <div className="tf-dial" key={k}>
              <svg viewBox="-24 -24 48 48" aria-hidden="true">
                <circle r="20" fill="none" stroke={palette.rule} strokeWidth="1.5" />
                <line x1="0" y1="0" x2={s * 17} y2={-c * 17} stroke={k < 3 ? palette.q : palette.k} strokeWidth="2.5" strokeLinecap="round" />
                <circle r="2.5" fill={palette.ink} />
              </svg>
              <span className="tf-dial__label">
                {period >= 1000 ? `${Math.round(period / 1000)}k` : Math.round(period)}
              </span>
            </div>
          )
        })}
      </div>
      <p className="tf-clock__caption">
        Each dial is one pair of numbers (a sine and a cosine) in the vector for position {p}. The
        number under a dial is how many positions one full turn takes: fast dials tell nearby
        positions apart, slow ones tell far ones apart.
      </p>
      <div className="tf-heat" role="img" aria-label={`Position encodings for positions 0 to ${PE_POSITIONS - 1}, ${PE_D} numbers each. Position ${p} is outlined.`}>
        <svg viewBox={`0 0 100 ${PE_D * 2.4}`} preserveAspectRatio="none" aria-hidden="true">
          {heat.map((v, q) =>
            v.map((x, i) => (
              <rect key={`${q}-${i}`} x={q * cell} y={i * 2.4} width={cell + 0.05} height={2.45} fill={divergingFill(x)} />
            )),
          )}
          <rect x={p * cell} y={0} width={cell} height={PE_D * 2.4} fill="none" stroke={palette.ink} strokeWidth={0.35} vectorEffect="non-scaling-stroke" />
        </svg>
        <div className="tf-heat__axis" aria-hidden="true">
          <span>position 0</span>
          <span>63</span>
        </div>
        <div className="tf-heat__legend" aria-hidden="true">
          <span>
            <i style={{ background: palette.k }} /> −1
          </span>
          <span>
            <i style={{ background: palette.q }} /> +1
          </span>
          <span>rows: the 16 numbers, fast at the top</span>
        </div>
      </div>
    </div>
  )
}
