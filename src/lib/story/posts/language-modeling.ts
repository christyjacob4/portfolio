import type { StoryConfig } from '../levels'

// One skill per act. Plan: docs/story-blog/plans/language-modeling.md
const config: StoryConfig = {
  slug: 'language-modeling',
  skills: [
    {
      id: 'cut',
      act: 'cutting-text',
      title: 'Cutting text',
      can: 'Split text into tokens and say why models use word pieces, not whole words or letters',
    },
    {
      id: 'embed',
      act: 'numbers-with-meaning',
      title: 'Numbers with meaning',
      can: 'Say what an embedding is and what “near” means in embedding space',
    },
    {
      id: 'order',
      act: 'order-matters',
      title: 'Order matters',
      can: 'Show why averaging word vectors loses the meaning of a sentence, and why a fixed input cannot take any length',
    },
    {
      id: 'rnn',
      act: 'a-network-with-notes',
      title: 'A network with notes',
      can: 'Run one step of a recurrent network by hand and unroll it through time',
    },
    {
      id: 'grad',
      act: 'one-hundred-multiplications',
      title: 'One hundred multiplications',
      can: 'Explain vanishing and exploding gradients from repeated multiplication',
    },
    {
      id: 'gates',
      act: 'gates',
      title: 'Gates',
      can: 'Say what each LSTM gate decides and why the cell state survives long distances',
    },
    {
      id: 'wall',
      act: 'the-wall',
      title: 'The wall',
      can: 'Name the two bottlenecks that gating cannot fix',
    },
  ],
  allRight: {
    suggest: 'the-wall',
    note: 'You got all four, so the last act is the one to read: it shows the two limits that gates cannot remove and leads straight into attention.',
  },
}
export default config
