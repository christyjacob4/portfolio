'use client'

// The cast: the parts of a cluster as one map. Used four ways: to read (click a
// part), to answer a question (pick a part), to follow one request (scroll
// steps), and to replay the night the machine died (buttons).

import React, { useState } from 'react'
import { useStep } from '@/components/story/figure'
import { usePick } from '@/components/story/questions/context'
import { cx } from '@/components/story/util'
import { PART_JOB, PART_NAME, PART_TAG, type PartId } from './example'

type Cell = { id: PartId; optional?: boolean }

const CONTROL_TOP: Cell[] = [{ id: 'apiserver' }, { id: 'etcd' }]
const CONTROL_LOW: Cell[] = [{ id: 'controller' }, { id: 'scheduler' }, { id: 'cloud', optional: true }]
const NODE: Cell[] = [{ id: 'kubelet' }, { id: 'proxy', optional: true }, { id: 'runtime' }]

export type MapProps = {
  lit?: PartId[]
  dim?: PartId[]
  /** Click to select (reading mode). */
  selected?: PartId | null
  onSelect?: (id: PartId) => void
  /** A line of text under the map: what is happening now. */
  flow?: React.ReactNode
  /** What etcd holds, shown as a little list. */
  records?: { text: string; fresh?: boolean }[] | null
  /** Wanted and actual, shown under the map when given. */
  compare?: [number, number] | null
  hideKubectl?: boolean
  /** Parts left out of this map. */
  hide?: PartId[]
  /** For scroll steps: shorter on a phone, so the whole map fits. */
  compact?: boolean
  label: string
}

