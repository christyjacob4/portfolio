'use client'

// Act 6: what DPO removes from the pipeline, and its loss on the running pair,
// measured against the frozen reference model.

import React, { useState } from 'react'
import { Segmented, Slider } from '@/components/story/figure'
import { palette } from '@/components/story/palette'
import { cx } from '@/components/story/util'
import { DPO_PAIR, REPLY, dpoLoss, fmt } from './example'

type View = 'rlhf' | 'diff' | 'dpo'

const ROWS: { label: string; note: string; rlhf: boolean; dpo: boolean }[] = [
  { label: 'Pre-train on text', note: 'Same for both', rlhf: true, dpo: true },
  { label: 'Fine-tune on demonstrations', note: 'Same for both', rlhf: true, dpo: true },
  { label: 'People compare pairs of replies', note: 'Same data for both', rlhf: true, dpo: true },
  { label: 'Train a reward model on the comparisons', note: 'A second model to build and keep', rlhf: true, dpo: false },
  { label: 'Have the policy write new replies', note: 'A sampling loop inside training', rlhf: true, dpo: false },
  { label: 'Score the new replies with the reward model', note: 'Every round', rlhf: true, dpo: false },
  { label: 'Update with PPO, using a value model', note: 'Clipped steps, four models in memory', rlhf: true, dpo: false },
  { label: 'Train on the comparisons with one loss', note: 'Measured against a frozen reference model', rlhf: false, dpo: true },
]

export function PipelineCompare() {
  const [v, setV] = useState<View>('rlhf')
  const models = v === 'dpo' ? 2 : 4
  return (
    <div className="rf rf-cmp">
      <Segmented
        label="Which pipeline to show"
        value={v}
        onChange={setV}
        options={[
          { value: 'rlhf', label: 'RLHF with PPO' },
          { value: 'diff', label: 'What changes' },
          { value: 'dpo', label: 'DPO' },
        ]}
      />
      <ol className="rf-cmp__list">
        {ROWS.map((r, i) => {
          const dropped = r.rlhf && !r.dpo
          const added = !r.rlhf && r.dpo
          const state =
            v === 'rlhf' ? (added ? 'hidden' : 'on') : v === 'dpo' ? (dropped ? 'gone' : 'on') : dropped ? 'dropped' : added ? 'added' : 'on'
          return (
            <li key={i} className={cx('rf-cmp__row', `is-${state}`)} aria-hidden={state === 'gone' || state === 'hidden'}>
              <span className="rf-cmp__label">{r.label}</span>
              <span className="rf-cmp__note">
                {state === 'dropped' ? 'DPO drops this. ' : state === 'added' ? 'DPO adds this. ' : ''}
                {r.note}
              </span>
            </li>
          )
        })}
      </ol>
      <p className="rf-cmp__foot">
        Models held during the last stage: <b>{v === 'diff' ? '4 → 2' : models}</b>
        {v === 'dpo' ? ' (the policy and the frozen reference)' : v === 'rlhf' ? ' (policy, reference, reward model, value model)' : ''}
      </p>
    </div>
  )
}

/** The DPO loss on one pair, with both probabilities under the reader's control. */
export function DPOLossBars() {
  const [kw, setKw] = useState(0) // log2 of the multiple for the preferred reply
  const [kl, setKl] = useState(0) // log2 of the multiple for the rejected reply
  const [beta, setBeta] = useState<'0.1' | '0.5' | '1'>('1')
  const b = Number(beta)
  const pw = DPO_PAIR.win.ref * Math.pow(2, kw)
  const pl = DPO_PAIR.lose.ref * Math.pow(2, kl)
  const d = dpoLoss(pw, pl, b)
  const winName = REPLY[DPO_PAIR.win.id].name
  const loseName = REPLY[DPO_PAIR.lose.id].name
  const mult = (k: number) => `${Math.pow(2, k) >= 1 ? '' : '1/'}${fmt(Math.pow(2, Math.abs(k)), Math.abs(k) % 1 === 0 ? 0 : 2)}×`
  return (
    <div className="rf rf-dpo">
      <div className="rf-dpo__ctrl">
        <Slider
          label={`Make “${winName}” (preferred) more or less likely`}
          value={kw}
          min={-3}
          max={3}
          step={0.25}
          onChange={setKw}
          format={mult}
        />
        <Slider
          label={`Make “${loseName}” (rejected) more or less likely`}
          value={kl}
          min={-3}
          max={2}
          step={0.25}
          onChange={setKl}
          format={mult}
        />
        <div className="rf-dpo__beta">
          <span>Leash weight β</span>
          <Segmented
            label="Beta"
            value={beta}
            onChange={setBeta}
            options={[
              { value: '0.1', label: '0.1' },
              { value: '0.5', label: '0.5' },
              { value: '1', label: '1' },
            ]}
          />
        </div>
      </div>

      <div className="rf-dpo__bars" role="img" aria-label={`Preferred reply: reference ${Math.round(DPO_PAIR.win.ref * 100)} percent, policy ${Math.round(pw * 100)} percent. Rejected reply: reference ${Math.round(DPO_PAIR.lose.ref * 100)} percent, policy ${Math.round(pl * 100)} percent.`}>
        {[
          { name: winName, tag: 'preferred', ref: DPO_PAIR.win.ref, now: pw, r: d.rw, c: palette.accent },
          { name: loseName, tag: 'rejected', ref: DPO_PAIR.lose.ref, now: pl, r: d.rl, c: 'rgba(196,192,186,0.55)' },
        ].map((x) => (
          <div key={x.tag} className="rf-dpo__row">
            <span className="rf-dpo__name">
              {x.name} <i>{x.tag}</i>
            </span>
            <span className="rf-dpo__track">
              <span className="rf-dpo__bar" style={{ width: `${Math.min(100, x.now * 100)}%`, background: x.c }} />
              <span className="rf-dpo__tick" style={{ left: `${x.ref * 100}%` }} />
            </span>
            <span className="rf-dpo__pct">{Math.round(x.now * 100)}%</span>
            <span className="rf-dpo__imp">
              implicit reward <b>{fmt(x.r, 2)}</b>
            </span>
          </div>
        ))}
        <p className="rf-dpo__legend">Bar: the policy’s chance of writing the reply now. Tick: the frozen reference model’s chance.</p>
      </div>

      <div className="rf-dpo__read">
        <div className="rf-stat">
          <span className="rf-stat__n">{fmt(d.margin, 2)}</span>
          <span className="rf-stat__l">Margin: preferred minus rejected</span>
        </div>
        <div className="rf-stat">
          <span className="rf-stat__n">{Math.round(d.chance * 100)}%</span>
          <span className="rf-stat__l">Chance the model ranks them right</span>
        </div>
        <div className={cx('rf-stat rf-stat--key')}>
          <span className="rf-stat__n">{fmt(d.loss, 2)}</span>
          <span className="rf-stat__l">DPO loss (lower is better)</span>
        </div>
      </div>
    </div>
  )
}
