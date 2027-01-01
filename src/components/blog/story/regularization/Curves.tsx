'use client'

// Act 1 to 3: the report cards, the two curves that part, memorising random labels,
// and what each remedy does to those curves. All of it measured (train_reg.py).

import React, { useState } from 'react'
import { Segmented, Slider } from '@/components/story/figure'
import { usePick } from '@/components/story/questions/context'
import { useResolved } from '@/components/story/store'
import { palette } from '@/components/story/palette'
import { cx } from '@/components/story/util'
import { Chart, Legend, type Series } from './Chart'
import { CONFIG_LABEL, CONFIG_SHORT, DATA, EPOCHS, N_TEST, N_TRAIN, curve, final, pct, type ConfigId } from './example'

const TRAIN = palette.k
const TEST = palette.q

const epochTicks = [0, 20, 40, 60, 80, 100].map((v) => ({ v }))
const lossTicks = [
  { v: 0.001, label: '0.001' },
  { v: 0.01, label: '0.01' },
  { v: 0.1, label: '0.1' },
  { v: 1, label: '1' },
]

/** Points [epoch, value] for one column of a configuration's curve (0 train loss, 1 train acc, 2 test loss, 3 test acc). */
function col(id: ConfigId, c: 0 | 1 | 2 | 3): [number, number][] {
  return curve(id).map((r, i) => [i + 1, r[c]] as [number, number])
}

// ---------------------------------------------------------------------------
// The report cards of the opening
// ---------------------------------------------------------------------------

