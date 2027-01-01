# Report: Regularization & Stability story post

Written up from the builder's final message (the builder could not write this file itself).

## 1. What was built

An opening puzzle, a 4-question diagnostic, 7 acts, an edge case and Check yourself: 37 questions,
25 figures, 6 code listings (all kept), about 9,600 words.

Acts: 1 The student who memorised (`CurvePick`, `GapCurves`, `ShuffledLabels`); 2 A tax on large
weights (`DecayWalk`, `WeightPictures`, `RidgeFit`); 3 Training with units missing (`RemedyTable`,
`KnockOut`, `DropoutSteps`, `DropoutLab`); 4 The signal that fades (`FadeChain`, `DepthLab`,
`TrainDeep`, `ClipLab`); 5 The plus sign (`PathsLab`); 6 Keeping numbers in range (`NormGrid`,
`NormCompute`); 7 The block (`BlockFlow`, `Ladder`, `Toolbox`). Opening: `ReportCards`. Edge case:
`DropNormLab`.

## 2. Departures from the plan

- The opening is two models that both score 100.0% on the digits they studied; the old post's
  99.8 against 96.1 does not reproduce.
- Act 3's "knock units out by hand" is a slider over random removals on two real trained networks.
- Acts 4 and 5 run a random deep network live, forward and backward, beside real 20-layer runs.
- Act 7 keeps the sorting question and shows the right order as a stepped figure; a difference
  between pre-norm and post-norm is claimed only by citation (Xiong et al., 2020).

## 3. Facts

Measured with `train_reg.py` in the figures folder (raw output in `train_reg_results.json`): the
first post's 784-128-10 network on the first 1,000 MNIST training digits, all 10,000 test digits,
AdamW at 0.001, batch 64, 100 epochs, mean of 5 seeds. Also: shuffled labels for 300 epochs; five
20-layer networks (gradient per layer at the start, and 3 epochs of training); the ladder on all
of MNIST.

Corrected (old → new):

- "Without dropout 99.8% train and 91.2% test; with dropout 96.1 and 93.5" → measured: 100.0 train
  and 87.9 test without; 100.0 and 88.4 with dropout 0.5; 100.0 and 89.4 with dropout also on the
  pixels. Loss on new digits: 0.55, 0.49, 0.41. The remedies gain 0.3 to 1.5 points of accuracy
  here and much more in loss, and the post says so plainly.
- "At inference, outputs are scaled by (1 − p)" is the 2014 convention; PyTorch scales the
  survivors by 1/(1 − p) in training. The post explains both.
- ResNet's "3.57% error" is the top-5 error of an ensemble (He et al., 2015).
- The 2017 Transformer applies dropout 0.1 to each sub-layer output and to the embeddings.
- "Vanishing gradients become impossible by construction" is rewritten: a residual network whose
  branches are not shrunk makes the gradient grow, which the post shows.
- Dropped or softened: "up to 128 layers", "every modern Transformer uses all five", typical
  dropout-rate ranges with no source.
- The ladder 93.6 / 97.4 / 97.6 / 97.8 / 98.1 → measured 91.5 / 97.5 / 97.4 / 97.0 / 98.2. (The
  reviewer then aligned the rows shared with the Optimizers post to that post's runs.)

Checked against the papers: Xiong et al. 2020; Loshchilov and Hutter 2019; He et al. 2015 (ResNet
and initialisation); Zhang et al. 2017 (random labels); Zhang and Sennrich 2019 (RMSNorm); LLaMA.

Not verified (from memory): Srivastava et al. 2014 on rates; the 2017 paper's dropout placement;
GPT-2's 1/√N residual scaling; Ioffe and Szegedy 2015 and Ba et al. 2016; a 2025 paper on dropout
in single-epoch pretraining seen only in a search summary.

## 4. Checks

`story-lint`: 0 fail, 0 warn. `story-check`: 0 fail (contrast warnings are handled in the UI
pass). Build passes. 24 tests pass.

## 5. Looked at by eye, and not satisfied with

Every figure and every step at 1440 and 390. Not satisfied: the weight-picture tiles are small on
a phone; DepthLab's log axis changes as the sliders move; in the ladder the AdamW and cosine rows
go down and the post only says it is a short run.

## 6. For the shared system

`next dev` must be opened as `localhost`, not `127.0.0.1`, or hydration silently fails. A
reusable line chart is in `Chart.tsx` and a live deep-network simulator in `sim.ts`.
- regularization: during the UI pass the reviewer had the four ladder rungs shared with the Optimizers post set to that post's runs (91.5, 97.3, 97.3, 96.9); the last rung (98.2) is this post's own.
