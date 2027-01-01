# UI report: attention-is-all-you-need

## 1. What I changed
- Telephone figure (Act 1), "Every word at once" row: words not yet reached were 2.6:1 (the whole row sat at 40% opacity). Row is now 85% opacity with the words in the muted colour, and a dashed outline marks it as not yet active. The "later in this post" label moved from faint to muted (it was 1.7:1). Still visibly dimmed, now readable.
- Attention grids (`tf-cell` in Hand.tsx, `tf-rowhunt__cell` in Heads.tsx): numbers at 0.57 and 0.60 were about 4:1. Added `cellInk(w)` in example.ts, which picks white or black by the cell's actual fill, so every weight is at least 4.5:1 (the checker shows 4.5 at 0.60, the worst case). Shared `inkOn` is not used any more in this post.
- Opening sentence pair (mdx, `.sb-pair`): "tired" and "wide" wrapped to a second line. The sentences are set a little smaller on desktop (clamp 1.1 to 1.3rem) and use balanced wrapping, so each is one line at 1440 and breaks evenly on a phone.
- Opening figure and the later "Switch the ending" figure (sentence with arcs): made `width="wide"` so the last word no longer drops to a second line at desktop width.
- Arcs on a phone (Sentence.tsx): when "it" is on the second line, the arc to an earlier word ran straight through that word's letters. Arcs now land on the bottom of an earlier-line word (below its percentage label when shown), so they never cross text.
- Block figure: inactive parts were at 55% opacity, with "input added back, then rescaled" and similar sub-labels at 2.7:1 (FAIL). Raised to 80%.
- Mask grid: the "−∞" marks were 11px and half-transparent. Now 16px, semibold, full warn colour.

## 2. Looked at and judged fine
- Every figure at 1440 and 390, every step of the three stepped figures, and all 69 phone screenshots: prose paragraphs are short, a figure or question appears every screen or two, code listings are folded with clear labels, headings and act titles read well.
- Position dials, warm-up chart, teacher forcing, heads picker, encoder/decoder switch, shortcut bars, shuffle strips: sizes, labels and contrast are fine. The two-column encoder/decoder figure is a little empty under the encoder column, but it reads clearly and I left it.
- No page-wide horizontal overflow; controls are 44px tall on the phone.

## 3. Seen and not fixed (shared files)
- Remaining `dim text` WARNs are all in shared components: question letters `sb-option__key`, "Answer:" and "Just tell me" (3.2:1), the scrub arrows (3.5:1), and the number label `sb-number__label` (3.2:1). They live in `src/components/story/`, which I may not edit.
- The floating "Map 0/8" button sits over text and figures on a phone as the page scrolls (shared component).
- `story-lint` reports 2 warns (acts "hiding-the-future" and "take-it-apart-again" do not end on a next-act question). These are about teaching structure, which I was told not to change.
- Repo-wide `npx eslint` on the post folder is clean (exit 0).

## 4. Last lines
story-lint: `0 fail, 2 warn`
story-check: `0 fail, 23 warn`
`npm run build` passes, `npm run test:story`: 24 pass, 0 fail. Server stopped, `.next` removed, `published: true` unchanged.
