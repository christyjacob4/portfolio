# Language Modeling & Recurrent Networks

Source: `src/app/blog/posts/language-modeling.mdx` (3,100 words, 7 figures).
Series position: 4 of 7. Assumes from posts 1 to 3: vectors, dot products, a layer, softmax, training by
gradient descent, vanishing gradients and residuals.

## The story

**Opening puzzle.** "Dog bites man." "Man bites dog." Same three words. The digit network from the
earlier posts takes exactly 784 numbers and does not care what order they come in. A sentence has any
length, and its order is the news. What do you feed the network, and how does it keep track of what it
has read?

**Running example.** One sentence carried through every figure, long enough to forget its start. Use the
old post's own example sentence for the LSTM walkthrough if it has one; otherwise "The keys that the
man left on the table **were** missing", where the verb must agree with a word six tokens back.

**Through-line.** Text → pieces → vectors → a network that reads one piece at a time and carries a
memory → the memory fades (the maths of why) → gates that protect it → and the wall that no gate
removes, which is the opening of the Attention post.

## Skill map

| # | Skill (the reader can...) | Old section |
|---|---|---|
| 1 | Split text into tokens and say why models use word pieces, not words or letters | Tokenization |
| 2 | Say what an embedding is and what "near" means in embedding space | Embeddings |
| 3 | Show why averaging word vectors loses the meaning of a sentence | Variable Length & Order |
| 4 | Run one RNN step by hand and unroll a network through time | Recurrent Neural Networks |
| 5 | Explain vanishing and exploding gradients from repeated multiplication | Backpropagation Through Time |
| 6 | Say what each LSTM gate decides and why the cell state survives long distances | Gated Memory |
| 7 | Name the two bottlenecks that gating cannot fix | The Sequential Bottleneck |

## Where are you starting? (diagnostic)
1. (easy, skill 1) A model's vocabulary has about 50,000 entries. Are they whole words? *Mostly pieces
   of words / yes / single letters.*
2. (medium, skill 3) You average the word vectors of "dog bites man" and of "man bites dog". The two
   averages are? *Identical / close / unrelated.*
3. (hard, skill 5; callback to post 3) An RNN reuses the same weight matrix at every step. Over 100
   steps the gradient is multiplied by roughly the same thing 100 times. So? *It shrinks or grows
   exponentially / it stays steady / it becomes zero exactly.*
4. (hard, skill 6) What is the job of an LSTM's forget gate? *Decide how much of the old cell state to
   keep / reset the network / drop inputs.*

## Acts

### Act 1. Cutting text (skill 1)
- **Predict.** A made-up word ("unfriendliest") and three ways to cut it. Which can a model with a fixed
  vocabulary handle? `TokenizerDemo`, typing allowed.
- **Tell.** The trade the old post gives: characters make long sequences, words make endless
  vocabularies, pieces sit between.

### Act 2. Numbers with meaning (skill 2)
- **Exercise.** `EmbeddingSpace`: before the labels are shown, the reader places a new word where they
  think it belongs. Then the real neighbours appear.
- **Are you sure?** "Token 500 and token 501 are similar because their numbers are close." (The id is a
  row number in a table, nothing more.)
- **Callback (post 1).** Which operation measures "near"?

### Act 3. Order (skill 3)
- **Exercise.** `SequenceOrderDemo` rebuilt: the reader drags the three words into a new order and the
  averaged vector does not move. Then a sentence of 4 words and one of 40: the fixed-input network
  accepts neither.
- **Ends on.** Read one word at a time and keep notes.

### Act 4. A network with notes (skill 4)
- **Exercise.** One RNN step with 2-number vectors: old notes, new word, out come new notes. The reader
  computes one value.
- **Figure.** `UnrolledRNN` as a scroll-stepped figure: the loop drawn once, then unrolled across the
  running sentence, the same weights lighting up at every step.
- **Predict.** When the network reaches "were", how much of "keys" is still in the notes? The reader
  guesses; the figure shows the hidden state's memory of each earlier word as a fading bar.
- **Ends on.** Why does it fade so fast?

### Act 5. One hundred multiplications (skill 5)
- **Exercise.** A scrubbable factor (0.9, 1.0, 1.1) and a scrubbable number of steps. 0.9 over 100 steps
  is 0.00003; 1.1 is 13,780. This is the whole problem.
- **Figure.** `VanishingGradient` (shared with the Regularization post) with time steps in place of
  layers, on the running sentence: the learning signal from "were" reaching "keys".
- **Find the flaw.** "Clip the gradients and both problems are solved." (Clipping caps explosions and
  does nothing for a signal that is already gone.)
- **Ends on.** In post 3 the fix for depth was a path the gradient could take untouched. Can time have
  one?

### Act 6. Gates (skill 6)
- **Connect.** The LSTM's cell state is added to, not multiplied through a squashing layer. Which idea
  from the Regularization post is this? (The residual.)
- **Figure.** `LSTMCell` and `LSTMWalkthrough` merged into one stepped figure on the running sentence.
  At each word the reader predicts what the forget gate should do (keep or drop the subject) before the
  gate values are shown.
- **Tell.** The three gates in one sentence each; GRUs as the two-gate version; the gate equations and
  code, folded.
- **Are you sure?** "An LSTM remembers for as long as it needs." (The forget gate is rarely exactly 1,
  so memory still decays, only more slowly.)

### Act 7. The wall (skill 7)
- **Predict.** `Seq2SeqDiagram`: a translator that must squeeze a 40-word sentence through one vector.
  The reader guesses how quality changes with sentence length before the figure shows it.
- **Explain why.** Step 500 cannot start before step 499. What does that do to training on a GPU built
  for doing thousands of things at once?
- **Close.** The old post's list of what an architecture without recurrence would need, turned into the
  reader's own checklist: look at any word directly, do it for all words at once, still know the order.
  The next post builds exactly that. Back to "dog bites man": what the reader now knows a model needs to
  tell the two apart.

## Callbacks
Act 2 tests post 1 (dot product). Act 5 tests post 3 (vanishing gradients). Act 6 tests skill 5 and
post 3 (residuals). Act 7 tests skill 4.

## Edge case (level 5)
A bidirectional RNN reads the sentence both ways. Does that fix the bottleneck for translation? For
generating text one word at a time? Why not?

## Check yourself (final)
One per skill, then the integrative problem: three symptoms (works on short sentences and fails on long
ones; training is ten times slower than a same-size feed-forward network; loss becomes NaN at step 200).
Match each to its cause in the post and to the remedy, and say which has no remedy inside an RNN.

## Figures: keep, rebuild, new
- Rebuild: `SequenceOrderDemo`, `UnrolledRNN`, `LSTMCell` plus `LSTMWalkthrough` (one figure),
  `Seq2SeqDiagram`.
- Keep and restyle: `TokenizerDemo`, `EmbeddingSpace`.
- New: one RNN step by hand, repeated-multiplication scrubber.

## Honesty notes
The embedding positions and gate values are illustrative unless the old post says they come from a
trained model. Label them. Any claim about translation quality falling with length needs the paper the
old post cites; if it cites none, show the bottleneck without a measured curve.
