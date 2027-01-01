'use client'

// Act 5: the wall. A fixed amount of GPU memory, weights taking a fixed slice,
// and one cache per user filling the rest.

import React, { useState } from 'react'
import { Segmented, Slider } from '@/components/story/figure'
import { cx } from '@/components/story/util'
import { useResolved, useStoryValue } from '@/components/story/store'
import { fmtGB, fmtInt, GPU_GB, MODELS, modelCacheGB, weightsGB, type ModelShape } from './example'

const log2 = (n: number) => Math.round(Math.log2(Math.max(1, n)))
const modelOptions = MODELS.map((m) => ({ value: m.id, label: m.name.replace('Llama 2 ', '') }))
const byId = (id: string): ModelShape => MODELS.find((m) => m.id === id) ?? MODELS[0]

/** One GPU's memory as a bar: the weights, then one slice of cache per user. */
export function GpuMemoryBar({ hideFitUntil }: { hideFitUntil?: string }) {
  const [modelId, setModelId] = useState('7b')
  const [gpus, setGpus] = useState('1')
  const [users, setUsers] = useStoryValue('users', 8)
  const answered = useResolved(hideFitUntil ?? '__none')
  const [shown, setShown] = useState(false)
  const hideFit = !!hideFitUntil && !answered && !shown
  const [len, setLen] = useStoryValue('wlen', 4096)
  const m = byId(modelId)
  const cap = GPU_GB * Number(gpus)
  const w = weightsGB(m)
  const each = modelCacheGB(m, len)
  const used = w + users * each
  const fits = w <= cap ? Math.floor((cap - w) / each) : 0
  const over = used > cap
  const axis = Math.max(cap, used)
  const pct = (g: number) => `${(g / axis) * 100}%`
  const okUsers = Math.min(users, fits)

  return (
    <div className="kv-gpu">
      <div className="kv-gpu__controls">
        <Segmented label="Model" value={modelId} onChange={setModelId} options={modelOptions} />
        <Segmented
          label="GPUs, 80 GB each"
          value={gpus}
          onChange={setGpus}
          options={[
            { value: '1', label: '1 GPU' },
            { value: '2', label: '2' },
            { value: '4', label: '4' },
          ]}
        />
      </div>
      <Slider label="Users at once" value={users} min={1} max={64} onChange={setUsers} />
      <Slider
        label="Length of each chat, in tokens"
        value={log2(len)}
        min={9}
        max={17}
        onChange={(v) => setLen(2 ** v)}
        format={(v) => fmtInt(2 ** v)}
      />

      <div
        className="kv-gpu__bar"
        role="img"
        aria-label={`${cap} GB of GPU memory. Weights ${fmtGB(w)}, ${users} users at ${fmtGB(each)} each. ${over ? 'Out of memory.' : 'Fits.'}`}
      >
        <div className="kv-gpu__track">
          <span className="kv-gpu__cap" style={{ width: pct(cap) }} />
          <span className="kv-gpu__weights" style={{ width: pct(Math.min(w, axis)) }} />
          {Array.from({ length: users }, (_, u) => {
            const start = w + u * each
            const outside = start + each > cap + 1e-9
            return (
              <span
                key={u}
                className={cx('kv-gpu__user', outside && 'is-out')}
                style={{ left: pct(start), width: pct(each) }}
              />
            )
          })}
        </div>
        <span className="kv-gpu__edge" style={{ left: pct(cap) }} aria-hidden="true">
          <span>{cap} GB</span>
        </span>
        {w <= axis ? (
          <span
            className={cx('kv-gpu__brace', (w / axis) > 0.55 && 'is-right')}
            style={{ left: pct(w), width: `max(6px, ${pct(Math.min(users * each, axis - w))})` }}
            aria-hidden="true"
          >
            <span>
              {users} × {fmtGB(each)} cache
            </span>
          </span>
        ) : null}
      </div>
      <p className="kv-gpu__legend" aria-hidden="true">
        <span className="kv-gpu__item"><i className="kv-gpu__sw is-weights" /> weights, {fmtGB(w)}</span>
        <span className="kv-gpu__item"><i className="kv-gpu__sw is-user" /> one user’s cache, {fmtGB(each)}</span>
        {over ? <span className="kv-gpu__item"><i className="kv-gpu__sw is-out" /> does not fit</span> : null}
      </p>

      <div className="kv-gpu__read" aria-live="polite">
        <p className={cx('kv-gpu__line', over && 'is-over')}>
          <strong>{fmtGB(used)}</strong> needed of <strong>{cap} GB</strong>
          {over ? ' · out of memory' : ''}
        </p>
        <p className="kv-gpu__sub">
          Weights {fmtGB(w)} · each user’s cache {fmtGB(each)}
          {hideFit ? null : (
            <>
              {' '}
              · most users that fit: <strong>{w > cap ? 'none, the weights alone do not fit' : fits}</strong>
              {over && w <= cap ? ` (you chose ${users}; ${users - okUsers} would not fit)` : ''}
            </>
          )}
        </p>
        {hideFit ? (
          <button type="button" className="sb-btn kv-gpu__show" onClick={() => setShown(true)}>
            Show how many fit
          </button>
        ) : null}
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------

const LENGTHS = [4096, 8192, 16384, 32768, 65536, 131072]
const AXIS_MAX = 160

/** The cache for one length after another, against the size of a GPU. */
export function CacheByContext() {
  const [modelId, setModelId] = useState('7b')
  const [users, setUsers] = useState(1)
  const m = byId(modelId)
  return (
    <div className="kv-ctx">
      <Segmented label="Model" value={modelId} onChange={setModelId} options={modelOptions} />
      <Slider label="Users at once" value={users} min={1} max={32} onChange={setUsers} />
      <div className="kv-ctx__chart" role="table" aria-label="Cache size by chat length">
        <div className="kv-ctx__marks" aria-hidden="true">
          <span style={{ left: `${(24 / AXIS_MAX) * 100}%` }}>
            <i>24 GB</i>
          </span>
          <span style={{ left: `${(80 / AXIS_MAX) * 100}%` }}>
            <i>80 GB</i>
          </span>
        </div>
        {LENGTHS.map((n) => {
          const g = modelCacheGB(m, n, users)
          const clipped = g > AXIS_MAX
          return (
            <div className="kv-ctx__row" role="row" key={n}>
              <span className="kv-ctx__len" role="rowheader">
                {n / 1024}K
              </span>
              <span className="kv-ctx__track">
                <span
                  className={cx('kv-ctx__fill', g > 80 && 'is-over')}
                  style={{ width: `${Math.min(100, (g / AXIS_MAX) * 100)}%` }}
                />
                <span className="kv-ctx__line" style={{ left: `${(24 / AXIS_MAX) * 100}%` }} />
                <span className="kv-ctx__line" style={{ left: `${(80 / AXIS_MAX) * 100}%` }} />
              </span>
              <span className={cx('kv-ctx__n', g > 80 && 'is-over')} role="cell">
                {clipped ? '→ ' : ''}
                {fmtGB(g)}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
