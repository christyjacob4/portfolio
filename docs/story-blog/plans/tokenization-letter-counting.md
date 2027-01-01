# Why LLMs Can't Count the Letters in "Mississippi"

Source: `src/app/blog/posts/tokenization-letter-counting.mdx` (1,900 words, 2 figures). Standalone.
Unpublished (`published: false`): keep it unpublished.
Assumes: nothing. This is the most approachable post on the site and should stay that way.

## The story

**Opening puzzle.** The old post's own, made interactive. "How many s's are in *mississippi*?" The
reader answers (four). Then: a model that can write a compiler gets this wrong. "Before reading on: why
do you think that is?" Three choices: it is bad at counting, it never learned to spell, it cannot see
the letters. The post shows it is the third, and that this is neither stupidity nor a bug.

**Running example.** *mississippi* throughout, with *strawberry* as the second case. The old post's
tokenizer output (`miss` + `issippi`) is the picture everything hangs on.

**Through-line.** A detective story, as the old post frames it. The suspect list (reasoning, knowledge,
perception) → the evidence: what the model is actually handed → why it was built that way → why it
cannot look inside → the experiment that settles it (same model, same question, different spacing: 2%
to 96.8%) → the workarounds, which now make sense → what a real fix would cost.

## Skill map

| # | Skill (the reader can...) | Old section |
|---|---|---|
| 1 | Split a word the way a tokenizer does and say what the model receives | What the Model Actually Sees |
| 2 | Say why models use word pieces instead of letters | Why Tokenization Works This Way |
| 3 | Explain why a model cannot look inside a token | The Architecture Cannot Look Inside Tokens |
| 4 | Read the experiment and say what it rules out | Real Numbers on the Failure |
| 5 | Predict which rewordings of the question will work, and why | The Workarounds, The Space-Separated Trick |
| 6 | Weigh what a real fix would cost | What GPT-4o Does Differently, What Would Actually Fix This |

## Where are you starting? (diagnostic)
1. (easy, skill 1) When you send "mississippi" to a model, how many separate things does it receive?
   *Two / eleven / one.*
2. (medium, skill 3) Inside the model, a token becomes? *A list of numbers looked up by the token's
   number / its letters / a picture of the word.*
3. (hard, skill 5) Which is more likely to be counted correctly: "mississippi" or "m i s s i s s i p p
   i"? *The spaced one / the same / the plain one.* Why?

## Acts

### Act 1. What arrives (skill 1)
- **Predict.** The opening, then: "Draw the cuts." The reader clicks between letters of *mississippi* to
  mark where they think it is split. Then `TokenizerVisualizer` shows the real cut. Repeat for
  *strawberry* and a word the reader types.
- **Tell.** The tokenizer runs before any of the model does. The old post's code and output.

### Act 2. Why cut it that way (skill 2)
- **Predict.** A page of text as letters, as word pieces, as whole words. Which is shortest for the model
  to read? Which needs the largest dictionary? A scrubber moves between the three.
- **Are you sure?** "Letter-by-letter would simply be better; they chose wrong." (Sequences several
  times longer, and cost grows faster than length.)

### Act 3. The sealed box (skill 3)
- **Figure.** New: the token `issippi` goes in as a number, a row is looked up in a table, and out comes
  a list of several hundred numbers. Nowhere in that list is "s, s". The reader hovers the vector
  looking for the letters. They are not stored anywhere the model can read off.
- **Find the flaw.** "The model has seen 'mississippi' spelled out millions of times, so it knows." It
  may have memorised facts about the spelling, which is why it is sometimes right; it cannot read them
  off the input.
- **Ends on.** That is an argument. Is there an experiment?

### Act 4. The experiment (skill 4)
- **Predict.** Same model, same question, the word written four ways (plain, spaced, comma-separated,
  and the paper's other formats). The reader guesses the accuracy for each with a drag-to-guess bar
  before `CountingAccuracyChart` fills in: 2% to 96.8%.
- **Explain why.** What does this rule out? (That the model cannot count.)
- **Tell.** The rare-letter finding from the paper (z counted better than e) and the old post's
  hypothesis, clearly marked as a hypothesis.

### Act 5. Workarounds, explained (skill 5)
- **Apply.** Five prompts for the same question. The reader sorts them into "likely to work" and
  "unlikely". Each answer points back: spelling it out first works because the model writes one letter
  per token and can then see them.
- **Callback (skill 1).** For the spaced version, the reader predicts the token count.

### Act 6. The price of a fix (skill 6)
- **Tell.** What newer models do differently, per the old post, and the options for a real fix (letters
  or bytes as tokens, tools) with their costs.
- **Connect.** Which act explains why byte-level models are not the default? (Act 2.)
- **Close.** The opening's three suspects. The reader picks again.

## Callbacks
Act 4 tests skill 3. Act 5 tests skill 1. Act 6 tests skill 2.

## Edge case (level 5)
The same model can often reverse a word correctly. How is that possible if it cannot see letters?

## Check yourself (final)
One per skill (six short questions), then the integrative problem: a new failure report says a model
miscounts the words in a long sentence. Is that the same cause? What experiment, modelled on Act 4,
would tell?

## Figures: keep, rebuild, new
- Keep and restyle: `TokenizerVisualizer` (add draw-the-cuts), `CountingAccuracyChart` (add
  guess-first).
- New: three-way length scrubber, the sealed box, prompt sorting.

## Honesty notes: check these in the old post
- "GPT-3 would tell you two. Early GPT-4 would confidently say three." No source is given. Either find
  one or reword to what can be supported.
- Re-run the `tiktoken` snippet and use its real output for every word shown; the in-page tokenizer
  must use real cl100k_base splits (bundled data for the demo words is fine; say when a typed word is
  being approximated).
- Every accuracy figure comes from arXiv 2410.19730; check each against the paper's tables.
