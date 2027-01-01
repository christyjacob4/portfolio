# Speculative Decoding

Source: `src/app/blog/posts/speculative-decoding.mdx` (5,100 words, 4 figures). Standalone.
Assumes: a model outputs a probability for each possible next token and generates one token at a time.
Links to KV caching.

## The story

**Opening puzzle.** A small, weaker model is put in front of a large one. The large model's output does
not change at all: same words with the same probabilities, provably. It just arrives two to three times
faster. "How can a worse model speed up a better one without changing what it says?" Two facts make it
possible, and the reader is asked to guess the first: when a large model produces one token, what is the
GPU mostly doing? (By the old post's analysis of a 70B model: waiting on memory, more than 99% of the
time.)

**Running example.** One sentence being generated with 5 draft tokens per round, the same draft and
target probabilities used in every figure. For one position, a three-token vocabulary with small numbers
the reader can do by hand (the old post's worked example).

**Through-line.** Checking five tokens costs the large model about the same as writing one → so let
something cheap guess five and have the large model check them all in one pass → but "accept if it
matches" would change the output; there is a rule that does not → what to do on a rejection → why the
result is exactly the large model's distribution → how many tokens a round yields → how to choose the
guesser → guessing without a second model → when none of this helps.

## Skill map

| # | Skill (the reader can...) | Old section |
|---|---|---|
| 1 | Say why checking K tokens costs a large model about the same as generating one | The Bottleneck |
| 2 | Trace one draft-then-verify round | The Core Idea |
| 3 | Apply the acceptance rule: accept with probability min(1, p/q) | The Acceptance Rule |
| 4 | Say what is sampled after a rejection and why the final output matches the large model exactly | Rejection, The Proof |
| 5 | Compute the expected tokens per round and the speed-up | Expected Speedup |
| 6 | Choose a draft model and a draft length | Choosing the Draft Model |
| 7 | Explain drafting without a second model: extra heads, trees, the model's own early layers | Medusa, Self-Speculative |
| 8 | Predict when it helps and when it does not | Practical Speedups |

## Where are you starting? (diagnostic)
1. (easy, skill 2) A model has a 20-token prompt in hand. In one forward pass it can produce next-token
   probabilities for? *Every one of the 20 positions / only the last / none.*
2. (medium, skill 1) Generating one token with a 70B model: the limiting factor is mostly? *Reading the
   weights from memory / arithmetic / the network.*
3. (hard, skill 3) The draft model gave token X probability 0.9. The large model gives it 0.6. Should X
   always be accepted? *No: with probability 0.6/0.9 / yes, it is likely enough / never.*
4. (hard, skill 5) Each draft token is accepted 80% of the time and 5 are drafted. Chance all five are
   accepted? *About 33% / 80% / 16%.*

## Acts

### Act 1. A GPU that is mostly waiting (skill 1)
- **Predict.** The opening. Then the old post's arithmetic as a time bar for one decode step: loading
  weights against computing.
- **Explain why.** If the weights are being streamed past anyway, what does it cost to have them process
  six positions instead of one?
- **Callback (diagnostic 1).** This is the same reason training is parallel.

### Act 2. Guess, then check (skill 2)
- **Figure.** `SpeculativeDecodingDemo` as a scroll-stepped round on the running sentence: the small
  model writes five tokens one after another; the large model scores all five positions in one pass; the
  first disagreement is found; everything before it is kept, plus one token from the large model.
- **Predict.** Before each round plays, the reader clicks the token where they think the draft will
  first be rejected.
- **Ends on.** "Kept if the large model agrees" needs a precise meaning. The obvious one is wrong.

### Act 3. The rule (skill 3)
- **Find the flaw.** "Accept the draft token if it is the large model's most likely token." Show what
  that does to the output distribution on the three-token example: the large model's second choice,
  which it would say 30% of the time, is never said.
- **Exercise.** `AcceptanceRate`: two bar charts, draft q and target p. For each token the reader says
  whether it is always accepted (p ≥ q) or sometimes (p < q) and computes one acceptance probability.
  The overlap of the two charts is the overall acceptance rate.
- **Are you sure?** "A token the draft model under-rates is penalised." (It is always accepted when
  proposed; it is just proposed too rarely. That debt is paid in the next act.)

### Act 4. Paying back the difference (skill 4)
- **Exercise.** After a rejection, the reader builds the distribution to sample from: for each token,
  how much more the large model wanted it than the draft offered, negative parts set to zero, then
  rescaled. Done by hand on the three-token example.
- **Figure.** New: a two-step bookkeeping view. Probability that token X is output = (proposed and
  accepted) + (something rejected, then X drawn from the leftover). The two pieces stack to exactly p(X)
  for every token. This is the old post's proof as a picture; the algebra is behind the maths switch.
- **Callback (skill 3).** Which tokens can never be drawn from the leftover?

### Act 5. How many per round (skill 5)
- **Exercise.** With acceptance rate α each, the chance the first i are all accepted is α^i. The reader
  adds up the series for α = 0.5 and K = 5 and gets 1.97 with the bonus token. `SpeedupCalculator` with
  α, K and the two models' speeds scrubbable.
- **Predict.** Keep α at 0.8 and raise K from 5 to 20. Does the speed-up keep growing?

### Act 6. Choosing the guesser (skill 6)
- **Apply.** Three candidate draft models with different speeds and acceptance rates: the reader finds
  the best K for each with the calculator and picks the winner. Uses the old post's Llama 70B and 7B
  figures.
- **Tell.** Why the two must share a tokenizer. Other drafters from the old post.

### Act 7. No second model (skill 7)
- **Figure.** `TreeAttention` rebuilt: extra heads each guess a later position, with several candidates
  per head forming a tree; one pass of the large model checks every path at once through a mask.
- **Connect.** What does the tree's mask have in common with the causal mask? (Each node may see only
  its own ancestors.)
