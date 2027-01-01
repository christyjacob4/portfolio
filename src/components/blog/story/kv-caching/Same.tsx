'use client'

// Act 2: what cannot change. Spot the difference between two steps, see why
// through the layers, and see who reads what later.

import React, { useState } from 'react'
import { Segmented, Slider } from '@/components/story/figure'
import { palette } from '@/components/story/palette'
import { usePick } from '@/components/story/questions/context'
import { cx } from '@/components/story/util'
import { fmt, K, outputFor, Q, TOKENS, V } from './example'

const COLS = [
  { id: 'q', label: 'query', color: palette.q },
  { id: 'k', label: 'key', color: palette.k },
  { id: 'v', label: 'value', color: palette.v },
  { id: 'out', label: 'attention output', color: palette.accent },
] as const

const cellValue = (row: number, col: number): number[] =>
  col === 0 ? Q[row] : col === 1 ? K[row] : col === 2 ? V[row] : outputFor(row)

const minus = (t: string) => t.replace('-', '\u2212')
const fmtVec = (v: number[], col: number) =>
  v.map((x) => minus(col === 3 ? fmt(x, 1) : String(x))).join(' ')

function Table({
  rows,
  title,
  clickable,
}: {
  rows: number
  title: string
  clickable: boolean
}) {
  const pick = usePick()
  return (
    <div className="kv-cmp__table" role="group" aria-label={title}>
      <p className="kv-cmp__title">{title}</p>
      <div className="kv-cmp__grid">
        <span aria-hidden="true" />
        {COLS.map((c) => (
          <span key={c.id} className="kv-cmp__col" style={{ color: c.color }}>
            {c.label}
          </span>
        ))}
        {[0, 1, 2, 3].map((r) => {
          const ghost = r >= rows
          return (
            <React.Fragment key={r}>
              <span className={cx('kv-cmp__row', ghost && 'is-ghost')}>{TOKENS[r]}</span>
              {COLS.map((c, ci) => {
                if (ghost)
                  return (
                    <span key={c.id} className="kv-cmp__cell is-ghost" aria-hidden="true">
                      not yet
                    </span>
                  )
                const value = `${r}-${ci}`
                const label = `${TOKENS[r]}, ${c.label}: ${fmtVec(cellValue(r, ci), ci)}`
                const selected = clickable && (pick?.selected.includes(value) ?? false)
                const wrong = clickable && (pick?.wrong.includes(value) ?? false)
                const isAnswer = clickable && !!pick?.resolved && pick.answer.includes(value)
                const cls = cx(
                  'kv-cmp__cell',
                  selected && !pick?.resolved && 'is-selected',
                  wrong && 'is-wrong',
                  isAnswer && 'is-answer',
                )
                const text = fmtVec(cellValue(r, ci), ci)
                return clickable && pick && !pick.resolved ? (
                  <button
                    key={c.id}
                    type="button"
                    className={cls}
                    aria-pressed={selected}
                    aria-label={label}
                    onClick={() => pick.pick(value)}
                  >
                    {text}
                  </button>
                ) : (
                  <span key={c.id} className={cls} aria-label={label}>
                    {text}
                  </span>
                )
              })}
            </React.Fragment>
          )
        })}
      </div>
    </div>
  )
}

/**
 * Two steps of the same layer, side by side. Inside a <Pick> the reader clicks
 * every cell in the right-hand table that is new or different.
 */
export function ChangedCells() {
  return (
    <div className="kv-cmp">
      <Table rows={3} title="Step 3: after writing sat" clickable={false} />
      <Table rows={4} title="Step 4: after writing on" clickable />
    </div>
  )
}

// ---------------------------------------------------------------------------
// Why it also holds in the layers above
// ---------------------------------------------------------------------------

const LAYERS = 4
const names = (i: number) => {
  const w = TOKENS.slice(0, i + 1)
  return w.length === 1 ? w[0] : `${w.slice(0, -1).join(', ')} and ${w[w.length - 1]}`
}

/**
 * The layers of the model for six tokens. A token's keys and values at layer l
 * are built from the layer below, and only from tokens up to itself, so
 * nothing to the left of the newest token can change at any layer.
 */
