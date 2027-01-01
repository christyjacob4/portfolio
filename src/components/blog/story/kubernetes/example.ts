// The running example of "Kubernetes: Zero to One": one small simulated cluster.
// Three machines, one web app (an nginx Deployment) that should always have three
// copies running, and one Service in front of it. Every figure, and the prose,
// reads its names and numbers from here. The cluster is a simulation written for
// the post: it follows the rules the real controllers follow, one hop per tick,
// and nothing here talks to a real cluster.

// ---------------------------------------------------------------------------
// Names
// ---------------------------------------------------------------------------

export type PartId =
  'kubectl' | 'apiserver' | 'etcd' | 'controller' | 'scheduler' | 'cloud' | 'kubelet' | 'proxy' | 'runtime'

export const PART_NAME: Record<PartId, string> = {
  kubectl: 'kubectl',
  apiserver: 'API server',
  etcd: 'etcd',
  controller: 'Controller manager',
  scheduler: 'Scheduler',
  cloud: 'Cloud controller manager',
  kubelet: 'kubelet',
  proxy: 'kube-proxy',
  runtime: 'Container runtime',
}

export const PART_TAG: Record<PartId, string> = {
  kubectl: 'your command',
  apiserver: 'the front door',
  etcd: 'the record',
  controller: 'compares and fixes',
  scheduler: 'picks machines',
  cloud: 'talks to the cloud',
  kubelet: 'runs the pods',
  proxy: 'routes traffic',
  runtime: 'starts containers',
}

/** One sentence per part. Sources: kubernetes.io/docs/concepts/overview/components. */
export const PART_JOB: Record<PartId, string> = {
  kubectl: 'The command-line tool you type into. It turns your commands into requests to the API server.',
  apiserver:
    'Exposes the Kubernetes API. Every other part, and you, talk to the cluster only through it. It checks each request and records it in etcd.',
  etcd: 'A consistent, highly available key-value store that holds all the cluster’s data: everything that should exist, and what is known to exist.',
  controller:
    'Runs the controllers. Each controller watches one kind of thing, compares what is wanted with what exists, and asks the API server for changes.',
  scheduler: 'Looks for pods that have no machine yet and assigns each one to a suitable machine.',
  cloud:
    'Optional. Connects the cluster to a cloud provider’s API, and keeps cloud-specific code out of the rest of the control plane.',
  kubelet:
    'An agent on every machine. Watches for pods assigned to its machine and makes sure their containers are running and healthy.',
  proxy: 'Optional. On every machine, keeps the network rules that make a Service reach its pods.',
  runtime:
    'The software that actually runs containers, such as containerd or CRI-O. The kubelet talks to it through the CRI.',
}

export const DEPLOY_NAME = 'nginx-deployment'
export const SERVICE_NAME = 'nginx-service'
export const SERVICE_IP = '10.96.44.12'
export const APP = 'nginx'
export const IMAGE_OLD = 'nginx:1.14.2'
export const IMAGE_NEW = 'nginx:1.16.1'
export const IMAGE_TYPO = 'nginx:1.16.99'
export const BAD_IMAGES = [IMAGE_TYPO, 'nginx:1.14.99']
export const NODE_NAMES = ['worker-1', 'worker-2', 'worker-3']

/** How long the node controller waits before marking a silent node unhealthy (kube-controller-manager default, seconds). */
export const NODE_GRACE = 50
/** The default toleration, in seconds, before pods are evicted from an unreachable node. */
export const EVICT_AFTER = 300

const RS_HASH: Record<string, string> = {
  [IMAGE_OLD]: '6d4cf56db6',
  [IMAGE_NEW]: '7fbd8b6c9',
  [IMAGE_TYPO]: '5c9b7d8f4',
  'nginx:1.14.99': '84c6d5b7f',
}
export const rsHash = (image: string) => RS_HASH[image] ?? '5d8c9f6b7'

// ---------------------------------------------------------------------------
// State
// ---------------------------------------------------------------------------

