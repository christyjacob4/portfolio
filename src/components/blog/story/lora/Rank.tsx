'use client'

// Act 2: what rank is, how to see it, and what a low-rank approximation keeps.

import React, { useMemo, useState } from 'react'
import { Slider, useStep } from '@/components/story/figure'
import { palette } from '@/components/story/palette'
import { usePick } from '@/components/story/questions/context'
import { cx } from '@/components/story/util'
import { HeatGrid, Strip } from './Grid'
import {
  GRID_IDENTITY,
  GRID_NOISE,
  GRID_RANK1,
  GRID_RANK2,
  LAYERS,
  rankOf,
} from './example'

// ---------------------------------------------------------------------------
// Pick: which grid is one column times one row?
// ---------------------------------------------------------------------------

export const PICK_GRIDS: { id: string; name: string; m: number[][] }[] = [
  { id: '0', name: 'A', m: GRID_IDENTITY },
  { id: '1', name: 'B', m: GRID_NOISE },
  { id: '2', name: 'C', m: GRID_RANK1 },
  { id: '3', name: 'D', m: GRID_RANK2 },
]

export function WhichGrid() {
  const pick = usePick()
  return (
    <div className="lr-which" role="group" aria-label="Four grids of numbers">
      {PICK_GRIDS.map((g) => {
        const wrong = pick?.wrong.includes(g.id)
        const selected = pick?.selected.includes(g.id)
        const isAnswer = pick?.resolved && pick.answer.includes(g.id)
        const body = (
          <>
            <span className="lr-which__name">{g.name}</span>
            <HeatGrid m={g.m} size="sm" label={`Grid ${g.name}`} />
            {pick?.resolved ? (
              <span className="lr-which__rank">rank {rankOf(g.m)}</span>
            ) : null}
          </>
        )
        return pick && !pick.resolved ? (
          <button
            key={g.id}
            type="button"
            className={cx('lr-which__opt', selected && 'is-selected', wrong && 'is-wrong')}
            onClick={() => pick.pick(g.id)}
            disabled={wrong}
            aria-label={`Grid ${g.name}`}
          >
            {body}
          </button>
        ) : (
          <div key={g.id} className={cx('lr-which__opt', isAnswer && 'is-answer')}>
            {body}
          </div>
        )
      })}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Steps: build a grid from layers, each one column times one row
// ---------------------------------------------------------------------------

export function RankBuilder() {
  const { step } = useStep(0)
  const [l1, l2] = LAYERS
  return (
    <div className="lr-rb" data-step={step}>
      {step === 0 ? (
        <>
          <p className="lr-rb__title">One column times one row</p>
          <div className="lr-rb__outer">
            <span />
            <Strip values={l1.row} color={palette.k} label="row" />
            <Strip values={l1.col} vertical color={palette.q} label="column" />
            <HeatGrid m={GRID_RANK1} size="sm" label="Column times row: a 6 by 6 grid" />
          </div>
          <p className="lr-rb__foot">
            Each cell is its column number times its row number. 12 numbers build all 36 cells. Every row is a
            multiple of the first.
          </p>
        </>
      ) : null}
      {step === 1 ? (
        <>
          <p className="lr-rb__title">Add a second layer: rank 2</p>
          <div className="lr-rb__sum">
            <figure>
              <HeatGrid m={GRID_RANK1} size="xs" numbers={false} label="First layer" />
              <figcaption>layer 1</figcaption>
            </figure>
            <span aria-hidden="true">+</span>
            <figure>
              <HeatGrid
                m={l2.col.map((u) => l2.row.map((v) => u * v))}
                size="xs"
                numbers={false}
                label="Second layer"
              />
              <figcaption>layer 2</figcaption>
            </figure>
            <span aria-hidden="true">=</span>
            <figure>
              <HeatGrid m={GRID_RANK2} size="xs" numbers={false} label="Sum of the two layers" />
              <figcaption>rank {rankOf(GRID_RANK2)}</figcaption>
            </figure>
          </div>
          <p className="lr-rb__foot">12 + 12 = 24 numbers describe all 36 cells. The sum is no longer a single multiplication table, and its rank is 2.</p>
        </>
      ) : null}
      {step === 2 ? (
        <>
          <p className="lr-rb__title">What each layer costs</p>
          <div className="lr-rb__cost" role="img" aria-label="Numbers needed for 1 to 6 layers: 12, 24, 36, 48, 60, 72. The full grid has 36 cells.">
            {[1, 2, 3, 4, 5, 6].map((k) => (
              <div key={k} className="lr-rb__costrow">
                <span>{k} {k === 1 ? 'layer' : 'layers'}</span>
                <span className="lr-rb__costbar">
                  <i
                    style={{
                      width: `${((12 * k) / 72) * 100}%`,
                      background: 12 * k < 36 ? palette.accent : 12 * k === 36 ? palette.muted : palette.warn,
                    }}
                  />
                  <b style={{ left: `${(36 / 72) * 100}%` }} aria-hidden="true" />
                </span>
                <span className="lr-rb__costnum">{12 * k}</span>
              </div>
            ))}
          </div>
          <p className="lr-rb__foot">The line is the 36 cells of the grid itself. Layers only save numbers while there are fewer than 3.</p>
        </>
      ) : null}
      {step === 3 ? (
        <>
          <p className="lr-rb__title">A grid with no pattern</p>
          <div className="lr-rb__one">
            <HeatGrid m={GRID_NOISE} size="sm" label="A grid with no pattern" />
          </div>
          <p className="lr-rb__foot">
            No row is a multiple of another. It takes all {rankOf(GRID_NOISE)} layers, 72 numbers, to rebuild
            36 cells. Its rank is {rankOf(GRID_NOISE)}, the largest a 6 by 6 grid can have.
          </p>
        </>
      ) : null}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Are you sure: zeros and rank are different things
// ---------------------------------------------------------------------------

export function ZerosVsRank() {
  const zeros = (m: number[][]) => m.flat().filter((x) => x === 0).length
  return (
    <div className="lr-zr">
      {[
        { m: GRID_RANK1, name: 'Dense, every cell non-zero' },
        { m: GRID_IDENTITY, name: 'Mostly zeros' },
      ].map((g) => (
        <figure key={g.name}>
          <HeatGrid m={g.m} size="sm" label={g.name} />
          <figcaption>
            <strong>{g.name}</strong>
            <span>{zeros(g.m)} of 36 cells are zero</span>
            <span className="lr-zr__rank">rank {rankOf(g.m)}</span>
          </figcaption>
        </figure>
      ))}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Compress a picture by keeping its top few layers (SVD)
// ---------------------------------------------------------------------------

const N = 32

/** A made-up 32 by 32 picture: a cross, a ring and a slow brightness ramp. */
function makePicture(): number[][] {
  return Array.from({ length: N }, (_, y) =>
    Array.from({ length: N }, (_, x) => {
      const cross = Math.abs(x - 15.5) < 2.2 || Math.abs(y - 15.5) < 2.2 ? 0.75 : 0
      const d = Math.hypot(x - 15.5, y - 15.5)
      const ring = Math.abs(d - 11) < 1.7 ? 1 : 0
      const ramp = 0.1 + 0.2 * (x / (N - 1))
      return Math.max(cross, ring, ramp)
    }),
  )
}

/** Thin SVD by one-sided Jacobi rotations: A = U diag(S) V^T, S sorted high to low. */
function svd(a: number[][]) {
  const m = a.length
  const n = a[0].length
  const U = a.map((r) => r.slice())
  const V: number[][] = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)))
  for (let sweep = 0; sweep < 40; sweep++) {
    let rotated = false
    for (let i = 0; i < n - 1; i++) {
      for (let j = i + 1; j < n; j++) {
        let alpha = 0
        let beta = 0
        let gamma = 0
        for (let k = 0; k < m; k++) {
          alpha += U[k][i] * U[k][i]
          beta += U[k][j] * U[k][j]
          gamma += U[k][i] * U[k][j]
        }
        if (Math.abs(gamma) <= 1e-12 * Math.sqrt(alpha * beta) || gamma === 0) continue
        rotated = true
        const zeta = (beta - alpha) / (2 * gamma)
        const t = Math.sign(zeta || 1) / (Math.abs(zeta) + Math.sqrt(1 + zeta * zeta))
        const c = 1 / Math.sqrt(1 + t * t)
        const s = c * t
        for (let k = 0; k < m; k++) {
          const ui = U[k][i]
          const uj = U[k][j]
          U[k][i] = c * ui - s * uj
          U[k][j] = s * ui + c * uj
        }
        for (let k = 0; k < n; k++) {
          const vi = V[k][i]
          const vj = V[k][j]
          V[k][i] = c * vi - s * vj
          V[k][j] = s * vi + c * vj
        }
      }
    }
    if (!rotated) break
  }
  const S = Array.from({ length: n }, (_, j) => Math.sqrt(U.reduce((s, row) => s + row[j] * row[j], 0)))
  const order = S.map((_, i) => i).sort((p, q) => S[q] - S[p])
  return {
    S: order.map((i) => S[i]),
    u: order.map((i) => U.map((row) => (S[i] > 1e-12 ? row[i] / S[i] : 0))),
    v: order.map((i) => V.map((row) => row[i])),
  }
}

function PictureSvg({ m, label }: { m: number[][]; label: string }) {
  return (
    <svg className="lr-pic__img" viewBox={`0 0 ${N} ${N}`} shapeRendering="crispEdges" role="img" aria-label={label}>
      {m.map((row, y) =>
        row.map((v, x) => (
          <rect
            key={`${y}-${x}`}
            x={x}
            y={y}
            width={1}
            height={1}
            fill={palette.ink}
            fillOpacity={Math.max(0, Math.min(1, v))}
          />
        )),
      )}
    </svg>
  )
}

export function CompressPicture() {
  const [k, setK] = useState(4)
  const pic = useMemo(() => makePicture(), [])
  const dec = useMemo(() => svd(pic), [pic])
  const approx = useMemo(() => {
    const out = Array.from({ length: N }, () => new Array(N).fill(0))
    for (let r = 0; r < k; r++) {
      for (let y = 0; y < N; y++) {
        for (let x = 0; x < N; x++) out[y][x] += dec.S[r] * dec.u[r][y] * dec.v[r][x]
      }
    }
    return out
  }, [dec, k])
  const total = dec.S.reduce((s, x) => s + x * x, 0)
  const kept = dec.S.slice(0, k).reduce((s, x) => s + x * x, 0) / total
  const maxS = dec.S[0]
  const stored = k * (N + N)
  return (
    <div className="lr-pic">
      <Slider label="Layers kept" value={k} min={1} max={16} onChange={setK} />
      <div className="lr-pic__row">
        <figure>
          <PictureSvg m={pic} label="The original 32 by 32 picture" />
          <figcaption>Original: {N * N} numbers</figcaption>
        </figure>
        <figure>
          <PictureSvg m={approx} label={`The picture rebuilt from ${k} layers`} />
          <figcaption>
            {k} {k === 1 ? 'layer' : 'layers'}: {stored} numbers
          </figcaption>
        </figure>
      </div>
      <div className="lr-pic__chart">
      <div
        className="lr-pic__sv"
        role="img"
        aria-label={`Size of each of the first 16 layers. The top ${k} are kept, holding ${(kept * 100).toFixed(1)} percent of the picture's energy.`}
      >
        {dec.S.slice(0, 16).map((s, i) => (
          <span key={i} className={cx(i < k && 'is-kept')}>
            <i style={{ height: `${Math.max(2, (s / maxS) * 100)}%` }} />
          </span>
        ))}
      </div>
      <p className="lr-pic__axis" aria-hidden="true">
        <span>layer 1</span>
        <span>layer 16</span>
      </p>
      <p className="lr-pic__note">
        Bars: how much each layer adds, largest first. Kept: <strong>{(kept * 100).toFixed(1)}%</strong> of the
        picture’s energy (the sum of squares).
      </p>
      </div>
    </div>
  )
}
