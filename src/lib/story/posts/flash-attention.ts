import type { StoryConfig } from '../levels'

// Skills (one per act) for "Flash Attention".
// Plan: docs/story-blog/plans/flash-attention.md
const config: StoryConfig = {
  slug: 'flash-attention',
  skills: [
    {
      id: 'size',
      act: 'the-grid-that-does-not-fit',
      title: 'The grid that does not fit',
      can: 'Work out how big the attention grid is for a given length, and say how it grows',
    },
    {
      id: 'trips',
      act: 'near-memory-and-far-memory',
      title: 'Near memory and far memory',
      can: 'Describe a GPU’s two kinds of memory and say why the trips between them take the time',
    },
    {
      id: 'tiles',
      act: 'tiles',
      title: 'Tiles',
      can: 'Explain how attention can be computed tile by tile without ever storing the whole grid',
    },
    {
      id: 'online',
      act: 'a-softmax-in-pieces',
      title: 'A softmax in pieces',
      can: 'Compute a softmax in two blocks with a running maximum and a running sum, and get the exact answer',
    },
    {
      id: 'kernel',
      act: 'the-kernel',
      title: 'The kernel',
      can: 'Read the tiled loop and say what sits in near memory at each moment',
    },
    {
      id: 'verdict',
      act: 'same-answer-far-less-memory',
      title: 'Same answer, far less memory',
      can: 'Read the results and say why the method is both faster and exact, and what versions 2 and 3 changed',
    },
  ],
  allRight: {
    suggest: 'a-softmax-in-pieces',
    note: 'You got all four, so the grid and the two kinds of memory will be familiar: start at Act 4, where the softmax is done in pieces, or go straight to Check yourself at the end.',
  },
}

export default config
