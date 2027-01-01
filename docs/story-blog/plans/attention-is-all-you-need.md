# Attention Is All You Need

Source: `src/app/blog/posts/attention-is-all-you-need.mdx` (3,300 words, 11 figures).
Series position: 5 of 7. Assumes from earlier posts: dot product as similarity, softmax, embeddings,
RNNs and why their gradients vanish, residual connections and layer normalisation.

## The story

**Opening puzzle.** One sentence, two readings:

> The animal didn't cross the street because it was too **tired**.
> The animal didn't cross the street because it was too **wide**.

Change one word at the end and "it" points somewhere else. A reader resolves this instantly. For a model
that reads left to right and keeps one running summary, "it" arrives before the word that decides what it
means. The post asks: what would a model need so that every word can look at every other word, all at
once? The answer is built piece by piece, and each piece exists because the previous one broke something.

**Running example.** That sentence, shortened where a figure needs fewer tokens ("The animal was too
tired"). Every figure uses it: the attention weights, the heads, the shuffled order, the mask. The
existing figures use "I love ML !" and "The cat sat on the mat"; move them to the running example.

**Through-line.** Each act ends with something that is now broken:
attention fixes the summary bottleneck, but one head can ask only one question →
many heads, but now order is lost → positions, but one layer is shallow → blocks and residuals, but an
encoder cannot write → the mask → the two halves joined → trained in parallel → and then the field took
the two halves apart again.

## Skill map

| # | Skill (the reader can...) | Old section |
|---|---|---|
| 1 | Say why a model that reads one token at a time hits a ceiling, in memory and in speed | Part I |
| 2 | Compute one token's attention by hand: scores, scale, softmax, weighted sum | Part II |
| 3 | Say why queries, keys and values are three different things, and why the scores are scaled | Part II |
| 4 | Say what several heads buy that one head cannot | Part III |
| 5 | Show that attention alone cannot see word order, and how position is added back | Part IV |
| 6 | Trace a token through one encoder block and say what each part is for | Part V |
| 7 | Say what the causal mask hides and why training can still run every position at once | Parts VI, VIII |
| 8 | Tell encoder-only, decoder-only and encoder-decoder models apart by what they can do | Parts VII, IX |

## Where are you starting? (diagnostic)

1. (easy, skill 1; callback to Language modeling) An RNN has read 500 tokens. Where is what it knows
   about token 3? *One fixed-size vector that has been rewritten 497 times / a separate slot per token /
   the embedding table.*
2. (medium, skills 2 and 3) Two vectors have a large dot product. What does that tell you? *They point
   in a similar direction / they are long / they are the same vector.* Choosing "they are long" is half
   right and is used later: it is the reason for the scale factor.
3. (hard, skill 5) You shuffle the words of a sentence and run self-attention with no position
   information. What happens to each word's output vector? *Unchanged, just in the new order / all
   different / attention fails.*
4. (hard, skills 7 and 8) GPT has no encoder. What did it keep from the 2017 design? *The decoder stack
   with the mask / the encoder / cross-attention.*

Placement: 1 right → Act 1 folds to its recap. 2 right → skill 2 starts at level 1. 3 right → skill 5
starts at 1. 4 right → skill 8 starts at 1. All four right → suggest starting at Act 3 and going straight
to the checks.

## Acts

### Act 1. The telephone game (skill 1)
- **Predict.** A sticky figure of the RNN reading the sentence, one hidden vector passed along. Before
  it plays: "When the model reaches *tired*, how much of *animal* is left in what it is holding?" The
  reader drags a bar to their guess; the figure then plays and shows the share fading step by step.
- **Figure.** Rebuild `TokenFlow` as a scroll-driven comparison: RNN on top (sequential, fading), the
  all-at-once version greyed out underneath as a promise.
- **Tell.** LSTMs helped the memory, not the waiting: step N still needs step N-1.
- **Are you sure?** "The speed problem is only about training time. A slow model is still as good."
  Flaw: speed decided how much data could be used at all, which decided capability.
- **Ends on.** What if "it" could look at every word directly?

### Act 2. Looking instead of remembering (skill 2)
- **Predict.** The sentence with *it* highlighted. "Which word should *it* pull the most from?" The
  reader clicks a word. Then the weights appear as link thickness, for the *tired* ending and the *wide*
  ending side by side.
- **Figure.** A scroll-stepped replacement for the five `QKVComputation` panels: one sticky figure, five
  steps tied to the text (embeddings → Q, K, V → scores → softmax → weighted sum). Small real numbers the
  reader can check by hand; hovering a number in the prose lights the cell it came from.
- **Exercise.** One score cell is blank: the reader computes one dot product from two 3-number vectors
  and types it. Then the softmax row: "which weight is largest?" before it is shown.
- **Tell.** The weights are learned; nothing tells the model that pronouns refer to nouns.
- **Narrower question for the usual miss** (reader picks the nearest word): "If nearness decided it, what
  would *it* refer to in the *wide* sentence?"
- **Ends on.** Why three vectors per token, and what is that square root doing?

### Act 3. Asking, offering, giving (skill 3)
- **Explain why.** Show attention done with a single vector per token (score = token · token). The
  figure shows every token attending mostly to itself. "Why?" *A vector is most similar to itself.*
  That is the reason a token needs one vector for what it asks and another for what it offers.
- **Predict.** A slider for the vector size d from 4 to 512 with the scale factor switched off. "What
  happens to the softmax row as d grows?" Then play: the row collapses onto one token. Switch the scale
  on: it holds steady. (This is the callback for diagnostic question 2.)
- **Tell.** Why a saturated softmax stops learning (near-zero gradients), in two sentences. Then the
  12-line `attention()` function from the old post, now readable line by line.
- **Find the flaw.** "Values are just the embeddings, so the V matrix is not needed."
- **Ends on.** *it* needs to know what it refers to, and also that it is a subject, and also that it is
  near *was*. One row of weights cannot say all three.

### Act 4. Several questions at once (skill 4)
- **Predict.** "With 8 heads instead of 1, and the same total size, how big is each head's vector?"
  (512 / 8 = 64.) Then: "Does 8 heads cost 8 times as much?"
- **Figure.** Small multiples: the same sentence under four heads, each a small weight grid, with a
  plain label of what that head is tracking (refers-to, next word, subject and verb, self). Clicking a
  head enlarges it. Reuse the look of `AttentionMatrix`.
- **Tell.** Heads are split, run independently, joined, and mixed by one more matrix. The
  `MultiHeadAttention` class, folded.
- **Callback (skill 2).** In one of the small grids a row does not sum to 1. Find it.
- **Ends on.** Something is still missing, and you can break the model to find it.

### Act 5. The shuffle test (skill 5)
- **Exercise.** The reader drags the words of the sentence into a new order. The output vectors are
  shown as colour strips: they move with their words and do not change. "The model cannot tell these two
  sentences apart."
- **Predict.** "What is the cheapest fix?" *Add a vector that depends only on position.*
- **Figure.** Rebuild `PositionalEncoding` around the clock idea in the old post: a row of dials turning
  at different speeds, linked to the heatmap; scrubbing the position moves all the dials. Then run the
  shuffle test again with positions on: the strips now change.
- **Tell.** The sine and cosine formula; the property that a fixed offset is a linear function, which
  is what lets the model learn relative position. `sinusoidal_encoding`, folded.
- **Are you sure?** "You could just add the position number 1, 2, 3... to the embedding." Flaw: the
  values grow without limit and swamp the embedding; position 500 looks nothing like 499.
- **Ends on.** One round of looking is not much. Stack it.

### Act 6. One block, six times (skill 6)
- **Predict.** A token's path through a block with one part removable. "Remove the residual connection
  and stack 6 blocks. What happens to the gradient at the first block?" (Callback to Regularization.)
- **Figure.** `TransformerDiagram` rebuilt as a sticky figure that the text steps through: attention
  (tokens talk), add and normalise, feed-forward (each token thinks alone), add and normalise. A counter
  shows where the parameters are; most sit in the feed-forward part.
- **Tell.** Attention routes, the feed-forward network transforms; the interpretability claim from the
  old post stays worded as "recent work suggests".
- **Callback (skill 3).** "Inside this block, which step would break first if d grew and the scores were
  not scaled?"
- **Ends on.** Everything so far reads. Nothing writes. To write one word at a time the model must not
  see the words it has not written yet.

### Act 7. Hiding the future (skill 7)
- **Exercise.** The attention grid for the output sentence, all cells on. "Click every cell the model is
  not allowed to use when it writes word 3." The reader builds the triangle themselves; the figure checks
  it. Rebuild `MaskedAttention` around this.
- **Explain why.** The mask sets scores to minus infinity before the softmax, not weights to zero after.
  Why before? (So the remaining weights still sum to 1.)
- **Predict.** "During training the right answer is already known. How many forward passes are needed
  to train on a 20-word target?" *One.* The mask lets every position be trained at the same time. This
  is teacher forcing; show the shifted input and target rows from `train_step`.
- **Tell.** Cross-attention in three sentences: queries from the decoder, keys and values from the
  encoder. The Noam schedule with its warm-up as a small chart with one sentence on why.
- **Find the flaw.** "Because of the mask, a Transformer generates all its words in parallel at
  inference too." This is the door to the KV caching post.

### Act 8. Take it apart again (skill 8)
- **Figure.** `EncoderDecoder` as the full machine, each part now familiar and labelled with the act
  that built it. Then a switch with three positions: both halves (translation, 2017), encoder only (BERT,
  2018), decoder only (GPT, 2018). Parts fade out as the switch moves, and the mask and cross-attention
  appear or vanish with it.
- **Apply.** Four tasks (classify a review, translate, continue a story, find names in a sentence): the
  reader drags each onto the design that fits.
- **Connect.** "Vision Transformers feed in image patches. Which act's idea do they need most, and
  why?" (Act 5: patches have no order unless position is added.)
- **Close.** Back to the opening pair. Show the two sentences with the real picture the reader can now
  read: which head resolves *it*, and why changing *tired* to *wide* moves the weight.

## Callbacks (spaced review)
- Act 4 tests skill 2 (a row that does not sum to 1).
- Act 6 tests skill 3 (scaling) and the Regularization post (residuals).
- Act 7 tests skill 2 (why mask before the softmax).
- Act 8 tests skill 5 (patches and position).

## Edge case (level 5)
"The same word appears twice in a sentence. Can self-attention tell the two copies apart, and what
exactly makes them different?" (Only the position vectors; with positions off the two copies receive
identical outputs.)

