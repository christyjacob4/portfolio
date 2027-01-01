# Regularization & Stability

Source: `src/app/blog/posts/regularization.mdx` (2,000 words, 2 figures).
Series position: 3 of 7. Assumes from posts 1 and 2: training loop, gradients and backpropagation,
AdamW, the accuracy ladder up to 97.8%.

## The story

**Opening puzzle.** Two report cards from the old post's experiment on 1,000 training digits. Model A:
99.8% on its training set. Model B: 96.1%. "Which would you ship?" Then the test scores: A 91.2%, B
93.5%. A memorised. The first half of the post is about making a network learn the rule instead of the
answers. The second half is about a different failure: making it deeper, which should help, makes it
stop learning at all.

**Running example.** The MNIST network, first on the 1,000-digit subset (memorisation), then made 20
layers deep (stability). The scoreboard continues from the last post and ends at 98.1%.

**Through-line.** Two enemies. Memorising: fought with weight decay and dropout. Signals dying in deep
networks: fought with residual connections and normalisation. The last act assembles all four into the
block every modern model uses, which is exactly the block the Attention post will need.

## Skill map

| # | Skill (the reader can...) | Old section |
|---|---|---|
| 1 | Spot memorisation from a pair of training and test curves | The Memorization Problem |
| 2 | Say what weight decay does to a weight each step and why small weights generalise | Weight Decay |
| 3 | Say what dropout does in training and what changes at test time | Dropout |
| 4 | Predict what happens to a gradient multiplied through many layers | The Vanishing Gradient Problem |
| 5 | Say why adding the input back (a residual) keeps the gradient alive | Residual Connections |
| 6 | Tell batch norm, layer norm and RMSNorm apart by what they average over | Normalization |
| 7 | Assemble the modern block in the right order and say what each part protects against | Putting the Pattern Together |

## Where are you starting? (diagnostic)
1. (easy, skill 1) Training accuracy 99.8%, test accuracy 91.2%. What happened? *It memorised / it is
   underpowered / the test set is broken.*
2. (medium, skill 3) Dropout at 0.5 during training. At test time you? *Use every unit / drop half /
   drop a different half.*
3. (hard, skill 4) Multiply 0.5 by itself 20 times. Roughly? *One in a million / 0.1 / 10.* Then: what
   does that have to do with a 20-layer network?
4. (hard, skill 6; callback to post 2) AdamW's decay is applied to the weight directly. What does it do
   to a weight that gets zero gradient? *Shrinks it a little every step / nothing / grows it.*

## Acts

### Act 1. The student who memorised (skill 1)
- **Predict.** The opening. Then a live pair of curves: the reader marks the epoch where memorising
  begins (where the two curves part).
- **Figure.** New: training and test curves on the 1,000-digit subset with a scrubber.
- **Ends on.** The network has more than 100,000 numbers to fit 1,000 examples. What stops it using
  them all?

### Act 2. A tax on large weights (skill 2)
- **Exercise.** A weight of 1.0, learning rate 0.1, decay 0.01, zero gradient: what is it after one
  step? After 100? (Uses the old post's `(1 − lr × weight_decay)` rule.)
- **Figure.** New: a wiggly fit through noisy points that smooths as the decay slider rises.
- **Are you sure?** "Decay just makes the model smaller, so it must fit worse." True on the training set,
  and that is the trade.

### Act 3. Training with units missing (skill 3)
- **Predict.** Half the hidden units are switched off at random on every step. Will training accuracy go
  up or down? Will test accuracy?
- **Figure.** `DropoutDemo` rebuilt so the reader can knock out units by hand and see the output hold
  (redundancy) with dropout-trained weights and collapse without.
- **Explain why.** With half the units off, the next layer's input is half as large. What must change at
  test time so the sizes match? (The scaling.)
- **Tell.** The experiment from the old post: 99.8 / 91.2 without, 96.1 / 93.5 with.
- **Ends on.** Memorising is handled. Now make the network deeper, which should make it better.

### Act 4. The signal that fades (skill 4)
- **Predict.** A slider for depth from 2 to 50 layers. The reader guesses the gradient size at the first
  layer; `VanishingGradient` shows it on a log scale.
- **Exercise.** Change the per-layer factor from 0.5 to 1.5: now it explodes. Gradient clipping (the old
  post's one line) caps it; it does nothing for vanishing.
- **Ends on.** The fix is one plus sign.

### Act 5. The plus sign (skill 5)
- **Explain why.** `y = x + f(x)`. The gradient of y with respect to x is 1 plus something. Why does the
  1 matter after 50 layers?
- **Figure.** New: the same depth slider with residuals switchable. A second view shows the gradient's
  two paths: through the layer and around it.
- **Find the flaw.** "Residuals help because they add more parameters." (They add none.)

### Act 6. Keeping numbers in range (skill 6)
- **Exercise.** A small grid of activations (4 examples by 6 features). The reader selects which cells
  get averaged together for batch norm, then for layer norm. The figure checks.
- **Tell.** Why language models use layer norm (it does not depend on the batch), and RMSNorm as the
  cheaper version that skips the mean.
- **Callback (skill 3).** Batch norm also behaves differently in training and at test time. Why?

### Act 7. The block (skill 7)
- **Exercise.** Four pieces to drag into order: normalise, layer, dropout, add the input. The figure
  shows gradient flow for the reader's arrangement.
- **Tell.** The assembled code from the old post and 98.1%. The full ladder from 93.6% as one chart,
  each rung linked to where it was explained.
- **Close.** This block is what the Attention post stacks six times.

## Callbacks
Act 3 tests skill 1 (read the two accuracies). Act 6 tests skill 3. Act 7 tests skills 4 and 5.

## Edge case (level 5)
Dropout placed directly before a layer norm: what does the norm do to the scaled-up surviving units, and
why do most modern recipes use little or no dropout on very large datasets?

## Check yourself (final)
One per skill, then the integrative problem: a 30-layer network whose training loss does not move at all
and a 3-layer network that reaches 100% training and 85% test. Give each the right two remedies from the
post and say why the other two would not help.

## Figures: keep, rebuild, new
- Rebuild: `DropoutDemo`, `VanishingGradient` (depth slider, log scale, residual switch).
- New: report cards, curve scrubber, decay smoothing, select-what-is-averaged, order-the-block, ladder.
