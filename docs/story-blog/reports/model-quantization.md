# Report: Model Quantization story post

Written up from the builder's final message (the builder could not write this file itself).

## 1. What was built

An opening, a 4-question diagnostic, 8 acts, folded reference sections, one edge case and Check
yourself (11 questions): 41 questions, 12 code listings (all folded), 20 figure components. The
running example is one row of 8 made-up weights, and the same row with one weight replaced by 6.0.

Acts: 1 The arithmetic (`MemoryCalc`); 2 What bits buy (`BitFlipper`, `FormatBits`,
`SixteenPlaces`); 3 Snap to a grid (`HandRow`, `SnapToGrid`, `ZeroPoint`, `ErrorsAdd`); 4 The
outlier (`SplitRow`, `GroupCost`, `ClipSearch`); 5 Training through a staircase (`Staircase`,
`TrainOnStaircase`); 6 Repaying the error (`RepayLayer`, GPTQ on 3 weights by hand); 7 Not all
weights are equal (`ProtectColumn`, `Scoreboard`); 8 What to actually do (`ChooseForMe`,
`GgufBits`). Edge case: `BitsVsDamage`. Opening: `TryBits`.

## 2. Departures from the plan

- Clipping the running row never pays, so `ClipSearch` uses 128 made-up weights with two outliers.
  The gain is modest (2.50 to 2.09) and the text says so.
- The old perplexity curves had no source. `Scoreboard` shows only Table 4 of the AWQ paper (Lin et
  al., 2023): rounding, GPTQ and AWQ at 4 and 3 bits for Llama 2 7B and LLaMA 7B. There is no curve
  below 3 bits.
- Act 6 uses a button stepper because one step has sliders. Act 8 opens on a matching question.

## 3. Facts

Checked against sources fetched in the session: the AWQ paper (Table 4, 0.1% to 1% salient
weights, the grid search, group size 128); the abstracts of GPTQ, QLoRA, LLM.int8(), Optimal Brain
Compression, SmoothQuant, BitNet b1.58, QuIP and SparseGPT; llama.cpp pull request 1684 (the
Q4_K_M mix and block layouts); the OCP FP4 values. Everything about the running row, the GPTQ toy,
the AWQ toy and bits per weight of the GGUF block types is computed.

Corrected (old → new):

1. The perplexity chart was "approximate data inspired by published benchmarks" → AWQ Table 4:
   Llama 2 7B FP16 5.47; 4-bit 5.73 / 5.69 / 5.60; 3-bit 6.66 / 6.43 / 6.24 (rounding / GPTQ /
   AWQ). LLaMA 7B FP16 5.68; 4-bit 5.96 / 6.22 / 5.78; 3-bit 7.01 / 8.81 / 6.35.
2. "At 4 bits GPTQ and AWQ are within 2 to 3% of FP16" → on Llama 2 7B GPTQ is +4.0% and AWQ +2.4%;
   on LLaMA 7B GPTQ is +9.5%.
3. The GPTQ/AWQ comparison rows for speed, quality and hardware had no source: dropped.
4. The llama.cpp table of perplexities and sizes had no source: dropped. Bits per weight now come
   from the block layouts (Q4_0 4.5, Q8_0 8.5, Q4_K 4.5, Q5_K 5.5, Q6_K 6.5625, Q3_K 3.4375,
   Q2_K 2.625).
5. "K-quants give attention layers more bits" → Q4_K_M uses Q6_K for half of the attention-value
   and `feed_forward.w2` tensors and Q4_K for the rest.
6. "Per-group overhead about 1.6% ... = 3.1%" contradicted itself → 16 ÷ 128 = 0.125 bits, 3.1%.
7. "GPTQ processes a 7B model in about 4 hours" → the paper says a 175B model in about four GPU hours.
8. Impossible memory claims dropped: 70B on one 24 GB card at 4 bits (it is 35 GB); Mixtral on one
   24 GB card at Q4 (about 26 GB); "4× A100 for 140 GB". Speed and price claims dropped.
9. Double quantisation: "saves about 0.4 bits" → 0.5 to 0.127 bits a weight.
10. The QLoRA listing's printed trainable-parameter count did not match its code → 16,777,216.
11. AWQ: "1 to 3% of channels", "α typically 0.5" → 0.1% to 1% of weights, grid search over 0 to 1.
12. BitNet b1.58 "uses the sign function" (it uses absmean ternary): dropped. SparseGPT "8 to 16×":
    dropped. QuIP "lattice-based" → random orthogonal matrices with adaptive rounding.

Not verified: "llama.cpp was released in March 2023 by Georgi Gerganov"; the card memory sizes;
that vLLM serves AWQ and GPTQ checkpoints; the loose statement that generation is often limited
by memory bandwidth.

## 4. Checks

`story-lint`: 0 fail, 0 warn. `story-check`: 0 fail, 0 warn. Build passes. Lint clean in this
post's files. 24 tests pass.

## 5. Looked at by eye, and not satisfied with

Every figure at 1440 and 390, every step of the stepped figures, all five steps of `RepayLayer`.
Not satisfied: the opening figure starts at 16 bits, where nothing is visible until the reader
switches; the clipping curve's dip is shallow; on phones the stored-and-read-back column is dense;
Act 8 ends with a long closing paragraph and no closing figure.

## 6. For the shared system

Questions have no id in the page; an SVG sized by `useWidth` inside a grid can grow its container
(use `overflow: hidden; min-width: 0` and `width="100%"` with a viewBox); `walk.mjs` does not
screenshot `<Stepper>` figures; a reset class for lists inside figures would help.
