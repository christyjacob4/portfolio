# Report: Optimizers story post

Written up from the builder's final message (the builder could not write this file itself).

## 1. What was built

7 acts, 36 questions, 23 figures, 7 folded code or maths blocks. The running example is a valley,
L = ½(x² + 100y²), start (−7, 0.9), 100 steps, paired with real training runs of the digit network
from "Deep Learning from First Principles" (`data-runs.ts`, `data-pixels.ts`, made by the scripts
in `training/`).

Acts: 1 The zigzag (`RatioLab`, `PathGuess`, `ValleyLab`); 2 Memory (`MomentumByHand`,
`MomentumLab`); 3 A step size per weight (`PixelSteps`, `AdamInside`, `BiasLab`, `RaceLab`,
`LrSweep`); 4 The bug in Adam (`DecayLab`); 5 What is being minimised (`LossLab`); 6 The step size
over time (`DrawSchedule`, `ScheduleRuns`, `WarmupRuns`); 7 The recipe (`RecipeLine`). Opening:
`TwoRuns`. Edge case: `WakeUp`.

## 2. Departures from the plan

The plan's accuracy ladder (93.6 / 97.4 / 97.6 / 97.8) did not reproduce, so the post tells what
was measured, and that changed the story:

- Act 3 shows that plain gradient descent and momentum, once their step size is tuned, nearly match
  Adam. What differs is the step size that works and how forgiving each is.
- Act 4 shows AdamW equal to Adam on this small network and explains why (a decay of 0.01 × 0.001
  per step is tiny). The general claim is credited to the AdamW paper.
- Act 6 shows a cosine schedule helping only at a larger peak step size (98.1% against 96.4% at
  a peak of 0.01).
- The loss act shows the push on the true class's score (50 times harder for cross-entropy than
  squared error at a probability of 1%).
- Act 3's two weights are real: a centre pixel and an edge pixel of the digit network, whose slopes
  are 251 times apart while Adam's steps are 1.3 times apart.

## 3. Facts

Measured with `training/train_optimizers.py` (PyTorch, MNIST, the 784-128-10 network, batch 64,
5 epochs, seeds 0, 1, 2; seed 0 is the first post's starting weights). Test accuracy:

- SGD 0.01: 91.4, 91.6, 91.5 (seed 0 reproduces the first post exactly).
- SGD with momentum 0.9: 96.6, 96.6, 96.7.
- Adam 0.001: 97.3, 97.3, 97.4. AdamW 0.001: 97.3, 97.2, 97.4.
- AdamW 0.001 with cosine: 97.0, 96.8, 97.0.
- Step-size sweeps: SGD best at 0.3 (97.4); momentum best at 0.03 (97.4); Adam best at 0.001
  (97.3); Adam at 0.1 scores 71%.
- AdamW at peak 0.01: constant 96.2 to 96.6; cosine 98.0 to 98.2; warm-up plus cosine 98.1.
- Adam at 0.1, first 20 steps: average batch loss 5.3 without warm-up, 1.5 with a 300-step warm-up.

The from-scratch Adam listing agrees with `torch.optim.Adam` to 1.5e-8 over 50 steps.

Checked against the papers: the LLaMA recipe (Touvron et al., arXiv 2302.13971: AdamW, betas 0.9
and 0.95, cosine to 10%, weight decay 0.1, clip 1.0, 2,000 warm-up steps); Vaswani et al. 2017
(linear warm-up for 4,000 steps, then inverse square root); AdamW and SGDR (Loshchilov and
Hutter); RAdam, Lion, Sophia and LAMB from their abstracts.

Corrected (old → new):

- The accuracy ladder 93.6 / 97.4 / 97.6 / 97.8 → 91.4 / 97.3 / 97.3 / 97.0 as measured.
- "Warm-up plus cosine became standard with Vaswani et al." → Vaswani used warm-up then inverse
  square root; cosine comes from SGDR.
- "AdamW improved generalization noticeably" → not seen on this network; said so, with the reason.
- Dropped as unverifiable: "cross-entropy pairs well with Adam, MSE with SGD"; "GPT and BERT use
  AdamW"; "mixed precision halves memory and doubles throughput"; a stated reason for beta2 = 0.95;
  "Adam finds the shortest path".

Not verified: Polyak 1964, Sutskever 2013, Kingma and Ba 2015 and Micikevicius 2018 are cited from
memory. Differences of about 0.1 between Adam, AdamW and seeds are inside noise. The warm-up plus
cosine runs at peaks 0.001 and 0.003 are one seed each, and the figure says so.

## 4. Checks

`story-lint`: 0 fail, 0 warn. `story-check`: clean on the checks that existed when the post was
built; the newer contrast check is handled in the UI pass. Build passes. 24 tests pass.

## 5. Looked at by eye, and not satisfied with

Every figure at 1440 and 390. Not satisfied: the `PathGuess` thumbnails are small on phones; the
Adam path on the valley is a smooth wave, less dramatic than planned but honest; `DrawSchedule`'s
arrow-key drawing was not tested by keyboard; no full read-through after the last edits.

## 6. For the shared system

`.prose table { min-width: 600px }` leaks into figures (tables were rebuilt from divs); a
reusable responsive line chart is in `Chart.tsx`.
- optimizers: the closing passage quoted training accuracies (99.6%, 98.0%) that are not in the recorded runs; the reviewer replaced it with a bridge that makes no numeric claim.
