# Kubernetes: Zero to One

Source: `src/app/blog/posts/kubernetes.mdx` (1,300 words, 1 Mermaid diagram). Standalone.
Unpublished (`published: false`): keep it unpublished.
Assumes: what a container is, at the level of "a packaged program that runs the same anywhere".

## The story

**Opening puzzle.** Your program runs in a container on one machine. At 3 a.m. the machine dies. "Who
notices? Who decides where the program should run now? Who starts it there, and who tells everything
that was talking to it where it went?" Four questions, and the reader is asked to guess which of them
need a human. In Kubernetes none do, and each answer is a different component.

**Running example.** A small cluster the reader can poke: three machines and one web app that should
always have three copies running. The same cluster appears in every figure. The reader breaks it and
watches it repair itself.

**Through-line.** One idea carries the post: you do not tell Kubernetes what to do, you tell it what
should be true, and loops keep making it true. The control plane is introduced as the cast that does
this (one job each), then one request is followed through all of them, then the reader writes what
should be true (a Pod, then a Deployment, then a Service) and tests it by breaking things.

## Skill map

| # | Skill (the reader can...) | Old section |
|---|---|---|
| 1 | Explain "desired state" and the loop that enforces it | What is Kubernetes? |
| 2 | Name each control-plane part and its one job | Control Plane Components |
| 3 | Name what runs on every machine and its one job | Data Plane Components, Key Interfaces |
| 4 | Trace `kubectl apply` from the command line to a running container | System Architecture |
| 5 | Read and write a Pod manifest and use the core `kubectl` commands | kubectl, Creating Your First Pod |
| 6 | Predict what a Deployment does when a pod or a machine dies | Deployments |
| 7 | Say why pods need a Service in front of them | Services |

## Where are you starting? (diagnostic)
1. (easy, skill 1) You ask for three copies and one crashes. What should happen with no one awake? *A
   new one is started / an alert is sent / nothing.*
2. (medium, skill 2) Which part of the cluster decides *which machine* a new pod runs on? *The scheduler
   / the kubelet / the API server.*
3. (hard, skill 4) Where is the cluster's record of what should exist kept? *etcd, reached only through
   the API server / on each machine / in kubectl.*
4. (hard, skill 7) A pod is replaced after a crash. Does the new one have the same IP address? *No /
   yes.* So how do other programs find it?

## Acts

### Act 1. Say what should be true (skill 1)
- **Predict.** The opening. Then the running cluster with "3 copies" set. The reader deletes one. Before
  it plays: what happens next, and who did it?
- **Figure.** New: the reconcile loop as a dial with two needles, wanted and actual, and a hand that
  moves the second toward the first. A thermostat. The cluster figure sits beside it.
- **Are you sure?** "Kubernetes restarts things when they crash." (It does not react to the crash as an
  event. It notices that actual no longer equals wanted. That is why it also works after a machine
  disappears with no goodbye.)

### Act 2. The cast (skills 2 and 3)
- **Exercise.** The old post's Mermaid diagram rebuilt as an interactive map: API server, etcd,
  scheduler, controller manager; on each machine the kubelet, kube-proxy and the container runtime. The
  four opening questions are shown as cards; the reader drags each onto the part that answers it.
- **Tell.** One sentence per part, from the old post. The interfaces (CRI, CNI, CSI) as "the sockets
  where other people's software plugs in", folded.
- **Find the flaw.** "The scheduler starts the container." (It only writes down which machine; that
  machine's kubelet does the starting.)

### Act 3. Follow one request (skill 4)
- **Figure.** The centrepiece: a scroll-stepped sequence on the Act 2 map. `kubectl apply` → the API
  server checks and records it in etcd → the controller sees fewer pods than wanted and creates pod
  records → the scheduler sees pods with no machine and picks one → that machine's kubelet sees a pod
  assigned to it and asks the runtime to start it → status flows back.
- **Predict.** At each step the reader clicks which part acts next.
- **Callback (skill 1).** Every arrow in this sequence is the same loop from Act 1. Which two things is
  each part comparing?
- **Explain why.** No part talks to another directly; they all watch the API server. Why is that easier
  to keep working?

### Act 4. Your first pod (skill 5)
- **Exercise.** The old post's manifest with three blanks (image, port, label). The reader fills them
  and "applies" to the simulated cluster. Then the old post's five commands as a small terminal: for each
  goal (see what is running, find out why it will not start, read its logs, run a command inside it,
  remove it) the reader picks the command, and the terminal shows the kind of output it gives.
- **Predict.** Delete the pod. Does it come back? (No. A bare pod has nothing wanting it. This sets up
  the next act.)

### Act 5. Deployments (skill 6)
- **Exercise.** The Deployment manifest from the old post applied to the cluster, three copies. The
  reader breaks things in order and predicts each result first: delete a pod; switch off a machine;
  change the image version (pods are replaced a few at a time); set copies to 5.
- **Connect.** Which part from Act 2 is doing this? (A controller, comparing wanted with actual.)

### Act 6. Services (skill 7)
- **Predict.** A second program is calling the web app by one pod's IP. The reader deletes that pod.
  What does the caller see?
- **Figure.** New: a Service as one steady name and address in front of whichever pods carry the right
  label; pods come and go behind it and the caller's line never moves. The reader changes a pod's label
  and watches it drop out.
- **Close.** The 3 a.m. machine again, replayed with every part labelled. Then the old post's next
  steps.

## Callbacks
Act 3 tests skill 1. Act 4 tests skill 4 (which part rejected a bad manifest?). Act 5 tests skills 2
and 4. Act 6 tests skill 5 (labels).

## Edge case (level 5)
The control plane itself goes down for ten minutes. What happens to the pods that are already running?
What cannot happen during those ten minutes?

## Check yourself (final)
One per skill, then the integrative problem: "I applied my Deployment and `kubectl get pods` shows three
pods stuck in Pending." Using the sequence from Act 3, which step did not happen, which part is
responsible, and which command would tell you why?

## Figures: keep, rebuild, new
- Rebuild: the Mermaid architecture diagram as the interactive map and sequence.
- New: the breakable cluster (shared by Acts 1, 4, 5, 6), the two-needle loop, the terminal, the Service
  view.

## Honesty notes
The cluster and terminal are simulations written for the post. Label them, and make the simulated
output match the shape of real `kubectl` output for the same situation. Commands and manifests come
from the old post; check each against current Kubernetes documentation since the post is from 2025.
