# UI pass: flash-attention

## 1. What I changed
- All figure text at 11px is now 12px (CSS and the Act 6 chart's SVG text).
- "40 GB", "80 GB" and "192 KB" labels: the marker's white fill sat behind the label and read as 1.5 to 2.4:1. The fill is now a pseudo-element, so the labels read against the page.
- RunningSoftmax (Act 4): waiting block was at 55% opacity (FAILs, 2.8:1). Now 85%. The "–" placeholder is muted, not faint.
- Softmax comparison cells: number on a mid-tone fill was 3.0 to 4.3:1. Fills are now darker (alpha scaled), with dark text only above 0.8.
- TripsTimeline: steps 1 and 8 are now drawn as a visible thin white mark. The ruler label says "Step N: x µs, too short to draw (the thin mark)" when the current step is one of them, and the total line says "Steps 1 and 8 (2.8 µs and 1.4 µs) are too short to draw." The current tiny step gets a green outline.
- KernelWalk (Act 5): bigger code (13px), the running line has a stronger fill, bold text, accent line number and a 3px bar. Near memory is now a green-outlined box like the one in Act 2, each chip says what it is (Q_i queries, m max, and so on), and the label says ringed chips just arrived or changed.
- Sticky figures on short phones (360 x 640 and 360 x 740): a compact layout for Acts 2, 3, 4 and 5 (`max-width 480px, max-height 760px`) trims the subtitle, box heights, tile cell height, legend gaps, code line height, and hides chip descriptions and the ledger line. Tested at 360x640, 360x740, 390x844: nothing is cut off at any step.
- Act 6 chart: the "40/80 GB of far memory" labels moved to the left, so they no longer sit on the red curve.
- Four long paragraphs split in two (Act 1 "Each doubling", Act 6 memory growth, end-to-end gains, quadratic work). No words changed.

## 2. Looked at and judged fine
All 13 figures at 1440 and 390; every step of TileWindow, RunningSoftmax, TripsTimeline and KernelWalk; the opening bars, MatrixSize, MemoryLevels, TileBudget, the playground, results and versions bars, and the growth table; all 70 phone screenshots (question layouts, folded code blocks with clear labels, Check yourself, the map). No code listing was touched.

## 3. Could not fix
- The remaining 16 "dim text" WARNs are all in shared components (`sb-option__key` A/B/C, "Just tell me", "Answer:", "Sum of the four" label) at 3.2:1. They need a change to the shared story styles.
- The compact short-phone layout hides the KernelWalk "trips so far" line and the chip descriptions on phones shorter than 760px. They show on taller phones and desktop.

## 4. Last lines
story-lint: `0 fail, 0 warn`
story-check: `0 fail, 16 warn` (all shared, see above)
Also: `npm run build` ok, `npx eslint` on the folder clean, `npm run test:story` 24 pass 0 fail. Server stopped, `.next` deleted, `published: true` left as it was.
