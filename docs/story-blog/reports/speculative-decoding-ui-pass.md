# UI report: speculative-decoding

## 1. What changed
- Speed-up curve (Acts 5 and 6, `SpeedupCalculator`): was a 320px SVG scaled into a 440px box, centred in a wide plate. Now drawn at the plate's real width (new `Chart.tsx` measures the box), 12px labels at every width. Added a y title ("Speed-up over plain decoding"), x ticks at K = 1, 5, 10, 15, 20, an x title, a y axis line, integer gridlines, a thicker light curve, a bigger amber ring and green dot.
- Batch-size chart (Act 8, `BatchWall`): same problem, same fix (real width, axis titles, gridlines, thicker line, selected batch bold).
- One-round stepped figure (`Round.tsx` styles): table text was 12px and headings 11px inside the sticky figure. Now 13px rows and verdicts, 12px headings, 16.8px token words, taller rows. Checked at 1440 (steps 1 to 5).
- Tree mask (Act 7): the sticky figure was cut off on phones (53px at 390, 134px at 360). Shortened its title ("A mask hides the other paths") and hint, and gave phones a compact layout (18px rows at 400px and under, 16px at 330px and under, 12 to 13px labels). Any cell in a row now selects that row, so the whole row is the tap target, not just the small name. It now fits at 360 and 390.
- Small text everywhere in `figures.css`: all 11px text raised to 12px (table heads, axis labels, captions in figures, workload ticks, survival bar labels). Leftover table, calculator table and leftover rows raised from 12px to 13px.
- Article: split three long paragraphs (N-gram / retrieval / quantized drafters; Draft & Verify / LayerSkip; the batch-size paragraph) into one idea each. Turned the speed-up formula from inline bold text with subscripts, which broke badly on phones, into a display formula that fits at 360.
- Step-3 round table on phones: narrower columns so the sticky figure still fits at 360 with the bigger text.

## 2. Looked at and judged fine
- Every figure at 1440 and 390, every step of the three stepped figures, and the whole page on a phone (all `s-390` shots).
- Opening race, positions slider, rule figures, leftover figures, draw-10,000 figure, survival bars, layer stack, workload bars: readable, data fills the plate, colour always paired with labels.
- Questions, code folds (labelled), act headers, Check yourself. No sideways scroll at 360.
- Dimmed "dropped" row in the round table is deliberately inactive and still passes contrast (story-check has no WARN).

## 3. Seen and not fixed
- Mask rows on a phone are 16 to 18px tall, below the 44px target: 14 rows cannot fit 44px inside the shared sticky box (60% of screen height). Mitigated by making the full row tappable. A shared-layout option (taller sticky box) would be needed to do better.
- Nothing found in shared files that needed changing.
- `npx eslint` on the `.mdx` folder reports "file ignored" (no config for mdx); the component folder is clean.

## 4. Last lines
story-lint:
    0 fail, 0 warn
story-check:
    info  8 acts, 43 questions, 16 figures, 3 stepped figures, 7118 words, page height 42988px at 1440
    0 fail, 0 warn
Also: `npm run build` ok, `npx eslint` on the component folder clean, `npm run test:story` 24 pass, 0 fail. Frontmatter is `published: true` as it was found. Server stopped; `.next` removed; `out` kept.
