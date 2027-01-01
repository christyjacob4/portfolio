'use client'

// Act 6: one encoder block, stepped through; where its parameters are; and
// what the shortcut (residual connection) does for the gradient.

import React, { useState } from 'react'
import { Segmented, useStep } from '@/components/story/figure'
import { palette, withAlpha } from '@/components/story/palette'
import { cx } from '@/components/story/util'
import { SHORT } from './example'

const D_MODEL = 512
const D_FF = 2048
export const ATTN_PARAMS = 4 * D_MODEL * D_MODEL // W_Q, W_K, W_V, W_O
export const FFN_PARAMS = 2 * D_MODEL * D_FF // two linear layers

type Part = 'attn' | 'norm1' | 'ffn' | 'norm2' | 'params'
const STEP_PART: Part[] = ['attn', 'norm1', 'ffn', 'norm2', 'params']

function Talk() {
  // every word linked to every other word
  const n = SHORT.length
  const xs = SHORT.map((_, i) => 10 + (i * 80) / (n - 1))
  return (
    <svg viewBox="0 0 100 34" className="tf-block__talk" aria-hidden="true">
      {xs.map((x1, i) =>
        xs.map((x2, j) =>
          i < j ? (
            <path
              key={`${i}-${j}`}
              d={`M ${x1} 24 Q ${(x1 + x2) / 2} ${24 - Math.abs(x2 - x1) * 0.45} ${x2} 24`}
              fill="none"
              stroke={withAlpha(palette.accent, 0.55)}
              strokeWidth="0.6"
            />
          ) : null,
        ),
      )}
      {xs.map((x, i) => (
        <circle key={i} cx={x} cy={25} r={2.2} fill={palette.ink} />
      ))}
    </svg>
  )
}

function Alone() {
  return (
    <div className="tf-block__alone" aria-hidden="true">
      {SHORT.map((w) => (
        <span key={w}>
          <i />
          {w}
        </span>
      ))}
    </div>
  )
}

/** The block as a column of parts; the active step lights its part. */
export function EncoderBlock() {
  const { step } = useStep(0)
  const part = STEP_PART[Math.min(step, STEP_PART.length - 1)]
  const total = ATTN_PARAMS + FFN_PARAMS
  const on = (p: Part) => part === p
  return (
    <div className="tf-block" data-part={part}>
      <div className="tf-block__stack">
        <div className="tf-block__io">words in: {SHORT.join(' ')}</div>
        <div className="tf-block__parts">
          <div className={cx('tf-block__skip tf-block__skip--1', (on('norm1') || on('params')) && 'is-on')} aria-hidden="true" />
          <div className={cx('tf-block__skip tf-block__skip--2', (on('norm2') || on('params')) && 'is-on')} aria-hidden="true" />
          <div className={cx('tf-block__part tf-block__part--attn', on('attn') && 'is-on')}>
            <strong>Attention</strong>
            <span>words look at each other</span>
            {on('attn') ? <Talk /> : null}
          </div>
          <div className={cx('tf-block__part tf-block__part--norm', on('norm1') && 'is-on')}>
            <strong>Add &amp; normalise</strong>
            <span>input added back, then rescaled</span>
          </div>
          <div className={cx('tf-block__part tf-block__part--ffn', on('ffn') && 'is-on')}>
            <strong>Feed-forward</strong>
            <span>each word on its own</span>
            {on('ffn') ? <Alone /> : null}
          </div>
          <div className={cx('tf-block__part tf-block__part--norm', on('norm2') && 'is-on')}>
            <strong>Add &amp; normalise</strong>
            <span>input added back again</span>
          </div>
        </div>
        <div className="tf-block__io">words out, same shape · then 5 more blocks like this</div>
      </div>
      {part === 'params' ? (
        <div className="tf-block__params" role="img" aria-label={`Weights in one block: attention ${ATTN_PARAMS.toLocaleString('en-US')}, feed-forward ${FFN_PARAMS.toLocaleString('en-US')}.`}>
          <p className="tf-block__ptitle">Weights in one block (d = 512, feed-forward 2,048 wide)</p>
          <div className="tf-block__prow">
            <span>Attention</span>
            <span className="tf-block__pbar">
              <i style={{ width: `${(ATTN_PARAMS / total) * 100}%`, background: palette.accent }} />
            </span>
            <span className="tf-block__pnum">{(ATTN_PARAMS / 1e6).toFixed(2)}M</span>
          </div>
          <div className="tf-block__prow">
            <span>Feed-forward</span>
            <span className="tf-block__pbar">
              <i style={{ width: `${(FFN_PARAMS / total) * 100}%`, background: palette.v }} />
            </span>
            <span className="tf-block__pnum">{(FFN_PARAMS / 1e6).toFixed(2)}M</span>
          </div>
        </div>
      ) : null}
    </div>
  )
}

/**
 * How much of the learning signal reaches each of six blocks, with and
 * without the shortcut. Illustrative: without it the signal is drawn halving
 * at every block.
 */
export function GradientDepth() {
  const [mode, setMode] = useState<'with' | 'without'>('without')
  const vals = [6, 5, 4, 3, 2, 1].map((b) =>
    mode === 'with' ? 1 - (6 - b) * 0.03 : Math.pow(0.5, 6 - b),
  )
  return (
    <div className="tf-grad">
      <Segmented
        label="Shortcut connections"
        value={mode}
        onChange={setMode}
        options={[
          { value: 'without', label: 'Without the shortcut' },
          { value: 'with', label: 'With the shortcut' },
        ]}
      />
      <div className="tf-grad__rows" role="img" aria-label={`Signal reaching blocks 6 down to 1 ${mode} the shortcut: ${vals.map((v) => `${Math.round(v * 100)}%`).join(', ')}`}>
        {vals.map((v, i) => (
          <div className="tf-grad__row" key={i}>
            <span className="tf-grad__label">Block {6 - i}</span>
            <span className="tf-grad__bar">
              <i style={{ width: `${v * 100}%`, background: v < 0.1 ? palette.warn : palette.accent }} />
            </span>
            <span className="tf-grad__num">{Math.round(v * 100)}%</span>
          </div>
        ))}
      </div>
      <p className="tf-grad__note">
        The signal starts at the top (block 6) and travels down. Block 1 is the one that has to
        learn from what arrives.
      </p>
    </div>
  )
}
