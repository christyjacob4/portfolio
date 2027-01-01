'use client'

// Act 4: the bill. The size formula as a calculator with every factor
// adjustable, set against the weights.

import React, { useState } from 'react'
import { Segmented, Slider } from '@/components/story/figure'
import { useResolved, useStoryValue } from '@/components/story/store'
import { cx } from '@/components/story/util'
import { cacheGB, fmtGB, fmtInt, M13B, M7B, weightsGB, type ModelShape } from './example'

const log2 = (n: number) => Math.round(Math.log2(Math.max(1, n)))
const BYTES = [
  { value: '2', label: '2 bytes (fp16)' },
  { value: '1', label: '1 (int8)' },
  { value: '0.5', label: '0.5 (int4)' },
]

/**
 * 2 x layers x heads x head size x length x batch x bytes, one slider per
 * factor. The total can wait behind a question (`hideUntil`), so the reader
 * works it out first.
 */
export function CacheCalculator({ hideUntil, showWeights = true }: { hideUntil?: string; showWeights?: boolean }) {
  const [model, setModel] = useState<ModelShape>(M7B)
  const [layers, setLayers] = useState(M7B.layers)
  const [heads, setHeads] = useState(M7B.kvHeads)
  const [size, setSize] = useState(M7B.headSize)
  const [len, setLen] = useStoryValue('len', 4096)
  const [batch, setBatch] = useStoryValue('batch', 1)
  const [bytes, setBytes] = useState('2')
  const answered = useResolved(hideUntil ?? '__none')
  const [shown, setShown] = useState(false)
  const hidden = !!hideUntil && !answered && !shown

  const b = Number(bytes)
  const total = cacheGB(layers, heads, size, len, batch, b)
  const w = weightsGB(model)
  const perTok = 2 * layers * heads * size * b
  const scale = Math.max(total, w)

  const pick = (m: ModelShape) => {
    setModel(m)
    setLayers(m.layers)
    setHeads(m.kvHeads)
    setSize(m.headSize)
  }
  const presetId = layers === model.layers && heads === model.kvHeads && size === model.headSize ? model.id : 'own'

  const factors = [
    { k: '2', label: 'K and V', v: '2' },
    { k: 'L', label: 'layers', v: String(layers) },
    { k: 'H', label: 'heads', v: String(heads) },
    { k: 'd', label: 'head size', v: String(size) },
    { k: 'N', label: 'tokens', v: fmtInt(len) },
    { k: 'B', label: 'users', v: String(batch) },
    { k: 'b', label: 'bytes each', v: String(b) },
  ]

  return (
    <div className="kv-calc">
      <Segmented
        label="Model"
        value={presetId}
        onChange={(id) => pick(id === '13b' ? M13B : M7B)}
        options={[
          { value: '7b', label: 'Llama 2 7B' },
          { value: '13b', label: 'Llama 2 13B' },
          ...(presetId === 'own' ? [{ value: 'own', label: 'Your own' }] : []),
        ]}
      />

      <div className="kv-calc__product" role="group" aria-label="The formula with its current numbers">
        {factors.map((f, i) => (
          <React.Fragment key={f.k}>
            {i > 0 ? (
              <span className="kv-calc__times" aria-hidden="true">
                ×
              </span>
            ) : null}
            <span className="kv-calc__factor">
              <span className="kv-calc__fv">{f.v}</span>
              <span className="kv-calc__fl">{f.label}</span>
            </span>
          </React.Fragment>
        ))}
      </div>

      <div className="kv-calc__sliders">
        <Slider label="Layers" value={layers} min={8} max={96} step={4} onChange={setLayers} />
        <Slider label="Heads with their own keys and values" value={heads} min={1} max={64} onChange={setHeads} />
        <Slider
          label="Numbers per head"
          value={size}
          min={32}
          max={256}
          step={32}
          onChange={setSize}
        />
        <Slider
          label="Length of each chat, in tokens"
          value={log2(len)}
          min={9}
          max={17}
          onChange={(v) => setLen(2 ** v)}
          format={(v) => fmtInt(2 ** v)}
        />
        <Slider label="Users at once" value={batch} min={1} max={64} onChange={setBatch} />
      </div>
      <Segmented
        label="Bytes per stored number"
        value={bytes}
        onChange={setBytes}
        options={BYTES}
      />

      <div className="kv-calc__result" aria-live="polite">
        {hidden ? (
          <div className="kv-calc__hidden">
            <p>Work it out in the question above first.</p>
            <button type="button" className="sb-btn" onClick={() => setShown(true)}>
              Show the total
            </button>
          </div>
        ) : (
          <>
            <p className="kv-calc__total">
              <span>Cache</span> <strong>{fmtGB(total)}</strong>
              <span className="kv-calc__per">
                {fmtInt(perTok)} bytes for each new token, in every layer together
              </span>
            </p>
            {showWeights ? (
              <div className="kv-calc__cmp" role="img" aria-label={`Cache ${fmtGB(total)} against weights ${fmtGB(w)}`}>
                <div className="kv-calc__cmprow">
                  <span className="kv-calc__cmpl">Cache</span>
                  <span className="kv-calc__track">
                    <span
                      className={cx('kv-calc__fill', total > w && 'is-over')}
                      style={{ width: `${(total / scale) * 100}%` }}
                    />
                  </span>
                  <span className="kv-calc__cmpn">{fmtGB(total)}</span>
                </div>
                <div className="kv-calc__cmprow">
                  <span className="kv-calc__cmpl">Weights</span>
                  <span className="kv-calc__track">
                    <span className="kv-calc__fill is-weights" style={{ width: `${(w / scale) * 100}%` }} />
                  </span>
                  <span className="kv-calc__cmpn">{fmtGB(w)}</span>
                </div>
                <p className="kv-calc__cmpnote">
                  {model.name} weights at 2 bytes each ({model.id === '7b' ? '7' : '13'} billion numbers). The weights do not change with users or length.
                </p>
              </div>
            ) : null}
          </>
        )}
      </div>
    </div>
  )
}
