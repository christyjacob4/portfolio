import type { StoryConfig } from '../levels'

// Skills (one per act) for "LoRA". Plan: docs/story-blog/plans/lora.md
const config: StoryConfig = {
  slug: 'lora',
  skills: [
    {
      id: 'bill',
      act: 'the-bill',
      title: 'The bill for the usual way',
      can: 'Add up what full fine-tuning costs in memory and in storage for each task',
    },
    {
      id: 'rank',
      act: 'simple-matrices',
      title: 'Simple matrices',
      can: 'Say what the rank of a matrix is and recognise a low-rank matrix on sight',
    },
    {
      id: 'bet',
      act: 'the-bet',
      title: 'The bet',
      can: 'State the low-rank bet about weight updates, the evidence for it, and when it can fail',
    },
    {
      id: 'thin',
      act: 'two-thin-matrices',
      title: 'Two thin matrices',
      can: "Write LoRA's update as two thin matrices, count its trainable numbers and trace the forward pass",
    },
    {
      id: 'init',
      act: 'starting-from-nothing',
      title: 'Starting from nothing',
      can: 'Say why one matrix starts at zero and the other at random, and what alpha over r does',
    },
    {
      id: 'where',
      act: 'where-and-how-thin',
      title: 'Where, and how thin',
      can: 'Choose which matrices to adapt and what rank to use for a task',
    },
    {
      id: 'qlora',
      act: 'on-a-4-bit-model',
      title: 'On a 4-bit model',
      can: 'Say what QLoRA adds to LoRA and where its memory goes',
    },
    {
      id: 'merge',
      act: 'folding-it-back',
      title: 'Folding it back',
      can: 'Merge an adapter into the weights and say what merging buys and what swapping buys',
    },
  ],
  allRight: {
    suggest: 'the-bet',
    note: 'You got all four, so Acts 1, 2, 4 and 5 fold to short recaps. Start at Act 3, the bet, or go straight to Check yourself at the end.',
  },
}

export default config
