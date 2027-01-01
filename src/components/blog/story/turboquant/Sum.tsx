'use client'

// Act 1: the score is a sum of 128 small products, and a compressed key can
// change many of them while the sum hardly moves.

import React, { useMemo, useState } from 'react'
import { Segmented } from '@/components/story/figure'
import { palette } from '@/components/story/palette'
import { compress, D, fmt, KEY, QUERY, reconstruct, score, TRUE_SCORE } from './example'
import { CoordBars } from './Bars'

export function ScoreIsASum() {
  const [mode, setMode] = useState<'exact' | 'small'>('exact')
  const kHat = useMemo(() => reconstruct(compress(KEY, 2)), [])
  const key = mode === 'exact' ? KEY : kHat
  const products = useMemo(() => Array.from(key, (k, i) => (QUERY[i] * k) / D), [key])
  const s = score(QUERY, key)
  let changed = 0
  if (mode === 'small') for (let i = 0; i < D; i++) if (Math.abs(kHat[i] - KEY[i]) > 0.25) changed++
  return (
    <div className="tq-sum">
      <Segmented
        label="Which key"
        value={mode}
        onChange={setMode}
        options={[
          { value: 'exact', label: 'The key as it is' },
          { value: 'small', label: 'The key, compressed to 3 bits a number' },
        ]}
      />
      <div className="tq-sum__block">
        <p className="tq-sum__cap">
          <span className="tq-dot" style={{ background: palette.k }} /> The key, 128 numbers
          {mode === 'small' ? (
            <>
              <span className="tq-sep" /> <span className="tq-tick" /> after compression
            </>
          ) : null}
        </p>
        <CoordBars values={KEY} range={8} height={104} overlay={mode === 'small' ? kHat : null} label="The 128 numbers of the key" />
      </div>
      <div className="tq-sum__block">
        <p className="tq-sum__cap">
          <span className="tq-dot" style={{ background: palette.q }} /> The query, 128 numbers
        </p>
        <CoordBars values={QUERY} range={4} height={84} color={palette.q} label="The 128 numbers of the query" />
      </div>
      <div className="tq-sum__block">
        <p className="tq-sum__cap">
          Each query number times the matching key number, divided by 128: what each pair adds to the score
        </p>
        <CoordBars values={products} range={0.15} height={96} color={palette.accent} label="The 128 products" />
      </div>
      <p className="tq-sum__total">
        Add up those 128 contributions:
        <strong> score {fmt(s)}</strong>
        <span className="tq-sum__was">
          {mode === 'small' ? `The exact key gives ${fmt(TRUE_SCORE)}. ${changed} of the 128 key numbers moved by more than a quarter.` : 'This one number is what attention uses.'}
        </span>
      </p>
    </div>
  )
}