export type Phase = 'Pending' | 'Creating' | 'Running' | 'PullError' | 'Backoff' | 'Stopping'

export type Pod = {
  id: string
  node: string | null
  phase: Phase
  ready: boolean
  image: string
  app: string
  /** Counted by the Deployment (its label matches and it was created for it). */
  owned: boolean
  ip: string | null
  born: number
  /** The scheduler has already said it found no room. */
  noRoom?: boolean
}

export type NodeState = {
  name: string
  power: boolean
  health: 'Ready' | 'NotReady'
  /** When it was marked NotReady. */
  since: number
}

export type Ev = {
  t: number
  part: PartId | null
  who: string
  text: string
  q?: 'notice' | 'decide' | 'start' | 'tell'
}

export type Cluster = {
  t: number
  seq: number
  nodes: NodeState[]
  pods: Pod[]
  deploy: { replicas: number; image: string } | null
  service: boolean
  epKey: string
  epPending: boolean
  log: Ev[]
}

const ID_CHARS = 'bcdfghjklmnpqrstvwxz2456789'
/** Five characters from the alphabet Kubernetes uses for generated names. */
export const podId = (n: number) => {
  let h = Math.imul(n + 11, 2654435761) >>> 0
  let out = ''
  for (let i = 0; i < 5; i++) {
    out += ID_CHARS[h % ID_CHARS.length]
    h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0
  }
  return out
}

export const podName = (p: Pod) => (p.owned ? `${DEPLOY_NAME}-${rsHash(p.image)}-${p.id}` : 'nginx')

const nodeIndex = (name: string) => NODE_NAMES.indexOf(name)

const clone = (c: Cluster): Cluster => JSON.parse(JSON.stringify(c))

export function fmtTime(t: number): string {
  const m = Math.floor(t / 60)
  const s = Math.round(t % 60)
  return `${m}:${String(s).padStart(2, '0')}`
}

/** IPs of the ready pods a Service would send traffic to. */
export function endpoints(c: Cluster): Pod[] {
  return c.pods.filter((p) => p.app === APP && p.phase === 'Running' && p.ready && p.ip)
}
const epKeyOf = (c: Cluster) =>
  endpoints(c)
    .map((p) => p.ip)
    .sort()
    .join(',')

function newNodes(): NodeState[] {
  return NODE_NAMES.map((name) => ({
    name,
    power: true,
    health: 'Ready',
    since: 0,
  }))
}

/** A settled cluster: three machines, the Deployment asks for three, the Service is in place. */
export function runningCluster(opts: { service?: boolean; replicas?: number } = {}): Cluster {
  const replicas = opts.replicas ?? 3
  const c: Cluster = {
    t: 0,
    seq: 0,
    nodes: newNodes(),
    pods: [],
    deploy: { replicas, image: IMAGE_OLD },
    service: opts.service ?? false,
    epKey: '',
    epPending: false,
    log: [],
  }
  for (let i = 0; i < replicas; i++) {
    const node = NODE_NAMES[i % 3]
    c.pods.push({
      id: podId(c.seq++),
      node,
      phase: 'Running',
      ready: true,
      image: IMAGE_OLD,
      app: APP,
      owned: true,
      ip: `10.244.${nodeIndex(node) + 1}.${12 + i * 3}`,
      born: 0,
    })
  }
  c.epKey = epKeyOf(c)
  return c
}

/** A cluster with nothing on it yet. */
export function emptyCluster(opts: { service?: boolean } = {}): Cluster {
  return {
    t: 0,
    seq: 20,
    nodes: newNodes(),
    pods: [],
    deploy: null,
    service: opts.service ?? false,
    epKey: '',
    epPending: false,
    log: [],
  }
}

// ---------------------------------------------------------------------------
// What the reader can do
// ---------------------------------------------------------------------------

function push(c: Cluster, e: Omit<Ev, 't'>) {
  c.log.push({ t: c.t, ...e })
  if (c.log.length > 60) c.log.shift()
}

