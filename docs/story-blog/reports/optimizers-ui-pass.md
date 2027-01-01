# UI report: optimizers

## 1. What I changed

- RaceLab (three balls on the valley), phone: the plot was about 358 x 186 px and the paths crowded near the start. On widths up to 560px the valley is now drawn 4.5 times taller than it is (about 358 x 227 px), the contours and the "across: steep" label follow (it prints "4.5× taller"), and the three lines have different weights (gradient descent 1.5, momentum 2, Adam 2.5, Adam on top). The three paths now separate clearly at 360 and 390. Desktop is unchanged (3× taller). The RaceLab caption no longer says "3 times taller"; it says "by the factor printed on the picture". Its gradient descent step size now starts at 0.019 (it was 0.018, while "Reset step sizes" set 0.019), so the starting view matches the reset and the "about 0.5 after 100 steps" in the prose.
- PathGuess thumbnails (Valley.tsx): they were about 100px wide with the valley drawn small, so path C read as a smudge. Each thumbnail now crops to the part of the valley the path uses (start to just past the bottom), about 1.75 times bigger, with a slightly thinner line. A (smooth curve), B (straight line) and C (comb of zigzags, then flat) are now easy to tell apart at 105px.
- DrawSchedule: the keyboard path worked (left/right choose one of 25 columns, up/down set height) but nothing on the figure said so, and the column cursor only showed after a first bar existed. Added a line inside the chart ("or Tab here and use the arrow keys"), a visible sentence under it ("With a keyboard: Tab to the chart, then left and right pick one of 25 columns and up and down set its height."), and the cursor now shows whenever the chart has focus. Tested: the keys set the bars as expected, focus ring visible.
- Figure text at 11px raised to 12px: SVG labels in Chart, Draw and Valley, and every 0.6875rem rule in figures.css (step labels, strip steps, table heads, inside-Adam names).
- Momentum display equation: on a phone it wrapped into "w_{t+1} = / w_t − η v_t". Split into two display lines.
- Decay figure caption said "Left / Right", but on a phone the two charts stack. Now "Top or left" and "Bottom or right".
- Leftover or clumsy sentences: "The hats are the correction of the next few pages" now "The hats mark the correction explained below". "This is the second reason, next to the direction memory, that Adam starts with an extra number to divide by" now "So the size memory needs the correction even more than the direction memory does." "over the first few steps or hundreds of steps" now "over a few steps or a few hundred".
- Number that disagreed with the data: the prose and the code comment said the cosine at step size 0.001 ends at 97.0%. `data-runs.ts` gives 96.98, 96.75, 96.95, a mean of 96.9%, and the figure beside it shows 96.9%. Both changed to 96.9%.

## 2. What I looked at and judged fine

- All 24 figures at 1440 and 390, the five steps of the Adam-inside figure, and all 80 phone screenshots in order. No wall of text on a phone; there is a figure, question or break every screen or two.
- Every prose number checked against data-runs.ts: 91.4/96.6/97.3 (seed 0), 97.3/97.3/97.4 noise line, 98.1 vs 96.4 at peak 0.01, tuned optimizers within 0.2 points at about 97.4 (0.3, 0.03, 0.001 are the best step sizes), 5.3 vs 1.5 first-20-step loss, Adam-inside step numbers (4.6, 3.6, 13 times, 90 to 50).
- Desktop valley figures, charts, scoreboards, pixel heatmaps and recipe chart: readable, labelled, contrast fine (story-check: 0 warn).
- The 1440 layout of the valley is unchanged.

## 3. Seen and not fixed

- "99.6% on the training images" (cosine at 0.01, Act 7) is not in `data-runs.ts`; it comes from the training logs, not the bundled data. I could not verify it. The "98.0%" test figure next to it is the first run (98.03); the mean of three is 98.1, as shown everywhere else. Left as is.
- The other valley captions (ValleyLab, MomentumLab, Adam inside) and the "(3× taller)" axis label still say 3 times taller; they do not use the phone stretch, so they are correct.
- No shared files needed changes. The 44px-tall sticky "Map" pill overlaps the end of a few captions on phones (shared component), which I did not touch.

## 4. Final tool output

- story-lint: `0 fail, 0 warn`
- story-check: `0 fail, 0 warn` (7 acts, 36 questions, 26 figures, 1 stepped figure, 8450 words)
- `npm run build` passes, `npx eslint src/components/blog/story/optimizers` clean, `npm run test:story` 24 pass, 0 fail. `published: true` was already set and is left so. Server stopped, `.next` removed, `out` kept.
