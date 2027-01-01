'use client'

// Act 6: click the matrices of one block to add adapters and watch the count.

import React, { useState } from 'react'
import { Segmented } from '@/components/story/figure'
import { cx } from '@/components/story/util'
import { ATTENTION, LLAMA7, L7_TOTAL, loraParams, modShape, MODS, fmtInt, type Mod } from './example'

const NAMES: Record<Mod, { name: string; job: string }> = {
  q: { name: 'Query', job: 'what a word looks for' },
  k: { name: 'Key', job: 'what a word offers' },
  v: { name: 'Value', job: 'what a word hands over' },
  o: { name: 'Output', job: 'mixes the heads back together' },
  gate: { name: 'Gate', job: 'feed-forward, first of three' },
  up: { name: 'Up', job: 'feed-forward, widens to 11,008' },
  down: { name: 'Down', job: 'feed-forward, narrows to 4,096' },
}

const PRESETS: { id: string; label: string; mods: Mod[] }[] = [
  { id: 'qv', label: 'Query and value', mods: ['q', 'v'] },
  { id: 'attn', label: 'All attention', mods: ATTENTION },
  { id: 'all', label: 'All seven', mods: MODS },
]

export function BlockPicker() {
  const [sel, setSel] = useState<Mod[]>(['q', 'v'])
  const [rk, setRk] = useState('16')
  const r = Number(rk)
  const perBlock = sel.reduce((s, m) => {
    const [o, i] = modShape(LLAMA7, m)
    return s + loraParams(o, i, r)
  }, 0)
  const total = perBlock * LLAMA7.layers
  const toggle = (m: Mod) => setSel((cur) => (cur.includes(m) ? cur.filter((x) => x !== m) : [...cur, m]))
  return (
    <div className="lr-pick">
      <div className="lr-pick__top">
        <Segmented
          label="Rank"
          value={rk}
          onChange={setRk}
          options={['4', '8', '16', '32', '64'].map((v) => ({ value: v, label: `r = ${v}` }))}
        />
        <div className="lr-pick__presets" role="group" aria-label="Quick choices">
          {PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              className={cx(
                'lr-pick__preset',
                sel.length === p.mods.length && p.mods.every((m) => sel.includes(m)) && 'is-on',
              )}
              onClick={() => setSel(p.mods)}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>
      <p className="lr-pick__hint">One block of Llama-2-7B has seven weight matrices. Click a matrix to put an adapter on it.</p>
      {[
        { title: 'Attention', mods: ATTENTION },
        { title: 'Feed-forward', mods: ['gate', 'up', 'down'] as Mod[] },
      ].map((group) => (
        <div key={group.title} className="lr-pick__group">
          <p className="lr-pick__gtitle">{group.title}</p>
          <div className="lr-pick__mats">
            {group.mods.map((m) => {
              const [o, i] = modShape(LLAMA7, m)
              const on = sel.includes(m)
              return (
                <button
                  key={m}
                  type="button"
                  className={cx('lr-pick__mat', on && 'is-on')}
                  aria-pressed={on}
                  onClick={() => toggle(m)}
                >
                  <span className="lr-pick__shape" aria-hidden="true">
                    <i style={{ width: `${(i / 11008) * 100}%`, height: `${(o / 11008) * 100}%` }} />
                  </span>
                  <span className="lr-pick__name">
                    {NAMES[m].name}
                    <small>{NAMES[m].job}</small>
                  </span>
                  <span className="lr-pick__dims">
                    {fmtInt(o)} × {fmtInt(i)}
                  </span>
                  <span className="lr-pick__add">{on ? `+ ${fmtInt(loraParams(o, i, r))}` : 'no adapter'}</span>
                </button>
              )
            })}
          </div>
        </div>
      ))}
      <dl className="lr-pick__sum" aria-live="polite">
        <div>
          <dt>Per block</dt>
          <dd>{fmtInt(perBlock)}</dd>
        </div>
        <div>
          <dt>All 32 blocks</dt>
          <dd>
            <strong>{fmtInt(total)}</strong>
          </dd>
        </div>
        <div>
          <dt>Share of the model</dt>
          <dd>{((total / L7_TOTAL) * 100).toFixed(2)}%</dd>
        </div>
        <div>
          <dt>Adapter file (16-bit)</dt>
          <dd>{((total * 2) / 1e6).toFixed(0)} MB</dd>
        </div>
      </dl>
    </div>
  )
}
