'use client'

// The breakable cluster: three machines, pods on them, and the controllers
// putting things right, one hop per tick. It is a simulation written for the
// post (see example.ts). Reused, with different controls, by the opening and by
// Acts 1, 5 and 6.

import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { Segmented, Slider } from '@/components/story/figure'
import { useReducedMotion, cx } from '@/components/story/util'
import {
  IMAGE_NEW,
  IMAGE_OLD,
  IMAGE_TYPO,
  NIGHT_QUESTIONS,
  addPod,
  counts,
  deletePod,
  emptyCluster,
  endpoints,
  SERVICE_IP,
  SERVICE_NAME,
  APP,
  fmtTime,
  powerOff,
  powerOn,
  rsHash,
  DEPLOY_NAME,
  runningCluster,
  setImage,
  setReplicas,
  settle,
  statusWord,
  tick,
  type Cluster,
  type Pod,
} from './example'
import { Yaml } from './Shared'

// ---------------------------------------------------------------------------
// The simulation as a hook
// ---------------------------------------------------------------------------

export function useSim(make: () => Cluster) {
  const [c, setC] = useState<Cluster>(make)
  const reduced = useReducedMotion()
  const next = useMemo(() => tick(c), [c])
  const busy = next.acted

  useEffect(() => {
    if (!busy) return
    // With reduced motion the cluster jumps to where it settles. Otherwise it takes one step at a time.
    const id = window.setTimeout(() => setC((cur) => (reduced ? settle(cur) : next.c)), reduced ? 0 : 950)
    return () => window.clearTimeout(id)
  }, [busy, next, reduced])

  const act = useCallback((fn: (x: Cluster) => Cluster) => setC((cur) => fn(cur)), [])
  const reset = useCallback(() => setC(make()), [make])
  return { c, busy, act, reset }
}

// ---------------------------------------------------------------------------
// Drawing it
// ---------------------------------------------------------------------------

const SHORT_STATUS: Record<string, string> = {
  Pending: 'Pending',
  Creating: 'Starting',
  Running: 'Running',
  PullError: 'Pull error',
  Backoff: 'Pull error',
  Stopping: 'Stopping',
}

function PodCard({
  p,
  c,
  onClick,
  showIp,
  showImage,
  label,
  selected,
  verb = 'Delete it.',
}: {
  p: Pod
  c: Cluster
  onClick?: () => void
  showIp?: boolean
  showImage?: boolean
  label?: string
  selected?: boolean
  verb?: string
}) {
  const nodeOff = c.nodes.find((n) => n.name === p.node && !n.power)
  const notReady = p.phase === 'Running' && !p.ready
  const tone =
    p.phase === 'Stopping'
      ? 'stop'
      : p.phase === 'PullError' || p.phase === 'Backoff'
        ? 'bad'
        : notReady
          ? 'idle'
          : p.phase === 'Running'
            ? 'run'
            : 'start'
  const word = notReady ? 'Not ready' : SHORT_STATUS[p.phase]
  const tag = p.image.replace('nginx:', '')
  const inner = (
    <>
      <span className="k8-pod__top">
        <i className="k8-pod__dot" aria-hidden="true" />
        <span className="k8-pod__id">{p.id}</span>
      </span>
      <span className="k8-pod__status">{word}</span>
      {showIp && p.ip ? <span className="k8-pod__meta">{p.ip}</span> : null}
      {showImage ? <span className={cx('k8-pod__img', p.image !== IMAGE_OLD && 'is-new')}>{tag}</span> : null}
      {label ? <span className="k8-pod__meta">{label}</span> : null}
    </>
  )
  const cls = cx('k8-pod', `is-${tone}`, nodeOff && 'is-off', !p.owned && 'is-bare', selected && 'is-selected')
  const aria = `Pod ${p.id}, ${statusWord(p)}${p.node ? ` on ${p.node}` : ', waiting for a machine'}`
  return onClick && p.phase !== 'Stopping' ? (
    <button type="button" className={cx(cls, 'is-button')} onClick={onClick} aria-label={`${aria}. ${verb}`}>
      {inner}
    </button>
  ) : (
    <div className={cls} role="group" aria-label={aria}>
      {inner}
    </div>
  )
}

