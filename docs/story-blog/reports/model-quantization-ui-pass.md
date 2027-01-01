# UI pass: model-quantization

## 1. What I changed
- Opening figure (TryBits, Snap.tsx): it started at 16 bits, where nothing visible happens. It now starts at 4 bits, so the misses show at once. Caption now says "It starts at 4 bits. Try 16 bits, then 3, then 2." The invitation is "Try the other settings". No number changed, and the next paragraph ("At 4 bits the dots sit almost on their rings") now matches what the reader sees.
- Weight lanes (Tracks, used by 5 figures; figures.css): the stored integer and the value it reads back sat side by side as "2 0.34". An arrow now sits between them ("2 → 0.34"), and the column is a little wider. Checked at 390 and 360: nothing is cut off and the page does not widen.
- Figure text: every 11px label (lane headers, axis ticks, format notes, table headers, superscripts) is now 12px. Superscripts such as 10^38 are 12px.
- Act 8 closing paragraph: split into short paragraphs, one per idea. No words cut.
- Other long paragraphs split at a natural break, no words cut: the misses-that-cancel paragraph (Act 3), the best-edge paragraph, the GGUF blocks paragraph, the activations paragraph (the "Dynamic quantisation" part now starts its own paragraph), and the "each bit removed" paragraph.

## 2. What I looked at and judged fine
- All 21 figures at 1440 and 390, every step of both stepped figures, the lanes at 360, and the whole page on a phone (80 screenshots).
- SVG charts (error curve, staircase, slope) already use useWidth; their text measures 12px at both widths.
- Stepped figures fit their boxes at every step on a phone. Bars, tables and cards fit at 390 and 360. Contrast: story-check reports no faint text.
- Folded code blocks have labels that say what is inside.

## 3. Seen and not fixed
- In the stepped figures, the phone layout leaves a large empty gap between the sticky figure and the step text on some steps. That is the shared Steps layout in `src/components/story/`, so I left it.
- The "Map 0/8" pill covers the last line of some captions and step text while scrolling. It is the shared map button.
- The figure legend sometimes wraps "| a level" onto its own line on a phone. It is readable, so I left it.

## 4. Last lines
story-lint: `0 fail, 0 warn`
story-check: `0 fail, 0 warn` (8 acts, 41 questions, 21 figures, 2 stepped figures, 8063 words)
Also: npm run build ok, eslint clean, test:story 24 pass 0 fail. Server stopped, `.next` removed, `published: true` unchanged (it was true when I started).
