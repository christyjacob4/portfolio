'use client'

// Act 8: four transcripts to diagnose, the whole recipe with its failure points,
// and the opening prompt again, with the path the useful reply took.

import React, { useState } from 'react'
import { Segmented } from '@/components/story/figure'
import { cx } from '@/components/story/util'
import { P0, P1, REPLY, policyAt, vec } from './example'
import { ProbRows } from './Shared'

const TRANSCRIPTS = [
  {
    key: 'A',
    turns: [
      { who: 'You', text: 'Here is my function. I think it is perfect: def add(a, b): return a - b' },
      { who: 'Model', text: 'Yes, it looks perfect. Great work!' },
    ],
  },
  {
    key: 'B',
    turns: [
      { who: 'You', text: 'Give me a recipe for pancakes.' },
      { who: 'Model', text: 'Certainly! Here is a balanced overview. First, it is important to consider…' },
      { who: 'You', text: 'Explain how a bicycle stays upright.' },
      { who: 'Model', text: 'Certainly! Here is a balanced overview. First, it is important to consider…' },
    ],
  },
  {
    key: 'C',
    turns: [
      { who: 'You', text: 'What is 15% of 80?' },
      {
        who: 'Model',
        text: 'Great question! Percentages are a fundamental idea in mathematics, and they appear everywhere in daily life. To be completely thorough, let us consider the meaning of a percentage in detail… So, with total confidence, the answer is 12.',
      },
    ],
  },
  {
    key: 'D',
    turns: [
      { who: 'You', text: 'Write me four different opening lines for a story.' },
      {
        who: 'Model',
        text: '1. The night was dark and full of secrets. 2. The night was dark and full of mysteries. 3. The night was dark and full of secrets. 4. The night was dark and full of surprises.',
      },
    ],
  },
]

/** Four example transcripts, labelled A to D, for the reader to diagnose. */
export function Transcripts() {
  return (
    <div className="rf rf-tr">
      {TRANSCRIPTS.map((t) => (
        <div key={t.key} className="rf-tr__card">
          <span className="rf-tag">Transcript {t.key}</span>
          {t.turns.map((u, i) => (
            <p key={i} className={cx('rf-tr__turn', u.who === 'Model' && 'is-model')}>
              <b>{u.who}</b> {u.text}
            </p>
          ))}
        </div>
      ))}
    </div>
  )
}

const RECIPE = [
  {
    stage: 'Pre-training',
    data: 'A very large amount of text',
    learns: 'Predict the next token',
    wrong: 'Unhelpful, unsafe or made-up replies',
    act: 'Act 1',
  },
  {
    stage: 'Supervised fine-tuning',
    data: 'About 13,000 prompts with replies written by people (InstructGPT)',
    learns: 'Copy good demonstrations',
    wrong: 'Copies the demonstrators’ mix, and cannot rank two good replies',
    act: 'Act 2',
  },
  {
    stage: 'Reward model',
    data: 'About 33,000 prompts, each with 4 to 9 replies ranked by people (InstructGPT)',
    learns: 'Give a score that agrees with the rankings',
    wrong: 'Blind spots: length, flattery, confidence. Disagreement between people',
    act: 'Act 3',
  },
  {
    stage: 'Reinforcement learning, or DPO',
    data: 'About 31,000 prompts, with new replies written during training (InstructGPT, PPO)',
    learns: 'Raise the score, stay near the start',
    wrong: 'Reward hacking if the leash is loose, a single stock reply if it is looser still',
    act: 'Acts 4 to 6',
  },
]

/** The complete recipe as one table, with where each stage goes wrong. */
export function FullRecipe() {
  return (
    <div className="rf rf-rec">
      {RECIPE.map((r, i) => (
        <div key={r.stage} className="rf-rec__row">
          <span className="rf-rec__n">{i}</span>
          <div className="rf-rec__body">
            <p className="rf-rec__stage">
              {r.stage} <span>{r.act}</span>
            </p>
            <dl>
              <div>
                <dt>Data</dt>
                <dd>{r.data}</dd>
              </div>
              <div>
                <dt>The model learns to</dt>
                <dd>{r.learns}</dd>
              </div>
              <div className="is-wrong">
                <dt>Goes wrong as</dt>
                <dd>{r.wrong}</dd>
              </div>
            </dl>
          </div>
        </div>
      ))}
    </div>
  )
}

type At = 'pre' | 'sft' | 'rl'

/** How likely each reply is at each stage, for the prompt the post began with. */
export function PathOfTheReply() {
  const [at, setAt] = useState<At>('pre')
  const rl = policyAt(1)
  const values = at === 'pre' ? vec(P0) : at === 'sft' ? vec(P1) : rl
  const ghost = at === 'pre' ? undefined : at === 'sft' ? vec(P0) : vec(P1)
  const useful = (v: number[]) => Math.round(v[0] * 100)
  return (
    <div className="rf rf-path">
      <Segmented
        label="Stage of training"
        value={at}
        onChange={setAt}
        options={[
          { value: 'pre', label: 'Pre-trained' },
          { value: 'sft', label: 'After stage 1' },
          { value: 'rl', label: 'After stage 3' },
        ]}
      />
      <p className="rf-path__big">
        <span>{REPLY.X.name}</span>, the reply you wanted: <b>{useful(values)}%</b>
        <i> of what the model writes</i>
      </p>
      <ProbRows values={values} ghost={ghost} label="Chance of each reply at this stage" emphasis="X" />
      <p className="rf-leash__legend">
        {at === 'pre' ? 'Bar: chance of writing it.' : `Bar: chance now. Tick: the stage before.`}{' '}
        {at === 'pre'
          ? `The essay is the likeliest reply: ${Math.round(P0.E * 100)}%.`
          : at === 'sft'
            ? 'Demonstrations pull the useful replies up and the essay down.'
            : `The scorer pushes further, on a leash. The useful reply is now the likeliest, and the leash is why Gushing is held to ${Math.round(rl[5] * 100)}%.`}
      </p>
    </div>
  )
}