export function DependencyCone() {
  const [written, setWritten] = useState(5)
  const [rawSel, setSel] = useState<{ l: number; i: number }>({ l: 3, i: 2 })
  const sel = { l: rawSel.l, i: Math.min(rawSel.i, written - 1) }
  const isDep = (l: number, i: number) => l < sel.l && i <= sel.i
  const isSelf = (l: number, i: number) => l === sel.l && i === sel.i
  const unreachable = (i: number) => i > sel.i
  const layersTop = Array.from({ length: LAYERS }, (_, k) => LAYERS - k)
  return (
    <div className="kv-cone">
      <Slider
        label="Tokens written so far"
        value={written}
        min={3}
        max={6}
        onChange={setWritten}
        format={(v) => `${v} (newest: ${TOKENS[v - 1]})`}
      />
      <div className="kv-cone__grid" role="group" aria-label="Keys and values of each token at each layer. Choose one to see what it is built from.">
        <span aria-hidden="true" />
        {TOKENS.map((t, i) => (
          <span
            key={i}
            className={cx('kv-cone__tok', i >= written && 'is-future', i === written - 1 && 'is-newest')}
          >
            {t}
          </span>
        ))}
        {layersTop.map((l) => (
          <React.Fragment key={l}>
            <span className="kv-cone__layer">layer {l}</span>
            {TOKENS.map((t, i) => {
              const future = i >= written
              const newest = i === written - 1
              const cls = cx(
                'kv-cone__node',
                future && 'is-future',
                newest && 'is-newest',
                isSelf(l, i) && 'is-self',
                isDep(l, i) && 'is-dep',
                !future && unreachable(i) && 'is-blocked',
              )
              return future ? (
                <span key={i} className={cls} aria-hidden="true" />
              ) : (
                <button
                  key={i}
                  type="button"
                  className={cls}
                  aria-pressed={isSelf(l, i)}
                  aria-label={`Layer ${l}, ${t}${newest ? ' (the newest token)' : ''}`}
                  onClick={() => setSel({ l, i })}
                >
                  {newest ? 'new' : isSelf(l, i) ? 'this' : ''}
                </button>
              )
            })}
          </React.Fragment>
        ))}
      </div>
      <p className="kv-cone__read" aria-live="polite">
        <strong>
          Layer {sel.l}, {TOKENS[sel.i]}
        </strong>{' '}
        {sel.l === 1 ? (
          <>is built from the embedding of {TOKENS[sel.i]} alone.</>
        ) : (
          <>
            is built from layer {sel.l - 1} at {names(sel.i)}, and from nothing to the right of {TOKENS[sel.i]}.
          </>
        )}{' '}
        {sel.i < written - 1 ? (
          <>
            The newest word, <em>{TOKENS[written - 1]}</em>, is to its right, so it cannot touch it.
          </>
        ) : (
          <>This is the newest word, so everything in its column is new.</>
        )}
      </p>
      <p className="kv-cone__key">
        <span className="kv-cone__sw is-newest" /> new this step <span className="kv-cone__sw is-dep" /> what the chosen
        one is built from <span className="kv-cone__sw is-blocked" /> can never reach it
      </p>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Who reads what, later
// ---------------------------------------------------------------------------

const STORED = [
  { id: 'q', name: 'queries', color: palette.q },
  { id: 'k', name: 'keys', color: palette.k },
  { id: 'v', name: 'values', color: palette.v },
] as const

/**
 * Rows are the word being written, columns the word whose vector might be
 * read. A query is read once, in its own row. Keys and values are read in
 * every row from their own onward.
 */
export function WhoReadsWhat() {
  const [follow, setFollow] = useState('1')
  const f = Number(follow)
  const N = TOKENS.length
  const reads = (kind: string) => (kind === 'q' ? 1 : N - f)
  return (
    <div className="kv-who">
      <Segmented
        label="Follow the vectors of this word"
        value={follow}
        onChange={setFollow}
        options={TOKENS.map((t, i) => ({ value: String(i), label: t }))}
      />
      <div className="kv-who__plots">
        {STORED.map((s) => (
          <div className="kv-who__plot" key={s.id}>
            <p className="kv-who__name" style={{ color: s.color }}>
              {s.name}
            </p>
            <div className="kv-who__grid" style={{ gridTemplateColumns: `repeat(${N}, 1fr)` }} aria-hidden="true">
              {TOKENS.map((_, r) =>
                TOKENS.map((__, c) => {
                  const lit = c <= r && (s.id === 'q' ? c === r : true)
                  const used = c > r ? 'masked' : lit ? 'used' : 'unused'
                  return (
                    <span
                      key={`${r}-${c}`}
                      className={cx('kv-who__cell', `is-${used}`, c === f && 'is-follow')}
                      style={lit ? { background: s.color } : undefined}
                    />
                  )
                }),
              )}
            </div>
            <p className="kv-who__count">
              <strong>{s.id === 'q' ? 1 : N - f}</strong> {reads(s.id) === 1 ? 'read' : 'reads'}
              <span> of {TOKENS[f]}</span>
            </p>
          </div>
        ))}
      </div>
      <p className="kv-who__note">
        Row by row, top to bottom: the word being written. A coloured cell means that row reads that word’s vector.
        Empty cells to the right are hidden by the mask.
      </p>
    </div>
  )
}
