# LoRA story post: report

## 1. What was built
Post: `src/app/blog/posts/lora.mdx` (layout: story), skills in `src/lib/story/posts/lora.ts`, figures in `src/components/blog/story/lora/` (example.ts holds every number).
Structure: opening puzzle, 4-question diagnostic, 8 acts, a folded Reference section, one edge case, Check yourself (10 skill questions plus integrative plus explain-it). 37 questions, 12 code listings all kept (folded in Deep).

Acts (skill id): 1 The bill (bill), 2 Simple matrices (rank), 3 The bet (bet), 4 Two thin matrices (thin), 5 Starting from nothing (init), 6 Where, and how thin (where), 7 On a 4-bit model (qlora), 8 Folding it back (merge).

Figures (name: job):
- TrainedShare: a thousand squares, each a thousandth of Llama-2-7B; full fine-tuning vs LoRA vs folded in (opens and closes the post).
- MemoryBill (stepped): the 84 GB bill built line by line, then ten full copies.
- WhichGrid (Pick), RankBuilder (stepped): spot and build a rank-1 grid from column times row; cost per layer; full rank.
- ZerosVsRank: dense rank 1 against near-empty rank 6.
- CompressPicture: live SVD of a 32x32 picture, drag layers kept, energy kept.
- RankSweep: GPT-3 accuracy vs rank (Hu et al. table 6), with noise bar drawn to scale.
- ThinMatrices: W, B, A drawn to scale at 4,096, drag r, live count. Shares r with the text Scrub.
- ForwardPass (stepped): two lanes, frozen path and the r-number bottleneck.
- ThreeStarts: a one-number adapter trained live from three starts (gradients, curve).
- ScaleKnob: alpha/r under three conventions.
- BudgetBars: table 5 (same 18M numbers, different matrices).
- BlockPicker: click the seven matrices of a Llama block, choose r, live count.
- MemoryCompare: full / LoRA / QLoRA memory at 7B and 65B computed from real shapes.
- FourBit (stepped): NF4 vs even levels, one block quantised cell by cell, double quantisation bits, gradient through 4-bit.
- MergeByHand: click any cell of W, (alpha/r)BA, merged; arithmetic shown.
- AdapterSwitcher, AdapterMix: one base with swappable adapters; two adapters added with weights.
- Reference: PeftCounts (log bars), SymptomLookup, ChooseMethod.

Question kinds used: Choice (predict, explain, flaw, sure, apply, connect-free), Estimate (2), NumberAnswer (6), Pick (1), Match (1), multi-select (1).

## 2. Departures from the plan
- Act 1: stepped bar instead of reader-assembled; the reader's prediction is an Estimate before it.
- Act 3: the plan's "guess how many of 4,096 directions" needs a real trained ΔW, which I do not have. The prediction is instead on the paper's rank-1 vs rank-64 result; figure uses the paper's real table.
- Act 6: Apply is a Match of three jobs to ranks (tone, first try, maths and code) instead of "laptop demo". The clickable block gives counts; the paper's quality numbers are in a separate figure (BudgetBars) because they exist only for GPT-3 at fixed budgets.
- Act 7: edge of FourBit added a 4th step (gradient through 4-bit weights) to support the flaw question.
- Act 8: adapter sizes computed (34 MB) instead of the old "about 50 MB".
- Added an AdapterMix figure for the edge case; added the 6x6 cell question (a8-cell).
- Edge case and explain-it both on skill `merge` so level 5 is reachable.
- The diagnostic does not test `bet`, so allRight suggests Act 3.

