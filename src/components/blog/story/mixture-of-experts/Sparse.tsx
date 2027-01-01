'use client'

// Act 2: the same feed-forward layer, dense against split into experts.
// Two counters separate what the post is about: parameters held, and
// parameters used per token.

import React, { useState } from 'react'
import { Slider } from '@/components/story/figure'
import { cx } from '@/components/story/util'
import { rng } from '@/components/story/seeded'
import { EXPERT_LAYER, KIND_OF, LOGITS, TOKENS, topK } from './example'

const SIZES = [1, 2, 4, 8, 16, 32, 64]

/** Which experts a token picks when there are n of them. For 8 this is the running example. */
function pickFor(token: number, n: number, k: number): number[] {
  if (n === 8) return topK(LOGITS[token], k)
  const r = rng(token * 131 + n * 7919)
  const scores = Array.from({ length: n }, () => r())
  return topK(scores, k)
}

const fmtP = (n: number) => (n >= 1e9 ? `${(n / 1e9).toFixed(2)}B` : `${(n / 1e6).toFixed(0)}M`)

/**
 * Experts as squares: how many there are, how many a token uses. Counters
 * show what the model holds against what one token uses (one feed-forward
 * block is the size of Mixtral's, 176 million parameters).
 */
export function SplitIntoExperts({ initialSize = 3, initialK = 2 }: { initialSize?: number; initialK?: number }) {
  const [sizeIdx, setSizeIdx] = useState(initialSize)
  const [kWanted, setK] = useState(initialK)
  const [token, setToken] = useState(3)
  const n = SIZES[sizeIdx]
  const kMax = Math.min(n, 8)
  const k = Math.min(kWanted, kMax)
  const lit = pickFor(token, n, k)
  const held = n * EXPERT_LAYER
  const used = k * EXPERT_LAYER
  const times = (x: number) => (x === 1 ? 'the same as an ordinary model' : `${x} times an ordinary model`)
  return (
    <div className="mo-sparse">
      <div className="mo-sparse__controls">
        <Slider
          label="Experts"
          value={sizeIdx}
          min={0}
          max={SIZES.length - 1}
          onChange={setSizeIdx}
          format={(i) => (SIZES[i] === 1 ? '1 (an ordinary model)' : String(SIZES[i]))}
        />
        <Slider label="Experts used per token" value={k} min={1} max={kMax} onChange={setK} />
      </div>

      <div className="mo-sparse__tokens" role="group" aria-label="Choose a token">
        {TOKENS.map((t, i) => (
          <button
            key={t}
            type="button"
            className={cx('mo-tokbtn', i === token && 'is-on')}
            aria-pressed={i === token}
            onClick={() => setToken(i)}
          >
            {t}
          </button>
        ))}
      </div>

      <div
        className={cx('mo-sparse__grid', n > 16 && 'is-many')}
        role="img"
        aria-label={`${n} experts, ${k} of them used for the token ${TOKENS[token]}`}
      >
        {Array.from({ length: n }, (_, i) => (
          <span key={i} className={cx('mo-sq', lit.includes(i) && 'is-lit')}>
            {n <= 16 ? <b>{i + 1}</b> : null}
          </span>
        ))}
      </div>
      <p className="mo-sparse__legend">
        Each square is one expert: a feed-forward block as big as the ordinary model’s (176 million parameters in one
        layer). Green ones run for <strong>{TOKENS[token]}</strong> ({KIND_OF[token]}). The rest are not touched.
      </p>

      <div className="mo-counters">
        <div className="mo-counter">
          <span className="mo-counter__label">Held in memory</span>
          <strong>{fmtP(held)}</strong>
          <span className="mo-counter__ratio">{times(n)}</span>
        </div>
        <div className="mo-counter is-used">
          <span className="mo-counter__label">Used for this token</span>
          <strong>{fmtP(used)}</strong>
          <span className="mo-counter__ratio">{times(k)}</span>
        </div>
      </div>
    </div>
  )
}
