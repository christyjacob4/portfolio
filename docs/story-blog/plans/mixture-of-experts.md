# Mixture of Experts

Source: `src/app/blog/posts/mixture-of-experts.mdx` (5,600 words, 4 figures). Standalone.
Assumes: a Transformer block has attention and a feed-forward part; softmax. Links to the Attention post.

## The story

**Opening puzzle.** Mixtral is called "8x7B". Eight experts of 7 billion would be 56 billion parameters.
It has fewer than that, and each token it processes passes through only a fraction of them. "How can a
model be big and cheap at the same time, and what is the catch?" (The old post's section "Why 8x7B is
Not 56B" holds the real numbers; use them.)

**Running example.** A row of 8 experts and a handful of tokens from one mixed sentence (some code, some
prose, a number), followed through routing, overload, balancing and dispatch.

**Through-line.** Bigger models cost more per token → what if each token used only part of the model →
someone has to choose: the router → left alone, the router sends everything to its favourites
(collapse) → force it to share → simplify to one expert per token (Switch) → the experts live on
different machines, so tokens must travel → what today's models do → the catch: you saved arithmetic,
not memory, and training got harder.

## Skill map

| # | Skill (the reader can...) | Old section |
|---|---|---|
| 1 | Say why parameters and compute per token rise together in an ordinary model | The Scaling Dilemma |
| 2 | Explain conditional computation and compute a sparse model's parameters and cost per token | The MoE Idea |
| 3 | Run a router by hand: scores, top-k, renormalise, combine | Gating Networks |
| 4 | Explain collapse and how the balancing loss and capacity limits prevent it | The Load Balancing Problem |
| 5 | Say what the Switch Transformer simplified and why one expert per token works | The Switch Transformer |
| 6 | Trace how tokens reach experts spread across devices | GShard and Expert Parallelism |
| 7 | Read a modern design (Mixtral, DeepSeek) and compute its total and active parameters | Mixtral, DeepSeek-MoE |
| 8 | Name the costs: memory, instability, fine-tuning | Training Challenges |

## Where are you starting? (diagnostic)
1. (easy, skill 1) In an ordinary model, how much of the model does each token pass through? *All of it
   / half / it depends on the token.*
2. (medium, skill 2) 8 experts, each token uses 2. Compared with using all 8, the feed-forward
   arithmetic per token is? *A quarter / the same / an eighth.* And the memory to hold the model? *The
   same as holding all 8.*
3. (hard, skill 4) A router is trained with no extra rules. After a while it sends nearly every token
   to 2 of the 8 experts. Why does that feed on itself? *The chosen experts get the training and
   improve, so they get chosen more / the others are deleted / the router is broken.*
4. (hard, skill 7) What does "8x7B" not mean? *56 billion parameters.*

## Acts

### Act 1. Paying for the whole model, every token (skill 1)
- **Predict.** The opening. A slider grows an ordinary model; cost per token rises in step.
- **Ends on.** Does a comma need the same machinery as a line of code?

### Act 2. Use part of it (skill 2)
- **Figure.** `DenseVsSparse` rebuilt on the running tokens: every unit lit against a few lit, with two
  counters that separate what the post is about: parameters held, and parameters used per token.
- **Exercise.** The reader sets experts and k and predicts both counters before they update.
- **Are you sure?** "So a sparse model needs less memory." (Every expert must be loaded.)

### Act 3. The router (skill 3)
- **Exercise.** One token, 8 router scores. The reader picks the top 2, then renormalises the two
  weights by hand, then combines two expert outputs. `RouterVisualization` checks each step.
- **Explain why.** Why keep only the top k instead of mixing all 8 with small weights? (Then nothing is
  saved.) Why add noise before choosing (Shazeer et al.)?
- **Ends on.** Let it train and see where the tokens go.

### Act 4. Favourites (skill 4)
- **Predict.** A simulation of routing over training steps with balancing off. The reader guesses the
  share of tokens each expert gets after 1,000 steps; it plays, and two experts take nearly everything.
- **Figure.** `ExpertCapacity`: a fixed number of seats per expert, overflow tokens dropped or passed
  through. The reader turns the balancing loss up and watches the shares even out, then turns it too far
  and watches routing stop meaning anything.
- **Find the flaw.** "Perfectly equal load is the goal."
- **Callback (skill 3).** With noise in the scores, which experts get a chance they would not otherwise
  get?

### Act 5. One expert per token (skill 5)
- **Predict.** Switch routes each token to a single expert. Better or worse than two, at the same cost?
  Show the old post's scaling results. `MoEArchitecture` with attention shared and only the feed-forward
  part split.
- **Tell.** Selective precision, in two sentences and the folded pseudocode.

### Act 6. Tokens that travel (skill 6)
- **Figure.** New: four devices, two experts each, a batch of tokens on each device. Scroll steps:
  route, send every token to the device holding its expert (all-to-all), compute, send back. A counter
  shows how uneven routing makes one device the slow one.
- **Connect.** How does Act 4's balancing matter here in a new way? (An overloaded expert is now an
  overloaded machine.)

### Act 7. Reading real designs (skill 7)
- **Exercise.** A calculator: shared parts once, experts times count. The reader works out why Mixtral
  is not 56 billion and how much is active per token, from the old post's breakdown.
- **Figure.** New: Mixtral beside DeepSeek's layout (many small experts plus experts that every token
  uses). "Why would you want some experts every token visits?"
- **Tell.** What experts turn out to specialise in, as the old post reports it (it is less tidy than
  "one for code, one for French").

### Act 8. The catch (skill 8)
- **Apply.** Three situations (one GPU with little memory; a cluster serving millions; fine-tuning on a
  small dataset): is a sparse model a good fit? Uses the old post's memory and compute comparison.
- **Close.** The opening question with its two answers: big in memory, cheap in arithmetic.

### Reference (folded)
The PyTorch implementation (expert, router, layer, block, training loop, tests), the batched and
sparse-matrix tricks, the broader landscape and open problems.

## Callbacks
Act 4 tests skill 3. Act 6 tests skill 4. Act 7 tests skill 2. Act 8 tests skills 2 and 4.

## Edge case (level 5)
At inference with a batch of one, does expert capacity still matter? What about balancing?

## Check yourself (final)
One per skill, then the integrative problem: a training dashboard shows two experts at 45% of tokens
each, six near 2%, loss flat, and one device at full load while three idle. Say what is happening, which
single setting to change first, and what to watch for if it is pushed too far.

## Figures: keep, rebuild, new
- Rebuild: `DenseVsSparse` (two counters), `ExpertCapacity` (with the balancing control).
- Keep and restyle: `RouterVisualization`, `MoEArchitecture`.
- New: collapse simulation, devices and all-to-all, parameter calculator, Mixtral and DeepSeek layouts.

## Honesty notes
The collapse simulation is a toy and is labelled as one. Parameter counts and scaling results come from
the old post and its cited papers; recompute the arithmetic.
