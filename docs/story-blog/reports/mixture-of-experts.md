# Report: Mixture of Experts (story post)

Files: `src/app/blog/posts/mixture-of-experts.mdx`, `src/lib/story/posts/mixture-of-experts.ts`,
`src/components/blog/story/mixture-of-experts/` (example.ts, toyrun.ts, 8 figure files, index.ts, lazy.tsx, figures.css), NOTES.md, this file.

## 1. What I built

Opening puzzle (Mixtral 8x7B is not 56B), a 4-question diagnostic, 8 acts (one skill each), the edge case, Check yourself (11 questions), and the reference code folded in 7 `<Deep>` blocks plus a size table. 41 questions, 17 figures, running example "Call f(x) to get 42".

Acts and their figures:
- Opening: `NameVsNumbers`, three bars: what the name says (56B), what is held (46.7B), what a token uses (12.9B).
- Act 1 Paying for everything (dense): `DenseCost`, size slider with presets (GPT-2, GPT-3, dense 1T); three tokens all light every square; counters for parameters used, 2N work per token, 6ND training work. Questions: a1-ops (175B gives 350B ops), a1-sure.
- Act 2 Using part of it (sparse): `SplitIntoExperts`, experts (1 to 64) and k sliders, pick a token; two counters, held against used, at Mixtral's 176M per block. Questions: a2-ops, a2-sure (memory).
- Act 3 The router: `RouteTokens` (heart of the post: 8 tokens x 8 experts, k and noise sliders, click a token, load bar per expert, idle experts named) and `RouterByHand` (Steps: scores, probabilities, keep 2, renormalise, combine for token x). Questions: a3-runs, a3-renorm, a3-mix, a3-topk.
- Act 4 Favourites: `CollapseSim` (toy 1,000-step run, four balancing strengths, heat timeline per expert, plus a token-type by expert grid that shows routing going structureless when balancing is far too strong), `BalanceLoss` (N x sum f x P for even vs all-to-one, blank until answered), `SeatsPerExpert` (fixed seats, dropped tokens, empty seats, driven by the toy run). Questions: a4-share (Estimate, result hidden until answered), a4-loss, a4-flaw, a4-noise (callback, router).
- Act 5 One expert per token: `SwitchVsTop2` (Table 1 of the paper, three capacity factors), `SwitchLayer` (Steps: block, split FFN, route x to E5, the bill), `SameWork` (Table 9), `PrecisionTable` (Table 2). Questions: a5-predict, a5-sure. Selective-precision pseudocode folded.
- Act 6 Tokens that travel: `AllToAll` (Steps: home, route, send, compute, send back; even or uneven routing; devices busy 100% vs 36%). Questions: a6-where, a6-connect (callback to collapse).
- Act 7 Reading real designs: `ParamCalculator` (shared once plus experts times count, total hidden until a7-total is answered) and `DesignCompare` (Mixtral against DeepSeekMoE 16B, squares at relative size, computed combination counts). Questions: a7-why56, a7-total, a7-active, a7-cb (callback, sparse), a7-shared.
- Act 8 The catch: `TheCatch` (memory against per-token arithmetic for Llama 2 13B, Mixtral, Llama 2 70B), a `Match` (cluster, one GPU, small fine-tune), two callbacks (sparse, collapse). Closing figure reuses `NameVsNumbers`. Question a8-memory.
- Edge case: batch of one (capacity and balancing). Check yourself also has `Dashboard` (the integrative question: two experts at 45%, one device full, flat loss) and the explain-it question on collapse.

## 2. Where I departed from the plan

- `RouterVisualization` and `MoEArchitecture` were not "kept and restyled". I rebuilt them as `RouteTokens`/`RouterByHand` and `SwitchLayer`, because the new ones compute on the running sentence and stepping them teaches more.
- New names `SplitIntoExperts` and `SeatsPerExpert` replace `DenseVsSparse` and `ExpertCapacity` (those names already exist in `mdx.tsx`).
- Added `BalanceLoss` and `PrecisionTable`: two small tables became figures so they fit a phone (and the loss table now has a blank the reader fills in).
- Act 4 sim: the plan asks the reader to guess each expert's share; I ask for the two busiest experts' combined share (one number, an Estimate), and show every expert after.
- Act 6's routing is top-1 (one expert per token) to keep one arrow per token; the text says so.
- Act 5's opening question compares top-1 and top-2 using the paper's Table 1, which gives a mixed answer at capacity 2.0 (top-2 slightly better quality); the explanation says so.
- Callback in Act 4 on noise uses real numbers from the running example (token "get").