export function deletePod(c0: Cluster, id: string): Cluster {
  const c = clone(c0)
  const p = c.pods.find((x) => x.id === id)
  if (!p || p.phase === 'Stopping') return c
  push(c, {
    part: 'apiserver',
    who: 'API server',
    text: `pod ${id} marked for deletion`,
  })
  if (!p.node) c.pods = c.pods.filter((x) => x.id !== id)
  else p.phase = 'Stopping'
  return c
}

export function powerOff(c0: Cluster, name: string): Cluster {
  const c = clone(c0)
  const n = c.nodes.find((x) => x.name === name)
  if (!n || !n.power) return c
  n.power = false
  push(c, { part: null, who: name, text: `lost power. It sends no goodbye.` })
  return c
}

export function powerOn(c0: Cluster, name: string): Cluster {
  const c = clone(c0)
  const n = c.nodes.find((x) => x.name === name)
  if (!n || n.power) return c
  n.power = true
  n.health = 'Ready'
  c.pods = c.pods.filter((p) => !(p.node === name && p.phase === 'Stopping'))
  c.pods.forEach((p) => {
    if (p.node === name && p.phase === 'Running') p.ready = true
  })
  push(c, {
    part: 'kubelet',
    who: `kubelet on ${name}`,
    text: 'is back and reports to the API server',
  })
  return c
}

export function setReplicas(c0: Cluster, n: number): Cluster {
  const c = clone(c0)
  if (!c.deploy || c.deploy.replicas === n) return c
  c.deploy.replicas = n
  push(c, {
    part: 'apiserver',
    who: 'API server',
    text: `Deployment now says replicas: ${n}. Saved in etcd.`,
  })
  return c
}

export function setImage(c0: Cluster, image: string): Cluster {
  const c = clone(c0)
  if (!c.deploy || c.deploy.image === image) return c
  c.deploy.image = image
  push(c, {
    part: 'apiserver',
    who: 'API server',
    text: `Deployment now says image: ${image}. Saved in etcd.`,
  })
  return c
}

export function relabel(c0: Cluster, id: string, app: string): Cluster {
  const c = clone(c0)
  const p = c.pods.find((x) => x.id === id)
  if (!p || p.app === app) return c
  p.app = app
  p.owned = !!c.deploy && app === APP
  push(c, {
    part: 'apiserver',
    who: 'API server',
    text: `pod ${id} now has label app: ${app}`,
  })
  return c
}

export function addPod(c0: Cluster, image: string, app: string): Cluster {
  const c = clone(c0)
  const id = podId(c.seq++)
  c.pods.push({
    id,
    node: null,
    phase: 'Pending',
    ready: false,
    image,
    app,
    owned: false,
    ip: null,
    born: c.t,
  })
  push(c, {
    part: 'apiserver',
    who: 'API server',
    text: `pod ${id} checked and saved to etcd. It has no machine yet.`,
  })
  return c
}

// ---------------------------------------------------------------------------
// One tick: every controller looks at the same snapshot and acts once.
// ---------------------------------------------------------------------------

