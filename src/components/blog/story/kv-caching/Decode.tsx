'use client'

// Act 3: keep the keys and values. One prefill, then decode steps, on the
// running sentence with the toy head's real numbers.

import React from 'react'
import { Slider, useStep } from '@/components/story/figure'
import { palette, withAlpha } from '@/components/story/palette'
import { useStoryValue } from '@/components/story/store'
import { cx } from '@/components/story/util'
import { fmt, fmtInt, K, outputFor, PROMPT_LEN, Q, TOKENS, V, weightsFor, X } from './example'

type Role = 'x' | 'q' | 'k' | 'v' | 'out'
const ROLE_COLOR: Record<Role, string> = {
  x: palette.text,
  q: palette.q,
  k: palette.k,
  v: palette.v,
  out: palette.accent,
}

function Vec({ values, role, digits = 0 }: { values: number[]; role: Role; digits?: number }) {
  const c = ROLE_COLOR[role]
  return (
    <span className="kv-vec" style={{ ['--c' as string]: c, ['--c-soft' as string]: withAlpha(c, 0.12) }}>
      {values.map((v, i) => (
        <span key={i} className="kv-vec__n">
          {fmt(v, digits)}
        </span>
      ))}
    </span>
  )
}

/** [what is fed in, how many words are in the cache afterwards, the word that comes out] */
const STAGES: { label: string; now: number; cached: number; out: string }[] = [
  { label: 'Prefill', now: -1, cached: 3, out: 'on' },
  { label: 'Decode', now: 3, cached: 4, out: 'the' },
  { label: 'Decode', now: 4, cached: 5, out: 'mat' },
  { label: 'Decode', now: 5, cached: 6, out: '\u201c.\u201d' },
]

/** The cache, one step at a time. Driven by <Steps>. */
export function DecodeStep() {
  const { step } = useStep(0)
  const s = STAGES[Math.min(step, STAGES.length - 1)]
  const prefill = s.now < 0
  const w = prefill ? [] : weightsFor(s.now)
  const out = prefill ? null : outputFor(s.now)
  return (
    <div className="kv-dec" data-step={step}>
      <p className="kv-dec__head">
        {prefill ? (
          <>
            Prefill: <strong>The cat sat</strong> go in together
          </>
        ) : (
          <>
            Decode step {step}: only <strong>{TOKENS[s.now]}</strong> goes in
          </>
        )}
      </p>

      <div className="kv-dec__new" aria-label={prefill ? 'The prompt' : `The new token ${TOKENS[s.now]}`}>
        {prefill ? (
          <span className="kv-dec__line">
            three embeddings, three queries, three keys, three values: all computed at once
          </span>
        ) : (
          <>
            <span className="kv-dec__line">
              <Vec values={X[s.now]} role="x" /> <span className="kv-dec__op">× 3 matrices</span>
            </span>
            <span className="kv-dec__line">
              <span className="kv-dec__tag" style={{ color: palette.q }}>query</span>
              <Vec values={Q[s.now]} role="q" />
              <span className="kv-dec__tag" style={{ color: palette.k }}>key</span>
              <Vec values={K[s.now]} role="k" />
              <span className="kv-dec__tag" style={{ color: palette.v }}>value</span>
              <Vec values={V[s.now]} role="v" />
            </span>
          </>
        )}
      </div>

      <div className="kv-dec__cache" role="table" aria-label="The cache: one key and one value per token">
        <div className="kv-dec__row kv-dec__row--head" role="row">
          <span role="columnheader">cache</span>
          <span role="columnheader" style={{ color: palette.k }}>key</span>
          <span role="columnheader" style={{ color: palette.v }}>value</span>
          <span role="columnheader">{prefill ? '' : 'weight'}</span>
        </div>
        {TOKENS.map((t, i) => {
          const inCache = i < s.cached
          const isNew = prefill ? i < PROMPT_LEN : i === s.now
          return (
            <div
              key={i}
              role="row"
              className={cx('kv-dec__row', !inCache && 'is-empty', isNew && 'is-new', inCache && !isNew && 'is-old')}
            >
              <span role="rowheader" className="kv-dec__tok">
                {inCache ? t : ''}
              </span>
              {inCache ? (
                <>
                  <span role="cell">
                    <Vec values={K[i]} role="k" />
                  </span>
                  <span role="cell">
                    <Vec values={V[i]} role="v" />
                  </span>
                  <span role="cell" className="kv-dec__w">
                    {!prefill ? (
                      <>
                        <span className="kv-dec__bar">
                          <span style={{ width: `${w[i] * 100}%` }} />
                        </span>
                        <span className="kv-dec__wn">{fmt(w[i])}</span>
                      </>
                    ) : null}
                    <span className="kv-dec__tagnew">{isNew ? 'new' : 'cached'}</span>
                  </span>
                </>
              ) : (
                <>
                  <span role="cell" className="kv-dec__empty" />
                  <span role="cell" className="kv-dec__empty" />
                  <span role="cell" />
                </>
              )}
            </div>
          )
        })}
      </div>

      <p className="kv-dec__foot">
        {prefill ? (
          <>
            Computed: <strong>3</strong> tokens. Added to the cache: <strong>3</strong> rows. Out comes{' '}
            <em>{s.out}</em>.
          </>
        ) : (
          <>
            Computed: <strong>1</strong> token. Read from the cache: <strong>{s.cached - 1}</strong> rows. Added:{' '}
            <strong>1</strong>. Output <Vec values={out!} role="out" digits={2} /> gives <em>{s.out}</em>.
          </>
        )}
      </p>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Cost of one step, with and without the cache
// ---------------------------------------------------------------------------

/** Bars: tokens run through the whole model, and keys the attention reads, for the t-th token. */
export function StepCost() {
  const [t, setT] = useStoryValue('t', 10)
  const rows = [
    {
      id: 'tok',
      title: 'Tokens run through the whole model',
      note: 'projections, feed-forward, every layer',
      color: palette.ink,
      a: t,
      b: 1,
    },
    {
      id: 'key',
      title: 'Keys the attention row reads',
      note: 'one score per key',
      color: palette.k,
      a: t,
      b: t,
    },
  ]
  return (
    <div className="kv-cost">
      <Slider
        label="Writing token number"
        value={t}
        min={10}
        max={1000}
        step={10}
        onChange={setT}
        format={(v) => fmtInt(v)}
      />
      <div className="kv-cost__cols" aria-hidden="true">
        <span />
        <span>Without a cache</span>
        <span>With a cache</span>
      </div>
      {rows.map((r) => (
        <div className="kv-cost__row" key={r.id}>
          <p className="kv-cost__title">
            {r.title}
            <span>{r.note}</span>
          </p>
          {[r.a, r.b].map((v, i) => (
            <div className="kv-cost__cell" key={i}>
              <span className="kv-cost__track" aria-hidden="true">
                <span
                  className="kv-cost__fill"
                  style={{ width: `${Math.max(0.8, (v / t) * 100)}%`, background: r.color }}
                />
              </span>
              <span className="kv-cost__n">{fmtInt(v)}</span>
            </div>
          ))}
        </div>
      ))}
      <p className="kv-cost__read" aria-live="polite">
        Token {fmtInt(t)}: the cache removes {fmtInt(t - 1)} of {fmtInt(t)} token passes, and none of the key reads.
      </p>
    </div>
  )
}
