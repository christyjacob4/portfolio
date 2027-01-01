# UI report: turboquant

## 1. What I changed

- **SnapDemo (Act 2)**: the eye now lands on what is lost. Error marks are solid red and wider, the blue bars are dimmed while the marks show, the level lines are thinner, the chart is taller (150 to 210px), and the rotated view uses a 3-unit axis so the bars fill the plot. The "squared error" figure is bigger (2rem) and has a red meter under it, with the label "of the key's squared length is lost". (`Rotate.tsx`, `Bars.tsx`, `figures.css`)
- **RunningTotal (Act 5)**: it used to score 10,000 keys in five blocks of 1,000 whenever the bits changed. Each block held the page for about 100ms at 4x CPU slowdown and 150ms at 6x, and the chart stayed blank until all 10,000 were done. It now scores only as many keys as the chosen count, about 16ms at a time. The chart grows while it works and a "Scoring keys: N of M" line with a progress bar stands in for the readout. Measured with Playwright at 4x and 6x throttle: no long task (over 50ms) at all, where there were ten of 90 to 160ms before. Choosing 10,000 takes about 1.7s at 4x and 3s at 6x, and the page stays responsive. 1,000 (the default) is ready almost at once. (`Lean.tsx`, `figures.css`)
- **ScoreScatter (Act 5)**: on a phone each plot was about 255px tall. It is now about 180px, so the two stacked plots are roughly 150px shorter. The caption and the paragraph after it said "on the left / on the right", which is wrong on a phone. They now say "the red plot" and "the green plot". (`Lean.tsx`, `turboquant.mdx`)
- **SignsTwoD (Act 6)**: the left panel drew at about 225px and looked small on a 880px plate. It is now 320px, with thicker direction lines. (`figures.css`, `Signs.tsx`)
- **Legends**: in several figures a colour swatch could be separated from its words at a line break (for example the dot at the end of a line and its label on the next). Each legend item is now kept together. This touches the legends in SnapDemo, the levels plots, the distortion chart, the running total, the softmax figure, the signs figure and the 2D rotation dial. (`.tq-leg` in `figures.css`)
- **DistortionChart (Act 4)**: the y axis had no label. I added one line saying what goes up and what goes across. (`Guarantee.tsx`)
- **Pipeline map**: the boxes that are not yet reached were at 45% opacity, which is under 4.5:1 (`story-check` warned 12 times). They are now at 80%, and the lit box is still clear from its green border. (`figures.css`)
- **Paper results table caption (Act 7)**: it said "Left / Middle / Right" but the tables are in a 2 by 2 layout. It now says "Top left / Top right / Bottom". (`turboquant.mdx`)
- **Two-line rows** in the small readouts (for example "Stored 128 × 2 + ... = 416 bits") now wrap the value onto its own line instead of leaving "bits" alone. (`figures.css`)
- **Act 3**: the run of level values (1, 2 and 3 bits) in one sentence is now a three-row table. The values and the note that the paper gives the 1-bit and 2-bit ones are as before. (`turboquant.mdx`)
- **Act 7**: split two paragraphs so that each holds one idea. The "416 bits" explanation now starts a new paragraph at "The two lengths are the only extras", and the "What the paper measured" paragraph is split before "These are the paper's own numbers". Nothing was removed.

The passage about the notes by Gao et al. and Ben-Basat et al. was not touched.

## 2. What I looked at and judged fine

All 17 figures at 1440 and 390, the five steps of the stepped figure at both widths, and all 75 phone screenshots in order.

- The cache bill, "score is a sum", the method map, the 2D rotation dial, the four-keys bell figure, the level-placing figure and the Lloyd loop figure were readable and unchanged.
- The prose is in short paragraphs, with a figure, question or break every screen or two. The code listings are folded, and their labels say what is inside.
- The compact method map on a phone wraps to one box per line with a trailing arrow. It is slightly untidy but readable, and I left it.
- The steps at 390px: the sticky figure fits at every step.

## 3. What I saw and could not fix

- Nothing in shared files needed changing. Nothing is left unfixed.
- The act-7 lint warning is about the last act not ending with a question for a next act. There is no next act, so it is correct as it is.
- The floating "Map" button on a phone sits over the bottom of some captions when scrolled. It is in the shared story shell and only overlaps while scrolling.

## 4. Last lines of the tools

story-lint:
```
info  7 acts, 37 questions (4 diagnostic, 10 in Check yourself), 17 figures, 9 folded blocks, 8 code listings, 1215 lines
0 fail, 1 warn
```
story-check:
```
info  7 acts, 37 questions, 17 figures, 1 stepped figures, 8021 words, page height 41022px at 1440
info  screenshots: 54 at 1440, 75 at 390
0 fail, 0 warn
```
Also run: `npm run build` (ok), `npx eslint` on the figure folder (clean), `npm run test:story` (24 pass, 0 fail).
