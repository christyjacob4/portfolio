# Model Quantization

Source: `src/app/blog/posts/model-quantization.mdx` (5,700 words, 4 figures). Standalone.
Assumes: a model is a large set of numbers (weights); a layer multiplies inputs by them.

## The story

**Opening puzzle.** A 7-billion-parameter model takes 14 GB at 16 bits per weight. At 4 bits it takes
3.5 GB and, by the old post's account, answers almost as well. Four bits is sixteen possible values.
"Every weight in the model must now be one of sixteen numbers. How can sixteen be enough?" The reader
starts by trying it themselves.

**Running example.** One row of eight weights, including one outlier, quantised by hand to 4 bits. The
same row is used for the grid, the error, the outlier problem, per-group scales, and the two smart
methods. Sizes use the old post's 7B table (28, 14, 7, 3.5 GB).

**Through-line.** Bits cost memory → what a number format spends its bits on → the obvious method:
snap each weight to a grid → the outlier ruins the grid → finer grids for smaller groups, and choosing
the range with care → what if the model could be trained to expect rounding → what if one weight's
rounding error could be repaid by its neighbours (GPTQ) → what if some weights matter more because of
what flows through them (AWQ) → what people actually download and run.

## Skill map

| # | Skill (the reader can...) | Old section |
|---|---|---|
| 1 | Compute a model's memory from its parameters and bits | The Memory Arithmetic |
| 2 | Say what FP32, FP16, BF16, INT8 and INT4 each spend their bits on | Number Representations |
| 3 | Quantise and dequantise a row by hand, symmetric and asymmetric, and measure the error | Post-Training Quantization |
| 4 | Say how one outlier hurts, and how granularity and calibration answer it | Per-Tensor vs Per-Channel vs Per-Group, Calibration |
| 5 | Explain why rounding blocks training and what the straight-through estimator does | Quantization-Aware Training |
| 6 | Explain GPTQ: round one weight, adjust the rest to cancel the error | GPTQ |
| 7 | Explain AWQ: protect the weights that large activations pass through | AWQ |
| 8 | Choose a format and method for a real situation | GGUF, bitsandbytes, Choosing a Strategy |

## Where are you starting? (diagnostic)
1. (easy, skill 1) 7 billion weights at 4 bits each is? *3.5 GB / 28 GB / 7 GB.*
2. (medium, skill 3) You may use only the whole numbers −8 to 7 to store weights between −1 and 1. A
   weight of 0.30 is stored as? *2 (scale 1/8, rounds to 0.25) / 0 / 0.3.*
3. (hard, skill 4) Seven weights lie between −0.1 and 0.1 and one is 8.0. With one scale for the row and
   16 levels, what do the seven become? *All zero / fine / all 8.*
4. (hard, skill 5) What is the slope of the rounding function almost everywhere? *Zero / one /
   undefined.*

## Acts

### Act 1. The arithmetic (skill 1)
- **Predict.** The opening. `MemoryCalculator` with the reader choosing the model and bits, and a row of
  real devices the result does or does not fit on.

### Act 2. What bits buy (skill 2)
- **Exercise.** `NumberFormatExplorer`: the reader flips individual bits of an FP16 number and watches
  the value; then is asked to make the largest number, and the number closest to 0.1.
- **Explain why.** BF16 keeps FP32's range and gives up precision. Why would training want that trade?
- **Ends on.** An integer has no exponent at all. So the meaning of its steps has to be kept somewhere
  else: the scale.

### Act 3. Snap to a grid (skill 3)
- **Exercise.** The centrepiece. The running row with the outlier removed. The reader picks the scale
  (drags the grid), each weight snaps to its nearest level, and the error bars show. Find the scale with
  the least total error. Then `QuantizationDemo` adds the zero-point for a row that is all positive.
- **Are you sure?** "Rounding errors average out, so they do not matter." (They pass through a matrix
  multiply and can add up in one direction.)
- **Callback (skill 1).** How many bytes did the row take before and after, counting the stored scale?

### Act 4. The outlier (skill 4)
- **Predict.** Put the outlier back. What happens to the other seven? (Diagnostic question 3, now
  visible: they collapse to zero.)
- **Exercise.** Two cures, tried by hand. Clip the range (the outlier is wrong, the rest are right) and
  split the row into groups with their own scales (everything is right, at the cost of storing more
  scales). The reader finds the clipping point with the least error; this is calibration.
- **Ends on.** These are all done after training. Could the model be taught to live on a grid?

### Act 5. Training through a staircase (skill 5)
- **Figure.** New: the rounding function as a staircase with its slope (zero) drawn underneath, and the
  straight-through estimator's pretend slope (one) drawn over it.
- **Predict.** A weight sits at 0.24 on a grid with steps of 0.25. The gradient says "go up a little".
  With true rounding, what does the stored value do? With the pretend slope, after several steps?
- **Tell.** Fake quantisation nodes and the old post's table of when to use training-time and
  post-training methods. Code folded.

### Act 6. Repaying the error (skill 6)
- **Exercise.** A layer with three weights and a fixed set of inputs. The reader rounds the first
  weight, sees the output shift, then nudges the other two (still unrounded) to bring the output back.
  That is GPTQ. The Hessian is introduced only as "which nudges are cheapest".
- **Find the flaw.** "GPTQ makes each weight closer to its original value." (It makes the layer's
  *output* closer; individual weights move further.)
- **Tell.** The algorithm and code, folded.

### Act 7. Not all weights are equal (skill 7)
- **Predict.** Two weights of the same size. One multiplies an input that is usually 50, the other an
  input that is usually 0.01. Rounding which one does more damage?
- **Figure.** New: scale the important column up before rounding and its input down by the same factor;
  the product is unchanged and the error on that column shrinks.
- **Tell.** AWQ against GPTQ from the old post. `PerplexityVsBits` as the scoreboard for all methods,
  with the cliff below 4 bits.

### Act 8. What to actually do (skill 8)
- **Apply.** A decision figure from the old post's strategy table: the reader picks their situation
  (laptop with no GPU, one 24 GB card, a production server, fine-tuning) and gets a format and method,
  with the reason.
- **Tell.** GGUF names decoded (what Q4_K_M means), the llama.cpp and bitsandbytes commands, folded.
- **Close.** Sixteen values are enough because the grid is chosen per group, the errors are repaid, and
  the weights that matter are protected.

### Reference (folded)
Activation quantisation, SmoothQuant, sub-4-bit work, the benchmark script.

## Callbacks
Act 3 tests skill 1. Act 4 tests skill 3. Act 6 tests skill 3. Act 7 tests skill 4 (outliers again, in
the activations). Act 8 tests all.

## Edge case (level 5)
Why does going from 4 bits to 3 hurt far more than going from 8 to 4?

## Check yourself (final)
One per skill, then the integrative problem: a model quantised to 4 bits with one scale per whole
tensor gives nonsense; the same model at 4 bits with a scale per group of 32 works. Explain the
difference using the running row, and estimate the extra bits per weight the group scales cost.

## Figures: keep, rebuild, new
- Rebuild: `QuantizationDemo` (drag the grid; then the outlier).
- Keep and restyle: `MemoryCalculator`, `NumberFormatExplorer`, `PerplexityVsBits`.
- New: staircase and pretend slope, repay-the-error layer, protect-the-column, decision figure.

## Honesty notes
Perplexity values must be the old post's (check that it cites where they come from; if it does not, say
"illustrative" on the chart). Device prices in the old post's opening are dated; drop them.
