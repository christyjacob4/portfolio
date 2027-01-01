'use client'

// Act 6 and the edge case: sharing keys and values across heads, and why a
// cache can only be reused up to the first change.

import React, { useState } from 'react'
import { Segmented } from '@/components/story/figure'
import { palette } from '@/components/story/palette'
import { cx } from '@/components/story/util'
import { fmtGB, M70B, M7B, modelCacheGB } from './example'

const HEADS = 8
const OPTIONS = [
  { value: '8', label: 'Standard' },
  { value: '4', label: 'GQA, 4 groups' },
  { value: '2', label: 'GQA, 2 groups' },
  { value: '1', label: 'MQA' },
]

/** Eight query heads, and the sets of keys and values they read from. */
export function HeadSharing() {
  const [g, setG] = useState('8')
  const groups = Number(g)
  const per = HEADS / groups
  const frac = groups / HEADS
  const heads7 = Math.round(M7B.heads * frac)
  const std7 = modelCacheGB(M7B, 4096)
  return (
    <div className="kv-share">
      <Segmented label="How keys and values are shared" value={g} onChange={setG} options={OPTIONS} />
      <div className="kv-share__draw" role="img" aria-label={`${HEADS} query heads reading from ${groups} sets of keys and values. The cache is ${groups} eighths of the standard size.`}>
        <p className="kv-share__rowtitle">
          Each box is one set of keys and values (<span style={{ color: palette.k }}>K</span>,{' '}
          <span style={{ color: palette.v }}>V</span>) and the <span style={{ color: palette.q }}>query heads</span> that read it
        </p>
        <div className="kv-share__groups" style={{ gridTemplateColumns: `repeat(${groups}, minmax(0, 1fr))` }}>
          {Array.from({ length: groups }, (_, j) => (
            <div key={j} className="kv-share__group">
              <div className="kv-share__heads" style={{ gridTemplateColumns: `repeat(${per}, minmax(0, 1fr))` }}>
                {Array.from({ length: per }, (_, i) => (
                  <span key={i} className="kv-share__q">
                    {j * per + i + 1}
                  </span>
                ))}
              </div>
              <span className="kv-share__set">
                <span style={{ color: palette.k }}>K</span>
                <span style={{ color: palette.v }}>V</span>
              </span>
            </div>
          ))}
        </div>
        <p className="kv-share__rowtitle">
          {groups} {groups === 1 ? 'set' : 'sets'} of keys and values are stored in the cache
        </p>
      </div>
      <div className="kv-share__meter" aria-live="polite">
        <span className="kv-share__track">
          <span style={{ width: `${frac * 100}%` }} />
        </span>
        <p className="kv-share__factor">
          Cache: <strong>{groups}/{HEADS}</strong> of standard
          {groups < HEADS ? <>, <strong>{HEADS / groups}×</strong> smaller</> : null}
        </p>
      </div>
      <p className="kv-share__eg">
        {groups === HEADS ? (
          <>
            On the 7B shape (32 heads, 4,096 tokens) this is the standard <strong>{fmtGB(std7)}</strong>.
          </>
        ) : (
          <>
            On the 7B shape (32 heads, 4,096 tokens), the same sharing means {heads7} {heads7 === 1 ? 'set' : 'sets'}{' '}
            instead of 32: <strong>{fmtGB(std7 * frac)}</strong> instead of {fmtGB(std7)}.
          </>
        )}
      </p>
      <p className="kv-share__eg">
        Llama 2 70B has 64 query heads in 8 groups: <strong>{fmtGB(modelCacheGB(M70B, 4096))}</strong> at 4,096 tokens,
        against {fmtGB(modelCacheGB({ ...M70B, kvHeads: 64 }, 4096))} if every head kept its own.
      </p>
    </div>
  )
}

// ---------------------------------------------------------------------------

const PROMPT = ['Summarise', 'the', 'report', 'below', 'in', 'three', 'short', 'bullet', 'points', 'please']
const LAYERS = [1, 2, 3]

/** A prompt in the cache. Choose a word to change: everything from there on has to be redone. */
export function PrefixReuse() {
  const [edit, setEdit] = useState(6)
  const reused = edit
  const redo = PROMPT.length - edit
  return (
    <div className="kv-prefix">
      <div className="kv-prefix__grid" role="group" aria-label="The cached prompt. Choose the word you change.">
        <span aria-hidden="true" />
        {LAYERS.map((l) => (
          <span key={l} className="kv-prefix__col">
            layer {l}
          </span>
        ))}
        <span aria-hidden="true" />
        {PROMPT.map((w, i) => {
          const before = i < edit
          const at = i === edit
          return (
            <React.Fragment key={i}>
              <button
                type="button"
                className={cx('kv-prefix__word', at && 'is-edit', before && 'is-before')}
                aria-pressed={at}
                aria-label={`Change the word ${w}, number ${i + 1}`}
                onClick={() => setEdit(i)}
              >
                {at ? `${w} → ?` : w}
              </button>
              {LAYERS.map((l) => {
                const state = before ? 'kept' : at ? 'edited' : l === 1 ? 'same' : 'stale'
                return (
                  <span key={l} className={cx('kv-prefix__cell', `is-${state}`)} aria-hidden="true">
                    {state === 'edited' ? 'new' : state === 'same' ? 'same' : state === 'stale' ? 'wrong' : ''}
                  </span>
                )
              })}
              <span className={cx('kv-prefix__verdict', before ? 'is-kept' : 'is-redo')}>
                {before ? 'reuse' : 'redo'}
              </span>
            </React.Fragment>
          )
        })}
      </div>
      <p className="kv-prefix__read" aria-live="polite">
        Reused from the cache: <strong>{reused}</strong> of {PROMPT.length} words. Recomputed:{' '}
        <strong>{redo}</strong>.
      </p>
      {edit < PROMPT.length - 1 ? (
        <p className="kv-prefix__note">
          Dashed “same” cells did not change, but they cannot be used on their own: the layers above them are now wrong,
          so those words are redone as well.
        </p>
      ) : null}
      <p className="kv-prefix__key">
        <span className="kv-prefix__item"><span className="kv-prefix__sw is-kept" /> still right</span>
        <span className="kv-prefix__item"><span className="kv-prefix__sw is-edited" /> the changed word</span>
        <span className="kv-prefix__item"><span className="kv-prefix__sw is-stale" /> now wrong</span>
        <span className="kv-prefix__item"><span className="kv-prefix__sw is-same" /> unchanged, but cannot be used on its own</span>
      </p>
    </div>
  )
}
