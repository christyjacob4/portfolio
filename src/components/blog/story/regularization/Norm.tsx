'use client'

// Act 6: what batch norm, layer norm and RMSNorm each average over.
// A small made-up grid of activations: 4 examples (rows) by 6 features (columns).

import React, { useState } from 'react'
import { Segmented } from '@/components/story/figure'
import { usePick } from '@/components/story/questions/context'
import { palette, withAlpha } from '@/components/story/palette'
import { cx } from '@/components/story/util'

/** Made-up activations after some layer, for four digits in a batch and six features. */
export const GRID: number[][] = [
  [1, 3, 0, 2, 4, 2],
  [2, 6, 1, 4, 8, 3],
  [6, 9, 3, 8, 9, 7],
  [3, 5, 2, 3, 6, 4],
]
const ROWS = GRID.length
const COLS = GRID[0].length
const ROW_NAMES = ['Digit 1', 'Digit 2', 'Digit 3', 'Digit 4']
const COL_NAMES = ['f1', 'f2', 'f3', 'f4', 'f5', 'f6']

export type NormKind = 'batch' | 'layer' | 'rms'

/** Which cells a cell is normalised together with, for a kind of norm and a batch of `n` examples. */
function group(kind: NormKind, r: number, c: number, n: number): [number, number][] {
  const out: [number, number][] = []
  if (kind === 'batch') for (let i = 0; i < n; i++) out.push([i, c])
  else for (let j = 0; j < COLS; j++) out.push([r, j])
  return out
}

function stats(kind: NormKind, cells: [number, number][]) {
  const v = cells.map(([r, c]) => GRID[r][c])
  const mean = v.reduce((s, x) => s + x, 0) / v.length
  const varc = v.reduce((s, x) => s + (x - mean) ** 2, 0) / v.length
  const ms = v.reduce((s, x) => s + x * x, 0) / v.length
  return { mean, std: Math.sqrt(varc), rms: Math.sqrt(ms) }
}

function normalised(kind: NormKind, r: number, c: number, n: number): number {
  const s = stats(kind, group(kind, r, c, n))
  if (kind === 'rms') return GRID[r][c] / s.rms
  if (s.std < 1e-9) return 0
  return (GRID[r][c] - s.mean) / s.std
}

const shade = (v: number, max = 9) => withAlpha(palette.text, 0.05 + (v / max) * 0.2)
const signed = (x: number) => (x >= 0 ? withAlpha(palette.accent, 0.08 + Math.min(1, x / 2) * 0.4) : withAlpha(palette.v, 0.08 + Math.min(1, -x / 2) * 0.4))
const f1 = (x: number) => (Math.abs(x) < 0.05 ? '0' : x.toFixed(1)).replace('-', '−')

// ---------------------------------------------------------------------------
// The grid as a question: click the cells that one number is averaged with
// ---------------------------------------------------------------------------

