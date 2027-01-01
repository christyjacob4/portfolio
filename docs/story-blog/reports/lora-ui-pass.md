# UI pass: LoRA

## 1. What changed
- Number grids (Grid.tsx, figures.css): text colour is now chosen per cell by measured contrast (pure white or black, whichever reads better over the cell's fill). Zero cells use the muted grey instead of faint. Worst case is about 4.6:1 (was 1.0:1 and 3.9:1).
- ForwardPass (Thin.tsx, figures.css): bigger bars and type. Steps not yet reached show empty dashed outlines, so the plate shows its structure from step 1. No hidden text is printed. On phones the lanes stack into compact rows (operation chip beside its bar), cutting the plate from 502px to about 407px so it fits at 360x740.
- MemoryBill (Bill.tsx): last step on phones drops the "7 billion x N bytes" sublines and tightens spacing (558px down to under 442px). Larger type on wide plates.
- FourBit: larger type, ticks, bars and list on wide plates (less empty plate); tighter list on phones so step 4 fits.
- RankBuilder and AdapterMix: bigger grids and captions on wide plates. Mix captions are now two lines ("adapter 1 / rank 2") instead of wrapping mid-phrase on phones.
- CompressPicture: default is 4 layers (256 numbers), where the cross and ring are recognisable. The text now says to start at four and drag down to two to see stripes. Chart sits beside the pictures on wide plates, taller, with "layer 1 / layer 16" axis labels.
- ZerosVsRank figure moved to just after the "What is wrong with this?" question. It sat inside the answer reveal, yet the wrong-answer hints said "the figure below" and nothing was visible. Also removes the false 1.0:1 fails.
- Three article tables (wrapped in lr-tablewrap) now wrap on phones. They were a 600px-wide box that scrolled sideways.
- Every 11px label in figures.css raised to 12px.
- Split 9 long paragraphs (evidence, alpha, where, init); no wording changed beyond the picture passage.

## 2. Judged fine
All other figures at 1440 and 390 (method switcher, rank slider, evidence charts, start, alpha, block picker, memory compare, merge, adapter switcher, PEFT counts, symptoms, chooser), every step of the four stepped figures at 1440, 390 and 360, and all 87 phone screenshots. Prose, questions and code folds read well.

## 3. Not fixed
- The shared scrub arrows (span.sb-scrub__arrow) are 3.5:1 (WARN only). Lives in src/components/story/.
- The Evidence chart (fig-09) uses about 70% of its plate width with a "noise" marker on the right. Left as designed.
- On phones the stepped plate and its text have a gap between them (shared layout).

## 4. Final lines
story-lint: `0 fail, 0 warn`
story-check: `0 fail, 4 warn` (the four scrub-arrow warnings above)
Also: npm run build ok, eslint clean, test:story 24 pass 0 fail.