## 3. Facts
Checked by running code (Python/NumPy/SciPy, node) and by reading the papers' text (LoRA 2106.09685, QLoRA 2305.14314, intrinsic dimension 2012.13255, rsLoRA 2312.03732).
Corrections to the old post (old -> new, evidence):
- "65B needs over 780 GB, 10 A100s just for optimizer states" -> 780 GB is the total (12 x 65B); optimizer alone is 520 GB. Arithmetic.
- "d=4096, r=16 ratio is 256x" -> 128x (d/2r); 256x is r=8. Arithmetic.
- LoRA paper weight-type and rank tables (old: 73.4/73.2/73.8..., 18.9M at r=64) do not match the paper. Replaced by tables 5 and 6, copied from the paper text. Old rank-table "r=64 has 18.9M" came from different configuration; "overfitting at r=64" dropped (differences are within noise of 0.5).
- print_trainable_parameters: old "13,631,488 / 6,751,809,536 / 0.2019%" and "83,886,080 / 68,977,704,960" do not match their configs. Computed: Llama-2-7B all seven r=16 = 39,976,960 (0.59% of 6,738,415,616); Llama-2-70B = 207,093,760; 83,886,080 is attention-only r=16 on a 65B shape. PEFT's "all params" for 4-bit models counts packed weights; I did not run PEFT (no torch), so that printed figure is omitted.
- QLoRA memory table (adapters 0.08 GB etc.) rebuilt from computed adapter counts: 65B LoRA about 132 GB, QLoRA about 36 GB (4.127 bits per weight, paper). Activations excluded and stated.
- NF4 formula q_i = quantile((i+0.5)/16) is wrong: gives no exact zero, differs from the 16 listed levels. Paper builds 8 positive, 7 negative and zero; I rebuilt the listed 16 levels to 4 decimals.
- "Dropout between A and B" -> PEFT applies it to the input before A (from my knowledge of PEFT's code, not re-read).
- "alpha/r keeps alpha invariant to r" presented as the paper's intent; rsLoRA (paper read) argues for alpha/sqrt(r).
- Aghajanyan: old said "almost as well"; paper says 90% of full performance on MRPC with 200 parameters; author order fixed.
- "LoRA uniquely composable / full fine-tuning is non-linear so cannot be added" dropped (not supported).
- IA3 count recomputed with Llama's 11,008 feed-forward width: 614,400 (old 786,432 assumed 16,384).
- Adapter file "50-100 MB" -> 33.6 MB for the 16.8M-number adapter in 16 bits (computed); paper itself: 35 MB at r=4 on q,v for GPT-3.
- The old "Performance: DoRA +1-2%" and AdaLoRA "concentrates rank in lower and upper layers" dropped; replaced by plain statements.
- The zero-init listing output (0.000000 twice) checked with a NumPy port.
Unverified / left as rules of thumb (stated as such in the post): rank guideline table, "feed-forward layers store knowledge", gradient-checkpointing 20%/60%, prefix tuning less stable, merging into 4-bit loses a little (reasoning). The LoRA+ and DoRA claims are stated only as "reports gains". I did not run PEFT or any GPU code.

## 4. Tool output (last lines)
story-lint: `0 fail, 7 warn` (the 7 warns are false positives of "long inline maths": the regex pairs a closing $ with the next opening $ across prose; the maths itself is short).
story-check: `info 8 acts, 37 questions, 28 figures, 4 stepped figures ... 0 fail, 0 warn`
build: succeeds (static export). lint: `0 errors, 35 warnings`, none in my files (eslint on my folder exits 0). test:story: 24 pass, 0 fail.

## 5. Looked at by eye
Screenshots at 1440 and 390 of every figure and every step of the four stepped figures, plus wrong-answer feedback for Choice, Estimate, NumberAnswer and Pick and the Match tray. Fixed along the way: oversized charts (measured width hook), picture seams, misaligned strips, cramped block picker, flat forward-pass list (now two lanes), colour of merge view, missing log-scale gridlines.
Not satisfied: ForwardPass and FourBit leave some empty plate space below on desktop; the CompressPicture rebuild at 2 layers is stripy rather than obviously a cross (text says so). I did not test with a screen reader or real touch, and did not test JS-off beyond story-check's automatic check. The walk tool's stepped screenshots at 390 were sampled, not all viewed.

## 6. For the shared system
- story-lint "long inline maths" regex false-positives on two inline formulas in a paragraph.
- Figures needing an accurate pixel width for SVG text had to add a ResizeObserver hook (`useWidth` in Grid.tsx); a shared `useContainerWidth` would help.
- A shared HeatGrid/number-grid component and a log-scale bar chart would be reusable.
- `Choice` children containing a `<Figure>` work but are hidden until answered, so screenshot tools cannot see them.
