# Report: Language Modeling & Recurrent Networks (story version)

Files: `src/app/blog/posts/language-modeling.mdx`, `src/lib/story/posts/language-modeling.ts`, `src/components/blog/story/language-modeling/` (example.ts, bpe.ts, 7 figure files, index.ts, lazy.tsx, figures.css), `NOTES.md`, `REPORT.md`. Screenshots are in `check/` (`check/walk-*`, `check/flow/`).

## 1. What I built

Running sentence: "The keys that the man left on the table were missing" (*were* must agree with *keys*, eight words back, with two singular nouns in between). Different from the Attention post's sentence; same vocabulary (one box, hidden state, fading).

Opening: dog bites man / man bites dog, the fixed-input network of part one, the question "what do you feed a network, and how does it keep track of what it has read?". Diagnostic of 4 questions (tokens, order, repeated multiplication, forget gate), each folding its act. Seven acts, 37 questions (4 diagnostic, 10 in Check yourself, 1 edge case, 1 explain-it), 15 figure components used in 18 places.

| Act | Skill | Question(s) | Figures |
|---|---|---|---|
| Opening | | | `DogBitesMan`: toggle the order, see who bites whom; the pile of words a network that ignores order gets is the same. |
| 1 Cutting text | cut | predict (three cuts of "unfriendliest"), predict (first BPE merge), are-you-sure | `CutTheWord`: type a word, see letters / whole words / pieces side by side with token counts and unreadable tokens. `BpeLab`: real byte pair encoding on a 4-word corpus, merge slider, then cut a word the corpus never held ("lowest" becomes low + est). |
| 2 Numbers with meaning | embed | number (one-hot dot product = 0), pick (where does *puppy* go), are-you-sure (token 500 vs 501), callback (dot product from part one) | `OneHotDense`: one-hot rows vs short vectors, live dot product and "how alike". `EmbeddingMap` (pick mode, then explore mode with nearest words and the king/man/woman arrows). |
| 3 Order matters | order | predict (5 slots, 11 words), explain (why the average never moves), callback on embed | `SlotsFit`: fixed slots, drag the length. `AverageOrder`: drag the words, the average is computed live and never changes. |
| 4 A network with notes | rnn | number (first number into tanh, 0.49), estimate (how much of *keys* is left at *were*), explain (one set of weights) | `RnnByHand`: one step with real numbers, blank filled when answered. `UnrolledNotes` (scroll steps): loop, unrolled rows, per-word bars of how much a nudge to that word still moves the box, and the factor between rows. |
| 5 One hundred multiplications | grad | predict (0.9 over 100 steps), find-the-flaw (clipping) | `RepeatedMultiply`: factor and steps sliders on a log chart, with a clipping switch. `SignalBack`: the learning signal from *were* back through the sentence. |
| 6 Gates | gates | connect (cell state is a residual), predict inside the scroll (forget gate at *man*), callback (what multiplies the signal along the cell state), are-you-sure | `GatedMemory` (scroll steps): two-slot cell, every gate value shown, old x forget + input x idea = new computed live, forget gate hidden until the reader answers, compared with the plain box. `RepeatedMultiply variant="gate"`. |
| 7 The wall | wall | predict (translation quality vs length), number (12 steps on 4 processors), callback on rnn | `Squeeze`: N words into one vector of fixed size. `WaitingLine`: the same 12 jobs with and without dependence on 1 to 8 processors. `WishList`: three needs, four designs, no design has three yeses, the last card is a question mark. |
| Edge | wall | bidirectional RNN | |
| Check yourself | all | one per skill, a Match of three symptoms to causes and remedies, "which has no remedy inside an RNN", explain-it (wall) | |

The post ends on the Attention post's question and a link to it.

