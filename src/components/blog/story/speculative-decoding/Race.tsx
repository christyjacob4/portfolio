'use client'

// Opening figure: the same four words, written two ways, on one time axis.

import React from 'react'
import { CONTEXT, K, PLAIN_MS, ROUND_MS, ROUND_OUT, T_DRAFT, T_TARGET } from './example'

export function OpeningRace() {
  const pct = (ms: number) => `${(ms / PLAIN_MS) * 100}%`
  return (
    <div className="sd-race">
      <div className="sd-lane">
        <p className="sd-lane__t">
          The large model alone <span>{PLAIN_MS} ms</span>
        </p>
        <div className="sd-track" role="img" aria-label={`Four passes of ${T_TARGET} milliseconds, one per word: ${ROUND_OUT.join(', ')}. ${PLAIN_MS} milliseconds in all.`}>
          {ROUND_OUT.map((w) => (
            <span key={w} className="sd-blk is-target" style={{ width: pct(T_TARGET) }}>
              <b>{w}</b>
              <i>{T_TARGET} ms</i>
            </span>
          ))}
        </div>
      </div>
      <div className="sd-lane">
        <p className="sd-lane__t">
          A small model drafts, the large model checks <span>{ROUND_MS} ms</span>
        </p>
        <div className="sd-track" role="img" aria-label={`${K} quick draft steps of ${T_DRAFT} milliseconds, then one check of ${T_TARGET} milliseconds, which settles the same four words. ${ROUND_MS} milliseconds in all.`}>
          <span className="sd-blk is-draft" style={{ width: pct(K * T_DRAFT) }}>
            {Array.from({ length: K }, (_, i) => (
              <u key={i} />
            ))}
          </span>
          <span className="sd-blk is-target" style={{ width: pct(T_TARGET) }}>
            <b>checks all {K}</b>
            <i>{T_TARGET} ms</i>
          </span>
          <span className="sd-blk is-saved" style={{ width: pct(PLAIN_MS - ROUND_MS) }}>
            <i>{PLAIN_MS - ROUND_MS} ms saved</i>
          </span>
        </div>
        <p className="sd-lane__sub">
          <span className="sd-dot is-draft" aria-hidden="true" /> {K} draft steps, {T_DRAFT} ms each
        </p>
      </div>
      <p className="sd-same">
        <span>Either way the page says</span>{' '}
        <strong>
          {CONTEXT.join(' ')} <em>{ROUND_OUT.join(' ')}</em>
        </strong>
      </p>
    </div>
  )
}
