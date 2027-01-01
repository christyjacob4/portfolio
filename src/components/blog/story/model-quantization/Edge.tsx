'use client'

// The edge case: error grows smoothly as bits are taken away, damage does not.

import React from 'react'
import { palette } from '@/components/story/palette'
import { mseAtBits, PPL } from './example'

const BITS = [8, 6, 5, 4, 3, 2]
const LO = Math.log10(2e-5)
const HI = Math.log10(1)

/** Computed error for each bit width (bell-shaped weights, a scale per 128), then the measured damage at 4 and 3 bits. */
export function BitsVsDamage() {
  const m = PPL[0]
  const data = BITS.map((b) => ({ b, e: mseAtBits(b) }))
  return (
    <div className="mq-fig">
      <p className="mq-score__head">Rounding error, worked out on 4,096 bell-shaped weights</p>
      <div className="mq-edge">
        {data.map((d, i) => {
          const prev = data[i - 1]
          return (
            <div key={d.b} className="mq-edge__row">
              <span className="mq-edge__bits">{d.b} bits</span>
              <span className="mq-edge__bar" role="img" aria-label={`${d.b} bits: average squared error ${d.e.toExponential(1)}`}>
                <i style={{ width: `${((Math.log10(d.e) - LO) / (HI - LO)) * 100}%`, background: palette.text }} />
              </span>
              <span className="mq-edge__val">
                {Number(d.e.toPrecision(2)).toString()}
                {prev ? <em>{(d.e / prev.e).toFixed(1)}× the row above</em> : <em>&nbsp;</em>}
              </span>
            </div>
          )
        })}
      </div>
      <p className="mq-score__head">Measured damage, {m.name} (perplexity, lower is better)</p>
      <div className="mq-steps3" role="table" aria-label="Perplexity at 16, 4 and 3 bits for two methods">
        <div className="mq-steps3__row mq-steps3__row--head" role="row">
          <span role="columnheader" />
          <span role="columnheader">16 bits</span>
          <span role="columnheader">4 bits</span>
          <span role="columnheader">3 bits</span>
        </div>
        {([['Rounding', 'rtn'], ['AWQ', 'awq']] as const).map(([name, k]) => {
          const four = m.rows[0][k]
          const three = m.rows[1][k]
          return (
            <div key={k} className="mq-steps3__row" role="row">
              <span role="rowheader">{name}</span>
              <span role="cell">{m.fp16.toFixed(2)}</span>
              <span role="cell">
                {four.toFixed(2)} <em>+{(four - m.fp16).toFixed(2)}</em>
              </span>
              <span role="cell" className="is-big">
                {three.toFixed(2)} <em>+{(three - four).toFixed(2)}</em>
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
