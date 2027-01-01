'use client'

// Act 8: which format and method for which situation, and how to read a GGUF name.

import React, { useState } from 'react'
import { Segmented } from '@/components/story/figure'
import { palette } from '@/components/story/palette'
import { cx } from '@/components/story/util'
import { bitsWithScales, fmtGB, GGUF, gb, MODELS } from './example'

type Situation = {
  id: string
  label: string
  format: string
  method: string
  why: string
  bits: number
  bitsNote: string
  budget?: { gb: number; name: string }
}

const SITUATIONS: Situation[] = [
  {
    id: 'laptop',
    label: 'Laptop, no GPU',
    format: 'A GGUF file, run with llama.cpp',
    method: 'Q4_K_M',
    why: 'llama.cpp runs on a processor alone and reads one GGUF file. Q4_K_M keeps most weights at 4 bits and gives some of the more sensitive tensors 6 bits.',
    bits: 4.5,
    bitsNote: 'at least 4.5 bits per weight (4 bits and a scale for each block)',
  },
  {
    id: 'card',
    label: 'One 24 GB card',
    format: 'A 4-bit AWQ or GPTQ checkpoint; or bitsandbytes NF4 for the quickest start',
    method: 'AWQ or GPTQ, groups of 128',
    why: 'These methods keep 4-bit quality close to 16 bits (Act 7). NF4 needs no calibration data and loads in one line, at some cost in quality.',
    bits: bitsWithScales(4, 128),
    bitsNote: '4.125 bits per weight (4 bits and a 16-bit scale for every 128)',
    budget: { gb: 24, name: 'a 24 GB card' },
  },
  {
    id: 'server',
    label: 'A busy server',
    format: 'A 4-bit AWQ or GPTQ checkpoint in an inference server such as vLLM',
    method: 'AWQ or GPTQ',
    why: 'The weights never change and are read on every step. Smaller weights leave more memory for the many users’ caches.',
    bits: bitsWithScales(4, 128),
    bitsNote: '4.125 bits per weight',
    budget: { gb: 80, name: 'an 80 GB card' },
  },
  {
    id: 'tune',
    label: 'Fine-tuning',
    format: 'bitsandbytes 4-bit NF4 with LoRA adapters',
    method: 'QLoRA',
    why: 'The 4-bit base is frozen and only the small adapters train in 16 bits. The QLoRA paper fine-tunes a 65B model on one 48 GB card this way.',
    bits: 4 + 8 / 64 + 32 / (64 * 256),
    bitsNote: '4.127 bits per weight, with double quantisation',
    budget: { gb: 48, name: 'a 48 GB card' },
  },
  {
    id: 'eight',
    label: 'Least risk',
    format: 'bitsandbytes 8-bit, or PyTorch’s own 8-bit tools',
    method: 'LLM.int8()',
    why: 'Eight bits halves the memory. Its authors report no loss in quality up to 175 billion parameters.',
    bits: 8,
    bitsNote: '8 bits per weight',
  },
]

/** Pick a situation, get a format and a method, and the size of three models at those bits. */
export function ChooseForMe() {
  const [id, setId] = useState('card')
  const s = SITUATIONS.find((x) => x.id === id)!
  return (
    <div className="mq-fig">
      <Segmented
        label="Your situation"
        value={id}
        onChange={setId}
        options={SITUATIONS.map((x) => ({ value: x.id, label: x.label }))}
      />
      <dl className="mq-pick">
        <div>
          <dt>Format</dt>
          <dd>{s.format}</dd>
        </div>
        <div>
          <dt>Method</dt>
          <dd>{s.method}</dd>
        </div>
        <div>
          <dt>Why</dt>
          <dd>{s.why}</dd>
        </div>
      </dl>
      <ul className="mq-sizes" aria-label={`Weights of three models at ${s.bitsNote}`}>
        {MODELS.slice(0, 3).map((m) => {
          const size = gb(m.b, s.bits)
          const fit = s.budget ? size <= s.budget.gb : null
          return (
            <li key={m.id} className={cx(fit === true && 'is-fit', fit === false && 'is-over')}>
              <span>{m.name}</span>
              <strong>{fmtGB(size)} GB</strong>
              {fit !== null ? <em>{fit ? `fits in ${s.budget!.name}` : `too big for ${s.budget!.name}`}</em> : null}
            </li>
          )
        })}
      </ul>
      <p className="mq-plain">Weights only, {s.bitsNote}. The cache and working memory come on top.</p>
    </div>
  )
}

// ---------------------------------------------------------------------------
// GGUF names
// ---------------------------------------------------------------------------

const PARTS = [
  { t: 'Q', note: 'quantised' },
  { t: '4', note: 'about 4 bits a weight' },
  { t: 'K', note: 'blocks inside blocks, each with its own scale' },
  { t: 'M', note: 'medium: some tensors get more bits' },
]

/** Q4_K_M, taken apart; and the bits per weight of each block type, worked out from its layout. */
export function GgufBits() {
  return (
    <div className="mq-fig">
      <ol className="mq-name" aria-label="Q4_K_M, part by part">
        {PARTS.map((p) => (
          <li key={p.t}>
            <b>{p.t}</b>
            <span>{p.note}</span>
          </li>
        ))}
      </ol>
      <div className="mq-gg" role="table" aria-label="Bits per weight of each block type">
        {GGUF.map((g) => (
          <div key={g.id} className="mq-gg__row" role="row">
            <span className="mq-gg__name" role="rowheader">{g.id}</span>
            <span className="mq-gg__bar" role="cell" aria-label={`${g.bits} bits for the weight plus ${g.extra.toFixed(4).replace(/0+$/, '')} for scales`}>
              <i style={{ width: `${(g.bits / 9) * 100}%`, background: palette.k }} />
              <i style={{ width: `${(g.extra / 9) * 100}%`, background: palette.warn }} />
            </span>
            <span className="mq-gg__val" role="cell">{(g.bits + g.extra).toFixed(g.extra * 64 === Math.round(g.extra * 64) ? 4 : 4).replace(/0+$/, '').replace(/\.$/, '')}</span>
          </div>
        ))}
      </div>
      <p className="mq-key" aria-hidden="true">
        <span><i className="mq-swatch" style={{ background: palette.k }} /> the weight</span>
        <span><i className="mq-swatch" style={{ background: palette.warn }} /> scales it shares</span>
      </p>
    </div>
  )
}
