'use client'

// Act 7: a calculator for Mixtral's parameters (shared parts once, experts
// times their number), and Mixtral's layout beside DeepSeekMoE's.

import React, { useState } from 'react'
import { Segmented, Slider } from '@/components/story/figure'
import { palette } from '@/components/story/palette'
import { useResolved } from '@/components/story/store'
import { rng } from '@/components/story/seeded'
import { cx } from '@/components/story/util'
import { EXPERT_ALL_LAYERS, MISTRAL_7B, MIXTRAL, SHARED, B, mixtralActive, mixtralTotal, routersFor, topK } from './example'

const presets = [
  { value: 'mistral', label: 'One expert (Mistral 7B)', n: 1, k: 1 },
  { value: 'mixtral', label: '8 experts, top 2 (Mixtral)', n: 8, k: 2 },
]

/**
 * Total = shared parts once + experts x count. Active = shared parts + the
 * experts one token uses. The answers wait behind a question if `hideUntil`
 * names one.
 */
export function ParamCalculator({ hideUntil }: { hideUntil?: string }) {
  const [n, setN] = useState(8)
  const [kWanted, setK] = useState(2)
  const answered = useResolved(hideUntil ?? '__none')
  const [shown, setShown] = useState(false)
  const hidden = !!hideUntil && !answered && !shown
  const k = Math.min(kWanted, n)
  const shared = SHARED + routersFor(n)
  const total = mixtralTotal(n)
  const active = mixtralActive(k, n)
  const preset = presets.find((p) => p.n === n && p.k === k)?.value ?? 'own'
  const scale = total

  return (
    <div className="mo-calc">
      <Segmented
        label="Model"
        value={preset}
        onChange={(v) => {
          const p = presets.find((x) => x.value === v)
          if (p) {
            setN(p.n)
            setK(p.k)
          }
        }}
        options={[...presets.map(({ value, label }) => ({ value, label })), ...(preset === 'own' ? [{ value: 'own', label: 'Your own' }] : [])]}
      />
      <div className="mo-calc__sliders">
        <Slider label="Experts in every layer" value={n} min={1} max={16} onChange={setN} />
        <Slider label="Experts used per token" value={k} min={1} max={Math.min(n, 8)} onChange={setK} />
      </div>

      <div className="mo-calc__parts" role="group" aria-label="What the model is made of">
        <div className="mo-calc__part">
          <span>Shared, stored once</span>
          <b>{B(shared, 2)}</b>
          <em>attention, embeddings, routers</em>
        </div>
        <span className="mo-calc__op" aria-hidden="true">+</span>
        <div className="mo-calc__part is-experts">
          <span>Experts, {n} times over</span>
          <b>
            {n} × {B(EXPERT_ALL_LAYERS, 2)}
          </b>
          <em>one expert across {MIXTRAL.layers} layers</em>
        </div>
      </div>

      {hidden ? (
        <div className="mo-calc__hidden">
          <p>Work out the total in the question above first.</p>
          <button type="button" className="sb-btn" onClick={() => setShown(true)}>
            Show the totals
          </button>
        </div>
      ) : (
        <div className="mo-calc__result" aria-live="polite">
          <div className="mo-calc__bar">
            <span className="mo-calc__barlabel">Held in memory</span>
            <span className="mo-calc__track" role="img" aria-label={`Held: shared ${B(shared, 1)} and experts ${B(n * EXPERT_ALL_LAYERS, 1)}`}>
              <i className="is-shared" style={{ width: `${(shared / scale) * 100}%` }} />
              <i className="is-experts" style={{ width: `${((n * EXPERT_ALL_LAYERS) / scale) * 100}%` }} />
            </span>
            <strong>{B(total)}</strong>
          </div>
          <div className="mo-calc__bar">
            <span className="mo-calc__barlabel">Used per token</span>
            <span className="mo-calc__track" role="img" aria-label={`Used: shared ${B(shared, 1)} and ${k} experts ${B(k * EXPERT_ALL_LAYERS, 1)}`}>
              <i className="is-shared" style={{ width: `${(shared / scale) * 100}%` }} />
              <i className="is-active" style={{ width: `${((k * EXPERT_ALL_LAYERS) / scale) * 100}%` }} />
            </span>
            <strong>{B(active)}</strong>
          </div>
          <p className="mo-calc__sum">
            {B(shared, 2)} + {n} × {B(EXPERT_ALL_LAYERS, 2)} = <strong>{B(total)}</strong>. And {B(shared, 2)} + {k} ×{' '}
            {B(EXPERT_ALL_LAYERS, 2)} = <strong>{B(active)}</strong>.
            {n === 1 ? ` (Mistral 7B: ${B(MISTRAL_7B, 2)}.)` : ` The name says ${n} × 7B = ${n * 7}B.`}
          </p>
        </div>
      )}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Mixtral beside DeepSeekMoE
// ---------------------------------------------------------------------------

function choose(n: number, k: number): number {
  let r = 1
  for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i
  return Math.round(r)
}
const fmt = (n: number) => n.toLocaleString('en-US')

const DS_LIT = (() => {
  const r = rng(5)
  return topK(Array.from({ length: 64 }, () => r()), 6)
})()

/** One layer of each design. Squares are experts; an expert's area is its size. */
export function DesignCompare() {
  return (
    <div className="mo-dc">
      <div className="mo-dc__panel">
        <p className="mo-dc__name">
          Mixtral 8x7B <span>8 experts, 2 run</span>
        </p>
        <div className="mo-dc__grid is-big" role="img" aria-label="Eight large experts, two of them lit">
          {Array.from({ length: 8 }, (_, i) => (
            <span key={i} className={cx('mo-dc__sq', (i === 4 || i === 7) && 'is-lit')} />
          ))}
        </div>
        <ul className="mo-dc__facts">
          <li>Each expert is a full-size feed-forward block</li>
          <li>
            Ways to pick 2 of 8: <strong>{fmt(choose(8, 2))}</strong>
          </li>
          <li>
            {B(mixtralTotal())} held, {B(mixtralActive())} used
          </li>
        </ul>
      </div>
      <div className="mo-dc__panel">
        <p className="mo-dc__name">
          DeepSeekMoE 16B <span>2 shared, 6 of 64 routed</span>
        </p>
        <div className="mo-dc__grid is-small" role="img" aria-label="Two shared small experts that always run, and 64 small routed experts of which six are lit">
          <span className="mo-dc__shared">
            <span className="mo-dc__sq is-shared" />
            <span className="mo-dc__sq is-shared" />
          </span>
          <span className="mo-dc__routed">
            {Array.from({ length: 64 }, (_, i) => (
              <span key={i} className={cx('mo-dc__sq', DS_LIT.includes(i) && 'is-lit')} />
            ))}
          </span>
        </div>
        <ul className="mo-dc__facts">
          <li>Each expert is a quarter of a full-size block</li>
          <li>
            Ways to pick 6 of 64: <strong>{fmt(choose(64, 6))}</strong>
          </li>
          <li>16.4B held, 2.8B used</li>
        </ul>
      </div>
      <p className="mo-dc__legend" aria-hidden="true">
        <span><i className="mo-dc__key is-lit" /> a routed expert that runs</span>
        <span><i className="mo-dc__key is-shared" /> a shared expert that runs for every token</span>
        <span><i className="mo-dc__key" /> not used for this token</span>
      </p>
    </div>
  )
}
