'use client'

// Opening and Act 1: counting the work. A plain Transformer re-reads every
// earlier token each time it writes one.

import React from 'react'
import { useStep } from '@/components/story/figure'
import { cx } from '@/components/story/util'
import { fmtInt, passesNoCache, PROMPT_LEN, TOKENS } from './example'

/**
 * The three passes that write "on", "the", "mat" after "The cat sat".
 * Every pass is one row: the tokens fed in, and the word that comes out.
 * With `cache`, the tokens the model has already seen are drawn as remembered
 * and only the new token is processed (Act 3).
 */
export function ThreePasses({ cache = false }: { cache?: boolean }) {
  const rows = [0, 1, 2].map((p) => {
    const len = PROMPT_LEN + p
    return { input: TOKENS.slice(0, len), out: TOKENS[len], len }
  })
  const total = rows.reduce((s, r) => s + (cache ? (r.len === PROMPT_LEN ? PROMPT_LEN : 1) : r.len), 0)
  return (
    <div className="kv-passes" role="group" aria-label={`Three passes. Tokens processed in total: ${total}.`}>
      {rows.map((r, p) => (
        <div className="kv-passes__row" key={p}>
          <p className="kv-passes__label">
            Pass {p + 1}
            <span>
              {cache
                ? p === 0
                  ? `${r.len} tokens (the prompt)`
                  : '1 token'
                : `${r.len} tokens`}
            </span>
          </p>
          <div className="kv-passes__chips">
            {r.input.map((t, i) => {
              const isNew = p === 0 ? true : i === r.len - 1
              const again = !cache && p > 0 && i < r.len - 1
              const remembered = cache && p > 0 && i < r.len - 1
              return (
                <span
                  key={i}
                  className={cx(
                    'kv-chip',
                    isNew && 'is-new',
                    again && 'is-again',
                    remembered && 'is-kept',
                  )}
                >
                  {t}
                </span>
              )
            })}
            <span className="kv-passes__arrow" aria-hidden="true">
              →
            </span>
            <span className="kv-chip kv-chip--out">{r.out}</span>
          </div>
        </div>
      ))}
      <p className="kv-passes__total">
        Tokens processed in total: <strong>{total}</strong>
        {cache ? null : (
          <>
            {' '}
            <span className="kv-passes__sub">
              (3 + 4 + 5). Only <strong>5</strong> were seen for the first time.
            </span>
          </>
        )}
        {cache ? (
          <>
            {' '}
            <span className="kv-passes__sub">(3 + 1 + 1). Every one of them was new.</span>
          </>
        ) : null}
      </p>
      <p className="kv-passes__key">
        <span className="kv-chip is-new">new</span>
        {cache ? (
          <>
            <span className="kv-chip is-kept">remembered</span> read from the cache, not processed
          </>
        ) : (
          <>
            <span className="kv-chip is-again">again</span> seen before, processed again
          </>
        )}
      </p>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Act 1: the staircase of work
// ---------------------------------------------------------------------------

const STEPS = [
  { kind: 'blocks' as const, n: 8 },
  { kind: 'tri' as const, n: 1000 },
  { kind: 'split' as const, n: 1000 },
  { kind: 'cache' as const, n: 1000 },
]

/** Staircase of token passes: small first (blocks you can count), then 1,000 tokens as an area. */
export function WorkTriangle() {
  const { step } = useStep(0)
  const s = STEPS[Math.min(step, STEPS.length - 1)]
  const n = s.n
  const total = passesNoCache(n)
  return (
    <div className="kv-tri" data-kind={s.kind}>
      <p className="kv-tri__head">
        {s.kind === 'blocks' ? (
          <>
            Writing <strong>{n}</strong> tokens: <strong>{total}</strong> token passes
          </>
        ) : null}
        {s.kind === 'tri' ? (
          <>
            Writing <strong>{fmtInt(n)}</strong> tokens: <strong>{fmtInt(total)}</strong> token passes
          </>
        ) : null}
        {s.kind === 'split' ? (
          <>
            Only <strong>{fmtInt(n)}</strong> of the <strong>{fmtInt(total)}</strong> were new
          </>
        ) : null}
        {s.kind === 'cache' ? (
          <>
            With a cache: <strong>{fmtInt(n)}</strong> token passes, one per token
          </>
        ) : null}
      </p>

      {s.kind === 'blocks' ? (
        <div className="kv-tri__blocks" role="img" aria-label="Eight rows of blocks. Row t has t blocks, only the last of them new. 36 blocks in all, 8 of them new.">
          {Array.from({ length: n }, (_, r) => (
            <div className="kv-tri__brow" key={r}>
              <span className="kv-tri__bl">pass {r + 1}</span>
              <div className="kv-tri__cells">
                {Array.from({ length: r + 1 }, (_, c) => (
                  <span key={c} className={cx('kv-tri__cell', c === r && 'is-new')} />
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div
          className="kv-tri__chart"
          role="img"
          aria-label={
            s.kind === 'cache'
              ? 'Each of 1,000 passes processes one token: a straight line along the bottom.'
              : 'A triangle. Pass t processes t tokens, so the area is 500,500 token passes. Only the thin edge along the top is new work.'
          }
        >
          <span className="kv-tri__ytitle">tokens processed in the pass</span>
          <svg viewBox="0 0 300 150" preserveAspectRatio="none" className="kv-tri__svg" aria-hidden="true">
            {s.kind !== 'cache' ? (
              <polygon points="0,150 300,0 300,150" className={cx('kv-tri__area', s.kind === 'split' && 'is-dim')} />
            ) : (
              <polygon points="0,150 300,0 300,150" className="kv-tri__area is-ghost" />
            )}
            {s.kind === 'split' ? (
              <line x1="0" y1="150" x2="300" y2="0" className="kv-tri__edge" vectorEffect="non-scaling-stroke" />
            ) : null}
            {s.kind === 'cache' ? (
              <line x1="0" y1="150" x2="300" y2="0" className="kv-tri__was" vectorEffect="non-scaling-stroke" />
            ) : null}
            {s.kind === 'cache' ? (
              <line x1="0" y1="149" x2="300" y2="149" className="kv-tri__flat" vectorEffect="non-scaling-stroke" />
            ) : null}
          </svg>
          <span className="kv-tri__ymax">1,000</span>
          <span className="kv-tri__xtitle">pass number, 1 to 1,000 →</span>
          {s.kind === 'cache' ? (
            <>
              <span className="kv-tri__tag kv-tri__tag--was">without a cache: pass t reads t tokens</span>
              <span className="kv-tri__tag kv-tri__tag--now">with a cache: 1 new token per pass</span>
            </>
          ) : null}
          {s.kind === 'tri' ? (
            <span className="kv-tri__big">{fmtInt(total)}</span>
          ) : null}
          {s.kind === 'split' ? (
            <span className="kv-tri__big kv-tri__big--warn">{fmtInt(total - n)} repeated</span>
          ) : null}
        </div>
      )}

      <p className="kv-tri__key">
        {s.kind === 'blocks' ? (
          <>
            <span className="kv-tri__cell is-new" /> new token <span className="kv-tri__cell" /> a token seen
            in an earlier pass, processed again
          </>
        ) : null}
        {s.kind === 'tri' ? <>Each pass processes every token so far.</> : null}
        {s.kind === 'split' ? (
          <>
            <span className="kv-tri__swatch is-new" /> new work: 0.2% <span className="kv-tri__swatch" /> work done before: 99.8%
          </>
        ) : null}
        {s.kind === 'cache' ? (
          <>
            <span className="kv-tri__swatch kv-tri__swatch--was" /> without a cache <span className="kv-tri__swatch is-new" style={{ marginLeft: 8 }} /> with a cache: only
            the new token each pass. The triangle is gone.
          </>
        ) : null}
      </p>
    </div>
  )
}
