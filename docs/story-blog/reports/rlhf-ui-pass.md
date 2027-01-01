# UI report: rlhf

## 1. What I changed
- All figure text at 11px (chart ticks, axis labels, tags, table headers, memory-card tags, transcript speaker labels, recipe labels) is now 12px (`figures.css`).
- Memory bar (ModelsInMemory): the "one 80 GB GPU" label failed contrast (1.0:1) because the orange marker line was the label's parent background. The line is now a pseudo-element, so the label sits on the plate. Text was already orange and readable, now it also measures correctly.
- LeashDial on a phone: the three stat tiles now stay in one row of three (were three stacked rows) with shorter labels ("Scorer's score (starts at 2.4)", "Real quality, 0 to 1 (toy)", "Distance from start"), and both line charts are 84px tall instead of 110px. The figure is roughly 100px shorter on a 360px phone. Policy bars, slider and note are unchanged and still lead.
- BeTheAnnotator, first state: "This one is better" is now an outlined button-style chip on each reply (green when hovered or chosen), the question adds "Tap the reply you would pick.", and the empty-scorer message is green and says "Choose a reply above and watch these bars move."
- PPO stepped table (PPOLoop) on a phone: the "Chance" and "Score" headers overlapped their neighbours. Column widths re-set (4.2 / 3.1 / 2.3 / flexible / 2.6 rem), gap 5px, header 12px. Checked every step at 360 and 390. The last step (14 rounds) was cut off by 35px at 360; chart is 84px tall and its footer no longer reserves space for two extra lines, so it fits (story-check: 0 fail).
- ClipCurve: the x tick labels sat against the axis title; the chart has 8px more room under the axis (`LineChart` in the rlhf `Shared.tsx`, used only by this post) and the chart is 178px tall.
- Transcripts figure: the "YOU" speaker label was 4.3:1; now the muted colour (and "MODEL" a lighter one).
- Act 3 prose: the long paragraph with three accuracy figures (72.4%, 69.6%, 72.6%) is split, with the two accuracies as a two-item list. Same facts, same citation.

## 2. What I looked at and judged fine
Every figure at 1440 and 390 (and the stepped figure and ClipCurve/Leash/BeTheAnnotator at 360): opening prompt figures, three-stage cards, demonstrations switch, sigmoid chart, ratio chart, memory bill, pipeline comparison, DPO sliders, Constitutional AI stepper, who-labels, transcripts, recipe, stage stepper. All 72 phone screenshots of the whole page in order: questions, folded maths and code (labelled), Check yourself, map, references. Nothing wider than the screen; touch targets are 44px.

## 3. Seen and not fixed
- Shared: the floating "Map 0/8" button covers the last line or two of text at the bottom of many phone screens (and the end of the sticky figure's text at 360). It is in a shared component.
- LeashDial is still taller than a 740px phone screen (roughly 800px tall at 360 after the change, with the controls at the top and the charts below), because it has a slider, six bars, three numbers and two charts. Merging the charts would lose the two scales, so I left it.

## 4. Last lines
story-lint: `0 fail, 0 warn`
story-check: `0 fail, 0 warn`
Also: build ok, eslint clean, test:story 24 pass 0 fail. Server stopped, `.next` removed, `published: true` unchanged (it was already true).