export function tick(c0: Cluster): { c: Cluster; acted: boolean } {
  const c = clone(c0)
  c.t += 2
  const before = c.log.length
  const ev = (e: Omit<Ev, 't'>) => push(c, e)
  const find = (id: string) => c.pods.find((p) => p.id === id)!
  const live = (p: Pod) => p.phase !== 'Stopping'

  // Node controller: a node that answers nothing is first marked unhealthy.
  for (const n of c0.nodes) {
    if (!n.power && n.health === 'Ready') {
      const node = c.nodes.find((x) => x.name === n.name)!
      node.health = 'NotReady'
      c.t += NODE_GRACE - 2
      node.since = c.t
      c0.pods.filter((p) => p.node === n.name && p.phase === 'Running').forEach((p) => (find(p.id).ready = false))
      ev({
        part: 'controller',
        who: 'node controller',
        q: 'notice',
        text: `${n.name} has sent nothing for ${NODE_GRACE}s. Marked NotReady. Its pods are marked not ready.`,
      })
    }
  }

  // Deployment controller.
  if (c0.deploy) {
    const d = c0.deploy
    const owned = c0.pods.filter((p) => p.owned && live(p))
    const fresh = owned.filter((p) => p.image === d.image)
    const old = owned.filter((p) => p.image !== d.image)
    const surge = Math.ceil(d.replicas * 0.25)
    const unavailable = Math.floor(d.replicas * 0.25)
    const isReady = (p: Pod) => p.phase === 'Running' && p.ready
    const available = owned.filter(isReady).length
    const toCreate = Math.max(0, Math.min(d.replicas - fresh.length, d.replicas + surge - owned.length))
    if (toCreate > 0) {
      for (let i = 0; i < toCreate; i++) {
        const id = podId(c.seq++)
        c.pods.push({
          id,
          node: null,
          phase: 'Pending',
          ready: false,
          image: d.image,
          app: APP,
          owned: true,
          ip: null,
          born: c.t,
        })
      }
      ev({
        part: 'controller',
        who: 'Deployment controller',
        text: old.length
          ? `rollout to ${d.image}: creating ${toCreate} new pod${toCreate > 1 ? 's' : ''} (at most ${surge} extra allowed)`
          : `wanted ${d.replicas}, found ${owned.length}. Creating ${toCreate} pod${toCreate > 1 ? 's' : ''}.`,
      })
    }
    // Remove old pods, but never drop below the allowed number available.
    const unhealthyOld = old.filter((p) => !isReady(p))
    const healthyOld = old.filter(isReady)
    const canRemove = Math.max(0, Math.min(healthyOld.length, available - (d.replicas - unavailable)))
    const doomed = [...unhealthyOld, ...healthyOld.slice(0, canRemove)]
    // Scale down: more copies than wanted, all the same image.
    if (!old.length && fresh.length > d.replicas) {
      const extra = [...fresh]
        .sort((a, b) => Number(isReady(a)) - Number(isReady(b)))
        .slice(0, fresh.length - d.replicas)
      doomed.push(...extra)
    }
    if (doomed.length) {
      doomed.forEach((p) => {
        const q = find(p.id)
        if (!q.node) c.pods = c.pods.filter((x) => x.id !== p.id)
        else q.phase = 'Stopping'
      })
      ev({
        part: 'controller',
        who: 'Deployment controller',
        text: old.length
          ? `rollout: removing ${doomed.length} old pod${doomed.length > 1 ? 's' : ''}, still keeping ${Math.max(available - doomed.length, 0)} available`
          : `wanted ${d.replicas}, found ${owned.length}. Deleting ${doomed.length} pod${doomed.length > 1 ? 's' : ''}.`,
      })
    }
  }

  // Scheduler.
  const load: Record<string, number> = {}
  c0.nodes.forEach((n) => (load[n.name] = c0.pods.filter((p) => p.node === n.name && live(p)).length))
  for (const p of c0.pods.filter((x) => !x.node && x.phase === 'Pending')) {
    const ok = c0.nodes.filter((n) => n.power && n.health === 'Ready')
    if (!ok.length) {
      if (!p.noRoom) {
        find(p.id).noRoom = true
        ev({
          part: 'scheduler',
          who: 'scheduler',
          q: 'decide',
          text: `pod ${p.id}: 0 of ${c0.nodes.length} machines available. It stays Pending.`,
        })
      }
      continue
    }
    const pick = [...ok].sort((a, b) => load[a.name] - load[b.name])[0]
    load[pick.name]++
    const q = find(p.id)
    q.node = pick.name
    q.noRoom = false
    ev({
      part: 'scheduler',
      who: 'scheduler',
      q: 'decide',
      text: `pod ${p.id} has no machine. Chose ${pick.name}, which had the fewest pods.`,
    })
  }

  // Kubelets.
  for (const p of c0.pods) {
    const n = c0.nodes.find((x) => x.name === p.node)
    if (!n || !n.power || n.health !== 'Ready') continue
    const q = find(p.id)
    if (p.phase === 'Pending') {
      q.phase = 'Creating'
      q.ip = `10.244.${nodeIndex(n.name) + 1}.${10 + (c.seq++ % 80)}`
      ev({
        part: 'kubelet',
        who: `kubelet on ${n.name}`,
        q: 'start',
        text: `pod ${p.id} is assigned to me. Asking the runtime to pull ${p.image} and start it.`,
      })
    } else if (p.phase === 'Creating') {
      if (BAD_IMAGES.includes(p.image)) {
        q.phase = 'PullError'
        ev({
          part: 'runtime',
          who: `runtime on ${n.name}`,
          text: `cannot pull ${p.image}: not found. Reported as ErrImagePull.`,
        })
      } else {
        q.phase = 'Running'
        q.ready = true
        ev({
          part: 'kubelet',
          who: `kubelet on ${n.name}`,
          text: `pod ${p.id} is Running. Reporting status to the API server.`,
        })
      }
    } else if (p.phase === 'PullError') {
      q.phase = 'Backoff'
      ev({
        part: 'kubelet',
        who: `kubelet on ${n.name}`,
        text: `pod ${p.id}: waiting before trying ${p.image} again (ImagePullBackOff).`,
      })
    } else if (p.phase === 'Stopping') {
      c.pods = c.pods.filter((x) => x.id !== p.id)
      ev({
        part: 'kubelet',
        who: `kubelet on ${n.name}`,
        text: `pod ${p.id} stopped and removed.`,
      })
    }
  }

  // Service: the endpoints follow the ready pods.
  if (c.service) {
    const key = epKeyOf(c)
    if (key !== c0.epKey) {
      c.epKey = key
      c.epPending = true
      ev({
        part: 'controller',
        who: 'EndpointSlice controller',
        q: 'tell',
        text: `${SERVICE_NAME} now points at ${key ? key.split(',').length : 'no'} ready pod${key.split(',').length === 1 ? '' : 's'}.`,
      })
    } else if (c0.epPending) {
      c.epPending = false
      ev({
        part: 'proxy',
        who: 'kube-proxy',
        q: 'tell',
        text: 'updated the routing rules on every machine.',
      })
    }
  }

  // Nothing else to do: a machine that stays silent has its pods evicted after the grace period.
  let acted = c.log.length > before
  if (!acted) {
    for (const n of c.nodes) {
      const stuck = c.pods.filter((p) => p.node === n.name && p.phase !== 'Stopping' && !n.power)
      if (n.health === 'NotReady' && stuck.length && !n.power) {
        c.t = Math.max(c.t, n.since + EVICT_AFTER)
        stuck.forEach((p) => (p.phase = 'Stopping'))
        ev({
          part: 'controller',
          who: 'node controller',
          text: `${n.name} has been unreachable for ${EVICT_AFTER / 60} minutes. Its ${stuck.length} pod${stuck.length > 1 ? 's are' : ' is'} marked for deletion.`,
        })
        acted = true
        break
      }
    }
  }
  return { c, acted }
}

