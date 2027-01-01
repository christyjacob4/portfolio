# LoRA & Parameter-Efficient Fine-Tuning

Source: `src/app/blog/posts/lora.mdx` (5,500 words, 4 figures). Standalone.
Assumes: matrix multiplication, what training a weight means. Says so at the top and links to Deep
Learning from First Principles.

## The story

**Opening puzzle.** Fine-tuning a 7-billion-parameter model the usual way changes all 7 billion
numbers. LoRA trains about 0.2% of that (the old post's run: 13.6 million of 6.75 billion) and lands in
nearly the same place. "Where did the other 99.8% go? Were they never needed?" The answer is not that
the weights are unimportant. It is that the *change* fine-tuning makes to them is much simpler than the
weights themselves.

**Running example.** One weight matrix, 4,096 by 4,096 (16.8 million numbers), and its update ΔW. First
as a tiny 6 by 6 the reader can see whole; then at full size for the counting. The same matrix is used
for rank, the decomposition, the forward pass, the initialisation and the merge.

**Through-line.** The cost of the usual way → what "simple" means for a matrix (rank) → the bet that
updates are simple → build it: two thin matrices → why it starts as a no-op → where to put it and how
thin → stack it on a 4-bit model (QLoRA) → fold it back in so it costs nothing to run. The catalogue of
other methods, variants, the training walkthrough and the debugging guide follow as a reference section.

## Skill map

| # | Skill (the reader can...) | Old section |
|---|---|---|
| 1 | Add up what full fine-tuning costs in memory and in storage per task | The Fine-Tuning Dilemma |
| 2 | Say what a matrix's rank is and recognise a low-rank matrix on sight | What is matrix rank? |
| 3 | State the low-rank bet about weight updates and the evidence for it | Intrinsic Dimensionality |
| 4 | Write LoRA's update as two thin matrices, count its parameters, and trace the forward pass | LoRA: the core idea, savings, forward pass |
| 5 | Say why one matrix starts at zero and the other random, and what alpha over r does | Initialization, rank-alpha |
| 6 | Choose which layers and what rank for a task | Where to Apply LoRA, Rank Selection |
| 7 | Say what QLoRA adds and where its memory goes | QLoRA |
| 8 | Merge an adapter and say what merging buys and what swapping buys | Merging LoRA Weights |

## Where are you starting? (diagnostic)
1. (easy, skill 1) You fine-tune one 7B model for 10 customers the usual way. How many full copies do
   you store? *10 / 1 / 2.*
2. (medium, skill 2) A 100 by 100 matrix where every row is a multiple of the first row. How many
   numbers do you need to describe it? *About 200 / 10,000 / 100.*
3. (hard, skill 4) A 4,096 by 4,096 update written as B (4,096 by 8) times A (8 by 4,096). Trainable
   numbers? *65,536 / 16.8 million / 64.*
4. (hard, skill 5) At the start of LoRA training, what does the adapter add to the model's output?
   *Exactly nothing / small noise / a copy of W.*

## Acts

### Act 1. The bill for the usual way (skill 1)
- **Predict.** The opening. Then `MemorySavings` rebuilt as a stacked bar the reader assembles: weights,
  gradients, optimizer state, activations. Guess the total for a 7B model before it adds up.
- **Ends on.** What if the change you need is far smaller than the model?

### Act 2. Simple matrices (skill 2)
- **Exercise.** Four 6 by 6 grids as heat maps. "Which of these could you describe with the fewest
  numbers?" One is a single column times a single row (rank 1), one is two such added (rank 2), one is
  noise. Then `RankExplorer`: the reader builds a matrix by adding rank-1 layers, and compresses a
  picture by keeping only its top few.
- **Are you sure?** "A low-rank matrix is one with lots of zeros." (Sparse and low-rank are different;
  show a dense rank-1 grid.)

### Act 3. The bet (skill 3)
- **Predict.** A fine-tuned weight matrix minus the original. The reader guesses how many of its 4,096
  directions carry most of the change before the old post's evidence is shown (Aghajanyan et al. on
  intrinsic dimension; the LoRA paper's rank results).
- **Tell.** This is an empirical finding, not a theorem. Say when it fails (the old post's "performance
  gap" section).

### Act 4. Two thin matrices (skill 4)
- **Exercise.** `LowRankDecomposition` with a scrubbable r: the reader sets r to 8 and counts
  2 × 4,096 × 8 against 4,096². Then r = 64.
- **Figure.** `LoRAForwardPass` as a scroll-stepped figure: the input goes down two paths (the frozen W
  and the small B·A), which are added. Frozen parts drawn grey and locked, trainable parts in colour.
- **Callback (skill 2).** What is the largest rank B·A can have?
- **Ends on.** If B and A both start random, the model is damaged before training begins.

### Act 5. Starting from nothing (skill 5)
- **Predict.** Three starts: both random, both zero, one zero and one random. For each, what is the
  output at step 0 and what is the gradient? (Both zero never moves. The reader works out why from the
  product rule on a 1 by 1 case: b × a with both 0.)
- **Tell.** The old post's code showing the adapter contributes nothing at init. Alpha over r as a
  volume knob, with the old post's rank sweep.

### Act 6. Where, and how thin (skill 6)
- **Figure.** New: a Transformer block with every weight matrix clickable. Each click adds an adapter
  and updates the trainable count and the old post's reported quality for that choice.
- **Apply.** Three tasks (change the tone, teach a new domain's vocabulary, a quick demo on a laptop):
  pick rank and layers from the old post's guidelines.
- **Callback (skill 4).** Double r. What happens to the count?

### Act 7. On a 4-bit model (skill 7)
- **Predict.** The base model is squeezed to 4 bits and frozen; the adapter trains in 16 bits. Guess the
  memory for a 65B-class model (the old post's comparison table). Three ideas, one sentence each: NF4,
  double quantisation, paged optimizers. Link to the Quantization post for the first.
- **Find the flaw.** "Gradients flow into the 4-bit weights and update them."

### Act 8. Folding it back (skill 8)
- **Exercise.** On the 6 by 6: add B·A into W by hand for one cell. Now there is one matrix again and
  inference is unchanged in speed.
- **Apply.** One base model, three adapters of about 50 MB each (the old post's figure): the reader
  switches between them and sees what is loaded. Adapter arithmetic as the old post describes it,
  marked experimental.
- **Close.** The opening question, answered: the 99.8% were needed, and they were already right.

### Reference (folded, not part of the skill map)
Other methods (prefix tuning, adapters, IA3) with the old comparison table; variants (DoRA, AdaLoRA,
LoRA+); the full training walkthrough; the debugging guide as a symptom-to-cause lookup; "when to use
what" as a decision figure.

## Callbacks
Act 4 tests skill 2. Act 6 tests skill 4. Act 8 tests skills 4 and 5.

## Edge case (level 5)
Two adapters trained separately for two tasks are added together. Why is the result not the same as
training one adapter on both tasks?

## Check yourself (final)
One per skill, then the integrative problem: a run where the loss does not move from step 0, with a
config shown (both matrices initialised to zero, r = 8, alpha = 16, adapters on the query and value
matrices). Find the cause, and say which other settings were fine.

## Figures: keep, rebuild, new
- Rebuild: `MemorySavings` (assembled bar), `LoRAForwardPass` (stepped).
- Keep and restyle: `RankExplorer`, `LowRankDecomposition`.
- New: which-grid-is-simplest, three-starts, clickable block, merge by hand, adapter switcher,
  decision figure.

## Honesty notes
Every count, percentage and memory figure comes from the old post or the papers it cites; recompute the
arithmetic ones. Quality numbers for layer choices are the LoRA paper's; cite the table.
