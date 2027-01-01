'use client'

// The reference section: other methods counted, a symptom lookup, a way to choose.

import React, { useState } from 'react'
import { Segmented } from '@/components/story/figure'
import { palette } from '@/components/story/palette'
import { cx } from '@/components/story/util'
import { fmtInt, L7_ALL_R16, L7_ATTN_R16, L7_TOTAL, LLAMA7 } from './example'

// Counts for Llama-2-7B shapes (4,096 wide, 32 blocks, feed-forward 11,008 wide).
const PREFIX = 2 * LLAMA7.layers * 20 * LLAMA7.hidden // prefix length 20, keys and values
const ADAPTERS = LLAMA7.layers * 2 * (2 * LLAMA7.hidden * 64 + 64) // two bottlenecks per block, width 64
const IA3 = LLAMA7.layers * (2 * LLAMA7.hidden + LLAMA7.ffn) // scale keys, values, feed-forward

const METHODS = [
  { name: 'IA3', n: IA3, how: '3 scaling vectors per block' },
  { name: 'Prefix tuning (p = 20)', n: PREFIX, how: '20 extra key and value rows per block' },
  { name: 'LoRA, attention, r = 16', n: L7_ATTN_R16, how: 'B and A on 4 matrices per block' },
  { name: 'Adapters (width 64)', n: ADAPTERS, how: '2 small bottlenecks per block' },
  { name: 'LoRA, all seven, r = 16', n: L7_ALL_R16, how: 'B and A on 7 matrices per block' },
  { name: 'Full fine-tuning', n: L7_TOTAL, how: 'every number' },
]

const TICKS = [5, 6, 7, 8, 9, 10]
const TICK_LABEL: Record<number, string> = { 5: '100K', 6: '1M', 7: '10M', 8: '100M', 9: '1B', 10: '10B' }

/** Trainable numbers of each method on Llama-2-7B shapes, on a log scale. */
export function PeftCounts() {
  const lo = 5
  const hi = 10
  return (
    <div className="lr-peft">
      <div className="lr-peft__rows" role="img" aria-label={`Trainable numbers: ${METHODS.map((m) => `${m.name} ${fmtInt(m.n)}`).join('; ')}.`}>
        {METHODS.map((m) => (
          <div key={m.name} className={cx('lr-peft__row', m.name.startsWith('LoRA') && 'is-lora')}>
            <span className="lr-peft__name">
              {m.name}
              <small>{m.how}</small>
            </span>
            <span className="lr-peft__bar">
              {TICKS.map((t) => (
                <b key={t} style={{ left: `${((t - lo) / (hi - lo)) * 100}%` }} aria-hidden="true" />
              ))}
              <i style={{ width: `${((Math.log10(m.n) - lo) / (hi - lo)) * 100}%` }} />
            </span>
            <span className="lr-peft__num">
              {fmtInt(m.n)}
              <small>{((m.n / L7_TOTAL) * 100).toFixed(m.n === L7_TOTAL ? 0 : 2)}%</small>
            </span>
          </div>
        ))}
        <div className="lr-peft__row lr-peft__axisrow" aria-hidden="true">
          <span />
          <span className="lr-peft__axis">
            {TICKS.map((t) => (
              <span key={t} style={{ left: `${((t - lo) / (hi - lo)) * 100}%` }}>
                {TICK_LABEL[t]}
              </span>
            ))}
          </span>
          <span />
        </div>
      </div>
      <p className="lr-sweep__note">
        Computed for Llama-2-7B shapes. The scale is logarithmic: each gridline is ten times the one before. Counts
        for other methods depend on settings (prefix length, bottleneck width), which are the ones named.
      </p>
    </div>
  )
}

// ---------------------------------------------------------------------------

