'use client'

// Act 1: how big the grid of scores is. Squares drawn to scale, and the bytes
// they need, against the memory of an A100 (40 to 80 GB, Dao et al. 2022).

import React, { useState } from 'react'
import { Segmented, Slider } from '@/components/story/figure'
import { useStoryValue } from '@/components/story/store'
import { cx } from '@/components/story/util'
import { fmtBytes, fmtInt, HBM_GB_HIGH, HBM_GB_LOW, HEAD_DIM, LENGTHS, lenLabel, matrixBytes, thinBytes } from './example'

const TOP = LENGTHS[LENGTHS.length - 1]
const AXIS_GB = 100

/** The N by N grid as a square, and what it costs in memory. */
export function MatrixSize() {
  const [n, setN] = useStoryValue('n', 16384)
  const [heads, setHeads] = useState('1')
  const h = Number(heads)
  const exp = Math.round(Math.log2(n))
  const bytes = matrixBytes(n) * h
  const gb = bytes / 1e9
  const over = gb > HBM_GB_LOW
  const pct = (g: number) => `${Math.min(100, (g / AXIS_GB) * 100)}%`
  const side = (n / TOP) * 100

  return (
    <div className="fa-size">
      <div className="fa-size__controls">
        <Slider
          label="Length N, in tokens"
          value={exp}
          min={10}
          max={17}
          onChange={(v) => setN(2 ** v)}
          format={(v) => fmtInt(2 ** v)}
        />
        <Segmented
          label="Heads in the layer"
          value={heads}
          onChange={setHeads}
          options={[
            { value: '1', label: '1 head' },
            { value: '12', label: '12 heads' },
          ]}
        />
      </div>

      <div className="fa-size__body">
        <div
          className="fa-size__squares"
          role="img"
          aria-label={`The grid for ${fmtInt(n)} tokens drawn as a square inside the grid for ${fmtInt(TOP)} tokens`}
        >
          {LENGTHS.map((l) => (
            <span
              key={l}
              className={cx('fa-size__sq', l === n && 'is-now', l < n && 'is-less')}
              style={{ width: `${(l / TOP) * 100}%`, height: `${(l / TOP) * 100}%` }}
            />
          ))}
          {!LENGTHS.includes(n) ? (
            <span className="fa-size__sq is-now" style={{ width: `${side}%`, height: `${side}%` }} />
          ) : null}
          <span className="fa-size__corner">{lenLabel(TOP)} × {lenLabel(TOP)}</span>
        </div>

        <dl className="fa-size__read">
          <div>
            <dt>Scores in the grid</dt>
            <dd>
              {fmtInt(n)} × {fmtInt(n)} = <strong>{fmtInt(n * n)}</strong>
            </dd>
          </div>
          <div>
            <dt>Memory, at 2 bytes each{h > 1 ? `, ${h} heads` : ''}</dt>
            <dd className={cx('fa-size__big', over && 'is-over')}>{fmtBytes(bytes)}</dd>
          </div>
          <div>
            <dt>The output it produces ({fmtInt(n)} × {HEAD_DIM})</dt>
            <dd>
              {fmtBytes(thinBytes(n) * h)}
              <span className="fa-size__ratio"> · the grid is {fmtInt(n / HEAD_DIM)} times bigger</span>
            </dd>
          </div>
        </dl>
      </div>

      <div className="fa-size__gpu">
        <div
          className="fa-size__track"
          role="img"
          aria-label={`${fmtBytes(bytes)} against a GPU with ${HBM_GB_LOW} to ${HBM_GB_HIGH} gigabytes`}
        >
          <span className={cx('fa-size__fill', over && 'is-over')} style={{ width: pct(gb) }} />
          <span className="fa-size__mark" style={{ left: pct(HBM_GB_LOW) }}>
            <i>{HBM_GB_LOW} GB</i>
          </span>
          <span className="fa-size__mark" style={{ left: pct(HBM_GB_HIGH) }}>
            <i>{HBM_GB_HIGH} GB</i>
          </span>
        </div>
        <p className="fa-size__gpulabel">
          {gb > AXIS_GB ? 'Off the scale. ' : ''}
          Far memory of an A100 GPU: 40 GB or 80 GB.
          {over ? ' The grid alone does not fit in the smaller one.' : ''}
        </p>
      </div>
    </div>
  )
}