export function ClusterMap({
  lit = [],
  dim = [],
  selected,
  onSelect,
  flow,
  records,
  compare,
  hideKubectl,
  hide = [],
  compact,
  label,
}: MapProps) {
  const pick = usePick()
  const canPick = !!pick && !pick.resolved

  const card = (cell: Cell) => {
    const { id } = cell
    const isLit = lit.includes(id)
    const isSel = selected === id || (pick?.selected.includes(id) ?? false)
    const wrong = pick?.wrong.includes(id)
    const isAnswer = pick?.resolved && pick.answer.includes(id)
    const cls = cx(
      'k8-part',
      isLit && 'is-lit',
      isSel && 'is-selected',
      dim.includes(id) && 'is-dim',
      cell.optional && 'is-optional',
      wrong && 'is-wrong',
      isAnswer && 'is-answer',
    )
    const inner = (
      <>
        <span className="k8-part__name">{PART_NAME[id]}</span>
        <span className="k8-part__tag">{PART_TAG[id]}</span>
      </>
    )
    if (canPick) {
      return (
        <button
          key={id}
          type="button"
          className={cls}
          onClick={() => pick!.pick(id)}
          disabled={wrong}
          aria-label={`${PART_NAME[id]}: ${PART_TAG[id]}`}
        >
          {inner}
        </button>
      )
    }
    if (onSelect) {
      return (
        <button
          key={id}
          type="button"
          className={cls}
          onClick={() => onSelect(id)}
          aria-pressed={selected === id}
          aria-label={`${PART_NAME[id]}: ${PART_TAG[id]}`}
        >
          {inner}
        </button>
      )
    }
    return (
      <div key={id} className={cls}>
        {inner}
      </div>
    )
  }

  return (
    <div className={cx('k8-map', compact && 'k8-map--steps')} role="group" aria-label={label}>
      {hideKubectl ? null : (
        <div className="k8-map__you">
          <div className="k8-map__one">{card({ id: 'kubectl' })}</div>
          <span className="k8-map__arrow" aria-hidden="true">
            request
          </span>
        </div>
      )}
      <div className="k8-map__group">
        <p className="k8-map__label">Control plane</p>
        <div className="k8-map__cards k8-map__cards--two">{CONTROL_TOP.map(card)}</div>
        {records !== undefined ? (
          <div className="k8-records" aria-label="What etcd holds">
            <p className="k8-records__cap">
              <span>Saved in etcd</span>
              {compare ? (
                <span className="k8-map__cmp">
                  <span>
                    Wanted <b>{compare[0]}</b>
                  </span>
                  <span>
                    Actual <b>{compare[1]}</b>
                  </span>
                </span>
              ) : null}
            </p>
            {records && records.length ? (
              <ul>
                {records.map((r, i) => (
                  <li key={i} className={cx(r.fresh && 'is-fresh')}>
                    {r.text}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="k8-records__none">nothing yet</p>
            )}
          </div>
        ) : null}
        <p className="k8-map__wire" aria-hidden="true">
          <span>every part below talks only to the API server</span>
        </p>
        <div
          className={cx(
            'k8-map__cards',
            'k8-map__cards--wired',
            CONTROL_LOW.filter((x) => !hide.includes(x.id)).length === 2 && 'k8-map__cards--two',
          )}
        >
          {CONTROL_LOW.filter((x) => !hide.includes(x.id)).map(card)}
        </div>
      </div>
      <div className="k8-map__group k8-map__group--node">
        <p className="k8-map__wire k8-map__wire--node" aria-hidden="true">
          <span>kubelet and kube-proxy talk to it too</span>
        </p>
        <p className="k8-map__label">On every worker machine</p>
        <div className="k8-map__cards">{NODE.map(card)}</div>
      </div>
      {(compare && records === undefined) || flow ? (
        <div className="k8-map__flow" aria-live="polite">
          {compare && records === undefined ? (
            <span className="k8-map__cmp">
              <span>
                Wanted <b>{compare[0]}</b>
              </span>
              <span>
                Actual <b>{compare[1]}</b>
              </span>
            </span>
          ) : null}
          {flow ? <span className="k8-map__say">{flow}</span> : null}
        </div>
      ) : null}
    </div>
  )
}

/** Read the map: click a part and read its one job. */
export function MapExplorer({ focus = 'all' }: { focus?: 'control' | 'node' | 'all' }) {
  const [sel, setSel] = useState<PartId | null>(focus === 'node' ? 'kubelet' : focus === 'control' ? 'apiserver' : null)
  const dim: PartId[] =
    focus === 'control'
      ? ['kubelet', 'proxy', 'runtime']
      : focus === 'node'
        ? ['etcd', 'controller', 'scheduler', 'cloud', 'apiserver']
        : []
  return (
    <div className="k8-explore">
      <ClusterMap
        label="The parts of a cluster"
        selected={sel}
        onSelect={setSel}
        dim={dim}
        lit={sel ? [sel] : []}
        flow={
          sel ? (
            <>
              <b>{PART_NAME[sel]}.</b> {PART_JOB[sel]}
            </>
          ) : (
            'Click a part to read its job. Dashed boxes are optional.'
          )
        }
      />
    </div>
  )
}

/** The same map as a target for a "which part" question. */
export function MapPick({ lit = [], showRecords }: { lit?: PartId[]; showRecords?: { text: string }[] }) {
  return (
    <ClusterMap label="The parts of a cluster. Pick one." lit={lit} records={showRecords ?? undefined} hideKubectl />
  )
}

// ---------------------------------------------------------------------------
// One request, step by step
// ---------------------------------------------------------------------------

type TraceStep = {
  lit: PartId[]
  flow: React.ReactNode
  records: { text: string; fresh?: boolean }[]
  compare: [number, number] | null
}

const P = ['worker-1', 'worker-2', 'worker-3']

export const TRACE: TraceStep[] = [
  {
    lit: ['kubectl'],
    flow: (
      <>
        You run <code>kubectl apply -f nginx-deployment.yaml</code>. It sends the file to the API server.
      </>
    ),
    records: [],
    compare: null,
  },
  {
    lit: ['apiserver', 'etcd'],
    flow: 'The API server checks the request is valid and allowed, then saves the Deployment in etcd.',
    records: [{ text: 'Deployment: replicas 3', fresh: true }],
    compare: null,
  },
  {
    lit: ['controller', 'apiserver'],
    flow: 'A controller reads the Deployment and counts its pods: none. It asks the API server to create three.',
    records: [{ text: 'Deployment: replicas 3' }, { text: 'Pod ×3: no machine yet', fresh: true }],
    compare: [3, 0],
  },
  {
    lit: ['scheduler', 'apiserver'],
    flow: 'The scheduler sees pods with no machine. For each it picks one and writes the name on the pod.',
    records: [{ text: 'Deployment: replicas 3' }, ...P.map((n, i) => ({ text: `Pod ${i + 1}: on ${n}`, fresh: true }))],
    compare: [3, 0],
  },
  {
    lit: ['kubelet', 'runtime'],
    flow: 'Each machine’s kubelet sees a pod that names its machine. It asks the runtime to pull the image and start the container.',
    records: [{ text: 'Deployment: replicas 3' }, ...P.map((n, i) => ({ text: `Pod ${i + 1}: on ${n}` }))],
    compare: [3, 0],
  },
  {
    lit: ['kubelet', 'apiserver', 'etcd'],
    flow: 'The containers are up. Each kubelet reports “Running” to the API server, which saves it.',
    records: [
      { text: 'Deployment: replicas 3' },
      ...P.map((n, i) => ({
        text: `Pod ${i + 1}: on ${n}, Running`,
        fresh: true,
      })),
    ],
    compare: [3, 3],
  },
  {
    lit: ['controller'],
    flow: 'The controller looks again: wanted 3, found 3. Nothing to do. It keeps watching.',
    records: [{ text: 'Deployment: replicas 3' }, ...P.map((n, i) => ({ text: `Pod ${i + 1}: on ${n}, Running` }))],
    compare: [3, 3],
  },
]

export function Trace() {
  const { step } = useStep(0)
  const s = TRACE[Math.min(step, TRACE.length - 1)]
  return (
    <ClusterMap
      compact
      hide={['cloud']}
      label={`One request, step ${step + 1} of ${TRACE.length}`}
      lit={s.lit}
      records={s.records}
      flow={s.flow}
      compare={s.compare}
    />
  )
}

/** A "which part acts next" target: pods exist with no machine, the map is the answer sheet. */
export function TracePick({ stage }: { stage: 'unscheduled' | 'assigned' | 'bad' }) {
  const rec =
    stage === 'unscheduled'
      ? [{ text: 'Deployment: replicas 3' }, { text: 'Pod ×3: no machine yet' }]
      : stage === 'assigned'
        ? [{ text: 'Deployment: replicas 3' }, ...P.map((n, i) => ({ text: `Pod ${i + 1}: on ${n}` }))]
        : [{ text: 'nothing was saved' }]
  return <ClusterMap label="The parts of a cluster. Pick the one that acts next." records={rec} hideKubectl />
}

// ---------------------------------------------------------------------------
// The night the machine died, with every part named
// ---------------------------------------------------------------------------

type Night = {
  lit: PartId[]
  title: string
  flow: React.ReactNode
  records: { text: string; fresh?: boolean }[]
  compare: [number, number]
}

const NIGHT: Night[] = [
  {
    lit: [],
    title: 'The machine goes dark',
    flow: 'worker-2 loses power. It says nothing. Its three pods are still listed as Running.',
    records: [
      { text: 'Pod 1: worker-1, Running' },
      { text: 'Pod 2: worker-2, Running' },
      { text: 'Pod 3: worker-3, Running' },
    ],
    compare: [3, 3],
  },
  {
    lit: ['controller'],
    title: 'The node controller notices',
    flow: 'Part of the controller manager. worker-2 has sent no report for about 50 seconds, so it marks the machine NotReady. Its pod stops counting as ready, and the Service stops sending it traffic.',
    records: [
      { text: 'worker-2: NotReady', fresh: true },
      { text: 'Pod 2: not ready', fresh: true },
      { text: 'Service lists pods 1, 3' },
    ],
    compare: [3, 2],
  },
  {
    lit: ['controller', 'apiserver'],
    title: 'The pod is replaced',
    flow: 'After the default wait of five minutes the pod is marked for deletion. The Deployment’s controller sees 2 of 3 and asks for a new pod.',
    records: [
      { text: 'Pod 2: marked for deletion', fresh: true },
      { text: 'Pod 4: no machine yet', fresh: true },
    ],
    compare: [3, 2],
  },
  {
    lit: ['scheduler'],
    title: 'The scheduler decides',
    flow: 'Pod 4 has no machine. The scheduler skips worker-2 and writes another name on it.',
    records: [{ text: 'Pod 4: on worker-1', fresh: true }],
    compare: [3, 2],
  },
  {
    lit: ['kubelet', 'runtime'],
    title: 'The kubelet starts it',
    flow: 'The kubelet on that machine sees a pod assigned to it. It asks the container runtime to start the container.',
    records: [{ text: 'Pod 4: on worker-1, Running', fresh: true }],
    compare: [3, 3],
  },
  {
    lit: ['controller', 'proxy'],
    title: 'Everyone else is told',
    flow: 'The new pod is ready. The endpoints controller adds it to the list of ready pods behind the Service, and kube-proxy on each machine updates its routing rules.',
    records: [{ text: 'Service lists pods 1, 3, 4', fresh: true }],
    compare: [3, 3],
  },
]

export const NIGHT_TITLES = NIGHT.map((n) => n.title)

export function NightReplay() {
  const { step } = useStep(0)
  const s = NIGHT[Math.min(step, NIGHT.length - 1)]
  return (
    <div className="k8-night">
      <p className="k8-night__title">
        <span>{Math.min(step, NIGHT.length - 1) + 1}</span> {s.title}
      </p>
      <ClusterMap
        compact
        hide={['cloud']}
        label={`The night replayed, step ${step + 1} of ${NIGHT.length}`}
        lit={s.lit}
        records={s.records}
        flow={s.flow}
        compare={s.compare}
        hideKubectl
      />
    </div>
  )
}
