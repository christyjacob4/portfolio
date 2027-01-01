import type { StoryConfig } from '../levels'

// Skills (one per act). Plan: docs/story-blog/plans/optimizers.md
const config: StoryConfig = {
  slug: 'optimizers',
  skills: [
    {
      id: 'valley',
      act: 'the-zigzag',
      title: 'The zigzag',
      can: 'Predict where plain gradient descent struggles from the shape of the loss surface',
    },
    {
      id: 'momentum',
      act: 'memory',
      title: 'Memory',
      can: 'Compute a momentum update by hand and say what the memory buys',
    },
    {
      id: 'adam',
      act: 'a-step-size-per-weight',
      title: 'A step size per weight',
      can: 'Say what Adam’s two running averages each do, and why they need a correction at the start',
    },
    {
      id: 'adamw',
      act: 'the-bug-in-adam',
      title: 'The bug in Adam',
      can: 'Say what goes wrong with weight decay inside Adam, and what AdamW changes',
    },
    {
      id: 'loss',
      act: 'what-is-being-minimised',
      title: 'What is being minimised',
      can: 'Match a loss function to a task and say what each one punishes',
    },
    {
      id: 'schedule',
      act: 'the-step-size-over-time',
      title: 'The step size over time',
      can: 'Sketch a warm-up plus cosine schedule and say why each half exists',
    },
    {
      id: 'recipe',
      act: 'the-recipe',
      title: 'The recipe',
      can: 'Read a real LLM training recipe and name each piece',
    },
  ],
  allRight: {
    suggest: 'the-bug-in-adam',
    note: 'You got all four, so Acts 1 to 3 are folded to short recaps. Start at Act 4, or go straight to Check yourself at the end.',
  },
}

export default config
