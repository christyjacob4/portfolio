# Flash Attention

Source: `src/app/blog/posts/flash-attention.mdx` (2,100 words, 2 figures).
Series position: 7 of 7. Assumes from the Attention post: the scores matrix, softmax by row, the
weighted sum. From KV caching: that memory, not arithmetic, is often the limit.

## The story

**Opening puzzle.** A GPU can do trillions of multiplications a second. Attention over a long document
is slow on it anyway. "Where does the time go?" Three choices: the multiplications, the softmax, moving
numbers around. It is the third. The attention matrix for 100,000 tokens is 20 GB for one head, and the
chip spends its time carrying that matrix to far memory and back while its arithmetic units wait. Flash
Attention computes the same answer and never writes the matrix down.

**Running example.** One query row and its scores, small enough to do by hand (8 scores, processed in
two blocks of 4). The same row is used for the memory picture, the tiling and the running softmax.

**Through-line.** The matrix is too big → the real cost is the trips, not the size → so work in blocks
that fit next to the processor → but softmax needs the whole row before it can divide → the trick: keep
a running maximum and a running sum and correct as you go → the same answer, a fraction of the memory.

## Skill map

| # | Skill (the reader can...) | Old section |
|---|---|---|
| 1 | Compute the attention matrix's size for a given length and say how it grows | The O(N²) Problem |
| 2 | Describe a GPU's two kinds of memory and say why trips between them dominate | The Hardware Reality |
| 3 | Explain tiling: computing attention block by block without storing the whole matrix | The Solution: Tiling |
| 4 | Compute a softmax in two blocks using a running maximum and running sum, and get the exact answer | The online softmax trick |
| 5 | Read the kernel's structure and say what lives in fast memory at each moment | Implementation |
| 6 | Read a benchmark and say why the result is both faster and exact; say what versions 2 and 3 changed | Benchmarking, Flash Attention 2 and 3 |

## Where are you starting? (diagnostic)
1. (easy, skill 1) Sequence length doubles. The attention matrix's memory? *Four times / double / same.*
2. (medium; callback to the Attention post) To turn one row of scores into weights, softmax needs?
   *Every score in the row / only the largest / only the neighbours.*
3. (hard, skill 2) A program is "memory-bound". What is it waiting for? *Data to arrive from memory /
   free memory / the arithmetic.*
4. (hard, skill 4) You have seen half a row of scores and computed a softmax over that half. The second
   half arrives. Can you fix your answer without going back to the first half's scores? *Yes, if you
   kept the maximum and the sum / no / only approximately.*

## Acts

### Act 1. The matrix that does not fit (skill 1)
- **Predict.** The reader drags the sequence length; before it shows, they guess the memory at 100,000
  tokens. `MemoryScalingChart` with a line for a real GPU's memory, crossed around the point the old
  post's script crashes.
- **Tell.** The formula and the old post's measurement script, folded.
- **Ends on.** So buy more memory? The size is not even the main cost.

### Act 2. Near memory and far memory (skill 2)
- **Predict.** The opening question, here. Then `GPUMemoryDiagram` rebuilt as a scroll-stepped figure of
  the eight steps in the old post: each read and write of the big matrix is a slow trip, drawn to scale
  in time, with the arithmetic units idle (greyed) during trips.
- **Explain why.** Why does PyTorch write the scores matrix to far memory at all? (Each operation is
  separate and must leave its result somewhere the next one can find it.)
- **Are you sure?** "A GPU with faster arithmetic would fix this."
- **Ends on.** What if the whole computation for a small piece of the matrix happened in near memory,
  start to finish?

### Act 3. Tiles (skill 3)
- **Figure.** New: the N by N matrix as a grid that is never fully drawn. A tile-sized window slides over
  it; inside the window scores, softmax and weighted sum all happen; only the output rows persist. A
  counter compares slow trips with Act 2.
- **Predict.** The window has just finished the first tile of a row. Can it write that tile's share of
  the output yet? (Not correctly: the softmax's divisor depends on tiles it has not seen.)
- **Ends on.** Softmax needs the whole row. That is the entire difficulty.

### Act 4. A softmax you can do in pieces (skill 4)
- **Exercise.** The centrepiece. Eight scores in two blocks of four. The reader computes the softmax of
  block one as if it were the whole row (maximum, sum of exponentials, running output). Block two
  arrives with a larger maximum. The reader applies the correction: rescale the old sum and the old
  output by exp(old maximum − new maximum), add the new block, and divide once at the end. The figure
  checks each number and then shows the one-shot softmax beside it: identical.
- **Find the flaw.** "This is an approximation that gets close enough." (It is exact; nothing is
  dropped.)
- **Tell.** The accumulator code from the old post, now three lines the reader has already done by hand.
- **Callback (Attention post).** Why subtract the maximum before the exponential at all?

### Act 5. The kernel (skill 5)
- **Figure.** The old post's implementation with the stepped figure beside it: as the reader scrolls
  through the loop, the figure shows what is in near memory on that line (a block of Q, a block of K and
  V, the running maximum, sum and output).
- **Predict.** The backward pass needs the attention weights, which were never stored. What can it do?
  (Recompute them tile by tile from Q and K, which is cheaper than a trip to far memory.) Only include
  this if the old post makes the claim; otherwise leave it for the edge case.
- **Callback (skill 3).** How many tiles for a 16,384-token row with a 128-token block?

### Act 6. Same answer, flat memory (skill 6)
- **Predict.** At 16,384 tokens: will the two outputs differ at all? By how much does memory differ?
- **Figure.** New: memory against length for both methods (one curve bends upward, one stays nearly
  flat), and the old post's reported speed range of 2 to 4 times.
- **Tell.** Versions 2 and 3 in the old post's words. The one-line PyTorch call that does all of this.
- **Close.** The opening choice again. The lesson of the series' last post: the maths did not change at
  all; the order of operations did.

## Callbacks
Act 4 tests the Attention post (softmax). Act 5 tests skill 3. Act 6 tests skills 1 and 2.

## Edge case (level 5)
Flash Attention removes the N by N memory. Does it remove the N by N computation? What does that say
about a million-token context?

## Check yourself (final)
One per skill, then the integrative problem: three "optimisations" a colleague proposes (store the
matrix in half precision; compute the softmax on only the top 32 scores per row; tile and keep running
statistics). For each: does memory still grow with the square of the length, and is the output still
exact?

## Figures: keep, rebuild, new
- Rebuild: `GPUMemoryDiagram` (stepped, with time to scale), `MemoryScalingChart`.
- New: sliding tile window, running softmax by hand, code-with-memory view, memory-against-length pair.

## Honesty notes: check these in the old post
- "SRAM ... only about 20 MB per streaming multiprocessor." The Flash Attention paper gives about 192 KB
  of on-chip SRAM per streaming multiprocessor on an A100, across 108 of them, so roughly 20 MB in
  total. Check the paper and correct the wording. The old post also expands SRAM as "Shared Memory"; it
  is static RAM.
- The timing diagram's proportions must come from the bandwidth numbers in the paper or be labelled
  "not to scale".
- The benchmark script in the old post prints no recorded output. Report the paper's or the old post's
  stated range (2 to 4 times) and do not invent milliseconds.