## 3. Facts

Checked against the papers' own text (I downloaded the PDFs: Mixtral, Switch, DeepSeekMoE) or abstract pages (Shazeer 2017, GShard, DeepSeek-V3, GLaM, ST-MoE, Kaplan):
- Mixtral Table 1 (dim 4096, 32 layers, hidden 14336, 8 KV heads of 128, vocab 32000, 8 experts, top-2), abstract (47B, 13B active), softmax over the top-k logits, routing analysis (no topic pattern, syntactic behaviour, consecutive tokens repeat), GShard replaces every other block. I recomputed the parameter counts in Python: expert per layer 176,160,768, per expert across layers 5.637B, shared 1.606B, total 46.70B, active 12.88B, Mistral 7B 7.24B (= 46.70 - 7 x 5.64).
- Switch: loss alpha x N x sum f x P with alpha 0.01, capacity formula, dropped tokens pass through the residual, typically under 1% dropped, Table 1 numbers, Table 2 numbers, Table 4 expert dropout 0.4 / 0.1, Table 9 sizes and FLOPs, Switch-C 4x faster than T5-XXL, 64-expert Switch-Base one seventh of the time, the note that Shazeer et al. conjectured k>1 was needed, and that Switch-XXL was sometimes unstable.
- DeepSeekMoE 16B: 28 layers, 2 shared + 64 routed, 6 routed active, expert 0.25 of a standard FFN, 16.4B total, 2.8B active, about 40% of LLaMA2 7B's computation, the 120 vs 4,426,165,368 illustration. DeepSeek-V3 671B / 37B and auxiliary-loss-free balancing (abstract).
- GShard abstract (600B+, 2,048 TPU v3, 4 days, annotations plus XLA extension), GLaM abstract (1.2T, 7x GPT-3, half the inference flops, a third of the energy), ST-MoE (269B, compute of 32B dense).

