'use client'

// Act 6: from scores to belief. Softmax on three scores you can move, and on
// the real network's ten scores for the real 7.

import React, { useState } from 'react'
import { Segmented, Slider } from '@/components/story/figure'
import { palette } from '@/components/story/palette'
import { cx } from '@/components/story/util'
import { DIGITS, fmt, SEVEN_NET, softmax } from './example'

const NAMES = ['A', 'B', 'C']

/** Float32 overflows at about e^88.7. */
const F32_LIMIT = 88.72

const SUP: Record<string, string> = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '-': '⁻' }
const sup = (n: number) => String(n).replace(/./g, (c) => SUP[c] ?? c)

function sci(x: number) {
  if (x < 1e5) return x >= 100 ? Math.round(x).toLocaleString('en-US') : fmt(x, 2)
  const [m, e] = x.toExponential(1).split('e')
  return `${m} × 10${sup(Number(e))}`
}

export function SoftmaxLab() {
  const [s, setS] = useState([2, 1, 0])
  const [shift, setShift] = useState(0)
  const [t, setT] = useState(1)
  const [method, setMethod] = useState<'softmax' | 'total'>('softmax')
  const scores = s.map((v) => v + shift)
  const total = scores.reduce((a, b) => a + b, 0)
  const exps = scores.map((v) => Math.exp((v - Math.max(...scores)) / t))
  const probs = method === 'softmax' ? softmax(scores, t) : scores.map((v) => (total === 0 ? NaN : v / total))
  const bad = method === 'total' && probs.some((p) => !Number.isFinite(p) || p < 0 || p > 1)
  const realExp = scores.map((v) => Math.exp(v / t))
  const overflow = method === 'softmax' && Math.max(...scores) / t > F32_LIMIT
  return (
    <div className="dl-soft">
      <div className="dl-soft__ctl">
        <Segmented
          label="How to turn scores into shares"
          value={method}
          onChange={setMethod}
          options={[
            { value: 'softmax', label: 'Softmax' },
            { value: 'total', label: 'Divide by the total' },
          ]}
        />
      </div>
      <div className="dl-soft__table" role="table" aria-label="Scores, exponentials and shares">
        <div className="dl-soft__head" role="row">
          <span role="columnheader">score of each class</span>
          <span role="columnheader">{method === 'softmax' ? 'e to the score' : ''}</span>
          <span role="columnheader">share</span>
        </div>
        {NAMES.map((n, i) => {
          const p = probs[i]
          const isBad = method === 'total' && (!Number.isFinite(p) || p < 0 || p > 1)
          return (
            <div className="dl-soft__row" role="row" key={n}>
              <span className="dl-soft__score" role="cell">
                <Slider
                  label={`Class ${n}`}
                  value={s[i]}
                  min={-4}
                  max={8}
                  step={0.1}
                  onChange={(v) => setS(s.map((x, j) => (j === i ? v : x)))}
                  format={(v) => fmt(v + shift, 1)}
                />
              </span>
              <span className="dl-soft__exp" role="cell">
                {method === 'softmax' ? (
                  <>
                    <span className="dl-soft__bar">
                      <span style={{ width: `${Math.min(100, exps[i] * 100)}%`, background: palette.q }} />
                    </span>
                    <b>{sci(realExp[i])}</b>
                  </>
                ) : null}
              </span>
              <span className="dl-soft__share" role="cell">
                <span className="dl-soft__bar">
                  <span
                    style={{
                      width: `${Number.isFinite(p) ? Math.min(100, Math.max(0, p) * 100) : 0}%`,
                      background: isBad ? palette.warn : palette.accent,
                    }}
                  />
                </span>
                <b style={{ color: isBad ? palette.warn : undefined }}>
                  {Number.isFinite(p) ? (p < 0 ? '−' : '') + Math.abs(p * 100).toFixed(method === 'softmax' && Math.min(p, 1 - p) < 0.01 ? 1 : 0) + '%' : 'no answer'}
                </b>
              </span>
            </div>
          )
        })}
      </div>
      <p className={cx('dl-soft__sum', bad && 'is-bad')}>
        {bad ? (
          <>
            Not probabilities: a share below 0% or above 100% means nothing. The scores add up to {fmt(total, 1)}, so dividing by that total goes wrong.
          </>
        ) : (
          <>
            The three shares add up to <b>{Number.isFinite(probs[0]) ? Math.round(probs.reduce((a, b) => a + b, 0) * 100) : 0}%</b>.
            {method === 'softmax' ? <> Top over second: <b>{fmt(probs[0] / probs[1], 1)}</b> to 1.</> : null}
          </>
        )}
      </p>
      {overflow ? (
        <p className="dl-soft__warn">
          e to the {Math.round(Math.max(...scores) / t)} is too large for a 32-bit number (the limit is about 3.4 × 10³⁸), so a naive program would return infinity. Real code subtracts the largest score first. The shares do not change.
        </p>
      ) : null}
      <div className="dl-soft__more">
        <Slider label="Add the same amount to every score" value={shift} min={0} max={100} step={1} onChange={setShift} />
        <Slider label="Temperature (divides every score first)" value={t} min={0.2} max={5} step={0.1} onChange={setT} format={(v) => fmt(v, 1)} />
      </div>
    </div>
  )
}

/** The real network's ten scores for the real 7, turned into shares. */
export function SevenBelief() {
  const [which, setWhich] = useState<'untrained' | 'trained'>('untrained')
  const net = SEVEN_NET[which]
  const p = softmax(net.logits)
  const best = p.indexOf(Math.max(...p))
  return (
    <div className="dl-belief">
      <Segmented
        label="Which network"
        value={which}
        onChange={setWhich}
        options={[
          { value: 'untrained', label: 'Before training' },
          { value: 'trained', label: 'After training' },
        ]}
      />
      <ul className="dl-belief__list">
        {p.map((v, i) => (
          <li key={i} className={cx(i === best && 'is-best')}>
            <span className="dl-belief__d">{DIGITS[i]}</span>
            <span className="dl-belief__raw">{fmt(net.logits[i], 2)}</span>
            <span className="dl-belief__track">
              <span style={{ width: `${Math.max(0.5, v * 100)}%`, background: i === best ? palette.accent : 'rgba(196,192,186,0.45)' }} />
            </span>
            <span className="dl-belief__p">{v >= 0.001 ? (v * 100).toFixed(v < 0.1 ? 1 : 0) + '%' : '<0.1%'}</span>
          </li>
        ))}
      </ul>
      <p className="dl-belief__note">
        Raw score on the left, share on the right. The shares add up to 100%. The 7 gets{' '}
        <b>{(p[7] * 100).toFixed(1)}%</b>.
      </p>
    </div>
  )
}