/** Two models with the same score on what they studied. The score on new digits is hidden until the question is answered or asked for. */
export function ReportCards({ questionId = 'open-ship' }: { questionId?: string }) {
  const answered = useResolved(questionId)
  const [shown, setShown] = useState(false)
  const reveal = answered || shown
  const a = final('none')
  const b = final('dropin')
  const cards = [
    { id: 'A', train: a.train_acc, test: a.test_acc },
    { id: 'B', train: b.train_acc, test: b.test_acc },
  ]
  return (
    <div className="rg-cards">
      <div className="rg-cards__grid">
        {cards.map((c) => (
          <div className="rg-card" key={c.id}>
            <p className="rg-card__name">Model {c.id}</p>
            <div className="rg-card__row">
              <span className="rg-card__what">On the {N_TRAIN.toLocaleString('en-US')} digits it studied</span>
              <span className="rg-card__bar">
                <i style={{ width: `${c.train}%`, background: TRAIN }} />
              </span>
              <strong className="rg-card__num" style={{ color: TRAIN }}>
                {pct(c.train)}
              </strong>
            </div>
            <div className="rg-card__row">
              <span className="rg-card__what">On {N_TEST.toLocaleString('en-US')} new digits</span>
              <span className="rg-card__bar">{reveal ? <i style={{ width: `${c.test}%`, background: TEST }} /> : null}</span>
              <strong className="rg-card__num" style={{ color: reveal ? TEST : palette.muted }}>
                {reveal ? pct(c.test) : '?'}
              </strong>
            </div>
          </div>
        ))}
      </div>
      {reveal ? (
        <p className="rg-cards__note">
          The scores on the digits they studied gave no hint. Model B was trained with a remedy you will meet in Act 3; Model A was
          not.
        </p>
      ) : (
        <button type="button" className="rg-btn" onClick={() => setShown(true)}>
          Show the scores on new digits
        </button>
      )}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Act 1: the two curves, click where they part
// ---------------------------------------------------------------------------

const STRIPS = 10

/** Loss on the digits it studied and on new digits, for 100 epochs. In a question, click the ten-epoch box where the curves part. */
export function CurvePick() {
  const pick = usePick()
  const series: Series[] = [
    { id: 'train', label: 'training digits', color: TRAIN, points: col('none', 0) },
    { id: 'test', label: 'new digits', color: TEST, points: col('none', 2) },
  ]
  return (
    <div className="rg-curvepick">
      <Legend items={[{ label: 'Loss on the 1,000 digits it studies', color: TRAIN }, { label: 'Loss on 10,000 new digits', color: TEST }]} />
      <div className="rg-curvepick__plot">
        <Chart
          series={series}
          xDomain={[0, EPOCHS]}
          yDomain={[0.001, 3]}
          yLog
          xTicks={epochTicks}
          yTicks={lossTicks}
          xLabel="Epochs (passes over the 1,000 digits)"
          yLabel="Loss (lower is better, log scale)"
          height={250}
          ariaLabel="Loss against epoch. Loss on the training digits falls from about 1.5 to 0.002. Loss on new digits falls to 0.41 at epoch 15, then rises slowly to 0.55."
        />
        {pick ? (
          <div className="rg-strips" role="group" aria-label="Choose a ten-epoch box">
            {Array.from({ length: STRIPS }, (_, i) => {
              const v = String(i)
              const wrong = pick.wrong.includes(v)
              const right = pick.resolved && pick.answer.includes(v)
              return (
                <button
                  key={i}
                  type="button"
                  className={cx('rg-strip', pick.selected.includes(v) && 'is-selected', wrong && 'is-wrong', right && 'is-right')}
                  disabled={pick.resolved || wrong}
                  aria-label={`Epochs ${i * 10 + 1} to ${i * 10 + 10}`}
                  onClick={() => pick.pick(v)}
                >
                  <span>{(i + 1) * 10}</span>
                </button>
              )
            })}
          </div>
        ) : null}
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// The curves with a scrubber, and a switch between remedies
// ---------------------------------------------------------------------------

/**
 * The measured curves of one configuration, with the no-remedy run behind it
 * for comparison. A slider picks the epoch and the cards below it read the
 * accuracies at that epoch.
 */
export function GapCurves({
  config = 'none',
  switchable = false,
  initialEpoch = 100,
  initialMetric = 'accuracy',
}: {
  config?: ConfigId
  switchable?: boolean
  initialEpoch?: number
  initialMetric?: 'loss' | 'accuracy'
}) {
  const [cfg, setCfg] = useState<ConfigId>(config)
  const [metric, setMetric] = useState<'loss' | 'accuracy'>(initialMetric)
  const [epoch, setEpoch] = useState(initialEpoch)
  const rows = curve(cfg)
  const row = rows[epoch - 1]
  const accuracy = metric === 'accuracy'
  const series: Series[] = []
  if (cfg !== 'none') {
    series.push(
      { id: 'n-train', label: '', color: TRAIN, points: col('none', accuracy ? 1 : 0), dashed: true, faint: true, width: 1.5 },
      { id: 'n-test', label: '', color: TEST, points: col('none', accuracy ? 3 : 2), dashed: true, faint: true, width: 1.5 },
    )
  }
  series.push(
    { id: 'train', label: 'training digits', color: TRAIN, points: col(cfg, accuracy ? 1 : 0) },
    { id: 'test', label: 'new digits', color: TEST, points: col(cfg, accuracy ? 3 : 2) },
  )
  const gap = row[1] - row[3]
  return (
    <div className="rg-gap">
      <div className="rg-gap__controls">
        {switchable ? (
          <Segmented
            label="Remedy"
            value={cfg}
            onChange={setCfg}
            options={(['none', 'decay', 'dropout', 'both'] as ConfigId[]).map((id) => ({ value: id, label: CONFIG_SHORT[id] === 'none' ? 'No remedy' : CONFIG_LABEL[id].replace('Weight decay and dropout', 'Both') }))}
          />
        ) : null}
        <Segmented
          label="What to draw"
          value={metric}
          onChange={setMetric}
          options={[
            { value: 'accuracy', label: 'Accuracy' },
            { value: 'loss', label: 'Loss' },
          ]}
        />
      </div>
      <Legend
        items={[
          { label: 'Training digits', color: TRAIN },
          { label: 'New digits', color: TEST },
          ...(cfg !== 'none' ? [{ label: 'dashed: no remedy', color: palette.muted, dashed: true }] : []),
        ]}
      />
      <Chart
        series={series}
        xDomain={[0, EPOCHS]}
        yDomain={accuracy ? [70, 100] : [0.001, 3]}
        yLog={!accuracy}
        xTicks={epochTicks}
        yTicks={accuracy ? [70, 80, 90, 100].map((v) => ({ v, label: `${v}%` })) : lossTicks}
        xLabel="Epochs"
        yLabel={accuracy ? 'Accuracy' : 'Loss (log scale)'}
        marks={[{ x: epoch, color: palette.ink, dashed: true }]}
        height={240}
        ariaLabel={`${accuracy ? 'Accuracy' : 'Loss'} against epoch for ${CONFIG_LABEL[cfg]}. At epoch ${epoch}: training ${row[1].toFixed(1)} percent, new digits ${row[3].toFixed(1)} percent.`}
      />
      <Slider label="Epoch" value={epoch} min={1} max={EPOCHS} onChange={setEpoch} format={(v) => String(v)} />
      <div className="rg-gap__cards" aria-live="polite">
        <div className="rg-stat">
          <span>Training digits</span>
          <strong style={{ color: TRAIN }}>{pct(row[1])}</strong>
          <em>loss {row[0] < 0.01 ? row[0].toFixed(3) : row[0].toFixed(2)}</em>
        </div>
        <div className="rg-stat">
          <span>New digits</span>
          <strong style={{ color: TEST }}>{pct(row[3])}</strong>
          <em>loss {row[2].toFixed(2)}</em>
        </div>
        <div className="rg-stat">
          <span>Gap</span>
          <strong style={{ color: palette.warn }}>{gap.toFixed(1)}</strong>
          <em>points: training minus new</em>
        </div>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Act 1: memorising random labels
// ---------------------------------------------------------------------------

/** The same 1,000 pictures with their true labels, and with labels shuffled so no rule exists. */
export function ShuffledLabels() {
  const [mode, setMode] = useState<'true' | 'shuffled'>('shuffled')
  const S = DATA.SHUFFLED
  const every = S.every
  const toPts = (ys: readonly number[]) => ys.map((y, i) => [(i + 1) * every, y] as [number, number])
  const tr = mode === 'true' ? S.trueTrain : S.train
  const te = mode === 'true' ? S.trueTest : S.test
  const last = tr.length - 1
  return (
    <div className="rg-gap">
      <Segmented
        label="Labels"
        value={mode}
        onChange={setMode}
        options={[
          { value: 'true', label: 'True labels' },
          { value: 'shuffled', label: 'Shuffled labels' },
        ]}
      />
      <Legend items={[{ label: 'Training digits', color: TRAIN }, { label: 'New digits', color: TEST }]} />
      <Chart
        series={[
          { id: 'train', label: '', color: TRAIN, points: toPts(tr) },
          { id: 'test', label: '', color: TEST, points: toPts(te) },
        ]}
        xDomain={[0, 300]}
        yDomain={[0, 100]}
        xTicks={[0, 50, 100, 150, 200, 250, 300].map((v) => ({ v }))}
        yTicks={[0, 25, 50, 75, 100].map((v) => ({ v, label: `${v}%` }))}
        refY={[{ v: 10, label: 'guessing: 10%', color: palette.warn }]}
        xLabel="Epochs"
        yLabel="Accuracy"
        height={230}
        ariaLabel={`Accuracy against epoch with ${mode} labels. Training accuracy ends at ${tr[last].toFixed(0)} percent, accuracy on new digits at ${te[last].toFixed(1)} percent.`}
      />
      <div className="rg-gap__cards two">
        <div className="rg-stat">
          <span>Training digits, epoch 300</span>
          <strong style={{ color: TRAIN }}>{pct(tr[last])}</strong>
        </div>
        <div className="rg-stat">
          <span>New digits, epoch 300</span>
          <strong style={{ color: TEST }}>{pct(te[last])}</strong>
        </div>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Act 3: the results, side by side
// ---------------------------------------------------------------------------

/** What each remedy did, after 100 epochs: mean of five runs. */
export function RemedyTable() {
  const ids: ConfigId[] = ['none', 'decay', 'dropout', 'dropin', 'both']
  const best = Math.min(...ids.map((id) => final(id).test_loss))
  return (
    <div className="rg-table" role="table" aria-label="Results of each remedy after 100 epochs">
      <div className="rg-table__row rg-table__row--head" role="row">
        <span role="columnheader">Remedy</span>
        <span role="columnheader">Training digits</span>
        <span role="columnheader">New digits</span>
        <span role="columnheader">Loss on new digits</span>
      </div>
      {ids.map((id) => {
        const f = final(id)
        return (
          <div className={cx('rg-table__row', id === 'none' && 'is-base')} role="row" key={id}>
            <span role="rowheader">{CONFIG_LABEL[id]}</span>
            <span role="cell" style={{ color: TRAIN }}>
              {pct(f.train_acc)}
            </span>
            <span role="cell" style={{ color: TEST }}>
              {pct(f.test_acc)}
              <small> ± {f.test_acc_sd.toFixed(1)}</small>
            </span>
            <span role="cell" className={cx(f.test_loss === best && 'is-best')}>
              {f.test_loss.toFixed(2)}
            </span>
          </div>
        )
      })}
    </div>
  )
}
