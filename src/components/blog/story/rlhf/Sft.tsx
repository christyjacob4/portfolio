'use client'

// Act 2: supervised fine-tuning moves the model towards what it was shown, and
// towards the mix of what it was shown, nothing more.

import React, { useState } from 'react'
import { Segmented } from '@/components/story/figure'
import { P0, P1, vec, type ReplyId } from './example'
import { ProbRows } from './Shared'

type Demos = 'before' | 'mixed' | 'codeonly'

/** Made-up shares for "mostly code only" demonstrations (the mixed set is P1). */
const CODE_ONLY: Record<ReplyId, number> = { X: 0.1, U: 0.44, E: 0.13, W: 0.13, C: 0.17, H: 0.03 }

const CASES: Record<Demos, { p: Record<ReplyId, number>; note: string }> = {
  before: {
    p: P0,
    note: 'Before fine-tuning, the essay is the likeliest reply. The model is a good continuer of text and nothing more.',
  },
  mixed: {
    p: P1,
    note: 'After fine-tuning on demonstrations that are half code with a reason and half code alone, both useful replies rise and the essay and the refusal fall. Nothing in the training says that one of the two useful replies is better.',
  },
  codeonly: {
    p: CODE_ONLY,
    note: 'Change the demonstrations and the model changes with them. If most demonstrators wrote code alone, it writes code alone. It copies the mix it was shown.',
  },
}

export function DemoPull() {
  const [d, setD] = useState<Demos>('before')
  const c = CASES[d]
  const useful = (c.p.X + c.p.U) * 100
  return (
    <div className="rf rf-sft">
      <Segmented
        label="What the demonstrations looked like"
        value={d}
        onChange={setD}
        options={[
          { value: 'before', label: 'Before' },
          { value: 'mixed', label: 'Mixed demos' },
          { value: 'codeonly', label: 'Mostly code-only demos' },
        ]}
      />
      <p className="rf-sft__q">
        How likely is the model to write each reply to: <em>{'Write a Python function that sorts a list.'}</em>
      </p>
      <ProbRows
        values={vec(c.p)}
        ghost={d === 'before' ? undefined : vec(P0)}
        label={`Chance of each reply, ${d}`}
      />
      <p className="rf-sft__legend">
        {d === 'before' ? 'Bar: chance of writing it.' : 'Bar: chance of writing it now. Tick: the chance before fine-tuning.'}{' '}
        <span className="rf-sft__sum">
          Useful replies together: <b>{Math.round(useful)}%</b>
        </span>
      </p>
      <p className="rf-sft__note" aria-live="polite">
        {c.note}
      </p>
    </div>
  )
}
