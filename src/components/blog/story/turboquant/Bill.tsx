'use client'

// Opening and Act 1: the cache of Llama 3.1 8B, against its weights, at any
// number of bits per stored number.

import React, { useState } from 'react'
import { Segmented, Slider } from '@/components/story/figure'
import { useResolved } from '@/components/story/store'
import { cx } from '@/components/story/util'
import { bytesPerToken, cacheGB, fmtGB, LLAMA31_8B, WEIGHTS_GB } from './example'

const BITS = [
  { value: '16', label: '16 bits' },
  { value: '8', label: '8' },
  { value: '4', label: '4' },
  { value: '3', label: '3' },
]
const log2 = (n: number) => Math.round(Math.log2(Math.max(1, n)))
const fmtInt = (n: number) => Math.round(n).toLocaleString('en-US')

export function CacheBill({ hideUntil, initialBits = '16' }: { hideUntil?: string; initialBits?: string }) {
  const [bits, setBits] = useState(initialBits)
  const [tokens, setTokens] = useState(131072)
  const [users, setUsers] = useState(1)
  const answered = useResolved(hideUntil ?? '__none')
  const [shown, setShown] = useState(false)
  const hidden = !!hideUntil && !answered && !shown

  const b = Number(bits)
  const total = cacheGB(tokens, users, b)
  const scale = Math.max(total, WEIGHTS_GB, 1)
  const L = LLAMA31_8B
  const factors = [
    { v: '2', l: 'keys and values' },
    { v: String(L.layers), l: 'layers' },
    { v: String(L.kvHeads), l: 'heads' },
    { v: String(L.headSize), l: 'numbers each' },
    { v: fmtInt(tokens), l: 'tokens' },
    { v: String(users), l: users === 1 ? 'user' : 'users' },
    { v: `${b / 8}`, l: 'bytes each' },
  ]
  return (
    <div className="tq-bill">
      <div className="tq-bill__product" role="group" aria-label="The cache size formula with its current numbers">
        {factors.map((f, i) => (
          <React.Fragment key={f.l}>
            {i > 0 ? (
              <span className="tq-bill__times" aria-hidden="true">
                ×
              </span>
            ) : null}
            <span className="tq-bill__factor">
              <span className="tq-bill__fv">{f.v}</span>
              <span className="tq-bill__fl">{f.l}</span>
            </span>
          </React.Fragment>
        ))}
      </div>
      <div className="tq-bill__controls">
        <Slider
          label="Length of each chat, in tokens"
          value={log2(tokens)}
          min={9}
          max={17}
          onChange={(v) => setTokens(2 ** v)}
          format={(v) => fmtInt(2 ** v)}
        />
        <Slider label="Users at once" value={users} min={1} max={16} onChange={setUsers} />
        <Segmented label="Bits per stored number" value={bits} onChange={setBits} options={BITS} />
      </div>
      <div className="tq-bill__result" aria-live="polite">
        {hidden ? (
          <div className="tq-bill__hidden">
            <p>Work it out in the question above first.</p>
            <button type="button" className="sb-btn" onClick={() => setShown(true)}>
              Show the total
            </button>
          </div>
        ) : (
          <>
            <div className="tq-bill__rows" role="img" aria-label={`Cache ${fmtGB(total)}, weights ${fmtGB(WEIGHTS_GB)}`}>
              <div className="tq-bill__row">
                <span className="tq-bill__name">Cache</span>
                <span className="tq-bill__track">
                  <span className={cx('tq-bill__fill', total > WEIGHTS_GB && 'is-over')} style={{ width: `${(total / scale) * 100}%` }} />
                </span>
                <strong className="tq-bill__num">{fmtGB(total)}</strong>
              </div>
              <div className="tq-bill__row">
                <span className="tq-bill__name">Weights</span>
                <span className="tq-bill__track">
                  <span className="tq-bill__fill is-weights" style={{ width: `${(WEIGHTS_GB / scale) * 100}%` }} />
                </span>
                <strong className="tq-bill__num">{fmtGB(WEIGHTS_GB)}</strong>
              </div>
            </div>
            <p className="tq-bill__note">
              {fmtInt(bytesPerToken(b))} bytes for each new token. The weights are 8 billion numbers at 2 bytes each and do not grow.
              {b === 3 ? ' Three bits counts only the numbers themselves, not the small extras of Act 7.' : ''}
            </p>
          </>
        )}
      </div>
    </div>
  )
}
