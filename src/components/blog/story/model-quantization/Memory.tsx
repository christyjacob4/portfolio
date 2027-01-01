'use client'

// Act 1: what a model costs in memory, and which cards it fits on.

import React, { useState } from 'react'
import { Segmented } from '@/components/story/figure'
import { cx } from '@/components/story/util'
import { Readout } from './Tracks'
import { BIT_CHOICES, DEVICES, fmtGB, gb, MODELS } from './example'

/** Parameters times bits, with the cards it does and does not fit on. */
export function MemoryCalc({ initialBits = 16 }: { initialBits?: number }) {
  const [model, setModel] = useState<string>('7')
  const [bits, setBits] = useState(initialBits)
  const m = MODELS.find((x) => x.id === model)!
  const size = gb(m.b, bits)
  const ceiling = 1000 / size
  return (
    <div className="mq-fig">
      <div className="mq-controls mq-controls--two">
        <Segmented
          label="Model size"
          value={model}
          onChange={setModel}
          options={MODELS.map((x) => ({ value: x.id, label: x.name }))}
        />
        <Segmented
          label="Bits per weight"
          value={String(bits)}
          onChange={(v) => setBits(Number(v))}
          options={BIT_CHOICES.map((b) => ({ value: String(b), label: String(b) }))}
        />
      </div>

      <p className="mq-sum" aria-live="polite">
        <span>
          {m.b} billion × {bits} bits ÷ 8
        </span>
        <b>{fmtGB(size)} GB</b>
      </p>

      <ul className="mq-cards" aria-label="Which cards it fits on">
        {DEVICES.map((d) => {
          const fits = size <= d.gb
          const ratio = size / d.gb
          return (
            <li key={d.id} className={cx('mq-card', fits ? 'is-fit' : 'is-over')}>
              <span className="mq-card__name">
                {d.name} <em>{d.gb} GB</em>
              </span>
              <span className="mq-card__bar" aria-hidden="true">
                <i style={{ width: `${Math.min(1, ratio) * 100}%` }} />
              </span>
              <span className="mq-card__verdict">{fits ? `fits, ${Math.round(ratio * 100)}% full` : `needs ${ratio.toFixed(1)}× the memory`}</span>
            </li>
          )
        })}
      </ul>

      <Readout
        items={[
          { k: 'Against 16 bits', v: bits === 16 ? 'the same' : `${(16 / bits).toFixed(bits === 3 ? 2 : 0)}× ${bits < 16 ? 'smaller' : 'larger'}` },
          { k: 'Speed ceiling at 1,000 GB/s', v: `${ceiling < 10 ? ceiling.toFixed(1) : Math.round(ceiling)} words a second` },
        ]}
      />
    </div>
  )
}
