import type { StoryConfig } from '../levels'

// Skills (one per act) for "Deep Learning from First Principles".
// Plan: docs/story-blog/plans/deep-learning-from-first-principles.md
const config: StoryConfig = {
  slug: 'deep-learning-from-first-principles',
  skills: [
    {
      id: 'vectors',
      act: 'everything-is-a-list',
      title: 'Everything is a list of numbers',
      can: 'Treat an image or a colour as a vector, and say what its length and its direction mean',
    },
    {
      id: 'dot',
      act: 'one-number-for-how-alike',
      title: 'One number for how alike',
      can: 'Compute a dot product, read it as how alike two things are, and say why length can fool it',
    },
    {
      id: 'matmul',
      act: 'ten-templates-at-once',
      title: 'Ten templates at once',
      can: 'See a matrix multiply as many dot products at once, and predict the shape it gives',
    },
    {
      id: 'bend',
      act: 'the-bend',
      title: 'The bend',
      can: 'Say why a neuron needs a bend (a non-linearity), using XOR',
    },
    {
      id: 'layers',
      act: 'layers',
      title: 'Layers',
      can: 'Count a network’s parameters and trace one forward pass',
    },
    {
      id: 'softmax',
      act: 'from-scores-to-belief',
      title: 'From scores to belief',
      can: 'Turn scores into probabilities with softmax, and say why it uses the exponential',
    },
    {
      id: 'loss',
      act: 'being-wrong-usefully',
      title: 'Being wrong, usefully',
      can: 'Read a loss, and say which way gradient descent moves a weight',
    },
    {
      id: 'loop',
      act: 'the-whole-loop',
      title: 'The whole loop',
      can: 'Read a training loop line by line and say what each line is for',
    },
  ],
  allRight: {
    suggest: 'layers',
    note: 'You got all four, so Acts 1 to 4 and Act 7 are folded to short recaps. Start at Act 5, or go straight to Check yourself at the end.',
  },
}

export default config
