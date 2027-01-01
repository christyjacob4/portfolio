import type { StoryConfig } from '../levels'

// Skills (one per act) for "Regularization & Stability".
// Plan: docs/story-blog/plans/regularization.md
const config: StoryConfig = {
  slug: 'regularization',
  skills: [
    {
      id: 'memorising',
      act: 'the-student-who-memorised',
      title: 'The student who memorised',
      can: 'Spot memorisation from a pair of training and test curves',
    },
    {
      id: 'decay',
      act: 'a-tax-on-large-weights',
      title: 'A tax on large weights',
      can: 'Say what weight decay does to a weight at every step and why small weights generalise better',
    },
    {
      id: 'dropout',
      act: 'training-with-units-missing',
      title: 'Training with units missing',
      can: 'Say what dropout does in training and what changes at test time',
    },
    {
      id: 'fading',
      act: 'the-signal-that-fades',
      title: 'The signal that fades',
      can: 'Predict what happens to a gradient that is multiplied through many layers',
    },
    {
      id: 'residual',
      act: 'the-plus-sign',
      title: 'The plus sign',
      can: 'Say why adding the input back (a residual connection) keeps the gradient alive',
    },
    {
      id: 'norm',
      act: 'keeping-numbers-in-range',
      title: 'Keeping numbers in range',
      can: 'Tell batch norm, layer norm and RMSNorm apart by what they average over',
    },
    {
      id: 'block',
      act: 'the-block',
      title: 'The block',
      can: 'Put the pieces of the modern block in the right order and say what each one protects against',
    },
  ],
  allRight: {
    suggest: 'keeping-numbers-in-range',
    note: 'You got all four, so the first five acts will be familiar: start at Act 6, or go straight to Check yourself at the end.',
  },
}
export default config
