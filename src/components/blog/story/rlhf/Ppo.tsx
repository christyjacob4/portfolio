'use client'

// Act 5: the PPO loop as a table that fills in, the clipped objective the reader
// scrubs, and the bill for holding four models in memory.

import React, { useState } from 'react'
import { Segmented, Slider, useStep } from '@/components/story/figure'
import { palette } from '@/components/story/palette'
import { cx } from '@/components/story/util'
import {
  ORDER,
  P1,
  PPO,
  PPO_ROUNDS,
  REPLY,
  SCORE,
  avgScore,
  fmt,
  kl,
  vec,
} from './example'
import { LineChart, ProbRows, replyColour } from './Shared'

const signed = (x: number, d = 1) => `${x > 0.04 ? '+' : ''}${fmt(x, d)}`

/** The loop on the toy policy, one column of the table per step of the text. */
export function PPOLoop() {
  const { step } = useStep(0)
  const r0 = PPO_ROUNDS[0]
  const last = PPO_ROUNDS[PPO_ROUNDS.length - 1]
  const final = step >= 4

  if (final) {
    const end = last.next
    return (
      <div className="rf rf-ppo">
        <p className="rf-ppo__head">
          After {PPO_ROUNDS.length} rounds <span>the same loop, run again and again</span>
        </p>
        <ProbRows values={end} ghost={vec(P1)} label="Chance of each reply after training" />
        <p className="rf-leash__legend">Bar: chance now. Tick: where it started.</p>
        <LineChart
          label="Average score by round: it climbs and then flattens."
          series={[
            {
              xs: [0, ...PPO_ROUNDS.map((_, i) => i + 1)],
              ys: [avgScore(vec(P1)), ...PPO_ROUNDS.map((r) => avgScore(r.next))],
              color: palette.accent,
              label: 'average score',
              labelAt: 'end',
              labelDy: 18,
            },
          ]}
          x={[0, PPO_ROUNDS.length]}
          y={[2, 5]}
          height={84}
          xTicks={[0, 7, 14].map((v) => ({ v, text: `round ${v}` }))}
          yTicks={[2, 5].map((v) => ({ v, text: String(v) }))}
        />
        <p className="rf-ppo__foot rf-ppo__foot--end">
          Average score {fmt(avgScore(vec(P1)), 1)} → {fmt(avgScore(end), 1)}. Distance from the start {fmt(0, 2)} → {fmt(kl(end), 2)}.
        </p>
      </div>
    )
  }

  const showScore = step >= 1
  const showAdv = step >= 2
  const showRatio = step >= 3
  const titles = [
    'The policy writes replies',
    'The scorer rates each one',
    'Better or worse than expected?',
    'Nudge, but only so far',
  ]
  return (
    <div className="rf rf-ppo">
      <p className="rf-ppo__head">
        Round 1 <span>{titles[step]}</span>
      </p>
      <div className="rf-ppo__table" role="table" aria-label="One round of the loop, for six example replies">
        <div className="rf-ppo__tr rf-ppo__tr--head" role="row">
          <span role="columnheader">Reply</span>
          <span role="columnheader">Chance</span>
          <span role="columnheader" className={cx(!showScore && 'is-dim')}>
            Score
          </span>
          <span role="columnheader" className={cx(!showAdv && 'is-dim')}>
            vs average
          </span>
          <span role="columnheader" className={cx(!showRatio && 'is-dim')}>
            Ratio
          </span>
        </div>
        {ORDER.map((id, i) => {
          const adv = r0.adv[i]
          const clipped = Math.abs(r0.rawRatio[i] - r0.ratio[i]) > 0.005
          return (
            <div key={id} className="rf-ppo__tr" role="row">
              <span role="cell" className="rf-ppo__name">
                {REPLY[id].name}
              </span>
              <span role="cell" className="rf-ppo__prob">
                <span className="rf-ppo__pbar">
                  <span style={{ width: `${(r0.p[i] / 0.3) * 100}%`, background: replyColour(id) }} />
                </span>
                {Math.round(r0.p[i] * 100)}%
              </span>
              <span role="cell" className={cx('rf-ppo__num', !showScore && 'is-dim')}>
                {showScore ? fmt(SCORE[id], 1) : '·'}
              </span>
              <span role="cell" className={cx('rf-ppo__adv', !showAdv && 'is-dim')}>
                {showAdv ? (
                  <>
                    <span className="rf-ppo__abar">
                      <span
                        style={{
                          left: adv >= 0 ? '50%' : `${50 - Math.min(50, (Math.abs(adv) / 3.5) * 50)}%`,
                          width: `${Math.min(50, (Math.abs(adv) / 3.5) * 50)}%`,
                          background: adv >= 0 ? palette.accent : palette.warn,
                        }}
                      />
                    </span>
                    <b>{signed(adv)}</b>
                  </>
                ) : (
                  '·'
                )}
              </span>
              <span role="cell" className={cx('rf-ppo__ratio', !showRatio && 'is-dim', showRatio && clipped && 'is-clipped')}>
                {showRatio ? (
                  clipped ? (
                    <>
                      <s>{fmt(r0.rawRatio[i], 2)}</s> {fmt(r0.ratio[i], 2)}
                    </>
                  ) : (
                    fmt(r0.ratio[i], 2)
                  )
                ) : (
                  '·'
                )}
              </span>
            </div>
          )
        })}
      </div>
      <p className="rf-ppo__foot">
        {step === 0
          ? 'Chance now: how likely the policy is to write each reply.'
          : step === 1
            ? `Average score under the policy: ${fmt(avgScore(vec(P1)), 1)}. That average is what the value model is trying to predict.`
            : step === 2
              ? 'Score minus the average. Green replies beat expectations; red ones fell short.'
              : `The clip keeps each ratio between ${fmt(1 - PPO.eps, 1)} and ${fmt(1 + PPO.eps, 1)}. A struck-through number is the step that was asked for.`}
      </p>
    </div>
  )
}