- **Tell.** Medusa's training and the self-speculative approach (early layers draft, the full model
  checks), from the old post.

### Act 8. When it helps (skill 8)
- **Apply.** Four workloads (code completion, JSON output, a short story, a maths derivation) and two
  settings (one user, a batch of 32). The reader ranks expected benefit; the old post's ranges are shown.
- **Explain why.** Why does a large batch erase the gain? (Act 1: the GPU is no longer waiting.)
- **Close.** The opening question, answered in two sentences. Full implementation, cache handling and
  the advanced variants as a folded reference.

## Callbacks
Act 4 tests skill 3. Act 6 tests skill 5. Act 7 tests skill 2. Act 8 tests skill 1.

## Edge case (level 5)
At temperature zero the large model always picks its top token. What does the acceptance rule reduce
to, and is the method still exact?

## Check yourself (final)
One per skill, then the integrative problem: a deployment shows a 1.1 times speed-up. Given its numbers
(acceptance rate 0.45, K = 8, draft 10 times faster, batch size 16), name the three things holding it
back in order of size and what to change.

## Figures: keep, rebuild, new
- Rebuild: `SpeculativeDecodingDemo` (stepped round), `TreeAttention`.
- Keep and restyle: `AcceptanceRate`, `SpeedupCalculator`.
- New: time bar, the wrong rule, build-the-leftover, bookkeeping proof, workload ranking.

## Honesty notes: check these in the old post
- The printed outputs under `expected_tokens` do not match the function above them. With K = 5 the
  function gives 1.97, 2.94, 3.69, 4.69 and 5.30 for α = 0.5, 0.7, 0.8, 0.9, 0.95. The post prints 1.97,
  3.16, 3.97, 4.87, 5.23. Run the code and use the real values, and correct the sentence "at 80% ... we
  get nearly 4 tokens".
- Recompute the "optimal K" and speed-up comments in the draft-model section with the corrected
  function.
- The "99.4% idle" figure comes from the old post's own back-of-envelope calculation; present it as an
  estimate and show the calculation.
