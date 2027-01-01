'use client'

// Act 4: the experiment. Bars for the four ways of writing the same string,
// from Table 1 of arXiv:2410.19730, hidden until the reader has guessed.

import React, { useState } from 'react'
import { Segmented } from '@/components/story/figure'
import { useResolved } from '@/components/story/store'
import { cx, useHydrated } from '@/components/story/util'
import { ACCURACY, FORMAT_INFO, FORMATS_ORDER, RARE, type Format, type Length } from './example'

const TONE: Record<Format, string> = { pure: 'is-bad', space: '', comma: '', quote: 'is-best' }

export function CountingChart({ gateId }: { gateId?: string }) {
  const [length, setLength] = useState<Length>('10-20')
  const [steps, setSteps] = useState<'cot' | 'noCoT'>('cot')
  const answered = useResolved(gateId ?? '__none')
  const [shown, setShown] = useState(false)
  const hydrated = useHydrated()
  const hidden = hydrated && !!gateId && !answered && !shown

  return (
    <div className="tk-exp">
      <div className="tk-exp__controls">
        <Segmented<Length>
          label="Length of the string, in letters"
          value={length}
          onChange={setLength}
          options={[
            { value: '10-20', label: '10 to 20' },
            { value: '20-30', label: '20 to 30' },
            { value: '30-40', label: '30 to 40' },
          ]}
        />
        <Segmented<'cot' | 'noCoT'>
          label="How the model answers"
          value={steps}
          onChange={setSteps}
          options={[
            { value: 'cot', label: 'Counts step by step' },
            { value: 'noCoT', label: 'Answers at once' },
          ]}
        />
      </div>

      <p className="tk-row__label">
        <strong>Share of strings counted correctly</strong>
        <span>{length} letters, {steps === 'cot' ? 'step by step' : 'answering at once'}</span>
      </p>

      <ul className="tk-exp__bars" aria-label="Accuracy for each way of writing the string">
        {FORMATS_ORDER.map((f) => {
          const v = ACCURACY[f][length][steps]
          return (
            <li key={f} className={cx('tk-xbar', TONE[f], hidden && 'is-hidden')}>
              <span className="tk-xbar__name">{FORMAT_INFO[f].name}</span>
              <code className="tk-xbar__ex">{FORMAT_INFO[f].example}</code>
              <span className="tk-xbar__track" aria-hidden="true">
                <span className="tk-xbar__fill" style={{ width: hidden ? '0%' : `${v}%` }} />
              </span>
              <span className="tk-xbar__val">{hidden ? '?' : `${v.toFixed(1)}%`}</span>
            </li>
          )
        })}
      </ul>

      {hidden ? (
        <button type="button" className="tk-reveal" onClick={() => setShown(true)}>
          Show the results without guessing
        </button>
      ) : null}
    </div>
  )
}

/** Table 4: the rarest letter counted better than the commonest. */
export function RareLetters() {
  return (
    <div className="tk-rare">
      <p className="tk-row__label">
        <strong>Share counted correctly</strong>
        <span>strings of 80 to 100 letters, letters in quotes, step by step</span>
      </p>
      <ul className="tk-exp__bars">
        {RARE.map((r) => (
          <li key={r.letter} className={cx('tk-xbar', 'tk-xbar--rare', r.letter === 'z' && 'is-best')}>
            <span className="tk-xbar__name tk-xbar__letter">{r.letter}</span>
            <span className="tk-xbar__ex tk-xbar__freq">
              {r.frequency}% of the letters in English text
            </span>
            <span className="tk-xbar__track" aria-hidden="true">
              <span className="tk-xbar__fill" style={{ width: `${r.accuracy}%` }} />
            </span>
            <span className="tk-xbar__val">{r.accuracy.toFixed(1)}%</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
