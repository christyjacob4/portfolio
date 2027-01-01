# KV Caching

Source: `src/app/blog/posts/kv-caching.mdx` (1,900 words, 3 figures).
Series position: 6 of 7. Assumes from the Attention post: queries, keys and values, the causal mask,
that training runs every position at once and generation does not.

## The story

**Opening puzzle.** A model is writing its 1,000th token. "How many tokens does it have to process to
produce that one?" Most readers say one. A plain Transformer processes all 999 before it, again, having
processed 998 of them for the token before, and 997 before that. Writing 1,000 tokens means about
500,000 token passes, nearly all of them repeating work whose answer cannot have changed. The post asks
what exactly is safe to remember, and what remembering costs.

**Running example.** The old post's "The cat sat" → "on" → "the" → "mat", in every figure. For sizes,
Llama 2 7B at 4,096 tokens (2.0 GB of cache, from the old post's formula).

**Through-line.** A waste (recomputing) → the observation that makes it avoidable (old keys and values
never change, because of the mask) → the mechanism (keep them) → the bill (memory that grows with every
token, every layer, every user) → the ways people shrink the bill. A compute problem is traded for a
memory problem.

## Skill map

| # | Skill (the reader can...) | Old section |
|---|---|---|
| 1 | Count the work a plain Transformer does to generate N tokens | The Autoregressive Loop |
| 2 | Say exactly which values stay the same from one step to the next, and why | Keys and Values Do Not Change |
| 3 | Trace one decode step with a cache: what is computed, what is read, what is added | How KV Caching Works |
| 4 | Compute a cache's size from layers, heads, head size, length and batch | How big is the cache? |
| 5 | Say why the cache, not the weights, becomes the limit when serving many users | The Memory Wall |
| 6 | Say how sharing keys and values across heads (MQA, GQA) and the other attacks shrink it | Attacking the Memory Wall |

## Where are you starting? (diagnostic)
1. (easy; callback to the Attention post) When a decoder writes token 5, which tokens may token 3
   attend to? *1 to 3 / 1 to 5 / all of them.*
2. (medium, skill 1) Without any cache, generating 4 tokens after a 3-token prompt processes how many
   tokens in total? *3+4+5+6 = 18 / 7 / 4.*
3. (hard, skill 2) After token 6 is written, does token 3's key vector in layer 1 change? In layer 10?
   *No and no / no and yes / yes and yes.*
4. (hard, skill 4) Double the context length. The cache? *Doubles / quadruples / stays.*

## Acts

### Act 1. Reading the whole page to write one word (skill 1)
- **Predict.** The opening. Then `AutoregressiveLoop` rebuilt as a counter: each new token lights every
  earlier token again; a running total of token passes. The reader guesses the total for 1,000 before
  the count runs (500,500).
- **Ends on.** Did any of those recomputed numbers come out different?

### Act 2. What cannot change (skill 2)
- **Exercise.** Two attention grids, step 3 and step 4, side by side. "Click every cell whose value
  differs between them." Only the new row is new. The reader finds that the old rows are identical.
- **Explain why.** Why can token 3 not be affected by token 6? (The mask, from the Attention post.) And
  why does that hold at layer 10, not just layer 1? (Each layer's input for token 3 was built only from
  tokens 1 to 3.)
- **Find the flaw.** "So cache the queries too." (A query is used once, for its own row, and never
  again.)

### Act 3. Keep the keys and values (skill 3)
- **Figure.** `KVCacheVisualizer` as a scroll-stepped figure on the running sentence: prefill (the
  prompt, all at once, cache filled), then decode steps (one new token: one query, one new key and value
  added to the cache, one row of scores).
- **Predict.** With the cache, how does the work for token 1,000 compare with token 10? (Attention over
  a longer row, but one token's worth of everything else.)
- **Tell.** The old post's implementation, folded. Prefill versus decode as the two prices every API
  quotes (time to first token, then tokens per second).
- **Callback (skill 1).** Total token passes for 1,000 tokens with the cache.

### Act 4. The bill (skill 4)
- **Exercise.** New: a calculator built from the old post's formula, 2 × layers × heads × head size ×
  length × batch × bytes. The reader fills in Llama 2 7B at 4,096 tokens and gets 2.0 GB before it is
  shown. Every factor is scrubbable.
- **Are you sure?** "The cache is small next to the weights." Scrub the batch to 32 users.

### Act 5. The wall (skill 5)
- **Predict.** A GPU with a fixed amount of memory, the weights taking a fixed slice. How many users at
  4,096 tokens fit? At 32,000? `MemoryWallChart` rebuilt as a memory bar that fills as the reader adds
  users and context.
- **Tell.** The compute problem has become a memory problem.

### Act 6. Shrinking it (skill 6)
- **Figure.** New: 8 query heads drawn with 8 key and value sets (standard), 1 (MQA), 2 (GQA); the
  calculator from Act 4 updates as the reader switches.
- **Apply.** A model has 64 query heads and 8 key and value groups. By what factor is its cache smaller
  than standard?
- **Tell.** One paragraph each, as in the old post, on paged attention (memory in blocks, like an
  operating system), quantised caches (door to the TurboQuant post) and Flash Attention (door to the
  next post, which is about the attention computation itself, not the cache).
- **Close.** The opening question again, with both answers: one token of new work, and a cache that had
  to be paid for.

## Callbacks
Act 2 tests the Attention post (mask). Act 3 tests skill 1. Act 6 tests skill 4.

## Edge case (level 5)
The user edits a word in the middle of a long prompt. How much of the cache can be reused, and why?
(Only the part before the edit.) This is why prompt caching matches on prefixes.

## Check yourself (final)
One per skill, then the integrative problem: a service has fast tokens but runs out of memory at 20
users with long chats. Three proposals: a faster GPU with the same memory, GQA with 4 groups, cutting
layers in half. Rank them using the formula.

## Figures: keep, rebuild, new
- Rebuild: `AutoregressiveLoop` (with a work counter), `KVCacheVisualizer` (stepped), `MemoryWallChart`.
- New: spot-the-difference grids, cache calculator, head-sharing diagram.

## Honesty notes: check these in the old post
- The old post's code comment says Llama 2 70B at 4,096 tokens needs about 20.0 GB. Its own formula with
  the arguments given (80 layers, 64 heads, 128) gives 10.0 GB. And Llama 2 70B uses grouped-query
  attention with 8 key and value heads, which the comment ignores. Recompute, and either correct the
  number or drop the 70B row and say why.
- The opening says "roughly 500,000 matrix multiplications". The countable quantity is token passes
  (500,500 for 1,000 tokens from an empty prompt). Use that wording.
