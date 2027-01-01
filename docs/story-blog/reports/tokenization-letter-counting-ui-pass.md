# UI pass: tokenization-letter-counting

## 1. What I changed
- Cut-marking question (DrawCuts, in two Pick questions): the buttons were 28px wide boxes with an 11px "cut" word under the letters. They now sit over the letter row, one per gap, each as wide as a letter and 48px tall (tap area about 28 to 31px wide by 48 at 360, much larger than the mark). The mark is a dashed line in every gap, and a thick solid line when chosen. Removed the tiny "cut" text, made the letter tiles 48px tall, and reworded the hint ("Tap the gap between two letters to cut the word there. Tap it again to undo.").
- Sealed box (stepped figure): stages not yet reached were at 32% opacity and failed contrast (1.2 to 2.6:1). Raised to 86%, table row text from faint to muted, active stage label brighter. Number cells now pick dark or light text by the real contrast of each fill (the amber 1.75 cell was light text on light fill, 1.2:1). Cell text 11px to 12px on phones. Tightened the gap on phones so every step fits at 360 x 740 (it was cut by 4px) and at 390 x 844. Step 1 caption text now says "Tap a number"; the prose says "Tap or point at a number".
- Three-ways bars (Why.tsx): the two bars not selected were at 55% opacity. Now full strength, with the selected row marked by a bold name and the green fill.
- Spell-it-out figure: the green "4 pieces hold an s" line sat tight against the pieces; added space above it.
- Long paragraphs split for phones: "The last bars come from..." (two paragraphs), "Word pieces sit in the middle" (BPE history in its own paragraph), the experiment results paragraph and the "letter i has different numbers" paragraph. No wording changed beyond "It came from" to "The idea came from".

## 2. What I looked at and judged fine
Every figure at 1440 and 390, all four steps of the sealed box at 1440, 390 and 360, and all 47 phone screenshots. Word-and-letter figure, word picker, three-ways switcher, experiment chart (empty bars before a guess are intended), letter-frequency chart, write-it-six-ways, ask/spell figure, fixes table, read/write figure, captions, questions and folded code blocks. Figure text is 12px or more; nothing under 11px. Token splits and numbers are untouched.

## 3. Seen and not fixed
- The first figure wraps the 11 letters of mississippi onto two rows on phones ("p i" alone on the second row). Fitting 11 tiles on one row at 360 needs tiles under 24px, which is worse.
- story-check still has 2 WARNs (4.1:1): the "0.77" number cell while the sealed box is on steps before it is lit. It is a deliberately inactive state and is still legible.
- No problems found in shared files. (figshots needs absolute output paths; a relative one crashes at the contact sheet step.)

## 4. Final tool output
story-lint: `0 fail, 0 warn`
story-check: `0 fail, 2 warn` (both the inactive 0.77 cell, 4.1:1, at 1440 and 390)
Also: npm run build ok, eslint clean, test:story 24 pass 0 fail. Server stopped, `.next` removed, `out` and sources kept. `published: false` restored in the mdx as the last step.
