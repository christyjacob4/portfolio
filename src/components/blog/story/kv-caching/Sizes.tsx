'use client'

// Act 5: a few cache sizes side by side, computed from the formula.

import React from 'react'
import { cx } from '@/components/story/util'
import { fmtGB, M70B, M7B, modelCacheGB, weightsGB } from './example'

const K = 1024
const ROWS = [
  { who: '7B', what: '8 users, 32K tokens', gb: modelCacheGB(M7B, 32 * K, 8) },
  { who: '70B', what: '1 user, 128K tokens, 8 groups', gb: modelCacheGB(M70B, 128 * K) },
  { who: '70B', what: '1 user, 128K tokens, 64 heads', gb: modelCacheGB({ ...M70B, kvHeads: 64 }, 128 * K), warn: true },
  { who: '70B', what: 'the weights, for scale', gb: weightsGB(M70B), weights: true },
  { who: '70B', what: '100 users, 32K tokens, 8 groups', gb: modelCacheGB(M70B, 32 * K, 100) },
  { who: '70B', what: '100 users, 32K tokens, 64 heads', gb: modelCacheGB({ ...M70B, kvHeads: 64 }, 32 * K, 100), warn: true },
]

export function CacheSizes() {
  return (
    <div className="kv-sizes" role="table" aria-label="Cache sizes">
      {ROWS.map((r, i) => (
        <div className={cx('kv-sizes__row', r.weights && 'is-weights', r.warn && 'is-warn')} role="row" key={i}>
          <span className="kv-sizes__who" role="rowheader">
            {r.who}
          </span>
          <span className="kv-sizes__what" role="cell">
            {r.what}
          </span>
          <span className="kv-sizes__gb" role="cell">
            {r.gb >= 100 ? `${Math.round(r.gb).toLocaleString('en-US')} GB` : fmtGB(r.gb).replace('.0 GB', ' GB')}
          </span>
        </div>
      ))}
    </div>
  )
}
