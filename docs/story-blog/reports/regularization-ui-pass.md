# UI report: regularization

## 1. What I changed
Ladder numbers (shared rungs now match the Optimizers post: SGD 91.5, Adam 97.3, AdamW 97.3, cosine 96.9; last rung stays 98.2):
- `src/components/blog/story/regularization/data.ts`, `LADDER`: sgd 91.47 -> 91.5, adam 97.49 -> 97.3, adamw 97.44 -> 97.3, cosine 97.03 -> 96.9 (runs set to the Optimizers runs). This is the only place the numbers live; the `Ladder` figure in Block.tsx reads them.
- `regularization.mdx`, sentence after the ladder: "the block, 1.2 points above" -> "1.3 points above" (98.2 minus 96.9). "SGD to Adam (6 points)" (5.8) and "less than half a point" (0.0 and -0.4) still hold. No other sentence or question quotes the rungs (the code comment "98.2%" is the last rung).
- Ladder caption: says the first four rows are the runs from the Optimizers post (link to /blog/optimizers), the last row is measured for this post, and differences of a few tenths, like the AdamW to cosine drop, are run-to-run noise.
- Ladder figure: added a 90% / 95% / 99% axis row above the bars (the existing note says bars start at 90%); note now says runs of a row differ by 0.1 to 0.2 points (the cosine runs differ by 0.2).

Other changes:
- `figures.css`: removed the `opacity: 0.55` override of inactive step text (shared default now higher).
- Weight pictures (WeightPictures): tiles were about 50px on a phone; now 3 per row (about 100px) in narrow containers.
- DepthLab (two charts): the log axis refits as sliders move. Added a line under the charts saying the scale is logarithmic, stretches to fit, and how many times bigger each gridline is (changes live). Moved the "about right" label to the right in the forward chart so it no longer sits on the line (Chart.tsx `yBand.side`).
- Figure text: SVG chart text 11 and 11.5 -> 12px; CSS text at 11px (0.6875rem) -> 12px.
- Norm grids (Norm.tsx): cell shading lowered so the numbers stay readable (fixes three `dim text` warnings, 3.7:1).
- Split seven long paragraphs (decay/curve, decay result, DepthLab intro, plus-sign catch, batch norm, dropout-before-norm edge case) at idea boundaries. No words cut.

## 2. Looked at and judged fine
All 25 figures at 1440 and 390, every step of the three stepped figures, and sampled phone page screenshots: Accuracy/Loss charts, label-shuffle chart, decay lab, ridge curve, remedy table, dropout tiles and mask figures, clipping, routes table, training-loss charts, toolbox, block diagram. Dropout unit tiles (128 units) are small by nature but labelled by number and legible. Ladder bars no longer look like big drops: 0.4 points is about 4% of the bar track, and the caption says it is noise.

## 3. Seen and not fixed
- The floating "Map 0/7" button (shared) overlaps the last lines of some captions on a phone.
- Chain steps figure (bars) is short (about 100px tall) on desktop; readable, left alone.
- The post is still about 9,700 words; nothing cut, as asked.

## 4. Last lines
story-lint: `0 fail, 0 warn`
story-check: `info  7 acts, 37 questions, 25 figures, 3 stepped figures, 9746 words ...` then `0 fail, 0 warn`
Also: `npm run build` ok, eslint clean, `npm run test:story` 24 pass 0 fail. Server stopped, `.next` removed, `published: true` unchanged.
