'use client'

// Act 5: write a Pod manifest by filling three blanks, apply it to the
// simulated cluster, and read what the cluster says back.

import React, { useEffect, useState } from 'react'
import { cx } from '@/components/story/util'
import { Chips, Term, termLines, Yaml, type TermLine } from './Shared'
import { ClusterView, useSim } from './Cluster'
import { addPod, emptyCluster, getPodsWide } from './example'

const makeEmpty = () => emptyCluster()

const IMAGES = [
  { value: 'nginx:1.14.2', label: 'nginx:1.14.2' },
  { value: 'nginx:1.14.99', label: 'nginx:1.14.99' },
  { value: 'none', label: 'leave blank' },
]
const PORTS = [
  { value: '80', label: '80' },
  { value: '8080', label: '8080' },
  { value: 'none', label: 'leave blank' },
]
const LABELS = [
  { value: 'nginx', label: 'app: nginx' },
  { value: 'web', label: 'app: web' },
  { value: 'none', label: 'leave blank' },
]

export function PodEditor() {
  const { c, busy, act, reset } = useSim(makeEmpty)
  const [image, setImage] = useState('none')
  const [port, setPort] = useState('none')
  const [label, setLabel] = useState('none')
  const [lines, setLines] = useState<TermLine[]>([])
  const [applied, setApplied] = useState(false)
  const [waiting, setWaiting] = useState(false)

  const yaml = [
    'apiVersion: v1',
    'kind: Pod',
    'metadata:',
    '  name: nginx',
    '  labels:',
    `    ${label === 'none' ? '# (no label)' : `app: ${label}`}`,
    'spec:',
    '  containers:',
    '    - name: nginx',
    `      image: ${image === 'none' ? '# (no image)' : image}`,
    '      ports:',
    `        - containerPort: ${port === 'none' ? '# (no port)' : port}`,
    '      resources:',
    '        limits:',
    '          memory: "128Mi"',
    '          cpu: "500m"',
  ]

  // Once the cluster has settled after an apply, ask it what is running.
  useEffect(() => {
    if (!waiting || busy) return
    const id = window.setTimeout(() => {
      setWaiting(false)
      setLines((l) => [...l, ...termLines('kubectl get pods -o wide', getPodsWide(c))])
    }, 0)
    return () => window.clearTimeout(id)
  }, [waiting, busy, c])

  const apply = () => {
    const cmd = 'kubectl apply -f nginx-pod.yaml'
    if (image === 'none') {
      setLines((l) => [
        ...l,
        ...termLines(cmd, 'The Pod "nginx" is invalid: spec.containers[0].image: Required value', true),
      ])
      return
    }
    setApplied(true)
    setLines((l) => [...l, ...termLines(cmd, 'pod/nginx created')])
    act((x) => addPod(x, image, label === 'none' ? '' : label))
    setWaiting(true)
  }

  const restart = () => {
    reset()
    setLines([])
    setApplied(false)
    setWaiting(false)
  }

  const refused = lines.some((l) => l.kind === 'err')
  return (
    <div className="k8-editor">
      <div className="k8-editor__top">
        <div className="k8-editor__file">
          <p className="k8-cap">nginx-pod.yaml</p>
          <Yaml label="The Pod manifest" lines={yaml} lit={[5, 9, 11]} />
        </div>
        <div className="k8-editor__blanks">
          <div>
            <p className="k8-cap">1. image</p>
            <Chips label="image" value={image} onChange={setImage} options={IMAGES} />
          </div>
          <div>
            <p className="k8-cap">2. containerPort</p>
            <Chips label="containerPort" value={port} onChange={setPort} options={PORTS} />
          </div>
          <div>
            <p className="k8-cap">3. label</p>
            <Chips label="label" value={label} onChange={setLabel} options={LABELS} />
          </div>
          <div className="k8-row">
            <button type="button" className="sb-btn" onClick={apply} disabled={applied}>
              {applied ? 'Applied' : 'Apply it'}
            </button>
            <button type="button" className="sb-btn sb-btn--quiet" onClick={restart}>
              Start over
            </button>
          </div>
        </div>
      </div>
      <Term
        title="Terminal"
        lines={lines.length ? lines : [{ kind: 'note', text: 'Fill the blanks, then press Apply it.' }]}
        className="k8-editor__term"
      />
      {refused && !applied ? (
        <p className="k8-verdict is-on" role="status">
          That answer came from the API server, before anything was saved. No pod exists, so the scheduler and the
          kubelet never hear of it.
        </p>
      ) : null}
      <div className={cx('k8-editor__cluster', !c.pods.length && 'is-empty')}>
        <ClusterView c={c} showIp />
      </div>
    </div>
  )
}
