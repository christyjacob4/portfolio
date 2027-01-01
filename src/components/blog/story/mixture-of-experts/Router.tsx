'use client'

// Act 3: the router. RouteTokens routes every token of the running sentence
// and shows which experts do any work; RouterByHand follows one token (x)
// through scores, keeping two, renormalising and combining.

import React, { useMemo, useState } from 'react'
import { Slider, useStep } from '@/components/story/figure'
import { palette } from '@/components/story/palette'
import { normals } from '@/components/story/seeded'
import { cx } from '@/components/story/util'
import {
  EXPERTS,
  KIND_OF,
  LOGITS,
  TOKENS,
  X_INDEX,
  X_LOGITS,
  X_MIXED,
  X_OUTPUTS,
  X_PROBS,
  X_TOP2,
  heatCell,
  routeWeights,
  softmax,
  topK,
} from './example'

const E = (i: number) => `E${i + 1}`
const NOISE = normals(11, TOKENS.length * EXPERTS)

/**
 * The heart of the post. Every token of "Call f(x) to get 42" gets a score for
 * each of the 8 experts; the top k run and the rest never do. Change k, add
 * noise, click a token, and watch the load on each expert.
 */
export function RouteTokens({ initialK = 2 }: { initialK?: number }) {
  const [k, setK] = useState(initialK)
  const [noise, setNoise] = useState(0)
  const [sel, setSel] = useState(X_INDEX)

  const rows = useMemo(
    () =>
      LOGITS.map((row, t) => {
        const noisy = row.map((x, e) => x + noise * NOISE[t * EXPERTS + e])
        return { probs: softmax(noisy), chosen: topK(noisy, k), noisy }
      }),
    [k, noise],
  )
  const load = Array.from({ length: EXPERTS }, (_, e) => rows.filter((r) => r.chosen.includes(e)).length)
  const runs = load.reduce((a, b) => a + b, 0)
  const idle = load.map((n, e) => (n === 0 ? E(e) : null)).filter(Boolean)
  const detail = routeWeights(rows[sel].noisy, k)

  return (
    <div className="mo-rt">
      <div className="mo-rt__controls">
        <Slider label="Experts used per token (k)" value={k} min={1} max={4} onChange={setK} />
        <Slider
          label="Noise added to the scores"
          value={noise}
          min={0}
          max={1.5}
          step={0.1}
          onChange={setNoise}
          format={(v) => (v === 0 ? 'none' : v.toFixed(1))}
        />
      </div>

      <div className="mo-rt__grid" role="group" aria-label="Router probabilities for each token and expert">
        <div className="mo-rt__row mo-rt__row--head" aria-hidden="true">
          <span />
          {Array.from({ length: EXPERTS }, (_, e) => (
            <span key={e}>{E(e)}</span>
          ))}
        </div>
        {TOKENS.map((tok, t) => {
          const r = rows[t]
          return (
            <div className={cx('mo-rt__row', t === sel && 'is-sel')} key={tok}>
              <button
                type="button"
                className="mo-rt__tok"
                aria-pressed={t === sel}
                aria-label={`${tok}: runs ${r.chosen.map((e) => E(e)).join(' and ')}`}
                onClick={() => setSel(t)}
              >
                {tok}
              </button>
              {r.probs.map((p, e) => {
                const on = r.chosen.includes(e)
                return (
                  <span
                    key={e}
                    className={cx('mo-rt__cell', on ? 'is-on' : 'is-off')}
                    style={on ? heatCell(p * 2.2) : undefined}
                    aria-hidden="true"
                  >
                    {Math.round(p * 100)}
                  </span>
                )
              })}
            </div>
          )
        })}
        <div className="mo-rt__row mo-rt__row--load">
          <span className="mo-rt__loadlabel">Tokens run</span>
          {load.map((n, e) => (
            <span key={e} className={cx('mo-rt__load', n === 0 && 'is-idle')} title={`${E(e)} runs ${n} tokens`}>
              <i style={{ height: `${n * 6}px` }} aria-hidden="true" />
              <b>{n}</b>
            </span>
          ))}
        </div>
      </div>

      <p className="mo-rt__legend">
        Numbers are the router’s probability for each expert, in percent. <span className="mo-key is-on">Green</span> cells
        run. <span className="mo-key">Grey</span> cells never do.
      </p>

      <div className="mo-rt__summary" aria-live="polite">
        <p>
          <strong>{runs}</strong> of {TOKENS.length * EXPERTS} possible (token, expert) pairs run.
          {idle.length ? (
            <>
              {' '}
              Idle: <strong>{idle.join(', ')}</strong>.
            </>
          ) : (
            ' Every expert has some work.'
          )}
        </p>
        <p className="mo-rt__detail">
          <strong>{TOKENS[sel]}</strong> ({KIND_OF[sel]}) →{' '}
          {detail.map((d, i) => (
            <React.Fragment key={d.expert}>
              {i ? ' + ' : ''}
              {E(d.expert)} × {d.weight.toFixed(2)}
            </React.Fragment>
          ))}
        </p>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// One token by hand
// ---------------------------------------------------------------------------

const STAGES = ['scores', 'probabilities', 'keep', 'renormalise', 'combine'] as const
const F2 = (x: number) => x.toFixed(2)
const F3 = (x: number) => x.toFixed(3)
const [A, Bx] = X_TOP2 // expert indices 4 and 7
const sumKept = X_PROBS[A] + X_PROBS[Bx]
const keptW = routeWeights(X_LOGITS, 2)
const vec = (v: number[]) => `[${v.join(', ')}]`

/** The token x, scored by 8 experts and followed through keep, renormalise and combine. */
export function RouterByHand() {
  const { step } = useStep(0)
  const stage = STAGES[Math.min(step, STAGES.length - 1)]
  const idx = STAGES.indexOf(stage)
  const kept = (e: number) => X_TOP2.includes(e)

  const value = (e: number) => {
    if (idx === 0) return X_LOGITS[e]
    if (idx <= 2) return X_PROBS[e]
    return kept(e) ? keptW.find((w) => w.expert === e)!.weight : 0
  }
  const height = (e: number) => {
    if (idx === 0) return Math.max(0.04, (X_LOGITS[e] + 1) / 3.2)
    if (idx <= 2) return Math.max(0.03, X_PROBS[e] / 0.36)
    return kept(e) ? Math.max(0.03, value(e) / 0.66) : 0.03
  }
  const label = (e: number) => {
    if (idx === 0) return X_LOGITS[e].toFixed(1)
    if (idx === 1) return F2(X_PROBS[e])
    if (idx === 2) return kept(e) ? F2(X_PROBS[e]) : 'off'
    return kept(e) ? F2(value(e)) : 'off'
  }
  const title = [
    'x gets a score from each expert',
    'Softmax turns scores into probabilities',
    'Keep the top 2, skip the rest',
    'Renormalise: the two weights add to 1',
    'Mix the two experts’ answers',
  ][idx]

  return (
    <div className="mo-hand" data-stage={stage}>
      <p className="mo-hand__title">
        <span>{idx + 1}</span>
        {title}
      </p>
      <div className="mo-hand__cols" role="img" aria-label={`Experts 1 to 8 for the token x, ${title}`}>
        {Array.from({ length: EXPERTS }, (_, e) => {
          const on = idx >= 2 && kept(e)
          const off = idx >= 2 && !kept(e)
          return (
            <div key={e} className={cx('mo-hand__col', on && 'is-kept', off && 'is-off')}>
              <span className="mo-hand__val">{label(e)}</span>
              <span className="mo-hand__well">
                <i
                  style={{
                    height: `${height(e) * 100}%`,
                    background: idx === 0 ? palette.k : on ? palette.accent : idx === 1 ? palette.k : undefined,
                  }}
                />
              </span>
              <span className="mo-hand__name">{E(e)}</span>
            </div>
          )
        })}
      </div>
      <div className="mo-hand__panel" aria-live="polite">
        {idx === 0 && <p>Made-up scores. Higher means the router thinks that expert fits this token better.</p>}
        {idx === 1 && (
          <p>
            Each probability is e<sup>score</sup> divided by the total of all 8. They add up to 1.
          </p>
        )}
        {idx === 2 && (
          <p>
            The two largest are <strong>{E(A)}</strong> ({F3(X_PROBS[A])}) and <strong>{E(Bx)}</strong> ({F3(X_PROBS[Bx])}).
            The other six never run for this token. Together the two hold only {F3(sumKept)} of the probability.
          </p>
        )}
        {idx === 3 && (
          <p>
            Divide each by their total, {F3(sumKept)}: {F3(X_PROBS[A])} ÷ {F3(sumKept)} ≈ <strong>{F2(keptW[0].weight)}</strong>{' '}
            and {F3(X_PROBS[Bx])} ÷ {F3(sumKept)} ≈ <strong>{F2(keptW[1].weight)}</strong>.
          </p>
        )}
        {idx === 4 && (
          <div className="mo-hand__mix">
            <div className="mo-hand__out is-a">
              <span>{E(A)} returns</span>
              <code>{vec(X_OUTPUTS[A])}</code>
            </div>
            <div className="mo-hand__out is-b">
              <span>{E(Bx)} returns</span>
              <code>{vec(X_OUTPUTS[Bx])}</code>
            </div>
            <p className="mo-hand__sum">
              0.6 × {vec(X_OUTPUTS[A])} + 0.4 × {vec(X_OUTPUTS[Bx])} = <strong>{vec(X_MIXED)}</strong>
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