/** In a <Pick>: one highlighted cell, and the reader clicks every other cell that the norm averages it with. */
export function NormGrid({ focus = [1, 2] as [number, number] }: { focus?: [number, number] }) {
  const pick = usePick()
  return (
    <div className="rg-ng">
      <div className="rg-ng__grid" style={{ gridTemplateColumns: `72px repeat(${COLS}, minmax(0, 1fr))` }}>
        <span />
        {COL_NAMES.map((n) => (
          <span className="rg-ng__head" key={n}>
            {n}
          </span>
        ))}
        {GRID.map((row, r) => (
          <React.Fragment key={r}>
            <span className="rg-ng__rowname">{ROW_NAMES[r]}</span>
            {row.map((v, c) => {
              const key = `${r}-${c}`
              const isFocus = r === focus[0] && c === focus[1]
              const sel = pick?.selected.includes(key)
              const wrong = pick?.wrong.includes(key)
              const right = pick?.resolved && pick.answer.includes(key)
              return (
                <button
                  key={c}
                  type="button"
                  className={cx('rg-ng__cell', isFocus && 'is-focus', sel && 'is-selected', wrong && 'is-wrong', right && 'is-right')}
                  style={{ background: isFocus || sel || right ? undefined : shade(v) }}
                  disabled={!pick || isFocus || pick.resolved || wrong}
                  aria-label={`${ROW_NAMES[r]}, ${COL_NAMES[c]}, value ${v}${isFocus ? ', the cell to normalise' : ''}`}
                  onClick={() => pick?.pick(key)}
                >
                  {v}
                </button>
              )
            })}
          </React.Fragment>
        ))}
      </div>
      <p className="rg-ng__key">
        <i className="is-focus" /> the number being normalised {pick ? <>· click the others it is averaged with</> : null}
      </p>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Three norms, computed
// ---------------------------------------------------------------------------

/** Switch between batch norm, layer norm and RMSNorm on the same grid. Click a column or a row to see its average and spread. */
export function NormCompute() {
  const [kind, setKind] = useState<NormKind>('batch')
  const [n, setN] = useState(4)
  const [sel, setSel] = useState<[number, number]>([1, 2])
  const rows = kind === 'batch' ? n : ROWS
  const g = group(kind, Math.min(sel[0], rows - 1), sel[1], n)
  const st = stats(kind, g)
  const inGroup = (r: number, c: number) => g.some(([a, b]) => a === r && b === c)
  const one = kind === 'batch' && n === 1
  const what =
    kind === 'batch'
      ? `column ${COL_NAMES[sel[1]]} over ${n === 1 ? 'the 1 digit' : `the ${n} digits`} in the batch`
      : `${ROW_NAMES[Math.min(sel[0], ROWS - 1)]} over its 6 features`
  return (
    <div className="rg-lab rg-nc">
      <Segmented
        label="Kind of normalisation"
        value={kind}
        onChange={setKind}
        options={[
          { value: 'batch', label: 'Batch norm' },
          { value: 'layer', label: 'Layer norm' },
          { value: 'rms', label: 'RMSNorm' },
        ]}
      />
      {kind === 'batch' ? (
        <Segmented
          label="Digits in the batch"
          value={String(n)}
          onChange={(v) => setN(Number(v))}
          options={[
            { value: '1', label: '1 digit' },
            { value: '2', label: '2 digits' },
            { value: '4', label: '4 digits' },
          ]}
        />
      ) : null}
      <div className="rg-nc__grids">
        <div>
          <p className="rg-nc__title">Before</p>
          <div className="rg-ng__grid" style={{ gridTemplateColumns: `58px repeat(${COLS}, minmax(0, 1fr))` }}>
            <span />
            {COL_NAMES.map((name, c) => (
              <button type="button" key={name} className={cx('rg-ng__head is-btn', kind === 'batch' && sel[1] === c && 'is-on')} onClick={() => setSel([sel[0], c])} disabled={kind !== 'batch'} aria-label={`Column ${name}`}>
                {name}
              </button>
            ))}
            {GRID.map((row, r) => (
              <React.Fragment key={r}>
                <button
                  type="button"
                  className={cx('rg-ng__rowname is-btn', kind !== 'batch' && sel[0] === r && 'is-on', kind === 'batch' && r >= n && 'is-out')}
                  onClick={() => setSel([r, sel[1]])}
                  disabled={kind === 'batch'}
                  aria-label={ROW_NAMES[r]}
                >
                  {ROW_NAMES[r].replace('Digit ', 'D')}
                </button>
                {row.map((v, c) => {
                  const out = kind === 'batch' && r >= n
                  return (
                    <span key={c} className={cx('rg-ng__cell is-static', inGroup(r, c) && 'is-group', out && 'is-out')} style={{ background: inGroup(r, c) || out ? undefined : shade(v) }}>
                      {v}
                    </span>
                  )
                })}
              </React.Fragment>
            ))}
          </div>
        </div>
        <div>
          <p className="rg-nc__title">After</p>
          <div className="rg-ng__grid" style={{ gridTemplateColumns: `58px repeat(${COLS}, minmax(0, 1fr))` }}>
            <span />
            {COL_NAMES.map((name) => (
              <span className="rg-ng__head" key={name}>
                {name}
              </span>
            ))}
            {GRID.map((row, r) => (
              <React.Fragment key={r}>
                <span className="rg-ng__rowname">{ROW_NAMES[r].replace('Digit ', 'D')}</span>
                {row.map((_, c) => {
                  const out = kind === 'batch' && r >= n
                  const x = out ? 0 : normalised(kind, r, c, n)
                  return (
                    <span key={c} className={cx('rg-ng__cell is-static', inGroup(r, c) && 'is-group', out && 'is-out')} style={{ background: out ? undefined : signed(x) }}>
                      {out ? '·' : f1(x)}
                    </span>
                  )
                })}
              </React.Fragment>
            ))}
          </div>
        </div>
      </div>
      <div className="rg-nc__read" aria-live="polite">
        <p className="rg-rule">
          Outlined: <strong>{what}</strong>.{' '}
          {one ? (
            <>
              With one digit, the average of the column <em>is</em> the number itself, so every number minus its average is zero. The whole output is 0.
            </>
          ) : kind === 'rms' ? (
            <>
              RMSNorm skips the average: it divides by the root mean square, <strong>{st.rms.toFixed(2)}</strong> here. The numbers keep their sign and their offset.
            </>
          ) : (
            <>
              Average <strong>{st.mean.toFixed(2)}</strong>, spread (standard deviation) <strong>{st.std.toFixed(2)}</strong>. Each number becomes (number − average) ÷ spread, so the outlined group ends up with average 0 and spread 1.
            </>
          )}
        </p>
      </div>
      <p className="rg-rule rg-rule--small">{kind === 'batch' ? 'Click a column name to choose the column.' : 'Click a digit to choose the row.'} Green is above zero, pink below. Made-up numbers.</p>
    </div>
  )
}
