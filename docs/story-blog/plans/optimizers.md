# Optimizers & Training

Source: `src/app/blog/posts/optimizers.mdx` (1,900 words, 3 figures).
Series position: 2 of 7. Assumes from post 1: loss, gradient, the SGD update, the MNIST network at 93.6%.

## The story

**Opening puzzle.** Two training runs side by side. Same network, same data, same five epochs. One line
differs. One ends at 93.6%, the other at 97.4%. The reader is shown both lines and asked which is which,
then: what could a single line change that is worth four points?

**Running example.** A ball on a long narrow valley (steep across, nearly flat along), which is what the
MNIST loss looks like in the directions that matter. The same valley is used for every optimizer, and
the MNIST accuracy ladder from the old post is the scoreboard: 93.6% (SGD), 97.4% (Adam), 97.6% (AdamW),
97.8% (with a cosine schedule).

**Through-line.** Each fix creates the next problem. SGD zigzags → give it memory (momentum) → one step
size still does not fit every weight → scale each weight's step (Adam) → Adam quietly breaks weight
decay → AdamW → the step size should not be constant over time → schedules.

## Skill map

| # | Skill (the reader can...) | Old section |
|---|---|---|
| 1 | Predict where plain SGD struggles from the shape of the loss surface | Why Vanilla SGD Fails |
| 2 | Compute a momentum update by hand and say what the memory buys | Momentum |
| 3 | Say what Adam's two running averages each do, and why they need bias correction | Adam |
| 4 | Say what is wrong with weight decay inside Adam, and what AdamW changes | AdamW |
| 5 | Match a loss function to a task and say what each punishes | Loss Functions |
| 6 | Sketch a warm-up plus cosine schedule and say why each half exists | Learning Rate Schedules |
| 7 | Read a real LLM training recipe and name each piece | What LLM Training Actually Uses |

## Where are you starting? (diagnostic)
1. (easy, callback to post 1) The gradient for a weight is +2 and the learning rate is 0.1. The weight
   changes by? *−0.2 / +0.2 / −2.*
2. (medium, skill 1) A valley is 100 times steeper across than along. With one step size, SGD will?
   *Bounce across and crawl along / roll straight down / stop.*
3. (hard, skill 3) Adam divides each step by something. What? *A running average of that weight's
   squared gradients (its root) / the loss / the step count.*
4. (hard, skill 4) In AdamW the weight decay is applied where? *Directly to the weight, outside the
   adaptive scaling / added to the gradient / to the learning rate.*

## Acts

### Act 1. The zigzag (skill 1)
- **Predict.** The reader draws (drags) the path they think SGD takes down the valley. Then it plays.
- **Exercise.** One learning-rate slider. Find a value that is fast along the valley and stable across
  it. There is none. That is the point.
- **Ends on.** The ball forgets, every step, which way it was going.

### Act 2. Memory (skill 2)
- **Exercise.** Three steps of momentum by hand with gradients +1, −1, +1 across and +0.1, +0.1, +0.1
  along. The across parts cancel, the along parts add.
- **Figure.** The same valley with a velocity arrow; a scrubbable momentum value from 0 to 0.99.
- **Are you sure?** "More momentum is always better." At 0.99 the ball overshoots the bottom and
  circles.
- **Ends on.** Along the valley the gradient is tiny; across it is huge. Why should both use one step
  size?

### Act 3. A step size per weight (skill 3)
- **Predict.** Two weights: one always sees gradients near 10, the other near 0.01. After Adam's
  scaling, how big is each one's step? (About the same.)
- **Figure.** Rebuild `OptimizerComparison` as a race on the running valley with the internal state
  visible: the first moment (direction) and second moment (size) as two bars per weight.
- **Explain why.** At step 1 both averages start at zero. What happens to the first step without the
  correction? Then show the correction formula.
- **Tell.** The one-line swap and the 93.6 → 97.4 result. Adam's update, folded.
- **Ends on.** Adam has a bug that took the field three years to notice.

### Act 4. The bug (skill 4)
- **Find the flaw.** Weight decay written as "add λw to the gradient" is shown passing through Adam's
  division. "Which weights get decayed least?" (The ones with the largest gradients, which is backwards.)
- **Figure.** New: two weights of equal size shrinking over 100 steps under Adam with L2 and under
  AdamW. Under AdamW they shrink together.
- **Tell.** The AdamW code and 97.6%.
- **Callback (skill 3).** Which of Adam's two averages caused this?

### Act 5. What is being minimised (skill 5)
- **Predict.** The true class gets probability 0.01. Which punishes harder, squared error or
  cross-entropy? `LossFunctionComparison`, scrubbed by the reader.
- **Apply.** Three tasks (house price, spam or not, next token): pick the loss.

### Act 6. The step size over time (skill 6)
- **Exercise.** The reader draws a schedule on an empty chart: where should the step size be largest?
  Then `LRScheduleChart` overlays warm-up plus cosine.
- **Explain why.** Why start small? (Callback to Act 3: Adam's averages are unreliable in the first
  steps.) Why end small?
- **Tell.** The scheduler code and 97.8%.

### Act 7. The recipe (skill 7)
- **Figure.** New: a real LLM recipe as one annotated line (AdamW, betas, weight decay, warm-up steps,
  cosine or linear decay, gradient clipping), each term linked to the act that explained it.
- **Close.** The opening pair again: the reader now says what the one line changed. Then the door to the
  next post: 97.8% on the training set's cousin is not the same as a model that generalises.

## Callbacks
Act 4 tests skill 3. Act 6 tests skill 3. Act 7 tests all.

## Edge case (level 5)
A weight's gradient is exactly zero for 1,000 steps and then becomes 1. How large is Adam's next step
compared with a weight whose gradient was always 1, and why is that risky?

## Check yourself (final)
One per skill, then the integrative problem: a loss curve that drops fast, then explodes at step 50 with
no warm-up. Name two changes from the post that would each fix it and say why.

## Figures: keep, rebuild, new
- Rebuild: `OptimizerComparison` (shared valley, visible state).
- Keep and restyle: `LossFunctionComparison`, `LRScheduleChart`.
- New: the two-runs opening, draw-the-path, momentum by hand, decay comparison, the annotated recipe.

## Honesty notes
Accuracy figures are the old post's. The valley is an illustration of the idea, not MNIST's real loss
surface; say so in its caption.