export function ClusterView({
  c,
  onPod,
  onPower,
  showIp,
  showImage,
  podLabel,
  selected,
  verb,
}: {
  c: Cluster
  onPod?: (id: string) => void
  selected?: string | null
  verb?: string
  onPower?: (name: string, on: boolean) => void
  showIp?: boolean
  showImage?: boolean
  podLabel?: (p: Pod) => string | undefined
}) {
  const waiting = c.pods.filter((p) => !p.node)
  return (
    <div className="k8-cluster">
      {waiting.length ? (
        <div className="k8-wait">
          <p className="k8-cap">Saved, but no machine yet</p>
          <div className="k8-pods">
            {waiting.map((p) => (
              <PodCard
                key={p.id}
                p={p}
                c={c}
                onClick={onPod ? () => onPod(p.id) : undefined}
                showImage={showImage}
                label={podLabel?.(p)}
                selected={selected === p.id}
                verb={verb}
              />
            ))}
          </div>
        </div>
      ) : null}
      <div className="k8-nodes">
        {c.nodes.map((n) => {
          const pods = c.pods.filter((p) => p.node === n.name)
          const state = !n.power ? (n.health === 'NotReady' ? 'NotReady' : 'Silent') : 'Ready'
          return (
            <div key={n.name} className={cx('k8-node', !n.power && 'is-off')}>
              <div className="k8-node__head">
                <span className="k8-node__name">{n.name}</span>
                <span className={cx('k8-node__state', state !== 'Ready' && 'is-bad')}>
                  {state === 'Ready' ? 'Ready' : state === 'NotReady' ? 'NotReady' : 'Off'}
                </span>
              </div>
              <div className="k8-pods">
                {pods.map((p) => (
                  <PodCard
                    key={p.id}
                    p={p}
                    c={c}
                    onClick={onPod ? () => onPod(p.id) : undefined}
                    showIp={showIp}
                    showImage={showImage}
                    label={podLabel?.(p)}
                    selected={selected === p.id}
                    verb={verb}
                  />
                ))}
                {!pods.length ? <p className="k8-node__empty">no pods</p> : null}
              </div>
              {onPower ? (
                <button type="button" className="k8-node__btn" onClick={() => onPower(n.name, !n.power)}>
                  {n.power ? 'Switch off' : 'Switch on'}
                  <span className="sr-only"> {n.name}</span>
                </button>
              ) : null}
            </div>
          )
        })}
      </div>
    </div>
  )
}

export function ServiceBox({ c }: { c: Cluster }) {
  const eps = endpoints(c)
  return (
    <div className="k8-svc__box">
      <p className="k8-svc__name">
        <b>{SERVICE_NAME}</b> <span>{SERVICE_IP}, never changes</span>
      </p>
      <p className="k8-svc__sel">Sends to every ready pod labelled app: {APP}</p>
      <div className="k8-svc__eps" aria-live="polite">
        {eps.length ? (
          eps.map((p) => (
            <span key={p.id} className="k8-svc__ep">
              {p.ip} <em>{p.id}</em>
            </span>
          ))
        ) : (
          <span className="k8-svc__none">no ready pods</span>
        )}
      </div>
    </div>
  )
}

