# Deep Learning from First Principles

Source: `src/app/blog/posts/deep-learning-from-first-principles.mdx` (4,600 words, 7 figures).
Series position: 1 of 7. Assumes: school arithmetic. Nothing else.

## The story

**Opening puzzle.** A grid of 784 numbers between 0 and 1, shown as numbers. "Which digit is this?"
Nobody can say. One click folds the row into 28 by 28 and it is plainly a 7. The reader's eye did
something to those numbers that turned them into "7". The post builds a machine that does the same,
using one operation: multiply, add, bend.

**Running example.** That handwritten 7, and the old post's network: 784 inputs, 128 hidden units, 10
outputs, 101,770 parameters, trained with plain SGD to 93.6% in five epochs. Every figure shows that 7 or
that network.

**Through-line.** Try the obvious thing first and watch it fail. Write a "7 template" by hand and
score images against it (a dot product). It works on neat 7s and fails on slanted ones. Ten templates is
a matrix. Templates alone cannot solve XOR, so bend the output. Stack two layers. Turn scores into
probabilities. Then the real question: nobody can write 101,770 numbers by hand, so how does the machine
find them?

## Skill map

| # | Skill (the reader can...) | Old section |
|---|---|---|
| 1 | Treat anything (an image, a colour) as a vector and say what its direction and length mean | Vectors |
| 2 | Compute a dot product and read it as "how alike" | Dot Products |
| 3 | See a matrix multiply as many dot products at once, and predict the output shape | Matrix Multiplication, Tensors |
| 4 | Say why a neuron needs a bend (non-linearity), using XOR | The Neuron |
| 5 | Count a network's parameters and trace one forward pass | Deep Neural Networks |
| 6 | Turn scores into probabilities with softmax and say why it uses the exponential | The Softmax Function |
| 7 | Read a loss, and say which way gradient descent moves a weight | How Neural Networks Learn |
| 8 | Read a training loop line by line and say what each line is for | The complete training loop |

## Where are you starting? (diagnostic)
1. (easy, skill 1) A 28 by 28 greyscale image as a list of numbers: how many numbers? *784 / 28 / 56.*
2. (medium, skills 2 and 3) `[1, 2, 3] · [4, 5, 6]` is? *32 / [4, 10, 18] / 21.* (The list answer is the
   common confusion with element-wise product.)
3. (hard, skill 4) Two layers with no activation between them are equal to? *One layer / a deeper
   network / nothing useful.*
4. (hard, skill 7) The gradient of the loss for one weight is positive. To lower the loss, the weight
   should go? *Down / up / stay.*

## Acts

### Act 1. Everything is a list of numbers (skill 1)
- **Predict.** The opening. Then: "Nudge every pixel a little brighter. Did the vector's direction or its
  length change?"
- **Figure.** Rebuild `VectorVisualizer`: a 2D arrow the reader drags, with length and direction read
  out, next to the 7 as a 784-number strip that reshapes into the image.
- **Ends on.** How would you measure whether two images are alike?

### Act 2. One number for "how alike" (skill 2)
- **Exercise.** A hand-drawn template for 7 and three test images. The reader predicts which image
  scores highest, then watches the pixel-by-pixel multiply and sum.
- **Figure.** New: template matching by dot product, with a slanted 7 that scores badly. Angle between
  two draggable arrows with the dot product and cosine updating (from the old geometric section).
- **Are you sure?** "A bigger dot product always means more alike." Flaw: a brighter image scores higher
  with everything. This is why cosine similarity divides by the lengths.
- **Ends on.** One template gives one score. There are ten digits.

### Act 3. Ten templates at once (skill 3)
- **Predict.** A 10 by 784 matrix times a 784-vector: what shape comes out? Then with 32 images at once.
- **Figure.** `MatrixMultiplier` with a row and the input lit together as each output number is made;
  `TensorVisualizer` for the batch, as a stack of images flowing through the same matrix.
- **Callback (skill 2).** One output cell is blank; the reader computes it.
- **Ends on.** Ten hand-made templates score about as well as you would fear. And there is a problem no
  set of templates can solve.

