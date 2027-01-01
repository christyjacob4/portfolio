# Report: Flash Attention story post

Written up from the builder's final message (the builder could not write this file itself).

## 1. What was built

6 acts, 32 questions, 13 figures, 5 code listings (four folded). The running example is the row of
the word *it* in "The animal didn’t cross the street because it": eight scores in two blocks of
four, with made-up values labelled as made up. GPU numbers come only from Dao et al. (2022).

Acts: 1 The grid that does not fit (`MatrixSize`); 2 Near memory and far memory (`MemoryLevels`,
`TripsTimeline`); 3 Tiles (`TileWindow`, `TileBudget`); 4 A softmax in pieces (`RunningSoftmax`,
`SoftmaxPlayground`); 5 The kernel (`KernelWalk`); 6 Same answer, far less memory
(`MemoryVsLength`, `PaperResults`, `Versions`). Opening: `ProfileCompare`. Edge case:
`GrowthByDoubling`.

## 2. Departures from the plan

- In Act 2 only the trips to memory are drawn to scale (bytes ÷ the paper's 1.5 TB/s); arithmetic
  segments are labelled not to scale, because the paper gives no arithmetic time.
- The plan said memory "stays nearly flat". The paper says it grows linearly, so the post says so.
- Added `TileBudget`, `SoftmaxPlayground`, `GrowthByDoubling`, and a question on the mistake
  "softmax each block, then add the outputs".

## 3. Facts

Read: the Flash Attention paper (arXiv 2205.14135), the FlashAttention-2 paper (2307.08691), the
abstracts of FlashAttention-3 (2407.08608) and the online-softmax paper (1805.02867), and the
PyTorch `scaled_dot_product_attention` documentation.

Corrected (old → new):

- "SRAM: about 20 MB per streaming multiprocessor" → 192 KB in each of 108 multiprocessors, about
  20 MB in all (paper section 2.1 and Figure 1).
- SRAM expanded as "Shared Memory" → static RAM, on the chip.
- The Triton kernel in the old post computed a softmax per tile and added the outputs, which is
  wrong: a NumPy emulation on random data differs from the reference by 2.26, against 5.6e-16 for
  the corrected loop. The listing is rewritten with a running maximum, sum and output. The old
  `online_softmax_step` listing was correct and is unchanged.
- "Memory footprint stays nearly flat" → grows in line with the length (Theorem 1).
- "2 to 4× faster" → the paper's own figures with their settings: 7.6× for attention alone on GPT-2;
  up to 3× at lengths 128 to 2K; GPT-2 small 9.5 to 2.7 days and GPT-2 medium 21.0 to 6.9 days on
  8 A100s; long-range arena 2.4×; BERT-large 20.0 to 17.4 minutes.
- FlashAttention-3 is described from its abstract (1.5 to 2× faster than version 2, 75% of peak).
- "Unlock million-token context windows": dropped. The edge case states that the arithmetic is
  still quadratic.
- The benchmark script had no recorded output: no milliseconds are printed.

Not verified: the Triton kernel was not run (no GPU; only its loop logic was checked in NumPy);
"12 heads, as in GPT-2 small" is general knowledge; two statements are reasoning, not sourced (that
the softmax step mostly waits on memory, and that many query blocks can run at once).

## 4. Checks

`story-lint`: 0 fail, 0 warn. `story-check`: 0 fail, 0 warn. Build passes. Lint clean in this
post's files. 24 tests pass.

## 5. Looked at by eye, and not satisfied with

Every figure and every step of the four stepped figures at 1440 and 390. Not satisfied: at
360 × 640 the sticky figures of Acts 3, 4 and 5 are clipped by a few pixels; in `TripsTimeline`
two steps are too short to see on the ruler; `KernelWalk` is the plainest figure.

## 6. For the shared system

Prose list styles leak into figures; a sticky figure that is a few pixels too tall on a phone is
cut off silently (a check for this has since been added to `story-check`); under `npm run dev`
the stepped figures did not advance in headless Chromium, while the static build works.
