'use client'

// Act 7: guessing without a second model. Extra heads guess later positions,
// the guesses form a tree, and a mask lets the large model check every path in
// one pass. Also the early-exit draft.

import React, { useState } from 'react'
import { Slider, useStep } from '@/components/story/figure'
import { cx } from '@/components/story/util'
import { ancestors, T_TARGET, TREE, TREE_HEADS, type TreeNode } from './example'

const WIN = [0, 1, 2] // quick, brown, fox
const ROWS = 8

/** Vertical position of a node, in leaf rows (inner nodes sit between their children). */
function rowOf(n: TreeNode): number {
  if (n.depth === 3) return n.leaf
  const kids = TREE.filter((c) => c.parent === n.id)
  return kids.reduce((s, c) => s + rowOf(c), 0) / kids.length
}
const XS = [14, 50, 86]
const prob = (n: TreeNode) => TREE_HEADS[n.depth - 1].cands.find(([t]) => t === n.tok)![1]
const pstr = (x: number) => x.toFixed(2).replace(/^0/, '')

const TITLES = [
  'Three heads, three guesses',
  'The guesses form a tree',
  'A mask hides the other paths',
  'One pass checks every path',
]

export function MedusaTree() {
  const { step } = useStep(0)
  const s = Math.min(step, 3)
  const [sel, setSel] = useState(2)
  const anc = ancestors(sel)

  return (
    <div className="sd-tree" data-step={s}>
      <p className="sd-round__title">
        <span className="sd-round__n">{s + 1}</span> {TITLES[s]}
      </p>

      {s === 0 ? (
        <div className="sd-heads">
          <p className="sd-ctx"><span>The</span></p>
          {TREE_HEADS.map((h, i) => (
            <div key={i} className="sd-heads__row">
              <p className="sd-heads__who">
                <strong>{h.who}</strong>
                <span>guesses {h.next}</span>
              </p>
              <p className="sd-heads__c">
                {h.cands.map(([t, p]) => (
                  <span key={t}>
                    {t} <small>{pstr(p)}</small>
                  </span>
                ))}
              </p>
            </div>
          ))}
        </div>
      ) : null}

      {s === 1 || s === 3 ? (
        <div className="sd-tree__plot" role="img" aria-label={s === 3 ? 'The tree of 14 guessed tokens. The path quick, brown, fox is kept; the others are dropped.' : 'A tree of 14 guessed tokens: 2 for the next position, 4 for the one after, 8 for the third. 8 paths in all.'}>
          <svg className="sd-tree__lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            {TREE.filter((n) => n.parent >= 0).map((n) => {
              const p = TREE[n.parent]
              const on = s === 3 && WIN.includes(n.id) && WIN.includes(p.id)
              return (
                <line
                  key={n.id}
                  x1={XS[p.depth - 1]}
                  y1={((rowOf(p) + 0.5) / ROWS) * 100}
                  x2={XS[n.depth - 1]}
                  y2={((rowOf(n) + 0.5) / ROWS) * 100}
                  vectorEffect="non-scaling-stroke"
                  stroke={on ? 'var(--sb-accent)' : 'var(--sb-rule-strong)'}
                  strokeWidth={on ? 2 : 1}
                />
              )
            })}
          </svg>
          {TREE.map((n) => {
            const win = s === 3 && WIN.includes(n.id)
            return (
              <span
                key={n.id}
                className={cx('sd-node', win && 'is-win', s === 3 && !win && 'is-drop')}
                style={{ left: `${XS[n.depth - 1]}%`, top: `${((rowOf(n) + 0.5) / ROWS) * 100}%` }}
              >
                {n.tok} <small>{pstr(prob(n))}</small>
              </span>
            )
          })}
        </div>
      ) : null}

      {s === 3 ? (
        <p className="sd-tree__note">14 positions checked in one pass. If the large model agrees with <strong>quick brown fox</strong>, three tokens arrive plus one of its own.</p>
      ) : null}
      {s === 1 ? <p className="sd-tree__note">2 × 2 × 2 = 8 paths from 14 tokens. Each path is a full guess.</p> : null}

      {s === 2 ? (
        <div className="sd-tmask">
          <p className="sd-tmask__hint">Tap a row to check that token. Green: what it may look at.</p>
          <div className="sd-tmask__grid" style={{ gridTemplateColumns: `4.4rem repeat(${TREE.length}, minmax(0, 1fr))` }} role="group" aria-label="Which tokens each guessed token may look at">
            <span aria-hidden="true" />
            {TREE.map((n) => (
              <span key={n.id} className={cx('sd-tmask__col', anc.includes(n.id) && 'is-anc')} aria-hidden="true">
                {n.tok}
              </span>
            ))}
            {TREE.map((r) => {
              const ra = ancestors(r.id)
              return (
                <div key={r.id} className="sd-tmask__line" onClick={() => setSel(r.id)}>
                  <button
                    type="button"
                    className={cx('sd-tmask__row', r.id === sel && 'is-sel')}
                    style={{ paddingLeft: `${(r.depth - 1) * 10 + 4}px` }}
                    aria-pressed={r.id === sel}
                    aria-label={`Check the token ${r.tok} on the path ${ancestors(r.id).reverse().map((i) => TREE[i].tok).join(' then ')}`}
                    onClick={() => setSel(r.id)}
                  >
                    {r.tok}
                  </button>
                  {TREE.map((c) => (
                    <span key={c.id} className={cx('sd-tmask__cell', ra.includes(c.id) && 'is-on', r.id === sel && 'is-selrow')} aria-hidden="true" />
                  ))}
                </div>
              )
            })}
          </div>
          <p className="sd-tree__note">
            Checking <strong>{anc.slice().reverse().map((i) => TREE[i].tok).join(' › ')}</strong>: it may see {anc.length} of the 14.
          </p>
        </div>
      ) : null}
    </div>
  )
}

/** Self-speculative decoding: the first layers of the model are the draft. */
export function LayerStack() {
  const [exit, setExit] = useState(20)
  const total = 80
  const draftMs = (exit / total) * T_TARGET
  return (
    <div className="sd-layers">
      <Slider label="Exit after layer" value={exit} min={5} max={60} step={5} onChange={setExit} />
      <div className="sd-layers__grid" role="img" aria-label={`The first ${exit} of ${total} layers draft; all ${total} layers check.`}>
        {Array.from({ length: total }, (_, i) => (
          <span key={i} className={i < exit ? 'is-draft' : 'is-rest'} />
        ))}
      </div>
      <p className="sd-key">
        <span className="sd-key__item"><i className="sd-key__sw is-draft" aria-hidden="true" />the draft stops here</span>
        <span className="sd-key__item"><i className="sd-key__sw is-target" aria-hidden="true" />the check uses all 80</span>
      </p>
      <dl className="sd-roof__out">
        <div>
          <dt>Draft runs</dt>
          <dd>{exit} of {total} layers</dd>
        </div>
        <div>
          <dt>Share of a full pass</dt>
          <dd>{Math.round((exit / total) * 100)}%</dd>
        </div>
        <div>
          <dt>Draft step</dt>
          <dd>about {draftMs % 1 ? draftMs.toFixed(1) : draftMs} ms</dd>
        </div>
      </dl>
    </div>
  )
}