Corrections to the old post (old, new, evidence):
1. Mixtral breakdown "shared ~6.7B, experts ~39.1B": shared 1.61B, experts 45.10B. 6.7 + 39.1 = 45.8, not 46.7, and 6.7 + 2/8 x 39.1 = 16.5, not 12.9. Recomputed from Table 1.
2. Switch table: "Switch-XXL, 128 experts, 3.1B active, 4x": Switch-XXL has 395B parameters, 64 experts, and the arithmetic of T5-XXL (11B). The 4x speedup is for Switch-C (1.6T, 2,048 experts). "Switch-Large 783M active" is the T5-Large match (about 0.7B). Table 9.
3. Balancing loss credited to "Shazeer 2017, refined in Switch": the formula alpha x N x sum f.P is from Fedus et al. 2021 (Shazeer used separate importance and load losses). alpha "10^-2 to 10^-1" is now "0.01" (the paper's value).
4. Memory paradox listing ("dense 7B 14 GB and 14B FLOPs against MoE 93 GB and 25.8B FLOPs"): compares a 7B dense model to a 13B-active MoE, so the MoE looks like it uses less compute while the code shows more. I compare Mixtral with Llama 2 13B (same arithmetic) and 70B (same quality per the Mixtral paper) instead.
5. Test output in the implementation section: total 16,589,312, active 7,152,256, sparsity 56.9%, aux loss 0.1254. Computed by hand from the code: total 13,639,680, experts 12,582,912, active 4,202,496, sparsity 69.2%; with top-2 the aux loss for even routing is 2.0, not 0.13 (`f` sums to 2).
6. "Quality comparable to a dense 34B" (unsourced), benchmark table with LLaMA 2 70B MMLU 68.9 (the Mixtral paper lists different numbers), "GPT-4 likely exceeded a trillion", and the landscape table (2,048 experts for Shazeer 2017, "~80B" active for Grok-1, Mixtral 8x22B, DBRX, DeepSeek-V3 expert counts): removed; kept only what a paper states (Reference table).
7. Unsourced practitioner advice removed: 10x smaller router learning rate, gradient clip 0.3 to 1.0, freeze the router / raise the aux coefficient when fine-tuning, expert offloading/pruning, "experts tend to specialise by position or frequency". Expert dropout in the old text meant disabling experts; the Switch paper's "expert dropout" is higher dropout inside experts, which is what I describe.
8. GShard "random routing proportional to gate" and "local group dispatching": not verified in the text I could read, left out; I cite only what the Mixtral paper says about GShard.

Not verified / from memory: GPT-3 trained on 300 billion tokens (Brown et al.; gives 3.2 x 10^23, consistent with the 3.14 x 10^23 I remember from their table) and the Kaplan rule C = 6ND (I only fetched its abstract page). The Jacobs et al. 1991 title. The z-loss formula (Zoph et al.) is copied from the old post; I fetched only the abstract. Llama 2 13B and 70B sizes are their public sizes (the 13B and 70B also appear in the Mixtral paper's table). The aux-loss value "about 2.0" in the folded test output is reasoned from the code, not run: torch is not installed here. The toy run is my own model (labelled illustrative).

## 4. Last lines of the checks

story-lint:
```
info  8 acts, 41 questions (4 diagnostic, 11 in Check yourself), 17 figures, 14 folded blocks, 11 code listings, 1502 lines
info  per skill (own act / later acts / final / diagnostic): dense 2/0/1/1, sparse 2/2/1/1, router 4/1/1/0, collapse 3/3/4/1, switch 2/0/1/0, travel 1/0/2/0, designs 4/0/1/1, catch 2/0/1/0
0 fail, 0 warn
```
story-check:
```
info  8 acts, 41 questions, 17 figures, 3 stepped figures, 7231 words, page height 42508px at 1440
info  screenshots: 56 at 1440, 74 at 390
0 fail, 0 warn
```
build: `Compiled successfully`, static export lists /blog/mixture-of-experts.
lint: `35 problems (0 errors, 35 warnings)`; none in my files (all in other existing files).
test:story: `tests 24, pass 24, fail 0`.
The only console messages in my own browser script were the Cloudflare analytics beacon blocked by CORS on 127.0.0.1 (not the post).

## 5. What I looked at by eye

At 1440 and 390: every figure (including the collapse sim at all four strengths, route grid with k=3 and noise, uneven routing, wrong-answer feedback for NumberAnswer and Estimate, the Match question), every step of the three stepped figures at both widths, the JS-off page, the opening, diagnostic and several phone screens of prose. Fixed along the way: 35 billion printed for 350 billion, load bars not drawing, list bullets and sizes in the design comparison, squares not at relative size, tables cut off on a phone (made into figures), tiny subscripts under 11px, bars with a tiny label, SwitchLayer hiding the attention note on phones.
Not fully satisfied: the opening figure is simple (three bars) next to the Attention post's opening; the phone versions of the Act 4 heat timeline are dense (50 thin columns) though readable; I did not test the Pick/Sort kinds (not used) or drag-and-drop for the Match question, only its layout; I did not do the screen-reader or keyboard-only pass beyond using native sliders, buttons and the shared question components.

## 6. For the shared system

- `story-check` flags `<sub>` text at 10.5px; the shared prose could give `sub` a 11px floor.
- The `Choice` prompt accepts JSX with a figure inside (I used `<Dashboard />` in a prompt); it worked, but the AUTHORING doc does not say figures in prompts are supported.
- Steps figures that need a local toggle (AllToAll has Even/Uneven) work, but nothing tells the reader in the step text to use it except my copy; a shared "try this" marker could help.
- Figure names clash silently with `mdx.tsx` component names; a lint on `lazy.tsx` exports against that file would save authors a surprise (I renamed two).
- Built locally that others may want: a hidden-until-answered result pattern (`hideUntil` with `useResolved`) is repeated in `CollapseSim`, `ParamCalculator` and `BalanceLoss`; and the heat-strip timeline (an expert-by-time grid) for showing a share over training without needing more than five colours.
