# Report: Deep Learning from First Principles

## 1. What was built
Opening: Unfold (784 numbers folded into rows, with a numbers-per-row slider). Diagnostic of 4 questions.
- Act 1 Everything is a list of numbers: ArrowLab (two-pixel picture as an arrow: length vs direction), DimSeven (multiply vs add on the real 7). Q: predict dimming.
- Act 2 One number for how alike: TemplateLineup (Pick, scores hidden until answered), TemplateMatch (pixel-by-pixel product and sum), AngleLab (dot = lengths x cosine, draggable). Q: predict lowest score, Are you sure (length fools the dot product).
- Act 3 Ten templates at once: TenTemplates (10 average templates x the 7, with a handicap/bias switch), MiniMatmul (callback), ShapeLab (batch shapes), TensorShapes. Q: predict shape, blank cell (callback dot), why the 8 wins (callback dot), 64x128 dot products.
- Act 4 The bend: LineTry (one neuron on XOR, 4 activations, brute-force search shows 3 of 4 is the best), FoldPlane (two ReLU neurons fold the plane). Q: predict, find the flaw (stacked linear layers).
- Act 5 Layers: ParamCounter, ForwardPass (stepped, tiny 2-3-2 net, adjustable inputs), SevenThroughNet (real net on the real 7, before and after training). Q: count parameters, apply, shape callback.
- Act 6 From scores to belief: SoftmaxLab (three scores, divide-by-total switch, add-100, temperature), SevenBelief. Q: predict ratio (2.7x), Are you sure.
- Act 7 Being wrong, usefully: LossCurve, SlopeWalk, DescentLab (learning rate on a steep/shallow bowl), BackpropChain (stepped, numerical check), BatchNoise (real mini-batch gradients). Q: predict -log p at 1%, apply slope rule, Estimate best step size, gradient-shape callback.
- Act 8 The whole loop: TrainingReplay (real run, accuracy/loss, first-layer weights turn into strokes), LoopLines (stepped, code + state boxes), ZeroGradCurves (real runs with and without zero_grad), DrawDigit (the trained weights run in the page: draw a digit or pick a test image). Q: Estimate, Match, predict zero_grad, two callbacks.
- Edge case (zero init) with SymmetryDemo; Check yourself (10 questions incl. the loss-stuck-at-2.30 problem and the explain-it question).
26 figures, 37 questions, 13 code listings (all kept).

## 2. Departures from the plan
- Act 2's hand template is signed (amber/blue) and the lineup has four images (neat 7, upright 7, a 1, a 2); "slanted 7" became "upright 7" because that is what the real image is.
- Act 3 uses average templates (computed from training data) instead of ten hand-made ones, because they are real and give a true story: plain dot product calls the 7 an 8 (63.1% overall), a handicap fixes it (82.0%). This sets up bias.
- Added Act 2/3 callbacks, Act 7 BatchNoise (real gradients) and BackpropChain, Act 8 DrawDigit and Match, beyond the plan.
- Edge case: the plan said zero init leaves units identical. With ReLU and all zeros nothing moves at all (only output biases); identical units happen with a constant non-zero start. Both are shown, from real runs.
- Act 8 is titled "The whole loop" (the run takes about 10 s, not 30).
- Integrative problem: the missing-activation cause does NOT fit (the linear network reaches 90.9%); lr zero and shuffled labels fit.

## 3. Facts
Checked by running code (train_digits.py, torch 2.10, MNIST):
- The old printed log (93.6% test, 93.0% train) does not reproduce. Three seeds with the verbatim listing give 91.4 to 91.5% test, 90.6 to 90.7% train, epoch-1 loss 1.22 to 1.28. Printed log replaced by a real run (91.4%). Run time about 9 s, not 30 s.
- Old comment said the train/test gap meant "generalizing"; the real reason train < test is that training accuracy is averaged while weights improve. Rewritten.
- "Next post starts at 93.6%, one line gives 97.4%": Adam lr 0.001, same init, 5 epochs gives 97.4%; SGD baseline is 91.4%. (Optimizers post may still say 93.6.)
- Tiny network output: exact [0.265, 0.425]; old printed [0.27, 0.42]. Listing comment corrected.
- Vectors listing used torch.randn for pixel values in [0,1]; changed to torch.rand.
- Untrained probabilities are 8.6% to 11.8% per class (not exactly 10%); untrained loss 2.304; trained: 7 gets 97.3%.
- Average templates: plain dot 63.1%, with handicap 82.0% on 10,000 test images. Hand template: mean score 26.9 on 7s vs 13.6 on others.
- No bend: 90.9%. Zero init: 11.3%. Constant 0.05 init: 22.5%. No zero_grad: 79.6% after epoch 1, 20.7% after 5. lr 0: loss 2.3031; shuffled labels: 2.2985.
- Random 784-d vectors with mixed signs: angles 83 to 97 degrees in 2,000 pairs.
Softened old claims: "depth is exponentially more efficient" (now: for some families, with Telgarsky 2016 and Eldan and Shamir 2016), ReLU "solved" vanishing gradients (now "helps"), noise "helps escape local minima" (dropped), 1969 XOR proof "triggered a funding drought" (now "often said to have held back research"), "more configurations than atoms" (dropped).
Not verified against the papers themselves (from memory): the exact titles/years of Telgarsky, Eldan-Shamir, Zeiler-Fergus; Minsky and Papert 1969; Cybenko 1989. The edge/hierarchy claim about photograph networks is stated qualitatively.
The Adam figure (97.4%) and the noise figure are single runs/seeds.

## 4. Last lines of output
story-lint: `0 fail, 0 warn`
story-check: `info  8 acts, 37 questions, 32 figures, 3 stepped figures, 10184 words ... 0 fail, 0 warn`
build: `✓ Compiled successfully` (static export)
lint: `✖ 35 problems (0 errors, 35 warnings)`, none in my files
test:story: `ℹ pass 24  ℹ fail 0`

## 5. Looked at by eye
Desktop and phone screenshots of every figure (snap at 1440 and 390), the stepped figures at 1440, the Draw figure tested in the production build (draws a 1, reads a 7 correctly). Not satisfied: ForwardPass network is small on desktop and its calc box is mostly empty at step 1; the opening number wall starts on rows of zeros; phone views of the stepped figures (walk-390) and the wrong-answer feedback states were not inspected closely; not every question kind was driven by keyboard. Hand-drawn digits may be misread (stated in the page).

## 6. For the shared system
- storyCss caches figures.css in memory, so dev needs a restart after CSS edits.
- story-lint's "long inline maths" check mis-pairs `$` after one-line `$$...$$` and flags any two maths spans more than 70 characters apart.
- Built locally: Pix (SVG pixel pictures with run merging, signed mode), a `dl-cq` wrapper so container queries work inside <Pick> figures. Heavy data figures load as separate chunks straight from lazy.tsx.
- Next's dev server logs a 404 for a dynamic data chunk (dev only); production is fine.
