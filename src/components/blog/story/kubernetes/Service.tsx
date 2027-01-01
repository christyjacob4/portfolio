'use client'

// Act 7: a caller, a Service, and pods that come and go. Delete a pod or change
// its label and watch which address keeps answering.

import React, { useState } from 'react'
import { cx } from '@/components/story/util'
import { Chips } from './Shared'
import { ClusterView, EventLog, ServiceBox, useSim } from './Cluster'
import { APP, SERVICE_IP, deletePod, endpoints, relabel, runningCluster, type Cluster } from './example'

const makeSvc = () => runningCluster({ service: true })

type Use = 'pod' | 'service'

export function ServiceLab() {
  const { c, busy, act, reset } = useSim(makeSvc)
  const [use, setUse] = useState<Use>('pod')
  const [sel, setSel] = useState<string | null>(null)
  const [target, setTarget] = useState<string>(() => makeSvc().pods[0].ip ?? '')

  const eps = endpoints(c)
  const direct = eps.find((p) => p.ip === target)
  const selected = c.pods.find((p) => p.id === sel)
  const answer =
    use === 'pod'
      ? direct
        ? { ok: true, text: `Answered by pod ${direct.id}` }
        : {
            ok: false,
            text: `No answer. No ready pod has the address ${target} now.`,
          }
      : eps.length
        ? {
            ok: true,
            text: `Answered by one of ${eps.length} pod${eps.length === 1 ? '' : 's'}`,
          }
        : {
            ok: false,
            text: 'No ready pod behind the Service. The connection is refused.',
          }

  const restart = () => {
    reset()
    setSel(null)
    setTarget(makeSvc().pods[0].ip ?? '')
  }

  return (
    <div className="k8-lab k8-svc">
      <div className="k8-svc__caller">
        <p className="k8-cap">A program that calls the web app, using</p>
        <Chips
          label="What the caller uses"
          value={use}
          onChange={setUse}
          options={[
            { value: 'pod', label: `One pod’s IP, ${target}` },
            { value: 'service', label: `The Service, ${SERVICE_IP}` },
          ]}
        />
        <p className={cx('k8-svc__answer', answer.ok ? 'is-ok' : 'is-bad')} role="status">
          <i aria-hidden="true" /> {answer.text}
        </p>
      </div>

      <ServiceBox c={c} />

      <ClusterView
        c={c}
        onPod={(id) => setSel((s) => (s === id ? null : id))}
        selected={sel}
        verb="Select it."
        showIp
        podLabel={(p) => `app: ${p.app || 'none'}`}
      />

      <div className="k8-svc__tools">
        <p className="k8-cap">{selected ? `Pod ${selected.id} is selected` : 'Click a pod to select it'}</p>
        <div className="k8-row k8-row--start">
          <button
            type="button"
            className="sb-btn sb-btn--warn"
            disabled={!selected}
            onClick={() => {
              if (selected) act((x: Cluster) => deletePod(x, selected.id))
              setSel(null)
            }}
          >
            Delete it
          </button>
          <button
            type="button"
            className="sb-btn sb-btn--quiet"
            disabled={!selected}
            onClick={() =>
              selected && act((x: Cluster) => relabel(x, selected.id, selected.app === APP ? 'debug' : APP))
            }
          >
            {selected && selected.app !== APP ? 'Label it app: nginx' : 'Label it app: debug'}
          </button>
          <button type="button" className="sb-btn sb-btn--quiet" onClick={restart}>
            Reset
          </button>
        </div>
      </div>
      <EventLog c={c} rows={5} />
      <p className="k8-hint" aria-live="polite">
        {busy ? 'The controllers are working.' : ' '}
      </p>
    </div>
  )
}
