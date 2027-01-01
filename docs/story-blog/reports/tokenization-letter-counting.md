# Report: tokenization-letter-counting

`published` was set to `true` while building and checking, and is back to `false` as the very last step.
The post is not in the build.

## 1. What I built

Six acts (one skill each), 30 questions (3 diagnostic, 8 in Check yourself), 10 figures, 7 code listings kept (4 folded in `<Deep>`).

Opening: count the s's (NumberAnswer, practice), then "why do you think it fails?" (Choice, practice), then `TwoViews fixed`, then the question the post answers.

- Act 1 What arrives: predict the cuts of *mississippi* and *strawberry* (two `Pick`s), banana piece count, tiktoken listing folded.
- Act 2 Why cut it that way: Match prediction, three-way scrubber, Are-you-sure (letters would be better).
- Act 3 The sealed box: predict the lookup, `<Steps>` figure, find-the-flaw ("seen it spelled out millions of times").
- Act 4 The experiment: guess the accuracy (Estimate) before the chart fills in, explain-why, callback to the sealed box, rare letters.
- Act 5 Workarounds, explained: Match (one letter per piece or chunks), format explorer, spell-it-out figure, Are-you-sure, callback (pieces in spaced *strawberry*), code listings.
- Act 6 The price of a fix: tokenizer comparison, fix menu, apply, connect (back to Act 2), the opening question asked again.
- Edge case: reversing a word. Check yourself: one per skill plus the integrative problem (miscounted words) and the explain-it question.

Figures (CSS prefix `tk-`, data in `example.ts`):
- `TwoViews`: the word as you see it and as the model receives it (numbered pieces); pick or type a word and a letter; "look inside" reveals per-piece counts. Typed words not in the bundled list are marked as approximations with no token numbers.
- `DrawCuts`: click between letters to mark cuts (in a Pick); then shows the real pieces.
- `ThreeWays`: one sentence as letters, word pieces or whole words, with dictionary size and attention work on a real paragraph.
- `SealedBox`: one piece to a number, to a table row, to a row of numbers (pointable), and where the letters are not.
- `CountingChart`: paper Table 1 bars for the four formats, length and step-by-step switches, hidden until the guess is locked.
- `RareLetters`: paper Table 4 (z vs e).
- `FormatChips`: *mississippi* written six ways, cut by the real tokenizer, with s-per-piece verdict.
- `SpellOut`: the spell-it-out prompt and the model reading back its own writing.
- `FixMenu`: letters or bytes, bytes in patches, a program: what it gives, fixes, costs, source.
- `ReadWrite`: the two pieces read and the four different pieces written when reversing.

## 2. Where I departed from the plan

- Act 5 sorting: the plan sorts five prompts into "likely to work" and "unlikely". The paper's results are mixed for some formats, so I sorted by what can be checked with the tokenizer: one letter per piece, or several. The post then ties that to the experiment.
- Act 2: the prediction is a Match (three descriptions to three ways of reading) instead of a scrubber; the scrubber follows as the figure.
- Act 4: the drag-to-guess is a single Estimate (the quoted format, 10 to 20 letters) that unlocks the chart, not one guess per bar.
- Act 6 "Close": placed as a callback on skill 3 (the sealed box).
- Added an explain-it question to Check yourself (skill 3) so the edge and explain pair is complete.

## 3. Facts

Checked:
- Token splits and numbers: tiktoken is not installed and packages may not be installed. I downloaded OpenAI's published vocabularies read-only (`cl100k_base.tiktoken`, `o200k_base.tiktoken`, from openaipublic.blob.core.windows.net) and re-implemented the tiktoken algorithm (regex split, then merge the lowest-ranked adjacent pair) in Python. It reproduces the old post's printed output for all five words exactly (`mississippi -> miss, issippi`, `strawberry -> str, aw, berry`, `hippopotamus -> hip, pop, ot, amus`, `banana`, `attention`), which validates it. Every split and number shown comes from that run and is bundled as data. The cl100k_base regex is the published one. The o200k_base regex I wrote from memory; its result for mississippi (miss, issippi, 15399, 43884) is consistent with the vocabulary, but I could not check the regex against the source. The prose claims only the mississippi split for o200k_base, and the different strawberry cut (st, raw, berry).
- Vocabulary sizes: 100,256 ranks in the cl100k file, 199,998 in the o200k file.
- The paper (arXiv:2410.19730, fetched and read in full): every accuracy figure comes from Tables 1 and 4, and the 50% to 8% no-step-by-step fall, 3 to 14 points, the two-to-four-letter merge assumption, and the "delimiters merge with a letter" point. The authors are Zhang, Cao and You; the model is GPT-4o mini (Claude 3.5 Sonnet is in Table 3, not used).
- ByT5 (Xue et al., TACL 2022) and MegaByte (Yu et al., 2023): only what their abstracts say.
- Other facts: 512 numbers per token in the 2017 Transformer; BPE from data compression (Gage, 1994) and brought to NLP by Sennrich et al. (2015), which the paper cites.
- Real arithmetic: the 195-character, 43-piece, 37-word paragraph (4.5 times longer, 1,849 to 38,025 pairs, about 21 times).