const SYMPTOMS = [
  {
    id: 'flat',
    label: 'Loss does not move',
    causes: [
      ['The adapter is on the wrong matrices', 'Print the trainable parameter count. If it is zero or tiny, the target names did not match.'],
      ['Both small matrices start at zero', 'Neither can ever move (Act 5). One must start random.'],
      ['The learning rate is too low', 'LoRA usually runs a higher rate than full fine-tuning: a common starting point is 2 × 10⁻⁴.'],
      ['α / r is too small', 'A small scale turns the adapter down so far that it barely changes the output.'],
      ['The rank is too low', 'Try 32 or 64 before changing anything else.'],
    ],
  },
  {
    id: 'poor',
    label: 'Loss falls, results are poor',
    causes: [
      ['Overfitting', 'Lower the rank, raise dropout, or add data.'],
      ['The data is poor', 'Read some training examples. The model learns what is there.'],
      ['The test format differs from training', 'Make the prompt template at test time match the one used in training.'],
    ],
  },
  {
    id: 'oom',
    label: 'Out of memory',
    causes: [
      ['Activations are large', 'Turn on gradient checkpointing: it recomputes them instead of storing them.'],
      ['The batch is too big', 'Use a smaller batch and gradient accumulation to keep the effective batch.'],
      ['The base model is too big for 16 bits', 'Load it in 4 bits (QLoRA, Act 7).'],
      ['The sequences are long', 'Activation memory grows with sequence length. Shorten them.'],
    ],
  },
  {
    id: 'gap',
    label: 'Worse than full fine-tuning',
    causes: [
      ['Rank too low', 'Try 64 or 128.'],
      ['Too few matrices', 'Add the feed-forward matrices, not only attention (Act 6).'],
      ['Too few steps', 'LoRA sometimes needs more epochs to converge.'],
      ['A variant may help', 'DoRA reports closing part of the gap. Treat it as a thing to try.'],
    ],
  },
]

export function SymptomLookup() {
  const [id, setId] = useState('flat')
  const s = SYMPTOMS.find((x) => x.id === id)!
  return (
    <div className="lr-sym">
      <Segmented label="What you see" value={id} onChange={setId} options={SYMPTOMS.map((x) => ({ value: x.id, label: x.label }))} />
      <ol className="lr-sym__list" aria-live="polite">
        {s.causes.map(([cause, check]) => (
          <li key={cause}>
            <strong>{cause}</strong>
            <span>{check}</span>
          </li>
        ))}
      </ol>
    </div>
  )
}

// ---------------------------------------------------------------------------

type Mem = 'cluster' | 'big' | 'small'
type Tasks = 'one' | 'many'
type Gap = 'adapt' | 'new'

export function ChooseMethod() {
  const [mem, setMem] = useState<Mem>('small')
  const [tasks, setTasks] = useState<Tasks>('many')
  const [gap, setGap] = useState<Gap>('adapt')
  let pick: { name: string; why: string }
  if (gap === 'new' && mem === 'cluster') {
    pick = { name: 'Full fine-tuning', why: 'The task needs behaviour the base model barely has, and you have the compute. Nothing is held back.' }
  } else if (mem === 'small') {
    pick = { name: 'QLoRA', why: 'The model does not fit in 16 bits on your GPU. Freeze it in 4 bits and train a small adapter on top.' }
  } else {
    pick = {
      name: 'LoRA',
      why:
        tasks === 'many'
          ? 'One shared base model and a small adapter per task. Merge one for speed, or swap them at serving time.'
          : 'The task adapts what the model can already do, and an adapter is cheap to train and to store.',
    }
  }
  return (
    <div className="lr-choose">
      <div className="lr-choose__q">
        <span>Your GPUs</span>
        <Segmented
          label="Your GPUs"
          value={mem}
          onChange={setMem}
          options={[
            { value: 'small', label: 'One 24 to 48 GB card' },
            { value: 'big', label: 'One 80 GB card' },
            { value: 'cluster', label: 'A cluster' },
          ]}
        />
      </div>
      <div className="lr-choose__q">
        <span>How many tasks</span>
        <Segmented
          label="How many tasks"
          value={tasks}
          onChange={setTasks}
          options={[
            { value: 'one', label: 'One' },
            { value: 'many', label: 'Several' },
          ]}
        />
      </div>
      <div className="lr-choose__q">
        <span>What the task needs</span>
        <Segmented
          label="What the task needs"
          value={gap}
          onChange={setGap}
          options={[
            { value: 'adapt', label: 'An adaptation of what it can do' },
            { value: 'new', label: 'Something quite new to it' },
          ]}
        />
      </div>
      <div className="lr-choose__out" aria-live="polite">
        <strong style={{ color: palette.accent }}>{pick.name}</strong>
        <span>{pick.why}</span>
      </div>
    </div>
  )
}
