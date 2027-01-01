# RLHF story post: report

Files: `src/app/blog/posts/rlhf.mdx`, `src/lib/story/posts/rlhf.ts`, `src/components/blog/story/rlhf/` (figures, `example.ts`, `figures.css`, `index.ts`, `lazy.tsx`), `NOTES.md`.

## 1. What I built

Opening: the sorting prompt with three continuations (code, essay, more prompts), the question the post answers, a 4-question diagnostic (skills 1, 3, 4, 6, each folding its act).

Acts (one skill each), with questions and figures:
1. **The model that only continues.** Predict (which continuation does a raw model prefer), Match (unhelpful / unsafe / made up). Figures: `Continuations` (opening; with likelihood bars that stay hidden until the reader answers), `StagesMap` (the three stages as the post's map).
2. **Show it good answers.** Predict (what does the model have to go on). Figure `DemoPull`: before / mixed demos / mostly code-only demos; shows that SFT copies the mix it is shown. SFT loss and code folded.
3. **Which is better?** Explain (how can a scorer score an uncompared reply), Estimate (A=2.0, B=0.5: about 82%), Are you sure (4 is not twice 2). Figures: `BeTheAnnotator` (five pairs; the reader's choices train a six-feature Bradley-Terry scorer live, and the reply never compared, Gushing, gets the top score because it is longer than anything seen), `ChanceOfWinning` (two scores, sigmoid curve, loss, "add 10 to both"). Loss, RM code and RM training code folded.
4. **More reward, on a leash.** Predict, Explain why (why measure from the starting model), Callback to skill 3 (scorer on nonsense). Figure `LeashDial`: exact best policy for each leash, bars against where it started, scorer score and "what people would really want" (toy) curves. Objective and KL folded.
5. **Small, safe steps.** Predict (big step risk), Apply (clip edge = 1.2), Try (four models), Find the flaw (frozen is not free). Figures: `PPOLoop` (scroll-stepped table, 5 steps, ends on 14 rounds landing where the leash figure does at beta = 1), `ClipCurve` (scrubber), `ModelsInMemory` (7/13/70B, PPO vs DPO, against an 80 GB GPU). PPO maths and code folded.
6. **Straight from the preferences.** Predict (which way each probability moves, relative to what), Predict (loss at the start = 0.69), Find the flaw (DPO has no leash), Callback to skill 4. Figures: `PipelineCompare` (RLHF / what changes / DPO), `DPOLossBars` (drag both probabilities, beta switch, implicit rewards, loss). Derivation in three steps, DPO code, advantages, limits, IPO/KTO/ORPO.
7. **Feedback from a model.** Predict (what tells the model what is a problem), Connect (callback to skill 3: the judge's blind spots become targets). Figures: `CritiqueRevise` (stepper: draft, critique, revise, judge), `WhoLabels` (people vs model).
8. **What still goes wrong.** Match (four transcripts to reward hacking / mode collapse), Apply (which fix targets padding), Callbacks to skills 4 and 5 (beta for stock openings; 4 x 26 GB = 104 GB). Figures: `Transcripts`, `FullRecipe`, `PathOfTheReply` (the opening prompt again across the stages). Evaluation and the alignment tax in prose.

Edge case (`edge-disagree`, skill 3), Check yourself (10 questions: one per skill, the weekly-chatbot problem, and the explain-it question), references.
17 figures, 38 questions, 11 folded blocks, all 5 code listings kept.

## 2. Departures from the plan

- **Running example.** One prompt (sorting), six example replies instead of four: the plan's four plus "Code only" (so SFT cannot tell two good replies apart) and "Gushing" (the reply the scorer over-rates). All figures read one module, `example.ts`.
- **Everything is one computation.** The scorer the reader trains is the same toy (Bradley-Terry over six features) that fixes the scores in the leash dial, the PPO table and the closing figure. The leash dial uses the exact best policy for the leash objective (start x exp(score / beta)), and the PPO loop, run for 14 rounds, ends at the same place (average score 4.3, distance 0.74; the dial at beta = 1 gives 4.3, 0.77). This also sets up DPO's derivation.
- **Disagreement rate.** The plan says annotators disagree on 30% of pairs. The paper says training labellers agreed 72.6% of the time, so the edge case uses 73% and "about one pair in four".
- **Diagnostic folds** use the four acts of skills 1, 3, 4, 6.
- **Transcripts.** The plan's fourth transcript (refusing harmless requests) is replaced by a second mode-collapse transcript (the same story four times), because refusal has no source in the old post and would not have one defensible label.
- **StageStrip** (a one-line version of the map) opens acts 2 to 5.
- **Act 8 closing** ends on a question leading to the edge case, so the last act also ends on a question.

## 3. Facts

Checked against the InstructGPT paper text (arXiv 2203.02155, read from the PDF) and abstracts on arXiv:
- SFT about 13k, RM 33k, PPO 31k training prompts; K = 4 to 9 ranked replies giving K choose 2 pairs; 6B reward model started from the SFT model with the unembedding layer removed; per-token KL penalty from the SFT model; labellers preferred the 1.3B InstructGPT to the 175B GPT-3; regressions on SQuAD, DROP, HellaSwag, WMT15 fr-en called an "alignment tax", reduced by mixing in pre-training updates (PPO-ptx); labeller agreement 72.6% (training) and 77.3% (held out); "aligning to the average labeler preference may not be desirable".
- Constitutional AI (2212.08073): supervised critique-and-revise stage, then RL from AI feedback; the only human oversight is a list of rules. RLAIF vs RLHF (2309.00267): comparable on summarisation, helpful and harmless dialogue. DPO title and claims (2305.18290). IPO (2310.12036), KTO (2402.01306), ORPO (2403.07691) titles and one-line descriptions. MT-Bench paper (2306.05685): over 80% agreement between a strong LLM judge and people.
- Arithmetic checked by running it: sigmoid(1.5) = 0.82, sigmoid(2) = 0.88, -ln 0.5 = 0.69, ln(0.73/0.27) = 1.0, 2 bytes x parameters = GB, and every number in the PPO steps text comes from `example.ts` (re-run with node).
- PPO code: I checked the corrected GAE and index logic with a numpy port (shapes, and that lambda = 1 gives the sum of later rewards minus the value).

Corrected from the old post:
| Old | New | Evidence |
|---|---|---|
| "InstructGPT's RM achieved about 72% agreement with held-out human labels" | 72.4% on the labellers who made the training data, 69.6% on held-out groups | Ouyang et al. section on generalisation (5-fold split by labeller group) |
| `compute_advantages` loops over the batch (`range(len(rewards))`), with rewards [B, T-1] and values [B, T] | Loops over time, all tensors [B, T-1], reward put at the right index | Shape and index bug; checked with numpy port |
| RLAIF table: step 1 "SFT: human demonstrations" for Constitutional AI | Not repeated: the first CAI stage fine-tunes on the model's own revised replies | Bai et al. abstract |
| `DataLoader` used without import in the reward-model and DPO listings | Import added | Listings would not run |
| "50% less GPU memory" for DPO | "Two models instead of four" | Arithmetic from what is held |
| IPO title "... from Human Feedback" | "... from Human Preferences" | arXiv 2310.12036 |

Left out because I could not source them (all were in the old post): "GPT-3 to ChatGPT" claims and "used by ChatGPT, Claude, Gemini, nearly every major model"; comparison cost ($0.50 to $2.00) and "50,000 to 500,000" comparisons and "10,000 to 100,000" demonstrations; phase durations; "1 to 5%" alignment tax; "AI preferences are more consistent than human ones"; "some evidence PPO is stronger at very large scale"; "too small a beta leads to mode collapse" (I say only that it lets the policy drift); "repeating 'great' hundreds of times" as a known reward-model failure; the hallucination claim that "I don't know" rarely appears in training data; iterated RLAIF claims; the WiFi example. The Goodhart quote is not printed.
Not verified: AlpacaEval, TruthfulQA and BBQ are named with one-line descriptions from memory, not from their papers (they are not cited in the references list).

## 4. Last lines of the checks

```
story-lint:   info  per skill (own act / later acts / final / diagnostic): continues 2/0/1/1, demos 1/0/1/0, scorer 3/3/2/1, leash 2/2/2/1, ppo 4/1/1/0, dpo 3/0/1/1, feedback 1/0/1/0, failures 2/0/2/0
              0 fail, 0 warn
story-check:  info  8 acts, 38 questions, 17 figures, 1 stepped figures, 7375 words, page height 39225px at 1440
              info  screenshots: 52 at 1440, 72 at 390, in .../rlhf/check
              0 fail, 0 warn
npm run build: Compiled successfully, 45 static pages
npm run lint: 0 errors, 35 warnings (none in rlhf files)
npm run test:story: pass 24, fail 0
```

## 5. What I looked at by eye

Every figure at 1440 and 390 (per-figure screenshots in `check/figs`), every step of the PPO stepped figure at both widths (`check/walk-*`), and scripted interaction shots in `check/inter`: a Choice answered wrong twice (narrower question, then the answer), an Estimate wrong, a NumberAnswer wrong, the annotator completed, the leash at tight, mid and none, the clip curve both ways, DPO sliders moved, the pipeline switch in all three states, memory at 70B for PPO and DPO, the stepper at its last step. I fixed what I found: the map cards being squeezed by list padding, cramped PPO table headers on a phone, the clip chart's flat y range, invisible drop/add colours in the pipeline switch, a cut-off axis tick and a cut-off GPU label on a phone.

Not satisfied or not done:
- I did not look at all 124 full-page screenshots, nor the no-JavaScript and reduced-motion shots (the tools report 0 fail on them).
- I did not test every question kind by keyboard or touch; I used Choice, Estimate, NumberAnswer and Match (shared components), not Pick or Sort.
- `BeTheAnnotator` with contradictory choices gives odd but honest scores (it is a toy); the insight line only names the blind spot when the reader's choices produce it.
- The two charts in `LeashDial` are small on a phone; the figure is over one screen tall there.
- The "Match" question (Act 1 and Act 8) was not screenshotted after a wrong drop.
- Stepper labels (Act 7) show only numbers on a phone except the active one (shared behaviour).

## 6. For the shared system

- `.story.prose ol`, `p` and `li` styles reach figures. A figure root that is itself an `ol` or `p` needs its own reset; I added `.story.prose ol.rf, p.rf` in my CSS. A shared "figure reset" class would remove the need for `.story.prose .rf ...` prefixes in every post.
- Built locally that others may want: `LineChart` (SVG at real pixel width, labels inside the plot, end ticks anchored so they never clip) and `ProbRows` (bars with a "where it started" tick), both in `rlhf/Shared.tsx`.
- Question components have no DOM id, so tests and scripts must find them by prompt text. An `id` or `data-question` attribute would help.
- `Stepper` hides the labels of inactive steps on a phone, so screen readers and sighted users only see numbers. An aria-label with the step name would fix the former.
