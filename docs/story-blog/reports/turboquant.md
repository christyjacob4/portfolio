# Report: TurboQuant story post

Written up from the builder's final message (the builder could not write this file itself).

## 1. What was built

7 acts, 37 questions, 17 figures, 9 folded blocks, 8 code listings. Running example data in
`example.ts`, the arithmetic in `math.ts`, the many-keys simulation in `sim.ts`.

| Act | Skill | Figures (one job each) |
|---|---|---|
| 1 What has to survive | problem | `CacheBill` (cache against weights), `ScoreIsASum` (a score is a sum of 128 contributions), `PipelineMap` (the three steps; reused small in Acts 2, 3, 5, 6) |
| 2 Scramble first | rotation | `SnapDemo` (the running key on 8 levels, rotated or not), `RotateDial` (a 2-D rotation keeps lengths and the dot product), `SameBell` (4 keys, 3 rotations, histograms before and after) |
| 3 Where to put the levels | levels | `PlaceLevels` (drag 8 levels, live error), `LloydLoop` (assign and move, 3 starts) |
| 4 How good is that | guarantee | `DistortionChart` (error against bits with the paper's floor and ceiling) |
| 5 The lean | bias | `TwoEstimators` (toy), `ScoreScatter` (300 keys), `RunningTotal` (10 to 10,000 keys), `SoftmaxShrink` |
| 6 One bit to straighten it | correction | `SignsTwoD` (random directions in the plane), `CorrectionSpread` (300 random draws) |
| 7 The whole thing | pipeline | `PipelineLive` (stepped, the running key through every step), `PaperResults` (the paper's tables) |

Edge case: is the rotation matrix stored per key? Check yourself: 10 questions.

## 2. Departures from the plan

- Act 1's prediction asks what must survive; the cache size is a numeric question using the KV
  caching post's formula with grouped-query attention.
- Act 2 adds `SameBell`; the old dimension slider is dropped (not in the paper).
- Act 3: evenly spaced levels are only 8.4% worse than the best at 3 bits (21.5% at 4 bits, nearly
  equal at 2), so the exercise uses 8 levels from a poor start and says how close even spacing is.
- Act 4: the old stated gap is replaced by the paper's own floor and ceiling plus a measured curve.
- Act 5: the lean is shown as a measured shrink factor, 1 minus the squared error (2/π at 1 bit in
  the paper).
- Removed: the practical tips, the "community implementations skip QJL" caveat, the H100 8× claim.

## 3. Facts

The builder read the full paper (arXiv 2504.19874) and the abstracts of two later notes. The
reviewer separately fetched all three arXiv abstract pages and confirmed titles, authors, dates and
the claims the post attributes to them. The ICLR 2026 poster was found at
iclr.cc/virtual/2026/poster/10006985; the arXiv page names no venue.

Confirmed against the paper: the method (random rotation, Lloyd-Max per coordinate, a 1-bit QJL
step on the residual); errors 0.36, 0.117, 0.03, 0.009 at 1 to 4 bits (the builder's Lloyd-Max run
gives 0.363, 0.1175, 0.0345, 0.0095); floor 4^-b and ceiling (√3·π/2)·4^-b, about 2.72; the 2/π
bias at 1 bit; the LongBench averages, needle recalls at 4× compression, and quantisation times.
Llama 3.1 8B: 32 layers, 8 key/value heads, head size 128, so 131,072 bytes per token; 4 GB at
32,768 tokens, 16 GB at 131,072, 128 GB for 8 users (1 GB = 1,024³ bytes, as in the KV post).

Corrected (old → new):

- "March 2026" → posted to arXiv 28 April 2025; ICLR 2026 poster.
- Cache sizes "4.3, 17, 140 GB" → 4, 16, 128 GB in the KV post's units.
- "√(3π)/2 ≈ 2.72" → the constant is (√3·π)/2 ≈ 2.72; √(3π)/2 is 1.53.
- "0.009 means under 1% error per coordinate" → it is the whole vector's squared error as a share
  of its squared length, about 10% in length.
- "Stage 1 is PolarQuant" → it is TurboQuant_mse; PolarQuant is a separate baseline in the paper.
- "3 bits without visible degradation" → the paper says neutral at 3.5 bits, marginal loss at 2.5.
- Benchmark table: "needle 0.993 at 2.5 bits" and the Overhead column are not in the paper and are
  dropped; the needle numbers are for 4× compression.
- Speed table: the old post put the d=3072 figures under d=1536. Paper: d=1536 0.0013 / 239.75 /
  2,267.59 and d=3072 0.0021 / 494.42 / 3,957.19 seconds (TurboQuant / PQ / RaBitQ).
- The H100 8× speed-up is not in the paper: removed.
- Test output "MSE 0.000847, cos 0.999153" → running the listing prints 0.013490 and 0.979204
  (with `use_qjl=False`: 0.002740 and 0.995048, which the post now uses).
- The `TurboQuantMSE` listing called a function that did not exist; it now calls
  `compute_lloyd_max(dim, bits)`.
- Rotation matrix at d=4096: "64M floats (256 MB)" → 16.8M floats, 64 MB.
- "Zero memory overhead" → no scale or zero point per block, but two lengths are stored per key
  (416 bits against 2,048 for the running key, 4.9× smaller).

Added: the post notes, with attribution and without judging, that Gao et al. (arXiv 2604.19528)
could not reproduce some of the paper's runtime and recall results and found RaBitQ at least as
good in most settings, and that Ben-Basat et al. (arXiv 2604.18555) show the rotate-then-Lloyd-Max
step is a special case of the earlier DRIVE and EDEN schemes.

The builder's own derivation, checked by simulation and not a claim of the paper: the rounded
score shrinks on average by 1 minus the squared error, and keys that share one set of random
directions share its error, so the running-total figure draws fresh directions per key and says so.

Left out because it could not be verified: "community implementations skip QJL"; the practical
tips; "runs on consumer hardware"; the `pip install turboquant` package (the listing is kept and
labelled a sketch); "KIVI and KVQuant need per-block calibration" (the paper calls KIVI
tuning-free).

The owner's branch `feat/turboquant-blog-post` (Manim animations) exists and was not used.

## 4. Checks

`story-lint`: 0 fail, 1 warn (the last act does not end on a question for a next act).
`story-check`: 0 fail, 0 warn. Build passes. Lint clean in this post's files. 24 tests pass.

## 5. Looked at by eye, and not satisfied with

Every figure at 1440 and 390; the stepped figure at all 5 steps. Not fully satisfied: `SnapDemo` is
dense; `ScoreScatter` is two tall plots on a phone; `SignsTwoD`'s left panel is small on desktop;
Act 7 is long; `RunningTotal` computes 10,000 keys in the browser and was not timed on a phone.

## 6. For the shared system

A log scale for `Slider`; a stepped-figure height check at phone size in `story-check`; local
pieces others may want (`CoordBars`, `Histogram`, a draggable handle plot, seeded rotation and
Lloyd-Max in `math.ts`).