/** The clipped objective, with a slider for how far the reply's chance has moved. */
export function ClipCurve() {
  const [good, setGood] = useState<'good' | 'bad'>('good')
  const [ratio, setRatio] = useState(1)
  const eps = PPO.eps
  const A = good === 'good' ? 1 : -1
  const clip = (r: number) => Math.max(1 - eps, Math.min(1 + eps, r))
  const obj = (r: number) => Math.min(r * A, clip(r) * A)
  const xs: number[] = []
  for (let r = 0.4; r <= 1.8001; r += 0.02) xs.push(Number(r.toFixed(2)))
  const flat = good === 'good' ? ratio >= 1 + eps : ratio <= 1 - eps
  return (
    <div className="rf rf-clip">
      <Segmented
        label="Kind of reply"
        value={good}
        onChange={(v) => {
          setGood(v)
          setRatio(1)
        }}
        options={[
          { value: 'good', label: 'A reply that beat expectations' },
          { value: 'bad', label: 'A reply that fell short' },
        ]}
      />
      <Slider
        label="New chance ÷ old chance"
        value={ratio}
        min={0.4}
        max={1.8}
        step={0.02}
        onChange={setRatio}
        format={(v) => `${fmt(v, 2)}×`}
      />
      <LineChart
        label={`The clipped objective for a reply that ${good === 'good' ? 'beat expectations' : 'fell short'}. The credit stops growing once the ratio passes ${good === 'good' ? fmt(1 + eps, 1) : fmt(1 - eps, 1)}.`}
        series={[
          { xs, ys: xs.map((r) => r * A), color: palette.faint, dash: '4 4', width: 1.5 },
          { xs, ys: xs.map(obj), color: palette.accent },
        ]}
        x={[0.4, 1.8]}
        y={good === 'good' ? [0, 1.9] : [-1.9, 0]}
        marker={ratio}
        height={178}
        xLabel="How much more (or less) likely the reply has become"
        xTicks={[0.5, 0.8, 1, 1.2, 1.6].map((v) => ({ v, text: `${v}×` }))}
        yTicks={(good === 'good' ? [0, 1] : [-1, 0]).map((v) => ({ v, text: v > 0 ? '+1' : String(v) }))}
        bands={[{ v: 1 - eps, text: '' }, { v: 1 + eps, text: '' }]}
      />
      <p className="rf-clip__legend">
        <span style={{ color: palette.accent }}>Green line</span>: the credit PPO counts. <span>Dashed line</span>: the credit without a clip.
      </p>
      <p className="rf-clip__note" aria-live="polite">
        {flat
          ? `Past ${good === 'good' ? fmt(1 + eps, 1) : fmt(1 - eps, 1)}× the credit is flat. Pushing this reply any further earns nothing, so the step stops here.`
          : 'Inside the band the credit grows with the change, so training keeps pushing.'}
      </p>
    </div>
  )
}

