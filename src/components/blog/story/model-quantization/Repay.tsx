'use client'

// Act 6: GPTQ on a layer of three weights. Round one, repay with the rest.

import React, { useState } from 'react'
import { Slider, useStep } from '@/components/story/figure'
import { cx } from '@/components/story/util'
import { Readout } from './Tracks'
import {
  f2,
  f3,
  sgn,
  TOY_GPTQ,
  TOY_REPAID,
  TOY_RTN,
  TOY_W,
  TOY_X,
  toyErr,
  toyOut,
} from './example'

const Y = toyOut(TOY_W)
const sg = (v: number, d = 2) => sgn((v >= 0 ? '+' : '') + v.toFixed(d))
const dist = (w: number[]) => w.reduce((a, v, i) => a + Math.abs(v - TOY_W[i]), 0)

type State = { w: number[]; locked: boolean[] }

/** The weights after each stage. Step 2 is the reader's to set. */
function stateFor(step: number, mine: number[]): State {
  switch (step) {
    case 0:
      return { w: TOY_W, locked: [false, false, false] }
    case 1:
      return { w: TOY_GPTQ.afterRound[0], locked: [true, false, false] }
    case 2:
      return { w: [TOY_GPTQ.afterRound[0][0], mine[0], mine[1]], locked: [true, false, false] }
    case 3:
      return { w: TOY_GPTQ.afterRepay[1], locked: [true, true, false] }
    default:
      return { w: TOY_GPTQ.final, locked: [true, true, true] }
  }
}

const LABELS = [
  'The layer: three weights, four inputs. Nothing is rounded yet.',
  'Round the first weight to the grid. The outputs move.',
  'Repay: change the two weights that are still free to pull the outputs back.',
  'Round the second weight, and repay with the third.',
  'Round the last weight. Compare with rounding each weight on its own.',
]

/** Works under <Stepper>. Step 2 has two sliders: the reader tries to repay by hand. */
export function RepayLayer() {
  const { step } = useStep(0)
  const start = TOY_GPTQ.afterRound[0]
  const [mine, setMine] = useState<number[]>([start[1], start[2]])
  const [shown, setShown] = useState(false)
  const st = stateFor(step, mine)
  const out = toyOut(st.w)
  const err = toyErr(st.w)
  const scale = 0.3
  const best = toyErr(TOY_REPAID)
  return (
    <div className="mq-fig mq-repay">
      <p className="mq-repay__say">{LABELS[step]}</p>
      <div className="mq-wts" role="group" aria-label="The three weights">
        {st.w.map((v, i) => (
          <div key={i} className={cx('mq-wt', st.locked[i] && 'is-locked', Math.abs(v - TOY_W[i]) > 1e-9 && 'is-moved')}>
            <span className="mq-wt__name">weight {i + 1}</span>
            <strong>{sgn(v.toFixed(2))}</strong>
            <span className="mq-wt__state">{st.locked[i] ? 'rounded' : 'free'}</span>
            {Math.abs(v - TOY_W[i]) > 1e-9 ? <span className="mq-wt__was">was {sgn(TOY_W[i].toFixed(2))}</span> : <span className="mq-wt__was"> </span>}
          </div>
        ))}
      </div>

      <div className="mq-outs" role="table" aria-label="The four outputs of the layer">
        <div className="mq-outs__row mq-outs__row--head" role="row">
          <span role="columnheader">input</span>
          <span role="columnheader">should be</span>
          <span role="columnheader">is now</span>
          <span role="columnheader">miss</span>
        </div>
        {TOY_X.map((x, r) => {
          const miss = out[r] - Y[r]
          return (
            <div className="mq-outs__row" role="row" key={r}>
              <span role="cell" className="mq-outs__x">{x.map((v) => sgn(String(v))).join(' ')}</span>
              <span role="cell">{f2(Y[r])}</span>
              <span role="cell">{f2(out[r])}</span>
              <span role="cell" className="mq-outs__miss">
                <span className="mq-outs__wrap">
                  <i className="mq-add__axis" />
                  <i
                    className={cx('mq-add__fill', miss < 0 && 'is-neg')}
                    style={{ width: `${(Math.min(Math.abs(miss), scale) / scale) * 50}%`, [miss < 0 ? 'right' : 'left']: '50%' }}
                  />
                </span>
                <b>{sg(miss)}</b>
              </span>
            </div>
          )
        })}
      </div>

      <p className="mq-key" aria-hidden="true">
        <span>
          <i className="mq-swatch" style={{ background: 'var(--sb-q)' }} /> output too high
        </span>
        <span>
          <i className="mq-swatch" style={{ background: 'var(--sb-k)' }} /> output too low
        </span>
      </p>

      {step === 2 ? (
        <div className="mq-controls mq-controls--two">
          <Slider label="Weight 2" value={mine[0]} min={0.2} max={0.7} step={0.01} onChange={(v) => setMine([v, mine[1]])} format={(v) => v.toFixed(2)} />
          <Slider label="Weight 3" value={mine[1]} min={-0.5} max={0} step={0.01} onChange={(v) => setMine([mine[0], v])} format={(v) => sgn(v.toFixed(2))} />
        </div>
      ) : null}

      <Readout
        items={[
          { k: 'Layer error', v: f3(err), tone: step === 2 && shown && err <= best + 0.003 ? 'accent' : undefined },
          ...(step === 2 ? [{ k: 'Least possible', v: shown ? f3(best) : 'hidden' }] : []),
          ...(step === 4
            ? [
                { k: 'Rounding one by one', v: `${f3(toyErr(TOY_RTN))}, weights ${TOY_RTN.map((v) => sgn(String(v))).join(' ')}` },
                { k: 'GPTQ', v: `${f3(err)}, weights ${TOY_GPTQ.final.map((v) => sgn(String(v))).join(' ')}`, tone: 'accent' as const },
              ]
            : []),
        ]}
      />
      {step === 2 ? (
        <div className="mq-actions">
          <button
            type="button"
            className="mq-btn"
            onClick={() => {
              setMine([TOY_REPAID[1], TOY_REPAID[2]])
              setShown(true)
            }}
          >
            Show the least error
          </button>
        </div>
      ) : null}
      {step === 4 ? (
        <p className="mq-note">
          Distance of the weights from their originals: rounding one by one {f2(dist(TOY_RTN))}, GPTQ {f2(dist(TOY_GPTQ.final))}.
          The weights moved further. The outputs moved less.
        </p>
      ) : null}
    </div>
  )
}