/** Run ticks until nothing is left to do. */
export function settle(c0: Cluster, limit = 200): Cluster {
  let c = c0
  for (let i = 0; i < limit; i++) {
    const r = tick(c)
    c = r.c
    if (!r.acted) break
  }
  return c
}

export function counts(c: Cluster) {
  const d = c.deploy
  const owned = c.pods.filter((p) => p.owned && p.phase !== 'Stopping')
  const running = owned.filter((p) => p.phase === 'Running' && p.ready)
  const machineAlive = (p: Pod) => {
    const n = c.nodes.find((x) => x.name === p.node)
    return !!n && n.power
  }
  return {
    wanted: d ? d.replicas : 0,
    existing: owned.length,
    running: running.length,
    /** Running pods that really are on a machine that is on. */
    truly: running.filter(machineAlive).length,
  }
}

// ---------------------------------------------------------------------------
// Text the figures show: manifests and kubectl output (shape follows real kubectl).
// ---------------------------------------------------------------------------

const STATUS_WORD: Record<Phase, string> = {
  Pending: 'Pending',
  Creating: 'ContainerCreating',
  Running: 'Running',
  PullError: 'ErrImagePull',
  Backoff: 'ImagePullBackOff',
  Stopping: 'Terminating',
}
export const statusWord = (p: Pod) => STATUS_WORD[p.phase]

