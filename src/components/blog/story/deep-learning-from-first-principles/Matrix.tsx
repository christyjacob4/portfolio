'use client'

// Act 3: ten templates at once. A matrix times a vector is one dot product per
// row; a batch is the same thing with more columns; tensors are the general case.

import React, { useState } from 'react'
import { Segmented, Slider } from '@/components/story/figure'
import { palette } from '@/components/story/palette'
import { useResolved } from '@/components/story/store'
import { cx } from '@/components/story/util'
import { Pix } from './Pix'
import { DIGITS, fmt, MEAN_HANDICAP, MEANS, nice, SEVEN, SEVEN_VS_MEANS } from './example'

/** The ten average templates against the 7: a matrix times a vector. */
export function TenTemplates() {
  const [handicap, setHandicap] = useState<'off' | 'on'>('off')
  const [sel, setSel] = useState(7)
  const totals = SEVEN_VS_MEANS.map((s, i) => s + (handicap === 'on' ? MEAN_HANDICAP[i] : 0))
  const best = totals.indexOf(Math.max(...totals))
  const lo = Math.min(...totals, 0)
  const hi = Math.max(...totals)
  const span = hi - lo
  const prod = SEVEN.map((v, i) => v * MEANS[sel][i])
  return (
    <div className="dl-ten">
      <div className="dl-ten__top">
        <Segmented
          label="Scoring rule"
          value={handicap}
          onChange={setHandicap}
          options={[
            { value: 'off', label: 'Plain dot product' },
            { value: 'on', label: 'With a handicap' },
          ]}
        />
        <p className="dl-ten__shape">
          (10 × 784) times (784) gives (10)
        </p>
      </div>
      <div className="dl-ten__body">
        <div className="dl-ten__input">
          <Pix values={SEVEN} label="The 7, 784 numbers" />
          <p>The 7</p>
        </div>
        <div className="dl-ten__rows" role="group" aria-label="One row per template. Select a row to see its dot product worked out.">
          {MEANS.map((m, i) => {
            const t = totals[i]
            const isBest = i === best
            const right = i === 7
            return (
              <button
                key={i}
                type="button"
                className={cx('dl-ten__row', i === sel && 'is-sel')}
                aria-pressed={i === sel}
                aria-label={`Template for ${DIGITS[i]}: score ${fmt(t, 1)}`}
                onClick={() => setSel(i)}
              >
                <Pix values={m} box={false} />
                <span className="dl-ten__digit">{DIGITS[i]}</span>
                <span className="dl-ten__bar">
                  <span
                    style={{
                      width: `${Math.max(1.5, ((Math.max(t, lo) - lo) / span) * 100)}%`,
                      background: isBest ? (best === 7 ? palette.accent : palette.warn) : 'rgba(196,192,186,0.4)',
                    }}
                  />
                </span>
                <span className="dl-ten__score">
                  {handicap === 'on' ? (
                    <>
                      <span className="dl-ten__calc">
                        {fmt(SEVEN_VS_MEANS[i], 1)} − {fmt(-MEAN_HANDICAP[i], 1)} =
                      </span>{' '}
                      {fmt(t, 1)}
                    </>
                  ) : (
                    fmt(t, 1)
                  )}
                </span>
                {isBest ? <span className="dl-ten__tag">{right ? 'highest: right' : 'highest: wrong'}</span> : right ? <span className="dl-ten__tag dl-ten__tag--quiet">the true digit</span> : <span className="dl-ten__tag" />}
              </button>
            )
          })}
        </div>
      </div>
      <div className="dl-ten__work" aria-live="polite">
        <figure>
          <Pix values={SEVEN} label="The 7" />
          <figcaption>the 7</figcaption>
        </figure>
        <span className="dl-op" aria-hidden="true">
          ×
        </span>
        <figure>
          <Pix values={MEANS[sel]} label={`Template for ${DIGITS[sel]}`} />
          <figcaption>template for {DIGITS[sel]}</figcaption>
        </figure>
        <span className="dl-op" aria-hidden="true">
          =
        </span>
        <figure>
          <Pix values={prod} label="Products" />
          <figcaption>
            adds up to <b>{fmt(SEVEN_VS_MEANS[sel], 1)}</b>
          </figcaption>
        </figure>
      </div>
    </div>
  )
}

/** A tiny matrix times a vector with one answer blank, for the callback question. */
export function MiniMatmul({ blankId }: { blankId: string }) {
  const done = useResolved(blankId)
  const m = [
    [2, 0, 1],
    [1, 1, 1],
  ]
  const v = [3, 2, 1]
  const out = m.map((r) => r.reduce((s, x, i) => s + x * v[i], 0))
  return (
    <div className="dl-mini" role="group" aria-label="A 2 by 3 matrix times a vector of 3 numbers">
      <div className="dl-mini__m">
        {m.map((r, i) => (
          <div key={i} className="dl-mini__r">
            {r.map((x, j) => (
              <span key={j}>{x}</span>
            ))}
          </div>
        ))}
      </div>
      <span className="dl-op" aria-hidden="true">
        ×
      </span>
      <div className="dl-mini__v">
        {v.map((x, i) => (
          <span key={i}>{x}</span>
        ))}
      </div>
      <span className="dl-op" aria-hidden="true">
        =
      </span>
      <div className="dl-mini__v dl-mini__v--out">
        <span>{out[0]}</span>
        <span className={done ? undefined : 'is-blank'}>{done ? out[1] : '?'}</span>
      </div>
    </div>
  )
}

