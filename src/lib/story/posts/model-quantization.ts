import type { StoryConfig } from '../levels'

// Skills (one per act). Plan: docs/story-blog/plans/model-quantization.md
const config: StoryConfig = {
  slug: 'model-quantization',
  skills: [
    {
      id: 'memory',
      act: 'the-arithmetic',
      title: 'The arithmetic',
      can: 'Compute a model’s memory from its number of weights and the bits each one takes',
    },
    {
      id: 'formats',
      act: 'what-bits-buy',
      title: 'What bits buy',
      can: 'Say what FP32, FP16, BF16, INT8 and INT4 each spend their bits on',
    },
    {
      id: 'snap',
      act: 'snap-to-a-grid',
      title: 'Snap to a grid',
      can: 'Quantise and dequantise a row by hand, symmetric and asymmetric, and measure the error',
    },
    {
      id: 'outlier',
      act: 'the-outlier',
      title: 'The outlier',
      can: 'Say how one outlier hurts a row, and how groups and a careful range answer it',
    },
    {
      id: 'ste',
      act: 'training-through-a-staircase',
      title: 'Training through a staircase',
      can: 'Explain why rounding blocks training and what the straight-through estimator does about it',
    },
    {
      id: 'gptq',
      act: 'repaying-the-error',
      title: 'Repaying the error',
      can: 'Explain GPTQ: round one weight, then adjust the rest to cancel the error',
    },
    {
      id: 'awq',
      act: 'not-all-weights-are-equal',
      title: 'Not all weights are equal',
      can: 'Explain AWQ: protect the weights that large inputs pass through',
    },
    {
      id: 'choose',
      act: 'what-to-actually-do',
      title: 'What to actually do',
      can: 'Choose a format and a method for a real situation',
    },
  ],
  allRight: {
    suggest: 'what-to-actually-do',
    note: 'You got all four, so the basics are in place. Start from the last act, which puts the methods to work on real situations.',
  },
}
export default config