type Size = '7' | '13' | '70'
type Method = 'ppo' | 'dpo'
const MODELS = [
  { id: 'policy', name: 'Policy', role: 'Writes replies, being trained', trained: true },
  { id: 'ref', name: 'Reference', role: 'The starting model, the leash', trained: false },
  { id: 'reward', name: 'Reward model', role: 'Scores each reply', trained: false },
  { id: 'value', name: 'Value model', role: 'Predicts the average score', trained: true },
] as const

/** The bill: each model's weights cost parameters × 2 bytes (16-bit numbers). */
export function ModelsInMemory({ method: m0 = 'ppo' }: { method?: Method }) {
  const [size, setSize] = useState<Size>('7')
  const [method, setMethod] = useState<Method>(m0)
  const gb = Number(size) * 2
  const held = MODELS.filter((x) => method === 'ppo' || x.id === 'policy' || x.id === 'ref')
  const total = gb * held.length
  const gpus = Math.ceil(total / 80)
  const scaleMax = Math.max(total, 80) * 1.04
  return (
    <div className="rf rf-mem">
      <div className="rf-mem__controls">
        <Segmented
          label="Model size"
          value={size}
          onChange={setSize}
          options={[
            { value: '7', label: '7 billion' },
            { value: '13', label: '13 billion' },
            { value: '70', label: '70 billion' },
          ]}
        />
        <Segmented
          label="Method"
          value={method}
          onChange={setMethod}
          options={[
            { value: 'ppo', label: 'PPO' },
            { value: 'dpo', label: 'DPO' },
          ]}
        />
      </div>
      <div className="rf-mem__cards">
        {MODELS.map((x) => {
          const on = held.some((h) => h.id === x.id)
          return (
            <div key={x.id} className={cx('rf-mem__card', !on && 'is-off')} aria-hidden={!on}>
              <span className="rf-mem__name">{x.name}</span>
              <span className="rf-mem__role">{x.role}</span>
              <span className="rf-mem__gb">{on ? `${gb} GB` : 'not needed'}</span>
              <span className={cx('rf-mem__tag', x.trained && 'is-trained')}>{x.trained ? 'trained' : 'frozen'}</span>
            </div>
          )
        })}
      </div>
      <div className="rf-mem__total">
        <div className="rf-mem__bar" role="img" aria-label={`${total} gigabytes of weights from ${held.length} models, against a GPU with 80 gigabytes`}>
          {held.map((x, i) => (
            <span
              key={x.id}
              className={cx('rf-mem__seg', i % 2 === 1 && 'is-alt')}
              style={{ width: `${(gb / scaleMax) * 100}%` }}
              title={x.name}
            />
          ))}
          <span
            className={cx('rf-mem__gpu', (80 / scaleMax) * 100 < 45 && 'is-left')}
            style={{ left: `${(80 / scaleMax) * 100}%` }}
          >
            <i>one 80 GB GPU</i>
          </span>
        </div>
        <p>
          <b>
            {held.length} × {gb} GB = {total} GB
          </b>{' '}
          of weights, before any training memory.{' '}
          {gb <= 80
            ? `A GPU with 80 GB holds ${Math.floor(80 / gb)} of them, so this needs at least ${gpus} GPU${gpus > 1 ? 's' : ''} for the weights alone.`
            : `A single ${size} billion model is already bigger than a GPU with 80 GB, so this needs at least ${gpus} GPUs for the weights alone.`}
        </p>
      </div>
    </div>
  )
}
