# Report: KV caching story post

## 1. What was built

Post: `src/app/blog/posts/kv-caching.mdx` (about 900 lines, 5,400 words, 6 acts, 33 questions: 4 diagnostic, 8 in Check yourself, 1 edge, 1 explain-it), skills in `src/lib/story/posts/kv-caching.ts`, figures in `src/components/blog/story/kv-caching/`, running example in `example.ts`.

Acts and questions
- Opening: the 1,000th-token puzzle, `ThreePasses`; diagnostic (4 questions: mask callback to the Attention post, count passes, layer-10 keys, double the length).
- Act 1, Reading the whole page (skill passes): predict 500,500 (number), Are you sure (doubling), `WorkTriangle`.
- Act 2, What cannot change (unchanged): Pick (click changed cells), explain (mask), explain (layer 10), find the flaw (cache queries too); `ChangedCells`, `DependencyCone`, `WhoReadsWhat`.
- Act 3, Keep the keys and values (cache): predict (token 1,000 vs 10), callback on passes (1,000), `ThreePasses cache`, `DecodeStep`, `StepCost`; all old code listings in `<Deep>`.
- Act 4, The bill (size): predict 2.0 GB (number), Are you sure (cache vs weights), callback on unchanged (why 2 not 3); `CacheCalculator`.
- Act 5, The wall (wall): predict 33 users, predict 4 users at 32K, explain, callback on cache (step 1,000); `GpuMemoryBar`, `CacheByContext`.
- Act 6, Shrinking it (shrink): predict, apply (64 heads / 8 groups = 8), Are you sure (MQA), callbacks on size (70B = 1.25 GB) and wall (16 users); `HeadSharing`; paged attention, quantised caches, FlashAttention paragraphs; close on the opening question.
- Edge case: edit a word in a cached prompt (`PrefixReuse`). Check yourself: one per skill, a ranking problem (GQA / halve layers / faster GPU), explain-it (why K and V but not Q).

Figures (12), one job each
- `ThreePasses`: three passes of the running sentence, with and without a cache, counting token passes.
- `WorkTriangle` (stepped): 8 tokens as countable blocks, 1,000 as a triangle (500,500), new vs repeated work, then the cached line.
- `ChangedCells`: two steps of one toy attention head side by side, for the spot-the-difference question.
- `DependencyCone`: tokens by layers; choose a square to see what it is built from, slide the number of tokens written.
- `WhoReadsWhat`: who reads whose query, key and value later (a query once, keys and values every later step).
- `DecodeStep` (stepped): prefill then three decode steps with real keys, values, weights and output.
- `StepCost`: tokens processed vs keys read for the t-th token, with and without cache.
- `CacheCalculator`: the formula with a slider per factor, total, and cache against weights.
- `GpuMemoryBar`: 80 GB cards (1, 2 or 4), weights and one slice per user, overflow striped.
- `CacheByContext`: cache by chat length against 24 GB and 80 GB cards.
- `HeadSharing`: 8 query heads, standard / GQA 4 / GQA 2 / MQA, cache fraction, 7B and 70B sizes.
- `PrefixReuse`: choose the edited word; reused vs redone rows across layers.
- `CacheSizes`: the long-context and many-user cache sizes of Act 5 as a small computed table (70B weights shown as 130 GB, in the same units as everything else; the earlier prose said 140 GB, decimal).

## 2. Departures from the plan

- Act 2: the spot-the-difference grids show query, key, value and attention output per token (not only attention grids), and I added `DependencyCone` (layers) and `WhoReadsWhat` (why not queries); the plan had one figure.
- Act 4's calculator hides its total until the reader answers (or presses "Show the total"), so the answer is not on screen beside the question. 70B appears in Acts 5 and 6, not the Act 4 calculator, so the 8 key and value groups are explained before they are used.
- Act 5 uses 80 GB cards with 1, 2 or 4 GPUs (70B weights are 130 GB and need more than one).
- The Act 1 prediction is a typed number (tolerance 1,000) instead of a drag.
- Callback for skill 2 sits in Act 4 and skill 3 in Act 5 (plan only named skills 1 and 4). The last skill (shrink) has no later act, so its later check is in Check yourself.
- Edge case is placed after Act 6 with a figure; its explanation adds that layer-1 rows after an edit are unchanged but unusable alone.

## 3. Facts

