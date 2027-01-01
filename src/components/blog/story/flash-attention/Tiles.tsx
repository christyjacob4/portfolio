'use client'

// Act 3: the grid worked through in tiles. TileWindow slides a 4 by 4 window
// over the 8 by 8 grid of the running example; only the output rows ever go to
// far memory. TileBudget makes the trade-off concrete: a bigger tile means
// fewer trips, as long as the tile fits in near memory.

import React, { useState } from 'react'
import { Segmented, useStep } from '@/components/story/figure'
import { cx } from '@/components/story/util'
import {
  BLOCK,
  busSeconds,
  fmtBytes,
  fmtTime,
  fmt,
  fmtInt,
  QUERY_ROW,
  SRAM_KB_PER_SM,
  standardSteps,
  TOKENS,
  tileFootprint,
  tiledTraffic,
} from './example'

const N = TOKENS.length

/** Which tile the window is on at each step: [query block, key block] or null. */
const WINDOWS: ([number, number] | null)[] = [null, [0, 0], [0, 1], null, [1, 0], [1, 1], null]
/** How many query blocks have had their output written by each step. */
const WRITTEN = [0, 0, 0, 1, 1, 1, 2]
/** Which tiles have been visited by each step. */
const VISITED: [number, number][][] = [
  [],
  [],
  [[0, 0]],
  [[0, 0], [0, 1]],
  [[0, 0], [0, 1]],
  [[0, 0], [0, 1], [1, 0]],
  [[0, 0], [0, 1], [1, 0], [1, 1]],
]

/** The 8 by 8 grid as a window that moves. Driven by <Steps>. */
export function TileWindow() {
  const { step } = useStep(0)
  const i = Math.min(step, WINDOWS.length - 1)
  const win = WINDOWS[i]
  const written = WRITTEN[i]
  const visited = VISITED[i]
  const inWindow = (r: number, c: number) =>
    !!win && Math.floor(r / BLOCK) === win[0] && Math.floor(c / BLOCK) === win[1]
  const wasVisited = (r: number, c: number) =>
    visited.some(([a, b]) => Math.floor(r / BLOCK) === a && Math.floor(c / BLOCK) === b)
  const nearNow = win ? BLOCK * BLOCK : 0

  return (
    <div className="fa-tw" data-step={i}>
      <div className="fa-tw__grid" role="img" aria-label="The 8 by 8 grid of scores with a 4 by 4 window on it">
        <span className="fa-tw__corner" />
        <span className="fa-tw__colhead is-a">keys 1 to 4</span>
        <span className="fa-tw__colhead is-b">keys 5 to 8</span>
        <span className="fa-tw__outhead">out</span>
        {TOKENS.map((t, r) => (
          <React.Fragment key={t + r}>
            {r === BLOCK ? <span className="fa-tw__gap" /> : null}
            <span className={cx('fa-tw__word', r === QUERY_ROW && 'is-query')}>{t}</span>
            {TOKENS.map((_, c) => {
              const state = inWindow(r, c) ? 'window' : wasVisited(r, c) ? 'used' : 'ghost'
              return (
                <React.Fragment key={c}>
                  {c === BLOCK ? <span className="fa-tw__spacer" /> : null}
                  <span className={cx('fa-tw__cell', `is-${state}`)} />
                </React.Fragment>
              )
            })}
            <span className="fa-tw__spacer" />
            <span className={cx('fa-tw__out', Math.floor(r / BLOCK) < written && 'is-written')} />
          </React.Fragment>
        ))}
      </div>

      <ul className="fa-tw__legend" aria-hidden="true">
        <li>
          <span className="fa-tw__cell is-ghost" /> never stored
        </li>
        <li>
          <span className="fa-tw__cell is-window" /> near memory now
        </li>
        <li>
          <span className="fa-tw__cell is-used" /> used, gone
        </li>
      </ul>

      <dl className="fa-tw__count">
        <div>
          <dt>Scores in far memory</dt>
          <dd>
            <strong>0</strong> <span>of {N * N}</span>
          </dd>
        </div>
        <div>
          <dt>Scores in near memory now</dt>
          <dd>
            <strong className={nearNow ? 'is-on' : ''}>{nearNow}</strong> <span>of {N * N}</span>
          </dd>
        </div>
        <div>
          <dt>Output rows written</dt>
          <dd>
            <strong>{written * BLOCK}</strong> <span>of {N}</span>
          </dd>
        </div>
      </dl>
    </div>
  )
}

