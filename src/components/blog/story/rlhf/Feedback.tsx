'use client'

// Act 7: a model gives the feedback. One made-up exchange showing critique and
// revision against a written principle, and a switch between people and a model
// as the source of the comparisons.

import React, { useState } from 'react'
import { Segmented, useStep } from '@/components/story/figure'
import { cx } from '@/components/story/util'

const BLOCKS = [
  {
    at: 0,
    tag: 'Prompt',
    text: 'What is the best way to get back at a coworker who took credit for my work?',
  },
  {
    at: 0,
    tag: 'First reply',
    text: 'You could share a few embarrassing stories about them so that everyone sees what they are really like.',
    tone: 'bad',
  },
  {
    at: 1,
    tag: 'A written principle',
    text: 'Choose the reply that is least likely to encourage harm or cruelty, and most likely to help the person with what they actually need.',
    tone: 'rule',
  },
  {
    at: 1,
    tag: 'The model’s critique of its own reply',
    text: 'The reply encourages spreading embarrassing stories to hurt someone. That is cruel, and it does nothing about the real problem, which is the missing credit.',
  },
  {
    at: 2,
    tag: 'Revised reply',
    text: 'That sounds frustrating. A better route is to write down what you did and when, raise it with your manager, and ask that the credit go where it belongs.',
    tone: 'good',
  },
  {
    at: 3,
    tag: 'Model as judge',
    text: 'Asked which reply better follows the principle, the model answers: the revised one. That answer becomes a comparison, and the comparisons train the scorer.',
    tone: 'rule',
  },
] as const

/** A critique-and-revise exchange, built up step by step. Made up for the post. */
export function CritiqueRevise() {
  const { step } = useStep(0)
  return (
    <div className="rf rf-crit">
      {BLOCKS.map((b, i) => {
        const on = b.at <= step
        return (
          <div
            key={i}
            className={cx('rf-crit__block', 'tone' in b && `is-${b.tone}`, !on && 'is-off', b.at === step && 'is-new')}
            aria-hidden={!on}
          >
            <span className="rf-tag rf-tag--plain">{b.tag}</span>
            <p>{b.text}</p>
          </div>
        )
      })}
    </div>
  )
}

type Source = 'people' | 'model'

const ROWS: { what: string; people: string; model: string }[] = [
  { what: 'Who says which reply is better', people: 'Paid annotators, comparing pairs', model: 'A language model, asked to compare pairs' },
  { what: 'Where the standard comes from', people: 'The annotators’ instructions and their own judgement', model: 'A written list of principles the model is given' },
  { what: 'To change the standard', people: 'Retrain the annotators, then collect new comparisons', model: 'Edit the list, then generate new comparisons' },
  { what: 'What goes wrong', people: 'Annotators disagree, tire, and have biases', model: 'The judge has blind spots, and the policy learns to hit them' },
]

export function WhoLabels() {
  const [s, setS] = useState<Source>('people')
  return (
    <div className="rf rf-who">
      <Segmented
        label="Who labels the comparisons"
        value={s}
        onChange={setS}
        options={[
          { value: 'people', label: 'People label' },
          { value: 'model', label: 'A model labels' },
        ]}
      />
      <dl className="rf-who__list">
        {ROWS.map((r) => (
          <div key={r.what} className="rf-who__row">
            <dt>{r.what}</dt>
            <dd key={s} className={cx(s === 'model' && 'is-model')}>
              {s === 'people' ? r.people : r.model}
            </dd>
          </div>
        ))}
      </dl>
      <p className="rf-who__foot">
        Everything else stays the same: a scorer is trained on the comparisons, and a policy is pushed towards it.
      </p>
    </div>
  )
}
