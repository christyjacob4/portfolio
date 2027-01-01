# TurboQuant

Source: `src/app/blog/posts/turboquant.mdx` (3,900 words, 6 figures). Standalone, follows KV caching and
Model Quantization. Assumes from them: what the KV cache stores and why it is large; snapping numbers to
a grid with a scale; that attention scores are dot products.

## The story

**Opening puzzle.** The old post's numbers: the KV cache for an 8B model at 128,000 tokens is larger
than the model. TurboQuant stores it at about 3 bits per number with no calibration data and nothing
extra saved. Its first step is to multiply every vector by a random rotation: to deliberately scramble
it. "Why would making data look random make it easier to compress?"

**Running example.** One key vector with the shape real ones have: a few large coordinates and many
small ones. It is rotated, snapped to levels, compared with the original, and corrected. Its dot product
with one query is tracked the whole way, because that number is what attention uses.

**Through-line.** The cache is too big → ordinary quantisation needs per-block scales, and its errors
lean one way → if every coordinate looked the same, one fixed grid would fit all of them: rotate → for
a known bell-shaped spread, where should the levels go (Lloyd-Max) → how good is that, and how close to
the best possible → a small error that leans one way is worse than a larger one that does not, because
attention adds thousands of them → one more bit per coordinate removes the lean (QJL) → the whole thing
in forty lines → when not to use it.

## Skill map

| # | Skill (the reader can...) | Old section |
|---|---|---|
| 1 | State the problem: bits per number, distortion, and why dot products must be right on average | intro, The Core Idea |
| 2 | Explain what a random rotation does to a spiky vector and why that helps a fixed grid | Stage 1: Random Rotation |
| 3 | Place quantisation levels for a known distribution (Lloyd-Max) | Lloyd-Max Quantization |
| 4 | Read the distortion-against-bits guarantee | Distortion guarantees |
| 5 | Tell bias from error and say why bias matters more for attention | Why bias matters more than error |
| 6 | Explain how one sign bit per coordinate gives an unbiased correction | The Johnson-Lindenstrauss trick |
| 7 | Assemble the pipeline, and say when not to use it | Putting It All Together, When NOT to Use |

## Where are you starting? (diagnostic)
1. (easy; callback to KV caching) What makes the KV cache grow? *Every token adds keys and values at
   every layer / the weights / the batch only.*
2. (medium; callback to Quantization) One scale for a vector with one huge coordinate and many tiny
   ones. What happens to the tiny ones? *They round to zero / nothing / they grow.*
3. (hard, skill 2) Rotating a vector changes its length? Its dot product with another vector rotated the
   same way? *Neither / both / length only.*
4. (hard, skill 5) Estimator A is off by ±5% at random. Estimator B is always 1% too low. You add up
   10,000 estimates. Which total is further off? *B / A / the same.*

## Acts

### Act 1. What has to survive (skill 1)
- **Predict.** The opening. Then the running key and a query: the reader sees their dot product and is
  told this one number, repeated for every pair, is all attention needs. Compression may damage
  anything else.
- **Figure.** `TurboQuantPipeline` as the post's map, lit stage by stage as the acts reach it.

### Act 2. Scramble first (skill 2)
- **Exercise.** `SparseVsDenseQuantization` rebuilt: the running vector on a fixed 8-level grid. The
  reader sees the tiny coordinates vanish. Then they rotate it (a dial in 2D first, where they can watch
  a spike on one axis spread across both; then the full vector) and quantise again.
- **Explain why.** Why is nothing lost by rotating? (Diagnostic 3: lengths and dot products are
  unchanged, and the rotation can be undone.)
- **Figure.** `RandomRotationDemo`: histograms of coordinates before (spiky, different per vector) and
  after (the same bell shape for every vector). That sameness is why no per-block scale needs storing.
- **Are you sure?** "Rotation reduces the information in the vector." (It moves it; the bell shape is
  known in advance, which is the gain.)

### Act 3. Where to put the levels (skill 3)
- **Exercise.** A bell curve and 4 draggable levels. The reader places them to minimise the average
  error, shown live. Evenly spaced is not the best. `LloydMaxQuantizer` then runs the two-step loop
  (assign to nearest level, move each level to the mean of what it caught) from the reader's placement
  and from a bad one, landing in the same place.
- **Callback (Quantization post).** How does this differ from the uniform grid with a scale?

### Act 4. How good is that (skill 4)
- **Predict.** Add one bit. By roughly what factor does the error fall? `DistortionExplorer` with the
  measured curve, the theoretical floor, and the old post's stated gap between them.
- **Ends on.** The error is small. It also leans.

### Act 5. The lean (skill 5)
- **Predict.** Diagnostic question 4, now on the running vector: the quantised dot product is a little
  too small every time. `BiasAccumulation`: the reader runs 10, 100, 10,000 dot products and watches a
  random error cancel and a lean pile up.
- **Explain why.** Why does rounding toward levels shrink dot products on average? (Each level is the
  mean of its bin, so quantised vectors are slightly shorter.)
- **Connect.** A softmax over thousands of slightly shrunken scores: what happens to the attention
  pattern?

### Act 6. One bit to straighten it (skill 6)
- **Exercise.** In 2D: the leftover error vector, a few random directions, and for each only the sign of
  the error along it. The reader estimates the error's dot product with a query from the signs alone;
  with more directions the estimate tightens around the true value, with no lean.
- **Tell.** The Johnson-Lindenstrauss idea in two sentences, the estimator and its code, and the old
  post's practical caveat.
- **Find the flaw.** "The correction makes each individual dot product more accurate." (It makes them
  right on average; a single one can be noisier.)

### Act 7. The whole thing (skill 7)
- **Figure.** The pipeline from Act 1 with the running vector's real numbers at every stage and the dot
  product before and after. The old post's implementation, test, HuggingFace usage and benchmarks,
  folded.
- **Apply.** Four situations from the old post's "when not to use" section: the reader decides for each.
- **Close.** The opening question, answered: randomness made every vector look the same, and sameness
  is what compresses.

## Callbacks
Act 2 tests the Quantization post. Act 3 tests skill 2 (why a single set of levels works for every
vector). Act 6 tests skill 5. Act 7 tests all.

## Edge case (level 5)
The rotation matrix for a 128-dimension head is 128 by 128. Does it have to be stored per vector? Per
model? What makes it cheap?

## Check yourself (final)
One per skill, then the integrative problem: someone skips the rotation "to save time" and keeps
everything else. Predict what happens to (a) distortion on typical keys and (b) whether a single fixed
set of levels still fits, and say which guarantee from the post no longer holds.

## Figures: keep, rebuild, new
- Rebuild: `SparseVsDenseQuantization` (reader-driven rotation), `BiasAccumulation`.
- Keep and restyle: `TurboQuantPipeline`, `RandomRotationDemo`, `LloydMaxQuantizer`,
  `DistortionExplorer`.
- New: place-the-levels, signs-only estimate, pipeline with live numbers.

## Honesty notes: check these in the old post
- Check against the TurboQuant paper itself: the venue and date ("ICLR 2026", "March 2026"), "within
  2.7×" of the limit, "zero memory overhead", and every benchmark number. Anything the paper does not
  say is removed or marked as this post's own measurement.
- The cache sizes for Llama-3.1-8B: recompute from the KV caching post's formula, remembering that model
  uses grouped-query attention.
- The owner's branch `feat/turboquant-blog-post` has work that is not on main (Manim animations). Do not
  pull it in; note in your report that it exists so the owner can decide.
