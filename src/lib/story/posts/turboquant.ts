import type { StoryConfig } from '../levels'

// Skills (one per act). Plan: docs/story-blog/plans/turboquant.md
const config: StoryConfig = {
  slug: 'turboquant',
  skills: [
    {
      id: 'problem',
      act: 'what-has-to-survive',
      title: 'What has to survive',
      can: 'Say what compressing a key has to preserve: bits per number, the squared error, and why dot products must come out right on average',
    },
    {
      id: 'rotation',
      act: 'scramble-first',
      title: 'Scramble first',
      can: 'Explain what a random rotation does to a spiky vector and why that lets one fixed set of levels fit every vector',
    },
    {
      id: 'levels',
      act: 'where-to-put-the-levels',
      title: 'Where to put the levels',
      can: 'Place quantisation levels for a known bell curve, and say how this differs from evenly spaced levels with a scale',
    },
    {
      id: 'guarantee',
      act: 'how-good-is-that',
      title: 'How good is that',
      can: 'Read the error-against-bits chart: how much each extra bit buys, and how close it gets to the best possible',
    },
    {
      id: 'bias',
      act: 'the-lean',
      title: 'The lean',
      can: 'Tell a lean (bias) from random error, and say why a lean matters more for attention than a larger random error',
    },
    {
      id: 'correction',
      act: 'one-bit-to-straighten-it',
      title: 'One bit to straighten it',
      can: 'Explain how keeping one sign bit per direction gives an estimate of the leftover error that is right on average',
    },
    {
      id: 'pipeline',
      act: 'the-whole-thing',
      title: 'The whole thing',
      can: 'Put the three steps in order, count what is stored, and say when not to use the method',
    },
  ],
  allRight: {
    suggest: 'the-lean',
    note: 'You got all four, so the rotation and the lean are familiar. Start at Act 5, where the lean is measured on real numbers, and come back to the earlier acts if anything there is new.',
  },
}

export default config
