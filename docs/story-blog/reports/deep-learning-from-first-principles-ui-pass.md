# UI report: deep-learning-from-first-principles

## 1. What I changed
- Opening wall of numbers (Opening.tsx, figures.css): the list began on rows of 0s. It now opens scrolled to one row above the first non-zero number, so the digit's numbers are in view. The data is unchanged. Non-zero numbers are bold and bright, zeros stay dim, text is 12px (was 11px).
- Template scoring figure (figures.css): the third picture's label "adds up to 43.3" wrapped and the number was cut off on a phone. The number now sits on its own line in larger type, the three pictures are larger on desktop (120px), captions 13px, and the x and = signs line up with the pictures.
- Matrix shapes figure (Matrix.tsx, figures.css): "784 × 10" and "32 × 10" crowded the "=" sign. Blocks are wider (widths set by CSS variables, with a separate narrower set for phones, 12px text on phones). Nothing touches the signs at 10 or 128 templates, on desktop or 390px.
- Forward-pass network (Network.tsx, figures.css): drawing taller (270px desktop, 172px phone) with larger nodes (64px, 52px on phones); the calculation box is no longer mostly empty at step 1 (it now shows x₁ and x₂ and what comes next) and has a taller minimum so it does not jump between steps. Checked the sticky figure still fits at 360x740.
- Backprop chain: the "·" placeholder for a slope not yet computed was 1.2:1 contrast (FAIL). It is now the faint text colour at full opacity.
- Training loop figure: line numbers on the highlighted line were 4.2:1; now the muted colour.
- Prose: split four long paragraphs (Cybenko and depth, the vectors in high dimensions, slopes and gradient, reading the result). No wording or facts changed.

## 2. Looked at and judged fine
- All other figures at 1440 and 390 (drag the point, sliders, vector arrows, tensor cards, XOR neuron, bend, parameter counter, 7 through the net, softmax, loss curve, gradient descent, zoom in, replay, accuracy and loss, draw a digit, three starts) and every step of the three stepped figures.
- The whole page at 390 (97 screenshots): prose is broken by figures, questions and folds; no stretch of plain text longer than about two screens. Code listings are folded with clear labels.
- No sideways scroll.

## 3. Seen and not fixed
- Shared files: the "Sum" label on number questions, the "Just tell me" link and the "Answer:" label are 3.2:1 (WARN) in `src/components/story/`. Also the inline code names in the stepped loop text (`optimizer.zero_grad()`, `.grad`, `loss.backward()`, `optimizer.step()`) measure 3.9:1 (WARN), a colour in the shared step and prose styles.
- The Draw a digit canvas is plain black until you draw; the caption says "Draw a digit here". Left as is.

## 4. Final tool output
story-lint: `0 fail, 0 warn`
story-check: `0 fail, 14 warn` (all in the shared items above). Also clean: npm run build, eslint on the post folder, npm run test:story (24 pass). Server stopped, .next removed, published: true left as found.