Checked by running the old code and by hand (Python, 1 GB = 1,024^3 bytes as in the old post).
- Llama 2 7B, 32 x 32 x 128, 4,096 tokens, fp16: 2.0 GB (0.5 MB per token, 524,288 bytes). 13B: 3.125 GB. 
- Corrected: old post printed Llama 2 70B as ~20.0 GB. Its own formula with the arguments shown (80, 64, 128, 4096) gives 10.0 GB. Working: 2 x 80 x 64 x 128 x 4096 x 2 = 10,737,418,240 bytes = 10.0 GiB. Llama 2 70B actually has 8 key and value heads: 2 x 80 x 8 x 128 x 4096 x 2 = 1.25 GB. The post says 1.25 GB, and 10 GB "if every head kept its own". The function parameter is renamed `n_kv_heads` and the comments are corrected.
- Corrected: "roughly 500,000 matrix multiplications" is token passes: 1 + 2 + ... + 1,000 = 500,500 (from a one-token start). The post says token passes. 99.8% (499,500) are repeats.
- Also corrected: the old "total cost from O(N^2 d) to O(N d)" holds for projections only. With a cache, attention still reads every stored key, so key reads still total 500,500; the post says so.
- Old claim "70B at 128K needs hundreds of GB, more than the weights": true only without sharing (320 GB vs 140 GB weights). With the real 8 groups it is 40 GB. Written both ways. "100 users at 32K: terabytes": 1,000 GB with 8 groups, 8,000 GB without.
- 7B weights 7e9 x 2 bytes = 13.0 GB (using 7 billion parameters; the real count is 6.74B). Users on 80 GB after weights: 33 at 4,096 (67/2.0), 4 at 32,768 (67/16), 16 at 32,768 with a 4x smaller cache. Everything else on the GPU is ignored, and the post says so.
- Verified from the arXiv abstracts: PagedAttention, vLLM "2-4x throughput with the same latency", near-zero KV waste (Kwon et al. 2023); GQA "quality close to multi-head with speed comparable to MQA" (Ainslie et al. 2023).
- Dropped as unverifiable: "40% of GPU memory reserved but unreachable"; "throughput nearly doubles" (paper says 2-4x); FlashAttention "2-4x faster" (the abstract gives 3x on GPT-2, 2.4x on LRA, not 2-4x), so no number is given; Hooper et al. "K quantises better than V" (not checked), so quantisation is only the arithmetic (8 bit halves, 4 bit quarters).
- Not verified: that Llama 2 70B uses 8 key and value heads with 64 query heads (from the Llama 2 paper body, not its abstract; I could not read the body here). It matches the old post's own "8 KV heads shared across 64 query heads". MQA is attributed to Shazeer 2019 as in the old post, not re-read.
- Toy head numbers are made up (labelled illustrative); weights and outputs are computed from them in `example.ts`.

## 4. Last lines of the tools

story-lint:
```
info  per skill (own act / later acts / final / diagnostic): passes 2/1/1/1, unchanged 4/2/2/2, cache 1/1/1/0, size 2/1/2/1, wall 3/1/2/0, shrink 3/0/2/0
0 fail, 0 warn
```
story-check:
```
info  6 acts, 33 questions, 13 figures, 2 stepped figures, 5437 words, page height 31505px at 1440
info  screenshots: 41 at 1440, 54 at 390
0 fail, 0 warn
```
build: `npm run build` passes (static export, no errors). lint: `35 problems (0 errors, 35 warnings)`, all in other files; none in my files. test:story: `tests 24, pass 24, fail 0`.

## 5. Looked at by eye

At 1440 and 390: opening, diagnostic, every figure, every step of both stepped figures (walk), wrong then right answer on the Pick, calculator revealed, GPU bar with overflow and with 70B on 4 GPUs, head sharing at every setting, prefix reuse, final map. Fixed along the way: sideways scroll (the Pick figure used a container query outside any container; I also split the long size formula into two lines, unsure whether it needed it), label overlaps on the triangle, a mismatched step number on the cache figure, a head-sharing drawing that read as fragments, left table showing the right table's selection.

Not fully satisfied: `GpuMemoryBar` with a single user is a thin slice (default is 8 users); the "does layer 1 count" subtlety in `PrefixReuse` needs the reader to read the legend; I did not test keyboard-only use of every figure beyond what story-check reports, and did not test on a real phone. The Act 5 prose still carries a few numbers in a paragraph (could be a small table).

## 6. For the shared system

- `<Pick>` figures are not inside a `.sb-figure` container, so `@container` queries in them never match; use media queries (cost me a sideways scroll).
- `Pick` `answerText` shows `*em*` literally when given a string; pass JSX.
- Built locally that others may want: a "hide the answer until the question is settled, or press Show" pattern (`useResolved` plus a button) in `CacheCalculator` and `GpuMemoryBar`.

## Review round 2
- Removed reader-facing mentions of the old post (Act 4 code intro, GPU caption) and a code comment; story-lint clean.
- Act 5 number paragraph is now one sentence plus the `CacheSizes` figure (a markdown table scrolled sideways on a phone, so I built it as a figure).
- Act 3: "Every API quotes two prices" now says the split is why two speeds are quoted: time to first token (prefill) and tokens per second (decode).
