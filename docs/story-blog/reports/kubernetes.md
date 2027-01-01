# Report: "Kubernetes: Zero to One" (story version)

## 1. What I built

Seven acts, a diagnostic of four questions, one edge case, Check yourself (nine questions), 36 questions in all, 13 figures, 9 code listings (all from the old post, folded or open in `<Deep>`).

Acts, each with one skill: 1 Say what should be true (desired-state), 2 The deciders (control-plane), 3 The hands on every machine (node-parts), 4 Follow one request (trace), 5 Your first pod (manifest), 6 Deployments (deployments), 7 Services (services).

Figures (`src/components/blog/story/kubernetes/`), one job each:
- `NightShift`: the opening. Switch a machine off; four questions (who notices, decides, starts, tells) fill in with the part that answered.
- `BreakIt`: Act 1. Wanted vs actual numbers, delete a pod, watch the controllers close the gap with a log.
- `LoopDial`: Act 1. The same loop for a thermostat and for a cluster: look, compare, act.
- `MapExplorer` (control / node): Acts 2 and 3. The parts as a map; click one to read its one job.
- `MapPick`, `TracePick`: the same map as the target of "which part?" questions.
- `Trace`: Act 4, scroll steps. One `kubectl apply` through every part; what etcd holds at each step; wanted vs actual.
- `PodEditor`: Act 5. Fill three blanks in a Pod manifest, apply, read the real-shaped error or status.
- `KubectlTerminal`: Act 5. Pick a goal and a command; output for a working pod or one stuck in ImagePullBackOff.
- `BarePodLab`: Act 5. Delete a pod nothing wants; it stays gone.
- `DeployLab`: Act 6. Delete a pod, switch off a machine, change the image, set replicas; live ReplicaSet rows; rolling update 25%/25%; a bad tag stalls a rollout.
- `ServiceLab`: Act 7. Caller using a pod IP vs the Service; delete or relabel a pod.
- `NightReplay`: Act 7, scroll steps. The opening replayed with every part named.
The simulation lives in `example.ts` (one tick = every controller acts once on the same snapshot). All figures and both prose and numbers read from it. Every cluster and terminal is labelled simulated.

## 2. Departures from the plan

- Seven acts, not six: the plan's Act 2 teaches two skills (control plane, node parts). The config wants one skill per act, so it is split into "The deciders" and "The hands on every machine". The four opening questions become a Match at the end of Act 3.
- Act 2's card-drag exercise is a `Match` (Act 3) plus a click-the-part `Pick` (Act 2). Act 3 opens with the plan's find-the-flaw ("the scheduler starts the container").
- Act 4 opens with a `Sort` (order the steps) and then two `Pick` questions ("which part acts next") after the steps, instead of a click at each step.
- Act 5: the command terminal is "pick a goal, then a command" and every command runs; a note says whether it fits the goal. The delete-a-bare-pod prediction comes after the manifest work.
- Added: live ReplicaSet rows in `DeployLab` (makes Deployment, ReplicaSet, pod visible), a stalled-rollout case (tag 1.16.99), and the fact that a machine loss takes about six minutes to repair by default (50 s + 5 min). The opening says two answers are slow on purpose.
- The control-plane-down edge case explanation mentions that a kubelet can restart a crashed container in place.
- The post is unpublished and stays so (see the last line of section 4).

## 3. Facts

Checked against kubernetes.io:
- Components page (overview/components): one-line jobs for API server, etcd, scheduler, controller manager, cloud controller manager (optional), kubelet, kube-proxy (optional), runtime.
- Controllers page: control loop, desired vs current state, thermostat analogy, controllers act through the API server.
- Deployment page: the `nginx-deployment` manifest with `nginx:1.14.2`, RollingUpdate default maxSurge 25% and maxUnavailable 25%, new ReplicaSet per template change, old ReplicaSet scaled to 0 for rollback, pod names carry a template hash.
- Service page: ClusterIP is the default, selector, port vs targetPort, EndpointSlices recommended and Endpoints marked deprecated.
- Pod page: the nginx Pod example, bare pods do not self-heal, replacement pod is a new pod with a new IP.
- Taints page: default toleration of 300 s for not-ready and unreachable. kube-controller-manager reference: `--node-monitor-grace-period` default 50 s.
- kubectl quick reference: `get pods -o wide`, `describe pods`, `logs`, `exec` (`-it` is the short form of `--stdin --tty`), `delete pod`, `scale --replicas`, `set image`, `port-forward`.
- Dockershim: deprecated v1.20, removed v1.24.