Corrected or removed from the old post:
1. "GPT-3 would tell you two. Early GPT-4 would confidently say three." No source; removed. The post cites the paper's own statement that GPT-4 struggles to count r's in a word (strawberry is its example).
2. "2% to 96.8%: same model, same task." Wrong framing. Those are two different cells of Table 1: 2.0% is plain letters at 30 to 40 letters; 96.8% is letters in quotes at 10 to 20. The same-length pairs are 45.7% to 96.8% (10 to 20) and 2.0% to 56.1% (30 to 40), both with step-by-step counting. The post shows both.
3. The paper's task is counting a's in random strings of a and b, not s in *mississippi*. Stated plainly.
4. Old post said space- and comma-separated inputs put every character in its own token. Per the paper (and tokenizer output) the delimiter is glued to the letter; only the quoted format gives a letter a piece of its own. Corrected.
5. Old post said banana, being one token, is counted correctly "because there is only one thing to look at". Unsupported and contradicts the argument; removed. The post says a one-piece word still shows no letters.
6. "with CoT disabled, even character-separated input produced poor results": replaced with the numbers (50.7% at 10 to 20 without steps in quotes versus 96.8% with).
7. The rare letters: old "~0.07% of training text". The paper's frequencies are for English text (Wikipedia). Corrected, and the hypothesis is marked as theirs.
8. "GPT-4o's gain comes from better chain-of-thought training and process supervision" and "frontier models now use both automatically": unsourced, removed. The post only says the mississippi cut is the same.
9. Guzdial quote, "4,096-dimensional", ByT5 "5x more compute", "Llama 3 and Gemma byte fallbacks", MegaByte "not adopted at scale", "BPE developed in the 1990s": removed or replaced by what the sources support (BPE: 1994, Gage).
10. Old post said `cl100k_base` is used by GPT-4 and GPT-4o. GPT-4o uses `o200k_base`. Corrected.
11. Old post's o200k listing stays (printed output now verified with my run).

Could not verify: the o200k regex (above); the model output in the "Spell it out" listing is an illustration, and the text says so; a typed word outside the bundled list is approximated.

## 4. Final output

```
story-lint: 6 acts, 30 questions (3 diagnostic, 8 in Check yourself), 10 figures, 4 folded blocks, 7 code listings, 758 lines
            per skill (own act / later acts / final / diagnostic): pieces 3/2/2/1, why-pieces 2/1/1/0, sealed 2/4/2/1, experiment 2/0/2/0, workarounds 2/0/1/1, price 1/0/1/0
            0 fail, 0 warn
story-check: info screenshots: 34 at 1440, 47 at 390
             0 fail, 0 warn
walk.mjs (1440 and 390): ran clean
build: static export succeeded (npm run build)
lint:  ✖ 35 problems (0 errors, 35 warnings)   (none in this post's files)
test:story: ℹ tests 24  ℹ pass 24  ℹ fail 0
```

## 5. What I looked at

At 1440 and 390: the opening, the diagnostic area, the cut-drawing questions (selected, wrong, checked), `TwoViews` (with a typed approximate word and with the look-inside reveal), `ThreeWays` in all three modes, every step of `SealedBox` at both widths (the phone figure was clipped at first; fixed with a compact layout), `CountingChart` hidden and revealed at two lengths, `RareLetters`, `FormatChips` (plain, capitals, spaces), `SpellOut`, `FixMenu`, `ReadWrite`, and answer feedback for Choice, Pick (wrong), Estimate and Match layout.

Not satisfied with / open:
- The figures are clear but plainer than the pilot's; there are no animations. The sealed box's table rows are schematic.
- The Match and Estimate feedback states were checked for layout, not walked through every branch by hand.
- `SpellOut` shows the retokenised text of the spelled word; the model's own generated pieces are not published.
- Cut buttons on a 360px phone are about 28px wide (44px tall); the checks pass but they are not 44px wide.

## 6. For the shared system

- Inline `code` inside `<Note>` renders at 10.4px and fails the 11px check on every width; I worked around it by not using code there.
- Pick with `multi` shows "0 selected" after a wrong Check (selection is cleared), which reads oddly.
- A figure that needs the reader's guess before showing values had to use `useResolved` plus `useHydrated` by hand; a shared "hide until answered" wrapper would help.