export function age(seconds: number): string {
  const s = Math.max(0, Math.round(seconds))
  if (s < 120) return `${s}s`
  if (s < 7200) return `${Math.floor(s / 60)}m${s % 60 ? `${s % 60}s` : ''}`
  return `${Math.floor(s / 3600)}h`
}

/** Lay rows out in aligned columns, two spaces apart, like kubectl does. */
export function table(rows: string[][]): string {
  const w = rows[0].map((_, i) => Math.max(...rows.map((r) => r[i].length)))
  return rows.map((r) => r.map((cell, i) => (i === r.length - 1 ? cell : cell.padEnd(w[i] + 3))).join('')).join('\n')
}

/** `kubectl get pods -o wide` for the cluster. */
export function getPodsWide(c: Cluster): string {
  const rows = [['NAME', 'READY', 'STATUS', 'RESTARTS', 'AGE', 'IP', 'NODE', 'NOMINATED NODE', 'READINESS GATES']]
  if (!c.pods.length) return 'No resources found in default namespace.'
  for (const p of c.pods) {
    rows.push([
      podName(p),
      p.phase === 'Running' && p.ready ? '1/1' : '0/1',
      statusWord(p),
      '0',
      age(c.t - p.born),
      p.ip ?? '<none>',
      p.node ?? '<none>',
      '<none>',
      '<none>',
    ])
  }
  return table(rows)
}

/** Output of the commands the post teaches, for a pod that runs or one whose image cannot be pulled. */
export type Scene = 'running' | 'broken'

export const BROKEN_TAG = 'nginx:1.14.99'

export const CLUSTER_INFO = `Kubernetes control plane is running at https://127.0.0.1:6443
CoreDNS is running at https://127.0.0.1:6443/api/v1/namespaces/kube-system/services/kube-dns:dns/proxy

To further debug and diagnose cluster problems, use 'kubectl cluster-info dump'.`

export const NGINX_LOG = `127.0.0.1 - - [01/Jan/2027:03:04:05 +0000] "GET / HTTP/1.1" 200 612 "-" "curl/8.7.1" "-"`