What is computed, not drawn: the small RNN (`h = tanh(W_h h + x)`, `W_h = [[0.8,0.2],[-0.2,0.8]]`, x is the word's map position) is run live; the per-word bars are its true derivative (how far a nudge to a word still moves the box, relative to a nudge to the latest word), not an assumed decay. Byte pair encoding is the real algorithm. The cell arithmetic is live.

## 2. Where I departed from the plan

- Running sentence kept from the plan ("keys ... were"); it is introduced in Act 3's slot figure and carried through Acts 4 to 7.
- The RNN fade is a measured derivative of a small network, not a chosen constant (the Attention post uses a 72% toy). Act 5's `SignalBack` reuses the same numbers (keys gets 0.6% of the signal at *were*; the step factor averages 0.53), so Acts 4 and 5 show one phenomenon from two sides.
- Act 7's "guess quality vs length before the figure shows it" is a qualitative question with no curve: I could not confirm a specific measured curve, so the figure is a counting picture (512 numbers shared by N words), labelled as such.
- Act 2: the plan's "place the word, then see the real neighbours" is a Pick on five regions of a map (then the neighbours appear with distances), because free placement is not keyboard accessible.
- Act 3 was re-aimed after checking the claim in the old post (see section 3): the act shows a fixed-slot network failing on length, and averaging failing on order.
- Act 5 "Find the flaw" uses the figure's own clipping switch so the reader can watch clipping do nothing for a vanished signal.
- The one-hot dot product question (Act 2) and the by-hand tanh step (Act 4) are new exercises; "Connect" to the residual opens Act 6.
- GRU kept as prose plus `<Deep>` maths, as planned.

## 3. Facts

Checked against the papers' arXiv abstracts (fetched) or other pages:
- Cho et al. (2014), arXiv 1409.1259: abstract says performance "degrades rapidly as the length of the sentence and the number of unknown words increase". Quoted in Act 7.
- Bahdanau et al. (2015), arXiv 1409.0473: "conjecture that the use of a fixed-length vector is a bottleneck", and let the model search over source positions. Used.
- Sutskever et al. (2014), arXiv 1409.3215: abstract says "the LSTM did not have difficulty on long sentences" and that reversing source sentences helped. Used, so the post does not claim a bigger box cannot help.
- Khandelwal et al. (2018), arXiv 1805.04623: LSTM language models use about 200 tokens of context on average. Used in Act 6.
- Sennrich et al. (2016), arXiv 1508.07909: byte pair encoding for rare words. The corpus in `BpeLab` is made up, in the style of the paper's toy example; the paper's own merge list is not reproduced.
- Mikolov et al. (2013), arXiv 1301.3781: the king - man + woman = queen example appears there (attributed in that paper to a companion 2013 paper). The map's positions are made up and labelled so.
- Forget gate: Gers, Schmidhuber & Cummins (1999), ICANN '99, "Learning to forget" (checked on the LSTM Wikipedia page's reference list, not the paper itself).
- Arithmetic checked by running the code: 0.9^100 = 2.66e-5 (printed as 0.00003 in the prose and 0.000027 in the figure), 1.1^100 = 13,780.6 (printed 13,781; the plan says 13,780), 0.98^8 = 0.85, 0.98^100 = 0.133, 0.98^200 = 0.0176, 2^10 = 1024, BPE counts (e+s = 9, w+e = 8, l+o = 7). Prose numbers about the RNN (62%, 12%, 19%, 0.6%, 0.53, factors 0.76, 0.58, 0.54, 0.26) were printed from `example.ts` and typed in; there is no automatic test tying the prose to the module.

Corrections to the old post (old, new, evidence):
1. "In 1997 Hochreiter & Schmidhuber proposed the LSTM" with a forget gate: the forget gate came later (Gers et al., 1999). The post says so. Evidence: LSTM Wikipedia reference list (paper itself not read).
2. "An LSTM-based translation model on WMT'14 English-German took 3.5 days on 8 GPUs (Sutskever et al., 2014). The Transformer reached better results in 12 hours on 8 GPUs, a 7x speedup." Removed. Sutskever et al. is English-French, not English-German; the abstract of Vaswani et al. gives 3.5 days on eight GPUs for its own (large) model on English-French at 41.8 BLEU. The 12-hour and 7x figures I could not verify. No training-time comparison appears in the post.
3. "Dense networks have no way to know dog bites man and man bites dog differ": not quite true. A network with one weight per slot can tell the two orders apart; what fails is that it must learn every word at every slot separately, takes one length only, and averaging (the usual escape) is order-blind. Reworded.
4. "For a 1,000-token document on a GPU with 10,000 CUDA cores, 9,999 cores sit idle at each step": dropped. Within a step the matrix multiplications do run in parallel; what cannot overlap are the steps of one sentence. The post says this.
5. "LSTMs extended effective memory from roughly 10 tokens to 100 to 200", "Short-range patterns (3-10 tokens), medium (10-50), long (50+)": the ranges have no source. Dropped; only the measured "about 200 tokens on average" (Khandelwal et al., 2018) stays.
6. "Vanishing gradients capped effective context at roughly 200 tokens even with LSTM gating": not a cap, an average of what trained models use; reworded accordingly.
7. Plan said "13,780", the correct rounding is 13,781.
8. "The gradient flows through the cell state multiplying by f, a scalar": f is one number per cell value, and there are other (indirect) paths; the post says "along the cell state ... multiplied only by forget gates".
9. The old "the same weights matrix eigenvalues less than 1 shrink, greater than 1 explode" is stated as "tends to shrink / can grow".

