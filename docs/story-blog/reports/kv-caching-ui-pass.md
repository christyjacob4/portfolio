# UI report: kv-caching

## 1. What changed
- Work-triangle stepped figure, last step ("With a cache"): the diagonal and the flat line were both green and unlabelled. The diagonal is now a dashed grey line labelled "without a cache: pass t reads t tokens"; the flat line stays solid green and is labelled "with a cache: 1 new token per pass". The key line under the chart now has a dashed and a green swatch. (Passes.tsx, figures.css)
- Prefix-reuse figure: the layer-1 cells after the changed word were empty dashed boxes explained only by the legend. Cells now carry words in themselves: "new", "same", "wrong". A one-sentence note under the readout says why "same" cells cannot be used on their own (shown only when such cells exist). Legend items no longer wrap with an orphaned swatch on phones; the grid is a little wider. (Share.tsx, figures.css)
- GPU memory bar: the cache slice had no label, and "weights" was clipped in the bar on phones. Added a bracket under the slice ("8 × 2.0 GB cache"; minimum 6px so a single user is always marked, at 1 user on 7B too) and a legend (weights, one user's cache, does not fit). Removed the in-bar "weights" label. Green slices made a little stronger. Checked 1 user and 64 users at 70B, at 1440 and 360. (Wall.tsx, figures.css)
- Decode-step figure: the KEY / VALUE column headings did not sit over their columns, and on phones "CACHE" ran into "KEY". Columns now have fixed widths shared by the headings and rows. (figures.css)
- All figure text at 11px (0.6875rem) raised to 12px (0.75rem), across the triangle, decode, cost, cache-by-context and other figures. (figures.css)
- Prose: split eight long paragraphs (Act 1 intro, autoregressive generation, attention-head setup, "saving is real but narrower", paged memory x2, "Back to where we started", prefix-reuse explanation) at sentence boundaries. No words changed.

## 2. Looked at and judged fine
- ThreePasses (plain and cached), dependency cone, who-reads-what (cells small on phones but the pattern reads), token-cost sliders, calculator, cache-by-context bars, size table, head-sharing figure, decode steps 1 to 3 and the prefill step, all questions, code folds (labels say what is inside), the map and end of page on a phone. No horizontal overflow at 390.
- Captions each say what the figure shows and what to do.

## 3. Seen and not fixed
- Shared file: the `<Scrub>` arrows ("‹" "›" in `span.sb-scrub__arrow`) are 3.5:1 on the dark page, so story-check gives 4 dim-text WARNs (not FAILs). They live in `src/components/story/`, which I may not edit. Brightening them to the `muted` colour would clear it.
- WhoReadsWhat cells are about 12px squares on a 390px phone. Left as is: size is set by the plate width and the pattern is the point.

## 4. Final output
story-lint: `0 fail, 0 warn`
story-check: `info  6 acts, 33 questions, 13 figures, 2 stepped figures, 5504 words, page height 31833px at 1440` / `0 fail, 4 warn` (the 4 are the shared scrub arrows)
Also: `npm run build` ok, `npx eslint` on the post folder clean, `npm run test:story` 24 pass 0 fail. Server stopped, `.next` removed, `out` kept, `published: true` unchanged (it was already true).
