# RLHF

Source: `src/app/blog/posts/rlhf.mdx` (5,300 words, 4 figures). Standalone.
Assumes: a language model predicts the next token and is trained by gradient descent; softmax.

## The story

**Opening puzzle.** The old post's own example: ask a raw pre-trained model for a Python function that
sorts a list, and it may reply with an encyclopaedia paragraph about sorting. The reader is shown three
continuations of the same prompt and asked which one the model "prefers". It has no preference: all
three are likely text. "The model is not broken. It is doing exactly what it was trained to do. So how
do you train for 'what the person wanted' when nobody can write that down as a formula?"

**Running example.** One prompt and a small set of candidate replies (the useful one, the encyclopaedia
one, a confident wrong one, an over-cautious one). They are ranked by people, scored by the reward
model, pushed up and down by PPO, and compared directly by DPO.

**Through-line.** Predicting text is not helping → show it good answers (SFT), which copies but cannot
judge → people cannot score an answer but can say which of two is better → turn comparisons into a
score → push the model toward high scores, on a leash so it does not wreck itself → skip the score and
the loop entirely (DPO) → replace the people with a written set of principles and a model → what still
goes wrong.

## Skill map

| # | Skill (the reader can...) | Old section |
|---|---|---|
| 1 | Say what pre-training rewards and name the three ways that falls short | Part I |
| 2 | Say what supervised fine-tuning teaches and what it cannot | Part II |
| 3 | Turn pairwise preferences into a score and compute the chance one answer beats another | Part III |
| 4 | Explain the objective: more reward, but stay close to the starting model, and why | Part IV (objective, KL) |
| 5 | Explain PPO's clipped step and count the models held in memory | Part IV (PPO) |
| 6 | Explain how DPO gets the same effect from preferences alone | Part V |
| 7 | Say what changes when a model, guided by written principles, gives the feedback | Part VI |
| 8 | Recognise reward hacking and mode collapse, and say why evaluation is hard | Part VII |

## Where are you starting? (diagnostic)
1. (easy, skill 1) A pre-trained model was trained to do one thing. What? *Predict the next token / be
   helpful / answer questions.*
2. (medium, skill 3) It is easier for a person to? *Say which of two answers is better / give an answer
   a score out of 100 consistently.* Why does that matter?
3. (hard, skill 4) You train a model to maximise a learned score with no other limit. What do you
   expect? *It finds strange outputs the scorer over-rates / it becomes ideal / nothing changes.*
4. (hard, skill 6) DPO removes two things from the RLHF pipeline. Which? *The separate reward model and
   the sampling loop / the preference data and the base model / the fine-tuning.*

## Acts

### Act 1. The model that only continues (skill 1)
- **Predict.** The opening. Then the three failures from the old post, each as one prompt with a real
  kind of bad continuation, and the reader names what is wrong with each (unhelpful, unsafe, made up).
- **Figure.** `RLHFPipeline` as the map of the post: three stages, greyed out, lit as the acts reach
  them. This doubles as the skill map's picture.

### Act 2. Show it good answers (skill 2)
- **Predict.** After training on 10,000 good question-and-answer pairs, the model meets a question unlike
  any of them. What does it have to go on?
- **Tell.** What SFT teaches (the form of an answer) and its limits, from the old post: it copies the
  demonstrator's average, it cannot tell a great answer from an acceptable one, and demonstrations are
  expensive. Code folded.
- **Ends on.** People are bad at writing perfect answers and good at something else.

### Act 3. Which is better? (skill 3)
- **Exercise.** The reader is the annotator: five pairs from the running replies, pick the better one.
  Their choices train a tiny scorer live. `RewardModelViz` then shows scores for all the replies,
  including ones the reader never compared.
- **Exercise.** Two scores, 2.0 and 0.5: the chance the first is preferred is the sigmoid of the
  difference. The reader computes it (about 82%).