export function sceneOutput(scene: Scene): Record<string, { out: string; kind?: 'err' }> {
  const ok = scene === 'running'
  return {
    'kubectl get pods -o wide': {
      out: table([
        ['NAME', 'READY', 'STATUS', 'RESTARTS', 'AGE', 'IP', 'NODE', 'NOMINATED NODE', 'READINESS GATES'],
        ok
          ? ['nginx', '1/1', 'Running', '0', '8m10s', '10.244.1.14', 'worker-1', '<none>', '<none>']
          : ['nginx', '0/1', 'ImagePullBackOff', '0', '2m3s', '10.244.1.15', 'worker-1', '<none>', '<none>'],
      ]),
    },
    'kubectl describe pod nginx': {
      out: ok
        ? `Name:             nginx
Node:             worker-1/192.168.5.15
Labels:           app=nginx
Status:           Running
IP:               10.244.1.14
Containers:
  nginx:
    Image:          nginx:1.14.2
    State:          Running
    Ready:          True
    Restart Count:  0
Events:
  Type    Reason     Age    From               Message
  ----    ------     ----   ----               -------
  Normal  Scheduled  8m10s  default-scheduler  Successfully assigned default/nginx to worker-1
  Normal  Pulling    8m9s   kubelet            Pulling image "nginx:1.14.2"
  Normal  Pulled     8m3s   kubelet            Successfully pulled image "nginx:1.14.2"
  Normal  Created    8m3s   kubelet            Created container nginx
  Normal  Started    8m2s   kubelet            Started container nginx`
        : `Name:             nginx
Node:             worker-1/192.168.5.15
Labels:           app=nginx
Status:           Pending
IP:               10.244.1.15
Containers:
  nginx:
    Image:          ${BROKEN_TAG}
    State:          Waiting
      Reason:       ImagePullBackOff
    Ready:          False
    Restart Count:  0
Events:
  Type     Reason     Age                From               Message
  ----     ------     ----               ----               -------
  Normal   Scheduled  2m3s               default-scheduler  Successfully assigned default/nginx to worker-1
  Normal   Pulling    41s (x4 over 2m)   kubelet            Pulling image "${BROKEN_TAG}"
  Warning  Failed     40s (x4 over 2m)   kubelet            Failed to pull image "${BROKEN_TAG}": rpc error: code = NotFound desc = failed to pull and unpack image "docker.io/library/${BROKEN_TAG}": docker.io/library/${BROKEN_TAG}: not found
  Warning  Failed     40s (x4 over 2m)   kubelet            Error: ErrImagePull
  Normal   BackOff    15s (x6 over 2m)   kubelet            Back-off pulling image "${BROKEN_TAG}"
  Warning  Failed     15s (x6 over 2m)   kubelet            Error: ImagePullBackOff`,
    },
    'kubectl logs nginx': ok
      ? { out: NGINX_LOG }
      : {
          out: `Error from server (BadRequest): container "nginx" in pod "nginx" is waiting to start: trying and failing to pull image`,
          kind: 'err',
        },
    'kubectl exec -it nginx -- /bin/bash': ok
      ? { out: 'root@nginx:/# ' }
      : {
          out: `error: unable to upgrade connection: container not found ("nginx")`,
          kind: 'err',
        },
    'kubectl delete pod nginx': { out: 'pod "nginx" deleted' },
    'kubectl cluster-info': { out: CLUSTER_INFO },
  }
}

export const GOALS: { id: string; label: string; cmd: string; why: string }[] = [
  {
    id: 'see',
    label: 'See what is running, and where',
    cmd: 'kubectl get pods -o wide',
    why: 'get lists objects. -o wide adds the pod’s IP and the machine it is on.',
  },
  {
    id: 'why',
    label: 'Find out why it will not start',
    cmd: 'kubectl describe pod nginx',
    why: 'describe prints the pod’s details and, at the bottom, its events: what the scheduler and kubelet did or tried.',
  },
  {
    id: 'logs',
    label: 'Read what the program printed',
    cmd: 'kubectl logs nginx',
    why: 'logs shows what the container wrote to its output.',
  },
  {
    id: 'inside',
    label: 'Run a command inside the container',
    cmd: 'kubectl exec -it nginx -- /bin/bash',
    why: 'exec runs a command in the container. -it attaches your keyboard and screen to it.',
  },
  {
    id: 'remove',
    label: 'Remove the pod',
    cmd: 'kubectl delete pod nginx',
    why: 'delete asks the API server to remove the object.',
  },
]
export const OTHER_COMMANDS = ['kubectl cluster-info']

// ---------------------------------------------------------------------------
// The four questions of the opening
// ---------------------------------------------------------------------------

export const NIGHT_QUESTIONS: {
  q: 'notice' | 'decide' | 'start' | 'tell'
  ask: string
  part: string
}[] = [
  {
    q: 'notice',
    ask: 'Who notices the machine is gone?',
    part: 'node controller',
  },
  {
    q: 'decide',
    ask: 'Who decides where the program runs now?',
    part: 'scheduler',
  },
  { q: 'start', ask: 'Who starts it there?', part: 'kubelet' },
  {
    q: 'tell',
    ask: 'Who tells everything else where it went?',
    part: 'EndpointSlice controller, kube-proxy',
  },
]