export function Loop({ c, busy }: { c: Cluster; busy: boolean }) {
  const k = counts(c)
  const diff = k.wanted - k.running
  const match = diff === 0 && k.existing === k.wanted
  const rolling = !!c.deploy && c.pods.some((p) => p.owned && p.phase !== 'Stopping' && p.image !== c.deploy!.image)
  const stuck = c.pods.some((p) => p.owned && (p.phase === 'PullError' || p.phase === 'Backoff'))
  return (
    <div className={cx('k8-loop', match && 'is-match')} role="status" aria-live="polite">
      <div className="k8-loop__n">
        <span className="k8-loop__cap">Wanted</span>
        <b>{k.wanted}</b>
      </div>
      <div className="k8-loop__n">
        <span className="k8-loop__cap">Actual</span>
        <b>{k.running}</b>
      </div>
      <div className={cx('k8-loop__say', stuck && 'is-bad')}>
        {match
          ? 'They match. The controllers have nothing to do.'
          : stuck
            ? 'A pod cannot start, so the loop keeps trying.'
            : rolling
              ? 'Updating: old pods are replaced a few at a time.'
              : busy
                ? diff > 0
                  ? `${diff} short. The controllers are acting.`
                  : 'Too many. The controllers are acting.'
                : 'Waiting.'}
      </div>
    </div>
  )
}

export function EventLog({ c, rows = 6 }: { c: Cluster; rows?: number }) {
  const shown = c.log.slice(-rows)
  return (
    <div className="k8-log" aria-label="What the controllers did" role="log">
      <p className="k8-cap">What happened, newest last · simulated clock</p>
      {shown.length ? (
        shown.map((e, i) => (
          <p key={`${c.log.length}-${i}`} className="k8-log__line">
            <span className="k8-log__t">{fmtTime(e.t)}</span>
            <b className="k8-log__who">{e.who}</b> {e.text}
          </p>
        ))
      ) : (
        <p className="k8-log__line is-empty">Nothing yet. Make a change above.</p>
      )}
    </div>
  )
}

function ResetBtn({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" className="sb-btn sb-btn--quiet k8-reset" onClick={onClick}>
      Reset
    </button>
  )
}

// ---------------------------------------------------------------------------
// The figures
// ---------------------------------------------------------------------------

const makeRunning = () => runningCluster()
const makeRunningSvc = () => runningCluster({ service: true })

/** Act 1: wanted versus actual, and the pod you can delete. */
export function BreakIt() {
  const { c, busy, act, reset } = useSim(makeRunning)
  return (
    <div className="k8-lab">
      <Loop c={c} busy={busy} />
      <ClusterView c={c} onPod={(id) => act((x) => deletePod(x, id))} />
      <EventLog c={c} rows={5} />
      <div className="k8-row">
        <p className="k8-hint">Click a pod to delete it.</p>
        <ResetBtn onClick={reset} />
      </div>
    </div>
  )
}

/** The opening: a machine loses power. Four questions fill in as the cluster answers them. */
export function NightShift() {
  const { c, busy, act, reset } = useSim(makeRunningSvc)
  const done = (q: string) => c.log.find((e) => e.q === q)
  return (
    <div className="k8-lab">
      <ClusterView c={c} onPower={(n, on) => act((x) => (on ? powerOn(x, n) : powerOff(x, n)))} showIp />
      <ServiceBox c={c} />
      <ol className="k8-qs">
        {NIGHT_QUESTIONS.map((q) => {
          const e = done(q.q)
          return (
            <li key={q.q} className={cx(e && 'is-done')}>
              <span className="k8-qs__ask">{q.ask}</span>
              <span className="k8-qs__ans">{e ? `${e.who}` : busy ? 'waiting' : '…'}</span>
            </li>
          )
        })}
      </ol>
      <EventLog c={c} rows={5} />
      <div className="k8-row">
        <p className="k8-hint">Switch a machine off, then watch who does what.</p>
        <ResetBtn onClick={reset} />
      </div>
    </div>
  )
}

const makeBare = () => {
  let c = emptyCluster()
  c = settle(addPod(c, IMAGE_OLD, 'nginx'))
  c.log = []
  return c
}

