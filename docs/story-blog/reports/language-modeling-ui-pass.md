# UI pass: language-modeling

## 1. What I changed
- All figure text at 11px is now 12px (figures.css).
- Gated-memory figure: words not yet reached were #807c78 (faint); now the muted grey. Unread words and "not read yet" in the unrolled figure also use muted.
- Gated-memory and unrolled-notes figures were cut off on a 360x740 phone at the last steps (by 47px and 50px). Phone layout tightened: shorter rows, smaller note and sentence, tighter cards, and the "of it to the next layer" tail of the output-gate line is hidden on phones. Both now fit at every step.
- Act 4 step-0 loop diagram: on a phone the return arrow was hidden, so the loop was not visible. The line "The box after becomes the box before for the next word" is now a blue-outlined box with a loop arrow, so the point reads at once.
- BpeLab on a phone: the merge list was ten full-width rows. It is now wrapping pills, which is about half the height. Corpus, merges and the try-a-word box are all kept. On phones the "joined N times" note on each merge is hidden (the "Next:" line still gives the count of the next pair).
- Word map: "dog" sat on the puppy dot, and "puppy" sat on a dashed line, at 390 and 360. Labels for cat, puppy and dog now go beside their dots. In the pick-the-area map, region boxes are wider sideways so words like queen, table and missing no longer touch the border. Checked at 390 and 360, in both modes (nearest words, king/man/woman) and in pick mode.
- Contrast WARNs fixed: the number chips in Act 4 (diverging fill held to half strength, 4.0-4.4 to above 4.5), the zeros in the one-hot rows (faint to muted), the numbers in the processor grid (green and red cells made stronger behind dark text).
- Question text: raw "$W_h$", "$W_x$", "$b$", "$c_{t-1}$" showed as literal dollar text in answer options and "narrower" hints (maths does not render in props). Now Wₕ, Wₓ, b, cₜ₋₁.

## 2. Looked at and judged fine
- All 16 figures at 1440 and 390, every step of both stepped figures, the whole page on a phone (65 screenshots), 360 close-ups.
- Numbers in Acts 4 and 5 against the figures: 62%, 12%, 19%, 0.6%, 0.53, and the factors 0.76, 0.58, 0.54, 0.26 all match the figures (computed from example.ts). Also checked 0.00003 (0.9^100), 0.0062, 36%, 43, 85% vs 0.6%, 0.71. No disagreement found.
- Prose length, act titles, question prompts, folded code and maths blocks: no change needed.

## 3. Seen and not fixed
- Shared files: the option letters A/B/C (3.2:1), "Just tell me" (3.2:1) and "Answer:" (3.2:1) are dim. They come from src/components/story and src/styles/story.css, which I may not edit. These are the 10 remaining WARNs, all shared-file.
- In the 360 "each arrow multiplies" step the "x 0.70" label touches the bottom of the word "keys". It is small and readable.
- I did not shorten the step note texts in example.ts; the layout fix made that unnecessary.

## 4. Last lines
story-lint: `0 fail, 0 warn`
story-check: `0 fail, 10 warn` (all shared-file, see 3)
build ok, eslint clean, test:story fail 0. Frontmatter is published: true (it was true at the start).
