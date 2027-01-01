'use client'

// Act 1 and Act 8: what a GPU is doing during one pass of a large model.
// A back-of-envelope estimate: one A100-80GB, a 70B model in fp16.

import React, { useState } from 'react'
import { Slider } from '@/components/story/figure'
import { cx } from '@/components/story/util'
import { Chart } from './Chart'
import { batchModel, CROSSOVER, K, MEM_MS, passMs, TOK_MS } from './example'

const fmtMs = (x: number) => (x < 10 ? x.toFixed(2) : x.toFixed(x < 100 ? 1 : 0))

/** Slide the number of positions in one pass and watch which cost sets the time. */
export function StepTimeBar() {
  const [n, setN] = useState(1)
  const compute = n * TOK_MS
  const pass = passMs(n)
  const limit = compute > MEM_MS ? 'arithmetic' : 'memory'
  const scale = 140
  return (
    <div className="sd-roof">
      <Slider label="Positions in the pass" value={n} min={1} max={300} step={1} onChange={setN} />
      <div className="sd-roof__bars">
        <p className="sd-roof__t">Reading the weights out of memory</p>
        <div className="sd-roof__track">
          <span className="sd-roof__fill is-mem" style={{ width: `${(MEM_MS / scale) * 100}%` }} />
          <span className="sd-roof__num">{MEM_MS} ms</span>
        </div>
        <p className="sd-roof__t">
          Arithmetic for {n} position{n === 1 ? '' : 's'}
        </p>
        <div className="sd-roof__track">
          <span className="sd-roof__fill is-calc" style={{ width: `${Math.max(0.6, (compute / scale) * 100)}%` }} />
          <span className="sd-roof__num">{fmtMs(compute)} ms</span>
        </div>
      </div>
      <dl className="sd-roof__out">
        <div>
          <dt>The pass takes</dt>
          <dd>{fmtMs(pass)} ms</dd>
        </div>
        <div>
          <dt>Per position</dt>
          <dd>{fmtMs(pass / n)} ms</dd>
        </div>
        <div>
          <dt>Arithmetic busy</dt>
          <dd>{((compute / pass) * 100).toFixed(1)}%</dd>
        </div>
      </dl>
      <p className={cx('sd-roof__note', limit === 'arithmetic' && 'is-calc')}>
        {limit === 'memory'
          ? 'The weights set the time. More positions ride along for nothing.'
          : `Past about ${Math.round(CROSSOVER)} positions the arithmetic is the limit, and each extra position costs time.`}
      </p>
      <p className="sd-roof__calc">
        140 GB ÷ 2 TB/s = 70 ms. 2 × 70 billion operations ÷ 312 trillion per second = 0.45 ms for each position.
      </p>
    </div>
  )
}

const BATCHES = [1, 2, 4, 8, 16, 32, 64, 128, 256]

/** Throughput of plain decoding against speculative decoding as the batch grows. */
export function BatchWall() {
  const [i, setI] = useState(2)
  const B = BATCHES[i]
  const m = batchModel(B)
  const positions = B * (K + 1)
  const maxG = 3
  return (
    <div className="sd-batch">
      <Slider
        label="Requests served together"
        value={i}
        min={0}
        max={BATCHES.length - 1}
        step={1}
        onChange={setI}
        format={(v) => String(BATCHES[v])}
      />
      <Chart className="sd-batch__chart">
        {(W) => {
          const H = 210
          const pad = { l: 48, r: 14, t: 24, b: 50 }
          const xs = (j: number) => pad.l + (j / (BATCHES.length - 1)) * (W - pad.l - pad.r)
          const ys = (g: number) => H - pad.b - (Math.min(g, maxG) / maxG) * (H - pad.t - pad.b)
          const pts = BATCHES.map((b, j) => `${xs(j).toFixed(1)},${ys(batchModel(b).gain).toFixed(1)}`).join(' ')
          return (
            <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Speed-up of speculative decoding over plain decoding by batch size, from the estimate: ${BATCHES.map((b) => `batch ${b}: ${batchModel(b).gain.toFixed(2)} times`).join(', ')}.`}>
              <text x={pad.l} y={12} fill="var(--sb-text)" fontSize="12">Speed-up over plain decoding</text>
              {[2, 3].map((t) => (
                <line key={t} x1={pad.l} x2={W - pad.r} y1={ys(t)} y2={ys(t)} stroke="var(--sb-rule)" />
              ))}
              <line x1={pad.l} x2={W - pad.r} y1={ys(1)} y2={ys(1)} stroke="var(--sb-rule-strong)" strokeDasharray="3 3" />
              {[1, 2, 3].map((t) => (
                <text key={t} x={pad.l - 8} y={ys(t) + 4} textAnchor="end" fill="var(--sb-muted)" fontSize="12">{t}×</text>
              ))}
              <line x1={pad.l} x2={pad.l} y1={pad.t} y2={H - pad.b} stroke="var(--sb-rule-strong)" />
              <polyline points={pts} fill="none" stroke="var(--sb-accent)" strokeWidth="2.5" />
              {BATCHES.map((b, j) => (
                <text key={b} x={xs(j)} y={H - pad.b + 16} textAnchor="middle" fill={j === i ? 'var(--sb-ink)' : 'var(--sb-muted)'} fontSize="12" fontWeight={j === i ? 600 : 400}>
                  {b}
                </text>
              ))}
              <text x={(pad.l + W - pad.r) / 2} y={H - 6} textAnchor="middle" fill="var(--sb-text)" fontSize="12">Requests served together</text>
              <circle cx={xs(i)} cy={ys(m.gain)} r="6" fill="var(--sb-accent)" stroke="var(--sb-bg)" strokeWidth="2" />
            </svg>
          )
        }}
      </Chart>
      <dl className="sd-roof__out">
        <div>
          <dt>Positions in each check</dt>
          <dd>{positions}</dd>
        </div>
        <div>
          <dt>Check takes</dt>
          <dd>{fmtMs(passMs(positions))} ms</dd>
        </div>
        <div>
          <dt>Speed-up</dt>
          <dd>{m.gain.toFixed(2)}×</dd>
        </div>
      </dl>
      <p className={cx('sd-roof__note', positions * TOK_MS > MEM_MS && 'is-calc')}>
        {positions * TOK_MS > MEM_MS
          ? `${positions} positions need ${fmtMs(positions * TOK_MS)} ms of arithmetic, more than the ${MEM_MS} ms of reading. The GPU is no longer waiting, so checking tokens that get thrown away costs real time.`
          : `${positions} positions need ${fmtMs(positions * TOK_MS)} ms of arithmetic, less than the ${MEM_MS} ms of reading. The checking is still free.`}
      </p>
    </div>
  )
}