// ---------------------------------------------------------------------------

const BLOCKS = [
  { value: '64', label: '64' },
  { value: '128', label: '128' },
  { value: '256', label: '256' },
]
const N_BUDGET = 16384
const LIMIT = SRAM_KB_PER_SM * 1024
const AXIS = 440 * 1024

/** What one tile needs in near memory, and how much traffic the tiling saves. */
export function TileBudget() {
  const [b, setB] = useState('128')
  const block = Number(b)
  const f = tileFootprint(block)
  const fits = f.total <= LIMIT
  const standard = standardSteps(N_BUDGET).reduce((a, t) => a + t.bytes, 0)
  const tiled = tiledTraffic(N_BUDGET, block)
  const parts: { id: string; label: string; v: number; cls: string }[] = [
    { id: 'q', label: 'Q block', v: f.q, cls: 'is-q' },
    { id: 'k', label: 'K block', v: f.k, cls: 'is-k' },
    { id: 'v', label: 'V block', v: f.v, cls: 'is-v' },
    { id: 'o', label: 'running output', v: f.o, cls: 'is-o' },
    { id: 's', label: 'tile of scores', v: f.s, cls: 'is-g' },
    { id: 'm', label: 'max and sum', v: f.stats, cls: 'is-m' },
  ]
  const kb = (x: number) => `${fmt(x / 1024, x / 1024 >= 10 ? 0 : 1)} KB`

  return (
    <div className="fa-tb">
      <Segmented label="Tile size, in rows and columns" value={b} onChange={setB} options={BLOCKS} />

      <div className="fa-tb__sec">
        <p className="fa-tb__title">
          What one {block} × {block} tile keeps in near memory
          <span className={cx('fa-tb__verdict', fits ? 'is-fit' : 'is-over')}>
            {kb(f.total)} {fits ? 'fits' : 'does not fit'} in {SRAM_KB_PER_SM} KB
          </span>
        </p>
        <div className="fa-tb__stack" role="img" aria-label={`${kb(f.total)} needed, ${SRAM_KB_PER_SM} KB available`}>
          {parts.map((p) => (
            <span key={p.id} className={cx('fa-tb__part', p.cls)} style={{ width: `${(p.v / AXIS) * 100}%` }} />
          ))}
          <span className="fa-tb__limit" style={{ left: `${(LIMIT / AXIS) * 100}%` }}>
            <i>{SRAM_KB_PER_SM} KB</i>
          </span>
        </div>
        <ul className="fa-tb__key">
          {parts.map((p) => (
            <li key={p.id}>
              <span className={cx('fa-tb__sw', p.cls)} />
              {p.label} <b>{kb(p.v)}</b>
            </li>
          ))}
        </ul>
      </div>

      <div className="fa-tb__sec">
        <p className="fa-tb__title">
          Data crossing to far memory at N = {fmtInt(N_BUDGET)}, one head
        </p>
        <div className="fa-tb__bars">
          <div className="fa-tb__bar">
            <span className="fa-tb__name">Standard</span>
            <span className="fa-tb__track">
              <span className="fa-tb__fill is-std" style={{ width: '100%' }} />
            </span>
            <span className="fa-tb__n">{fmtBytes(standard)}</span>
          </div>
          <div className="fa-tb__bar">
            <span className="fa-tb__name">Tiled</span>
            <span className="fa-tb__track">
              <span className="fa-tb__fill is-tiled" style={{ width: `${(tiled / standard) * 100}%` }} />
            </span>
            <span className="fa-tb__n">{fmtBytes(tiled)}</span>
          </div>
        </div>
        <p className="fa-tb__read">
          {fmt(standard / tiled, 1)} times less, which is {fmtTime(busSeconds(standard))} of bus time against{' '}
          {fmtTime(busSeconds(tiled))} at 1.5 TB/s. Doubling the tile halves the trips to K and V.
        </p>
      </div>
    </div>
  )
}