Corrected in the old post (the reader sees only the new text):
- Old: "Docker ... requires dockershim ... deprecated from the core Kubernetes code since v1.24". New: dockershim deprecated in v1.20 and removed in v1.24 (Kubernetes dockershim FAQ and release history).
- Old controller list: Node, Replication, Endpoints, "Service Account & Token". New: node, Deployment and ReplicaSet, EndpointSlice, ServiceAccount controllers (Replication Controller is the legacy object; Endpoints is being replaced by EndpointSlices).
- Old: control plane "typically with a minimum of three nodes". New: "often three" (a common choice, not a rule).
- Listings: the old `kubectl apply` command and its output were in one block; they are now split. All listings are kept, including the old `get pods -o wide` sample (plain output, not claimed as recorded).

Could not fully verify (stated plainly or left soft in the text):
- The components page I fetched does not list the individual controllers of the controller manager, so the named examples (node, Deployment, ReplicaSet, EndpointSlice, ServiceAccount) come from my knowledge of kube-controller-manager, not a quoted page.
- The rounding rule (maxSurge rounded up, maxUnavailable rounded down) is applied in the simulation and the text; the fetched Deployment page confirmed the 25% defaults but the part with rounding was not in the text I received.
- "Endpoints deprecated" was seen on the Service page index and the v1.33 blog title; I did not quote the article, so the post gives no version number for it.
- The exact wording of simulated kubectl output (describe events, `logs` error, `exec` error, cluster-info) follows the well-known shape of real output, but I did not run any kubectl (as instructed). The nginx log line and all names, IPs and times are made up and labelled simulated.
- The fifty-second figure is the default of a single flag and can be changed; the text says "default" and "about".

## 4. Final tool output

story-lint:
```
0 fail, 0 warn
info  7 acts, 36 questions (4 diagnostic, 9 in Check yourself), 12 figures, 4 folded blocks, 9 code listings, 1018 lines
```
story-check (1440, 1280, 768, 390, 360, JS off, reduced motion):
```
info  7 acts, 36 questions, 12 figures, 2 stepped figures, 6132 words, page height 39024px at 1440
0 fail, 0 warn
```
build: `npm run build` succeeds (static export, /blog/kubernetes generated while `published: true`).
lint: `npm run lint` 0 errors, 35 warnings, all in files I do not own; `eslint` on my folder and config: clean.
test:story: pass 24, fail 0.
Last step: `published: false` restored in `src/app/blog/posts/kubernetes.mdx` after these runs, as asked.

## 5. What I looked at by eye

At 1440 and 390: the opening figure before and after switching a machine off; Act 1 cluster and dial; the map (explorer, pick, Trace steps 1 to 7, NightReplay); the pod editor with an error and with a bad tag; the terminal in both scenes; bare pod; Deployment lab after image change, stalled rollout, with ReplicaSet rows; Service lab before and after deleting a pod. Also a wrong answer then a right one for Choice, NumberAnswer, Pick and Sort, and the initial state of Match. Steps figures are about 295px high at 360x740, inside the phone limit.

Not satisfied or not checked:
- Match: I only looked at its initial state, not a wrong-then-right drag.
- The Estimate and Stepper components are not used. Keyboard-only and real touch testing were not done beyond the automated checks.
- The map is boxes and a list in HTML, with no drawn arrows between parts: the hub idea is carried by the words "every part below talks only to the API server". A drawn line per part would read faster.
- On a phone the scroll-step figures hide the short one-line notes under each part and the flow sentence, to fit; the step text carries them.
- Describe output in the terminal keeps the long failure line, which wraps.

## 6. For the shared system

- `Steps` on a phone: a figure taller than about 440px is clipped with no warning. A dev-mode console warning would help authors.
- `Match` and the questions that accept `skills` work, but `story-lint` only reads `skills=` on tags it lists; fine here.
- Built locally and worth sharing: a tick-based simulation pattern (`useSim`: one hop per tick, jumps to the end under reduced motion), a "Terminal" that says it is simulated, a wrapping `Chips` row, and a parts-map with pick and step modes. The Chips row is a copy of the Postgres post's.