/** Shapes in a matrix multiply: images by templates. */
export function ShapeLab() {
  const [b, setB] = useState(32)
  const [n, setN] = useState<'10' | '128'>('10')
  const N = Number(n)
  const hBlock = 22 + b * 1.7
  const wBlock = 88 + N * 0.3
  const wBlockS = 72 + N * 0.1
  const dots = b * N
  return (
    <div className="dl-shape">
      <div className="dl-shape__ctl">
        <Slider label="Images in the batch" value={b} min={1} max={64} step={1} onChange={setB} />
        <div className="dl-shape__seg">
          <span className="dl-shape__seglabel">Templates (or hidden units)</span>
          <Segmented
            label="Number of templates"
            value={n}
            onChange={setN}
            options={[
              { value: '10', label: '10 templates' },
              { value: '128', label: '128 units' },
            ]}
          />
        </div>
      </div>
      <div className="dl-shape__stage" role="img" aria-label={`${b} images of 784 numbers times a 784 by ${N} matrix gives ${b} by ${N} scores: ${nice(dots)} dot products.`}>
        <div className="dl-shape__col">
          <div className="dl-shape__block dl-shape__block--x" style={{ height: hBlock, ['--bw' as string]: '112px', ['--bws' as string]: '76px' }}>
            <span>
              {b} × <em>784</em>
            </span>
          </div>
          <p>images</p>
        </div>
        <span className="dl-op" aria-hidden="true">
          ×
        </span>
        <div className="dl-shape__col">
          <div className="dl-shape__block dl-shape__block--w" style={{ height: 112, ['--bw' as string]: `${wBlock}px`, ['--bws' as string]: `${wBlockS}px` }}>
            <span>
              <em>784</em> × {N}
            </span>
          </div>
          <p>weights</p>
        </div>
        <span className="dl-op" aria-hidden="true">
          =
        </span>
        <div className="dl-shape__col">
          <div className="dl-shape__block dl-shape__block--y" style={{ height: hBlock, ['--bw' as string]: `${wBlock}px`, ['--bws' as string]: `${wBlockS}px` }}>
            <span>
              {b} × {N}
            </span>
          </div>
          <p>scores</p>
        </div>
      </div>
      <p className="dl-shape__sum">
        The two <em>784</em>s have to match: that is the length of every dot product. What is left, {b} × {N}, is how many dot products are computed:{' '}
        <b>{nice(dots)}</b>, in one multiply.
      </p>
    </div>
  )
}

/** Scalars, vectors, matrices and tensors: the same thing with more axes. */
export function TensorShapes() {
  const cards = [
    { name: 'A number', shape: '( )', count: '1', note: 'one pixel: 0.87', draw: 'scalar' },
    { name: 'A vector', shape: '(784)', count: '784', note: 'the 7, as a list', draw: 'vector' },
    { name: 'A matrix', shape: '(32, 784)', count: '25,088', note: '32 images, one per row', draw: 'matrix' },
    { name: 'A tensor with three axes', shape: '(32, 512, 768)', count: '12,582,912', note: '32 passages, 512 words each, 768 numbers per word', draw: 'cube' },
  ] as const
  return (
    <div className="dl-tensors">
      {cards.map((c) => (
        <div key={c.name} className="dl-tensors__card">
          <TensorDraw kind={c.draw} />
          <p className="dl-tensors__name">{c.name}</p>
          <p className="dl-tensors__shape">{c.shape}</p>
          <p className="dl-tensors__note">{c.note}</p>
          <p className="dl-tensors__count">{c.count} {c.count === '1' ? 'number' : 'numbers'}</p>
        </div>
      ))}
    </div>
  )
}

function TensorDraw({ kind }: { kind: 'scalar' | 'vector' | 'matrix' | 'cube' }) {
  const ink = 'rgba(236,232,225,0.6)'
  const cells: React.ReactNode[] = []
  if (kind === 'scalar') cells.push(<rect key="s" x="34" y="26" width="12" height="12" fill={ink} />)
  if (kind === 'vector')
    for (let i = 0; i < 14; i++) cells.push(<rect key={i} x={4 + i * 5.4} y="28" width="4" height="8" fill={ink} />)
  if (kind === 'matrix')
    for (let r = 0; r < 6; r++)
      for (let c = 0; c < 9; c++) cells.push(<rect key={`${r}-${c}`} x={10 + c * 6.6} y={6 + r * 8.6} width="5" height="7" fill={ink} />)
  if (kind === 'cube')
    for (let k = 0; k < 3; k++)
      cells.push(
        <rect key={k} x={10 + k * 9} y={32 - k * 9} width="40" height="28" fill="rgba(236,232,225,0.08)" stroke={ink} strokeWidth="1" />,
      )
  return (
    <svg className="dl-tensors__draw" viewBox="0 0 80 64" aria-hidden="true">
      {cells}
    </svg>
  )
}