/** Act 5: a pod nothing wants. Delete it and see if it returns. */
export function BarePodLab() {
  const { c, busy, act, reset } = useSim(makeBare)
  const gone = c.pods.length === 0
  return (
    <div className="k8-lab">
      <ClusterView c={c} onPod={(id) => act((x) => deletePod(x, id))} />
      <EventLog c={c} rows={4} />
      <p className={cx('k8-verdict', gone && !busy && 'is-on')} role="status">
        {gone && !busy
          ? 'Gone. Nothing in the cluster says there should be a pod, so nothing makes one.'
          : 'Nothing here says “keep one pod running”.'}
      </p>
      <div className="k8-row">
        <p className="k8-hint">Click the pod to delete it.</p>
        <ResetBtn onClick={reset} />
      </div>
    </div>
  )
}

/** The ReplicaSets behind the Deployment: one per pod template it has used. */
function ReplicaSets({ c, seen }: { c: Cluster; seen: string[] }) {
  const d = c.deploy!
  return (
    <div className="k8-rs" aria-label="The ReplicaSets the Deployment manages">
      <p className="k8-cap">ReplicaSets under the Deployment, one for each image it has used</p>
      {seen.map((img) => {
        const n = c.pods.filter((p) => p.owned && p.image === img && p.phase !== 'Stopping').length
        const current = img === d.image
        return (
          <p key={img} className={cx('k8-rs__row', current && 'is-current')}>
            <span className="k8-rs__name">
              {DEPLOY_NAME}-{rsHash(img)}
            </span>
            <span className={cx('k8-pod__img', img !== IMAGE_OLD && 'is-new')}>{img.replace('nginx:', '')}</span>
            <span className="k8-rs__n">
              <b>{n}</b> pod{n === 1 ? '' : 's'}
            </span>
            <span className="k8-rs__note">
              {current ? 'current' : n === 0 ? 'kept at 0, for rollback' : 'being scaled down'}
            </span>
          </p>
        )
      })}
    </div>
  )
}

const makeDeploy = () => runningCluster()
const makeDeployEmpty = () => {
  // The Deployment has just been applied: wanted 3, nothing exists yet.
  const c = emptyCluster()
  c.deploy = { replicas: 3, image: IMAGE_OLD }
  return c
}

/** Act 6: the Deployment, with the four things to break. */
export function DeployLab({ fresh = false }: { fresh?: boolean }) {
  const { c, busy, act, reset } = useSim(fresh ? makeDeployEmpty : makeDeploy)
  const [seen, setSeen] = useState<string[]>([IMAGE_OLD])
  const d = c.deploy!
  return (
    <div className="k8-lab">
      <div className="k8-deploy">
        <Yaml
          label="The Deployment manifest"
          lines={['kind: Deployment', 'spec:', `  replicas: ${d.replicas}`, '  ...', `        image: ${d.image}`]}
          lit={[2, 4]}
        />
        <div className="k8-deploy__ctl">
          <Slider label="replicas" value={d.replicas} min={1} max={5} onChange={(n) => act((x) => setReplicas(x, n))} />
          <div className="k8-deploy__img">
            <span className="k8-cap">image</span>
            <Segmented
              label="Image version"
              value={d.image}
              onChange={(v) => {
                setSeen((cur) => (cur.includes(v) ? cur : [...cur, v]))
                act((x) => setImage(x, v))
              }}
              options={[
                { value: IMAGE_OLD, label: '1.14.2' },
                { value: IMAGE_NEW, label: '1.16.1' },
                { value: IMAGE_TYPO, label: '1.16.99' },
              ]}
            />
          </div>
        </div>
      </div>
      <Loop c={c} busy={busy} />
      <ReplicaSets c={c} seen={seen} />
      <ClusterView
        c={c}
        onPod={(id) => act((x) => deletePod(x, id))}
        onPower={(n, on) => act((x) => (on ? powerOn(x, n) : powerOff(x, n)))}
        showImage
      />
      <EventLog c={c} rows={6} />
      <div className="k8-row">
        <p className="k8-hint">Click a pod to delete it, switch off a machine, or change a number.</p>
        <ResetBtn
          onClick={() => {
            reset()
            setSeen([IMAGE_OLD])
          }}
        />
      </div>
    </div>
  )
}