## Honesty notes
- The sentence pair is the example from Google's 2017 research blog post announcing the Transformer.
  Credit it where it first appears.
- Attention weights drawn for the running example are illustrative, not read from a trained model. Say
  so in the caption of every figure that shows them. Numbers in the hand-computation figure are small
  made-up vectors chosen so the arithmetic is checkable, and are labelled as such.

## Check yourself (final)
One per skill, mixed order, plus the integrative problem:
1. (1) Why did LSTMs not fix the speed problem?
2. (2) Given three scores, which token gets the most weight after softmax, and do the weights sum to 1?
3. (3) What goes wrong when d is large and the scores are not scaled?
4. (4) A model has d = 768 and 12 heads. Each head's size?
5. (5) With positions switched off, which pair of sentences get the same outputs?
6. (6) Which part of a block lets information move between tokens?
7. (7) Draw the mask for a 4-token sequence (click the cells).
8. (8) You need embeddings for search, not text. Which design?
9. **Integrative.** A broken model is shown with its symptoms: it trains, but its translations use the
   right words in a scrambled order, and in training its loss was suspiciously near zero from the first
   step. Two things are wrong. Which? (Positions missing; mask missing, so it copied the answer.)

## Figures: keep, rebuild, new
- Rebuild: `TokenFlow`, `QKVComputation` (five panels become one stepped figure), `PositionalEncoding`,
  `TransformerDiagram`, `MaskedAttention`, `EncoderDecoder`.
- Keep the look, change the data: `AttentionMatrix`.
- New: the opening sentence pair, single-vector attention, the scale-factor slider, head small
  multiples, the shuffle test, the three-way design switch, the broken model.
