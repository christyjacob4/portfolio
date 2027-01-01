# Report: Speculative Decoding (story post)

## 1. What was built

Post: `src/app/blog/posts/speculative-decoding.mdx` (layout: story). Skills: `src/lib/story/posts/speculative-decoding.ts`. Figures and `example.ts`: `src/components/blog/story/speculative-decoding/`. 8 acts, 4 diagnostic questions, 43 questions in all (28 in acts, 4 diagnostic, 10 in Check yourself, 1 edge), 15 figure components (16 figure slots in the post), 13 folded blocks, all 10 old code listings kept.

Running example: the sentence "The quick brown fox jumps over the lazy dog", one round of K = 5 drafted tokens (jumps, over, the, sleepy, dog); at the fourth position a three-token vocabulary (lazy, sleepy, old) with the old post's A/B/C numbers (p .5/.3/.2, q .3/.5/.2). That position's overlap is exactly 0.8, so it doubles as the acceptance rate used in Acts 5 to 8.

Acts and figures:
- Opening: `OpeningRace`, the same four words written alone (160 ms) and with drafting (60 ms) on one clock.
- Act 1 A GPU that is mostly waiting: `StepTimeBar` (slide the positions per pass, memory vs arithmetic bars, 0.6% busy, crossover at about 156 positions). Questions: predict (under 1%), explain why (six positions cost the same), are-you-sure (1,000 tokens is not free).
- Act 2 Guess, then check: `DraftGuess` (pick where the first rejection lands), `RoundTrace` (5-step scrolled round: draft, score, keep three, reject the fourth, correction, with a running clock). Questions: pick, explain why (why `dog` is dropped), apply (bonus token, 6).
- Act 3 The rule: `GreedyFlaw` (the top-token rule never writes the 30% token), `RuleBars` (pick the rejectable token; adjustable with four drafts; overlap bar = acceptance rate). Questions: flaw, pick, two number answers (0.6, 0.8), are-you-sure (under-rated tokens are not penalised).
- Act 4 Paying back the difference: `LeftoverBuilder` (4 scrolled steps, and a blank-until-answered exercise table with different numbers), `Bookkeeping` (each token's probability as two stacked pieces against a tick at p; switch draft; switch the fix-up to plain p and watch it miss), `ExactnessLab` (runs the real rule thousands of times with a seeded generator; green bars settle on p, not q). Questions: predict, number answer (0.75), flaw (plain p), callback on skill 3.
- Act 5 How many per round: `SurvivalBars` (alpha^i bars add to tokens per round), `SpeedupCalculator` (alpha, K, draft ms, curve over K with best K marked). Questions: predict (second token 64%), number answer (1.97), predict (K 5 to 20 peaks at 6).
- Act 6 Choosing the guesser: `SpeedupCalculator` in candidates mode (three drafts; results table appears once answered). Questions: apply (7B wins), number answer (best K = 6), explain (tokenizer), callback on skill 5 (1.44).
- Act 7 No second model: `MedusaTree` (4 scrolled steps: heads, tree of 14 tokens, tree mask as a causal mask with holes, tap any row; one pass), `LayerStack` (early exit). Questions: predict, callback on skill 2 (one pass), connect (tree mask vs causal mask), are-you-sure (exit as late as possible).
- Act 8 When it helps: `WorkloadBars` (old post's ranges against the formula), `BatchWall` (speed-up against batch size from the Act 1 estimate). Questions: Match workloads, callback on skill 1 (why big batches erase the gain).
- Edge case (temperature 0), Check yourself: one question per skill (8), one integrative multi-select (K, drafter, batch), one explain-it question.

## 2. Where it departs from the plan

- Act 4: the leftover is built in a scrolled four-step figure plus a separate hands-on table with different numbers (p .5/.4/.1, q .2/.3/.5), because the old example's leftover is a single token (probability 1) and cannot test the rescaling step.
- Act 4 has a find-the-flaw question ("after a rejection draw from plain p") that the plan did not list. `Bookkeeping` and `ExactnessLab` have a switch to that wrong fix-up so the reader sees it fail (sleepy comes out 0.36, not 0.30). I added the simulation `ExactnessLab` as well as the bookkeeping figure, since watching the counts settle is the most direct picture of "exact".
- Act 3: the Are-you-sure runs on `lazy` (under-rated by the draft) as the plan says; the acceptance exercise is a pick plus two number answers instead of a drag.
- Act 8: the plan's "rank four workloads" became a Match into large and small gain (the old post's ranges for JSON and code overlap, so a strict ranking has no single defensible answer). A batch figure replaces the plan's two-setting ranking.
- Act 7: the tree-attention question is a Choice (connect) with the tap-a-row mask in the figure, not a Pick. The integrative Check yourself question asks which changes help (multi-select) rather than a ranking by size, because only some of the effects can be computed from the formulas.
- Act 6 uses three candidate drafts, only one of which (Llama 2 7B) is from the old post. The other two are made up and labelled illustrative.
- Medusa: described with the model's own head giving the next token and two added heads the two after (this matches the old training code; the old prose said "head 1 predicts t+1").

## 3. Facts

Run: `expected_tokens(alpha, 5)` for alpha 0.5, 0.7, 0.8, 0.9, 0.95 gives 1.97, 2.94, 3.69, 4.69, 5.30. The old post printed 1.97, 3.16, 3.97, 4.87, 5.23 (four of five wrong). The post now uses the real values everywhere (prose, Deep listing, figures, questions). "Nearly 4 tokens at 80%" became "about 3.7".

Corrected from running the old `optimal_K`:
- alpha 0.8, 4 ms draft, 40 ms target: old printed K = 8, 2.71x. Running it gives K = 6, 2.47x (K = 5: 2.46x, K = 8: 2.41x, K = 20: 1.65x).
- alpha 0.5: old printed K = 3, 1.47x. Running it gives K = 2, 1.46x (K = 3: 1.44x).

Checked and left as is: 70 ms read, 0.449 ms arithmetic, 0.64% (the old "99.4% idle", kept as an estimate with its calculation shown; I also note it ignores attention over the cache, activations and communication). The old sentence example (160 ms vs 48 ms with K = 4) is reproduced as 160 vs 60 ms with K = 5 and a 4 ms draft. The worked A/B/C example: all three totals equal p (0.5, 0.3, 0.2) and acceptance rate 0.8, checked by hand and in code. Acceptance of "all five at 80%": 0.8^5 = 0.328. The formula applied to the middle of each of the old post's acceptance ranges (K = 5, 4/40 ms) gives 3.32, 3.12, 1.31, 1.11x for JSON, code, story, maths, all inside the old post's reported speed-up ranges. The old post's "wait, this needs more care" scratch line in the worked example was dropped.

Inconsistency in the old post, flagged in the text: its first analysis gives a 70 ms pass for a 70B model on one A100, while every later example uses 40 ms for the target pass. The post says the later figures are the old post's assumed setup.

Not verified, and worded accordingly in the post:
- The old post's batch-size speed-ups (2.8x at batch 1 down to 1.0x at batch 32). My own roofline model (Act 1 numbers, K = 5, alpha 0.8, draft a tenth the size) keeps about 2.46x until around batch 26 and reaches 1.25x at batch 64 and 0.68x at 128. The post shows the model, labels it a model, and says the old table is more pessimistic and unverified.
- The old table of model pairings and typical alpha (shown as rough, from the old post), "exit at 25 to 40% of the layers" for self-speculative decoding, and the survey of advanced variants (names and years as in the old post).
- Dropped as unsupported: "deployed in virtually every major serving system, including OpenAI, Google and Anthropic"; "acceptance rate tends to increase with temperature"; "100 tokens takes the same time as one" (the post says this holds up to about 150 positions in the estimate).
- Medusa: I fetched the arXiv abstract (2401.10774). It says Medusa uses a "typical acceptance scheme" (not rejection sampling) and that Medusa-1 uses a frozen backbone. The old post presented tree verification as exact; the post now says Medusa as published is not guaranteed exact.

## 4. Last lines of the checks

story-lint:
```
info  8 acts, 43 questions (4 diagnostic, 10 in Check yourself), 16 figures, 13 folded blocks, 10 code listings, 1441 lines
0 fail, 0 warn
```
story-check:
```
info  8 acts, 43 questions, 16 figures, 3 stepped figures, 7126 words, page height 42851px at 1440
info  screenshots: 56 at 1440, 72 at 390
0 fail, 0 warn
```
build: `npm run build` passes (static export, 45 pages). lint: `npm run lint` 0 errors, 35 warnings, all in files that are not mine (checked with eslint on my folder and config: clean). test:story: 24 tests, 24 pass, 0 fail.

## 5. What I looked at by eye

At 1440 and 390: every standalone figure, every step of the three stepped figures, the question close-ups, and after interaction: wrong then right on the pick questions, the number answer filling the exercise table, the lab on leftover and on plain p. Fixed along the way: the leftover table columns, narrow layout of the acceptance rows, the correction row in the round, the workload axis, an oversized chart on wide screens, the calculator starting on "Your own", and an empty lab on first load (now starts with 3,000 draws). Not looked at: reduced-motion and no-JS screenshots beyond the automatic checks that passed; the map panel and diagnostic screens only through the automatic checks; Match drag interaction (shared component, not exercised by me). Not fully satisfied: the opening race is clear but static; the mask in Act 7 has 14 columns, readable at 390 but small; I did not hand-test keyboard use of the tree mask rows (they are real buttons).

## 6. For the shared system

- `<Figure>` has no way to place a caption above a figure or to mark which of several figures in one act is the "main" one; not needed here.
- The lint tool "narrower missing" warning only reads `Choice`; `Match` items carry narrowers per item, which is right, but there is no lint check that they exist.
- Pick targets inside a figure that also shows non-clickable rows (my `RuleBars`) needed a manual button/div switch for the resolved state; a small shared helper for "target or plain element" would remove that boilerplate.
- A `Slider` with a list of discrete labels (my batch sizes 1 to 256 on a log scale) had to be built as an index slider with a `format`; a built-in `values` prop would be handy.


## Revision after review

1. Builder's voice removed from the post, captions, Deep labels, question text and figure strings (story-lint now fails on it). Facts are stated plainly; estimates are called estimates; made-up data is called made-up. The 70 ms (single A100 estimate) versus 40 ms (assumed round number) difference is said once in Act 1.
2. Dropped: the model-pairings table (GPT-4/GPT-3.5, "Codex 175B/12B", Gemma had no source). Kept Llama 2 70B with 7B in prose as an assumed acceptance rate of 0.8. The workload figure now shows the speed-up the Act 5 formula gives across rough, illustrative acceptance ranges (no "reported" ranges; maths at the low end comes out below 1x). Dropped the "quarter to two-fifths of the layers" figure (the LayerSkip abstract quotes no layer fractions). Batch paragraph: removed the comparison with the old rule of thumb; kept that real servers hit limits earlier because each request reads its own attention cache, which the model leaves out. Years removed from Online speculative decoding, SpecInfer and Lookahead (Liu, Miao, Fu), which I could not confirm; "provably samples from the correct distribution" dropped for Lookahead.
3. Self-speculative papers (read both abstracts): Draft & Verify (Zhang et al., arXiv 2309.08168) drafts by selectively skipping intermediate layers, needs no training and no extra memory, and is lossless (up to 1.99x on LLaMA-2). LayerSkip (Elhoushi et al., arXiv 2404.16710) drafts by exiting at an early layer, verifies with the remaining layers sharing compute and activations, and uses layer dropout plus an early-exit loss in training (up to 2.16x on CNN/DM). The old listing (first 20 layers plus a separate head) matches the early-exit idea, so the post now describes both, cites each correctly, and labels the listing "an early-exit drafter (a sketch)", noting that LayerSkip trains the model's own head instead.
4. SpeedupCalculator chart: the "best K" text label is gone (it is a line under the chart), the best K is an amber ring and your K a smaller green dot on top so they never collide, and the vertical range now fits the curve with the 1x line kept in view. Checked at 1440 and 390.
5. Re-ran build, lint, story-lint, story-check (all 0 fail) and viewed the touched figures at both widths.

### Old-post corrections in full (moved out of the reader text)
- expected_tokens(alpha, 5) for 0.5, 0.7, 0.8, 0.9, 0.95: real 1.97, 2.94, 3.69, 4.69, 5.30; old post printed 1.97, 3.16, 3.97, 4.87, 5.23. "Nearly 4 tokens at 80%" is about 3.7.
- optimal_K at alpha 0.8 (4 ms / 40 ms): real K = 6, 2.47x; old post said K = 8, 2.71x. At alpha 0.5: real K = 2, 1.46x; old post said K = 3, 1.47x.
- Old post's Medusa prose said head 1 predicts t+1 while its code has head 0 predict t+2; the post follows the code.
- Old post presented Medusa tree checking as exact; the Medusa paper uses typical acceptance.
- Old post's 70 ms versus 40 ms target pass was inconsistent; batch-size table (2.8x to 1.0x), pairings table, layer fractions and survey years could not be verified and are out of the post.