### Act 4. The bend (skill 4)
- **Exercise.** Four XOR points on a plane and one draggable line. "Separate the blue from the orange."
  It cannot be done. The reader tries; the counter of misclassified points never reaches zero.
- **Figure.** `NeuronPlayground`: weights, bias and an activation switch. With ReLU on and two neurons,
  the plane folds and the points separate.
- **Find the flaw.** "Stack ten linear layers and you can fit any shape." (Diagnostic question 3.)
- **Ends on.** One bend made XOR possible. What do 128 of them do?

### Act 5. Layers (skill 5)
- **Predict.** 784 to 128 to 10: how many numbers must be learned? The reader builds the sum
  (784×128 + 128 + 128×10 + 10 = 101,770) with a scrubbable layer width.
- **Figure.** `NetworkDiagram` as a scroll-stepped forward pass with the old post's tiny 2-3-2 network
  and its real numbers ([1.0, 0.5] in, [0.27, 0.42] out), one step per paragraph.
- **Tell.** Why depth helps: early units respond to strokes, later ones to shapes. The PyTorch model,
  folded.
- **Ends on.** The network outputs ten raw scores like 2.1 and −0.3. How sure is it?

### Act 6. From scores to belief (skill 6)
- **Predict.** Scores [2, 1, 0]: is the top class twice as likely as the second? Then show softmax.
- **Figure.** `SoftmaxVisualizer` with draggable scores and a temperature-free view first; adding 100 to
  every score changes nothing (the stability note from the old post).
- **Are you sure?** "Just divide each score by the total." Flaw: negative scores.
- **Ends on.** An untrained network gives every digit about 10%. It has to get better. Better at what?

### Act 7. Being wrong, usefully (skill 7)
- **Predict.** The network gives the true digit 90%, then 10%, then 1%. Rank how much each should be
  punished. Reveal −log(p) as a curve the reader scrubs.
- **Exercise.** `GradientDescentLandscape`: the reader picks a step size to reach the bottom in the
  fewest steps. Too big bounces out. Too small crawls.
- **Tell.** Backpropagation in plain words: one backward pass gives all 101,770 slopes. Mini-batches.
- **Callback (skill 3).** What shape is the gradient of a 128 by 784 weight matrix?
- **Ends on.** Put the pieces in a loop.

### Act 8. Thirty seconds (skill 8)
- **Figure.** New: the old post's training log as a live replay. Accuracy climbs from 10% to 93.6% over
  five epochs while the first-layer weights, drawn as 28 by 28 images, turn from noise into stroke
  detectors. They are the learned templates from Act 2.
- **Exercise.** The training loop with one line removed (`optimizer.zero_grad()`): predict what goes
  wrong.
- **Close.** Back to the 784 numbers. The reader now knows every operation between them and "7". And
  93.6% is where the next post starts: one changed line takes it to 97.4%.

## Callbacks
Act 3 tests skill 2. Act 5 tests skill 3 (shapes). Act 7 tests skill 3. Act 8 tests skills 2 and 7.

## Edge case (level 5)
Initialise every weight to zero. Does the network learn? (No: every hidden unit gets the same gradient
and stays identical. Symmetry has to be broken by random starts.)

## Check yourself (final)
One per skill, then the integrative problem: a network is shown with its shapes, its loss stuck at 2.30
(which is −log(1/10)), and outputs of exactly 10% per class after 5 epochs. Three candidate causes: the
activation was left out, the learning rate is zero, the labels are shuffled. Which fit the evidence?

## Figures: keep, rebuild, new
- Rebuild: `VectorVisualizer`, `NetworkDiagram` (as a stepped forward pass), `GradientDescentLandscape`.
- Keep and restyle: `MatrixMultiplier`, `TensorVisualizer`, `NeuronPlayground`, `SoftmaxVisualizer`.
- New: numbers-to-image opening, template matching, XOR line, parameter counter, training replay.

## Honesty notes
The learned first-layer weights in Act 8 must come from really training the old post's model (a small
script, weights saved as a static file), not be drawn by hand. If that is not done, show the replay
without the weight images.
