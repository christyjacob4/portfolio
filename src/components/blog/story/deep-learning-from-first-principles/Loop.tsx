'use client'

// Act 8: the training loop line by line, the real run without zero_grad, and the
// symmetry test. Data from train_digits.py, a real run on MNIST.

import React, { useState } from 'react'
import { Segmented, useStep } from '@/components/story/figure'
import { palette } from '@/components/story/palette'
import { cx } from '@/components/story/util'
import { Pix } from './Pix'
import { fmt } from './example'
import {
  MAIN_CURVE,
  NO_ZERO_GRAD_CURVE,
  NO_ZERO_GRAD_EPOCHS,
  SYM_CONSTANT,
  SYM_RANDOM,
  SYM_ZEROS,
} from './data-experiments'

const decode = (s: string, scale: number) => Array.from(s, (c) => ((parseInt(c, 16) - 7) / 7) * scale)
const DIFF_SCALE = 0.075

// ---------------------------------------------------------------------------
// The loop, line by line
// ---------------------------------------------------------------------------

const CODE = [
  'logits = model(images)',
  'loss = F.cross_entropy(logits, labels)',
  'optimizer.zero_grad()',
  'loss.backward()',
  'optimizer.step()',
  '# next batch, 938 times per epoch',
]

const LOOP = [
  { boxes: ['images', 'logits'], note: '64 pictures, 784 numbers each, go through both layers and come out as 64 sets of 10 scores.' },
  { boxes: ['logits', 'loss'], note: 'The scores and the 64 true labels become one number: the average cross-entropy. About 2.3 on the first batch.' },
  { boxes: ['grad'], note: 'Wipe the slopes left over from the last batch. Without this they would pile up.' },
  { boxes: ['loss', 'grad'], note: 'Backpropagation: one slope for each of the 101,770 parameters, written into .grad.' },
  { boxes: ['grad', 'weights'], note: 'Every weight moves against its slope: w ← w − 0.01 × slope.' },
  { boxes: ['images'], note: 'Take the next 64 images. 938 batches make one epoch. Five epochs make 4,690 steps.' },
]

const BOX_INFO: Record<string, { name: string; shape: string }> = {
  images: { name: 'images', shape: '64 × 784' },
  logits: { name: 'logits', shape: '64 × 10' },
  loss: { name: 'loss', shape: '1 number' },
  grad: { name: 'slopes (.grad)', shape: '101,770' },
  weights: { name: 'parameters', shape: '101,770' },
}

export function LoopLines() {
  const { step } = useStep(0)
  const s = LOOP[Math.min(step, LOOP.length - 1)]
  return (
    <div className="dl-loop">
      <pre className="dl-loop__code" aria-label="Five lines of the training loop">
        {CODE.map((l, i) => (
          <span key={i} className={cx('dl-loop__line', i === step && 'is-on')}>
            <i>{i < 5 ? i + 1 : ' '}</i>
            {l}
            {'\n'}
          </span>
        ))}
      </pre>
      <div className="dl-loop__boxes" aria-hidden="true">
        {Object.keys(BOX_INFO).map((k, i) => (
          <React.Fragment key={k}>
            {i > 0 && i < 4 ? <span className="dl-loop__arrow">→</span> : null}
            <div className={cx('dl-loop__box', s.boxes.includes(k) && 'is-on', k === 'weights' && 'dl-loop__box--w')}>
              <span>{BOX_INFO[k].name}</span>
              <b>{BOX_INFO[k].shape}</b>
            </div>
          </React.Fragment>
        ))}
      </div>
      <p className="dl-loop__note" aria-live="polite">
        {s.note}
      </p>
    </div>
  )
}

// ---------------------------------------------------------------------------
// With and without zero_grad (a real run each)
// ---------------------------------------------------------------------------

export function ZeroGradCurves() {
  const [what, setWhat] = useState<'acc' | 'loss'>('acc')
  const a = MAIN_CURVE.filter((r) => r[0] >= 30)
  const b = NO_ZERO_GRAD_CURVE.filter((r) => r[0] >= 30)
  const X = (s: number) => 4 + (s / 4690) * 92
  const Y = (r: number[]) => (what === 'acc' ? 46 - (r[2] / 100) * 42 : 46 - (Math.min(4, r[1]) / 4) * 42)
  const line = (rows: number[][]) => rows.map((r) => `${X(r[0]).toFixed(2)},${Y(r).toFixed(2)}`).join(' ')
  return (
    <div className="dl-zg">
      <Segmented
        label="What to plot"
        value={what}
        onChange={setWhat}
        options={[
          { value: 'acc', label: 'Accuracy' },
          { value: 'loss', label: 'Loss' },
        ]}
      />
      <svg className="dl-zg__svg" viewBox="0 0 100 50" role="img" aria-label="Two training runs. With zero_grad, accuracy climbs steadily to 91 percent. Without it, accuracy climbs for about a thousand steps, then falls to about 21 percent by the end.">
        <line x1="4" y1="46" x2="96" y2="46" stroke={palette.ruleStrong} />
        {[1, 2, 3, 4].map((e) => (
          <line key={e} x1={X(e * 938)} y1="4" x2={X(e * 938)} y2="46" stroke={palette.rule} strokeDasharray="2 4" />
        ))}
        <polyline points={line(b)} fill="none" stroke={palette.warn} strokeWidth="2" />
        <polyline points={line(a)} fill="none" stroke={palette.accent} strokeWidth="2" />
      </svg>
      <p className="dl-legend">
        <span style={{ ['--c' as string]: palette.accent }}>with optimizer.zero_grad()</span>
        <span style={{ ['--c' as string]: palette.warn }}>line removed</span>
      </p>
      <p className="dl-zg__tbl">
        Test accuracy after each epoch, line removed:{' '}
        <b>{NO_ZERO_GRAD_EPOCHS.map((e) => fmt(e.testAcc, 1) + '%').join(', ')}</b>
      </p>
    </div>
  )
}

// ---------------------------------------------------------------------------
// The symmetry test
// ---------------------------------------------------------------------------

export function SymmetryDemo() {
  const cols = [
    { name: 'Random start', data: SYM_RANDOM, note: 'six different detectors', acc: '91.4%' },
    { name: 'Every weight 0.05', data: SYM_CONSTANT, note: 'six copies of one', acc: '22.5%' },
    { name: 'Every weight 0', data: SYM_ZEROS, note: 'nothing moved', acc: '11.3%' },
  ]
  return (
    <div className="dl-sym">
      {cols.map((c) => {
        const d = decode(c.data, DIFF_SCALE)
        return (
          <div key={c.name} className="dl-sym__col">
            <p className="dl-sym__name">{c.name}</p>
            <div className="dl-sym__grid" role="img" aria-label={`${c.name}: what training added to six hidden neurons, ${c.note}`}>
              {Array.from({ length: 6 }, (_, u) => (
                <Pix key={u} values={d.slice(u * 784, (u + 1) * 784)} mode="signed" max={DIFF_SCALE} />
              ))}
            </div>
            <p className="dl-sym__note">{c.note}</p>
            <p className="dl-sym__acc">
              test accuracy <b>{c.acc}</b>
            </p>
          </div>
        )
      })}
    </div>
  )
}