- **Are you sure?** "A score of 4 is twice as good as a score of 2." (Only differences mean anything.)
- **Tell.** Bradley-Terry, the loss, architecture and training code folded. The old post's warning that
  the policy can only be as good as this scorer.

### Act 4. More reward, on a leash (skill 4)
- **Predict.** New figure: a simulated policy optimised for the reward with a slider for the leash (the
  KL weight). With no leash, the reader guesses what the top-scoring reply will look like; it degenerates
  into the scorer's blind spot. With too tight a leash nothing changes.
- **Explain why.** Why measure distance from the *starting* model in particular?
- **Callback (skill 3).** The scorer was trained on pairs of sensible replies. What does that say about
  its scores for nonsense?

### Act 5. Small, safe steps (skill 5)
- **Figure.** `PPOTrainingLoop` as a scroll-stepped loop: sample replies, score them, compute how much
  better than expected each was, update, repeat. The clipped objective as a curve the reader scrubs: past
  a point, a bigger change earns nothing more.
- **Exercise.** Count the models in memory during this loop from the old post's list (four). Why is that
  a practical problem?
- **Tell.** The implementation, folded.
- **Ends on.** Four models and a sampling loop, to act on a list of "A is better than B". Is all of it
  needed?

### Act 6. Straight from the preferences (skill 6)
- **Predict.** A pair where the model currently gives the worse reply the higher probability. Which way
  should each probability move, and relative to what?
- **Figure.** `DPOComparison` rebuilt: the two pipelines side by side with the parts DPO removes fading
  out, then the DPO loss on the running pair as two bars (preferred, rejected) measured against the
  frozen reference model's bars.
- **Find the flaw.** "DPO has no leash, since there is no KL term." (The reference model inside the loss
  is the leash.)
- **Tell.** The derivation in three steps for readers with the maths switched on; the code; the old
  post's advantages, limits and variants.

### Act 7. Feedback from a model (skill 7)
- **Tell.** The human bottleneck; a written set of principles; a model that critiques and revises, and
  a model that chooses between pairs. In the old post's words and scope.
- **Connect.** Which earlier act's weakness does this inherit? (Act 3: the judge's blind spots become
  the policy's targets.)

### Act 8. What still goes wrong (skill 8)
- **Apply.** Four transcripts of trained-model behaviour (flattery, the same safe answer to everything,
  long confident padding, refusing harmless requests). For each: reward hacking or mode collapse, and
  which stage caused it?
- **Tell.** Why evaluation is hard and the cost the old post calls the RLHF tax. The complete recipe as
  one figure.
- **Close.** The opening prompt again, with the path the useful reply took to become the likely one.

## Callbacks
Act 4 tests skill 3. Act 6 tests skill 4. Act 7 tests skill 3. Act 8 tests skills 4 and 5.

## Edge case (level 5)
Annotators disagree on 30% of pairs. What does the reward model learn for those, and what does the
policy then do with them?

## Check yourself (final)
One per skill, then the integrative problem: a team's chatbot scores higher on its reward model every
week while user ratings fall. List the two most likely causes from the post, the measurement that would
tell them apart, and the cheapest fix for each.

## Figures: keep, rebuild, new
- Rebuild: `RLHFPipeline` (as the post's map), `DPOComparison`, `PPOTrainingLoop` (stepped).
- Keep and restyle: `RewardModelViz` (fed by the reader's own choices).
- New: three-continuations opening, be-the-annotator, leash slider, clipped-objective scrubber,
  diagnose-the-transcript.

## Honesty notes
The live scorer and the leash simulation are toys and are labelled as toys. Example model outputs are
written for the post, not quoted from a real model; say "an example of the kind of reply". Keep claims
about specific products (GPT-3, ChatGPT, Claude) to what the old post states and its references support.
The opening example in the old post is about lock-picking; use the sorting example instead, since it
shows the point without the safety framing.