Not verified, so left out or hedged: the Gers et al. paper text itself; Schuster & Paliwal 1997, Graves et al. 2013, Merity et al. 2018, Pascanu et al. 2013, Elman 1990, Hochreiter & Schmidhuber 1997 and Cho et al. 2014 (GRU) are cited as in the old post, whose attributions I recognise but did not re-read in the papers; "vocabularies of 30,000 to 100,000 entries" is the old post's figure (no source). The Cho et al. quote comes from the abstract only.

## 4. Tool output (final)

story-lint:
```
info  7 acts, 37 questions (4 diagnostic, 10 in Check yourself), 16 figures, 5 folded blocks, 2 code listings, 1021 lines
info  per skill (own act / later acts / final / diagnostic): cut 3/0/1/1, embed 4/1/1/0, order 2/0/1/1, rnn 3/1/2/0, grad 2/1/3/1, gates 3/0/1/1, wall 2/1/4/0
0 fail, 0 warn
```
story-check:
```
info  7 acts, 37 questions, 16 figures, 2 stepped figures, 6288 words, page height 38439px at 1440
info  screenshots: 51 at 1440, 65 at 390
0 fail, 0 warn
```
build: `npm run build` succeeded (static export, all routes prerendered).
lint: `npm run lint`: 0 errors, 35 warnings, none in my files (all in existing files: Mermaid, VanishingGradient, carousel, and others).
test:story: `ℹ pass 24, ℹ fail 0`.

## 5. What I looked at, and what I am not satisfied with

Looked at by eye (1440 and 390): every scroll step of both stepped figures (walk screenshots), every figure in the page flow, and for each question kind used (choice, estimate, number, pick, match) a wrong answer then a right answer, with the figure's state after (one-hot result, by-hand blank filled, map neighbours, waiting lanes). Problems found and fixed during this: unreadable log-chart tick labels, the map's region labels covering words on a phone, a gate figure taller than 60% of a phone screen, figures that gave away the answer under their question (now hidden until answered), map clusters placed so that *dog* was nearer to *keys* than *horse*, a loop diagram that was cramped.

Not fully satisfied:
- The loop diagram in step 0 of "A network with notes" is plain compared with the other figures.
- `BpeLab` on 390 wide stacks corpus and merge list; it works but is long.
- The `Squeeze` figure is a counting picture only; a measured curve would teach more, but I could not confirm one to cite.
- The map's 2D positions for the RNN's words were fixed first and the other words placed around them, so the clusters are somewhat hand-arranged; the caption says positions are made up.
- I did not test JavaScript-off and reduced motion by eye; `story-check` reports them clean.
- The Gers et al. (1999) attribution rests on a Wikipedia reference.
- Prose numbers for the RNN are hand-copied from `example.ts`.

## 6. For the shared system

- `story-check` takes longer than two minutes on a 6,000-word post; it needs a background run.
- A question's resolved state can hide parts of a figure via `useResolved`, which worked well ("answer first, then see it"); it would be worth documenting as a pattern in AUTHORING.md.
- `<Steps>` on phones: the figure is clipped at 60% of screen height, so dense figures need a compact phone variant (I used container queries to hide secondary lines). A shared way to say "this line is optional on phones" would help.
- The `.story.prose li` rules leak into figure lists (font, bullets), so every figure that uses `<ol>`/`<li>` needs `.story.prose .xx li` resets. Figures that avoid lists are simpler.
- No bugs found in shared files.
