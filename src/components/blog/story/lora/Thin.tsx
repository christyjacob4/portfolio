'use client'

// Act 4: the update as two thin matrices, and what the forward pass does with them.

import React from 'react'
import { Slider, useStep } from '@/components/story/figure'
import { palette } from '@/components/story/palette'
import { useStoryValue } from '@/components/story/store'
import { cx } from '@/components/story/util'
import { D, FULL_MATRIX, fmtInt } from './example'

const R_MAX = 256

/** W, B and A drawn to scale for a 4,096 by 4,096 matrix. Drag r and watch B and A stay thin. */
export function ThinMatrices() {
  const [r, setR] = useStoryValue('r', 8)
  const thin = `max(3px, calc(var(--lr-s) * ${r / D}))`
  const count = 2 * D * r
  return (
    <div className="lr-thin">
      <Slider label="Rank r" value={r} min={1} max={R_MAX} onChange={setR} />
      <div className="lr-thin__draw" aria-hidden="true">
        <div className="lr-thin__item">
          <span className="lr-thin__slot"><span className="lr-thin__box lr-thin__box--w" /></span>
          <em>W</em>
          <small>frozen</small>
        </div>
        <span className="lr-thin__op">+</span>
        <div className="lr-thin__item">
          <span className="lr-thin__slot"><span className="lr-thin__box lr-thin__box--b" style={{ width: thin }} /></span>
          <em>B</em>
          <small>4,096 × {r}</small>
        </div>
        <span className="lr-thin__op">×</span>
        <div className="lr-thin__item lr-thin__item--a">
          <span className="lr-thin__slot"><span className="lr-thin__box lr-thin__box--a" style={{ height: thin }} /></span>
          <em>A</em>
          <small>
            {r} × 4,096
          </small>
        </div>
      </div>
      <dl className="lr-thin__count">
        <div>
          <dt>Update the usual way</dt>
          <dd>4,096 × 4,096 = {fmtInt(FULL_MATRIX)}</dd>
        </div>
        <div>
          <dt>B plus A</dt>
          <dd>
            2 × 4,096 × {r} = <strong>{fmtInt(count)}</strong>
          </dd>
        </div>
        <div className="is-ratio">
          <dt>Compared with the full update</dt>
          <dd>
            <strong>{count >= FULL_MATRIX ? 'no saving' : `${(FULL_MATRIX / count).toFixed(FULL_MATRIX / count >= 100 ? 0 : 1)}× fewer`}</strong>{' '}
            <span>({((count / FULL_MATRIX) * 100).toFixed(2)}% as many)</span>
          </dd>
        </div>
      </dl>
    </div>
  )
}

/** One stage of the forward pass: a vector drawn as a bar, its length the number of numbers. */
function Bar({ label, note, color, width, on }: { label: string; note: string; color: string; width: string; on: boolean }) {
  return (
    <div className={cx('lr-fwd__vec', !on && 'is-hidden')} aria-hidden={!on}>
      <b>{on ? label : '\u00a0'}</b>
      <span className="lr-fwd__track">
        <i style={{ width: on ? width : 0, background: color }} />
      </span>
      <small>{on ? note : '\u00a0'}</small>
    </div>
  )
}

function Op({ name, shape, kind, on }: { name: string; shape: string; kind: 'frozen' | 'trained'; on: boolean }) {
  return (
    <div className={cx('lr-fwd__op', `is-${kind}`, !on && 'is-hidden')} aria-hidden={!on}>
      <span>{on ? <>× <b>{name}</b></> : '\u00a0'}</span>
      <small>
        <span className="lr-fwd__kind">{on ? (kind === 'frozen' ? 'frozen' : 'trained') : '\u00a0'}</span>
        <span className="lr-fwd__shape">{on ? shape : '\u00a0'}</span>
      </small>
    </div>
  )
}

/** The forward pass as two lanes: the frozen path and the thin pair, which squeezes through r numbers. */
export function ForwardPass() {
  const { step } = useStep(0)
  const [r] = useStoryValue('r', 8)
  const thin = `max(5px, ${(r / D) * 100}%)`
  return (
    <div className="lr-fwd" data-step={step}>
      <p className="lr-fwd__title">
        One 4,096 × 4,096 matrix, adapter rank r = {r} <span>bar length = how many numbers</span>
      </p>
      <div className="lr-fwd__in">
        <Bar label="x" note="input: 4,096 numbers" color={palette.ink} width="100%" on />
      </div>
      <div className="lr-fwd__lanes">
        <div className="lr-fwd__lane is-frozen-lane">
          <Op name="W" shape="4,096 × 4,096" kind="frozen" on={step >= 1} />
          <Bar label="W x" note="4,096 numbers" color={palette.muted} width="100%" on={step >= 1} />
        </div>
        <div className="lr-fwd__lane">
          <Op name="A" shape={`${r} × 4,096`} kind="trained" on={step >= 2} />
          <Bar label="A x" note={`only ${r} numbers`} color={palette.q} width={thin} on={step >= 2} />
          <Op name="B" shape={`4,096 × ${r}`} kind="trained" on={step >= 3} />
          <Bar label="B A x" note="4,096 numbers again" color={palette.k} width="100%" on={step >= 3} />
        </div>
      </div>
      <div className="lr-fwd__out">
        <Bar label="h" note="Wx + (α / r) · BAx" color={palette.accent} width="100%" on={step >= 4} />
      </div>
    </div>
  )
}
