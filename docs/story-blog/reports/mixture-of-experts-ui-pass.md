# UI report: mixture-of-experts

## 1. What I changed
- Opening figure (three bars): the bars were already to one scale, but it did not read that way. Bars are now 44px tall, numbers 18px, the "56B" bar has a faint fill, a dashed line at the 56B mark runs down all three rows, and a line under them says "All three bars are drawn to the same scale. The dashed line marks 56B." (Opening.tsx, figures.css.) This also applies to the repeat of the figure in Check yourself.
- Act 4 heat timeline (50 columns per expert): on plates narrower than 440px, pairs of steps are merged into 25 wider columns (drawn with `useWidth`); rows are 26px tall instead of 22px. The end-share "dead" numbers use `muted` instead of `faint`. (Collapse.tsx, figures.css.)
- Routing grid (Act 3) and the "where each type of token goes" grid (Act 4): numbers were 11px, grey cells 4.3:1, mid-green cells 4.0 to 4.2:1. Numbers are now 12px, grey cells use `muted`, and a new helper `heatCell` (example.ts) picks fill and text together: weak cells are dim green with light text, strong cells bright green with dark text, skipping the middle greens where neither reads well. Every number in both grids now passes 4.5:1. The Act 4 grid also had light text on bright green, which was hard to read; fixed by the same helper.
- All figure text at 11px raised to 12px (column heads, timeline axis, kinds grid, and five other small labels in figures.css).
- Expert-number squares in the split figure: numbers used `faint`, now `muted`.

## 2. Looked at and judged fine
- Every figure at 1440 and 390, all steps of the three stepped figures (router by hand, one block before and after, all-to-all), and the phone page screenshots. Stepped figures fit their boxes on the phone.
- Seats figure, capacity bars, precision table, parameter calculator, design comparison, memory bars: readable, labelled, no overflow.
- No paragraph in the article is a wall of text (longest prose paragraphs are under 650 characters).

## 3. Seen and not fixed
- Shared question components (`sb-number__label` "Weight of E5" and "Third number", `sb-q__tell` "Just tell me", `sb-q__answer-label` "Answer:") measure 3.2:1 when a question is shown as not yet active. They are in `src/components/story/`, so I left them. They are the only remaining `story-check` warnings (8 WARN, 0 FAIL).
- In the two-design comparison (Mixtral and DeepSeekMoE), the Mixtral card is shorter than the DeepSeekMoE card and has empty space under it on desktop. Minor, left alone.

## 4. Last lines
story-lint: `0 fail, 0 warn`
story-check: `0 fail, 8 warn`
Also clean: `npm run build`, `npx eslint` on the post's figure folder, `npm run test:story` (24 pass, 0 fail). Server stopped.
