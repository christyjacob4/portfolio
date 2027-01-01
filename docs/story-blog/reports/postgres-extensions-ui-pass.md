# UI pass: postgres-extensions

## 1. What I changed
- Code boxes everywhere (`Shared.tsx`, `figures.css`): unlit lines were dimmed with opacity 0.4, which made code and line numbers 1.7:1 to 2.6:1 on a phone (33 FAILs). Unlit lines are now the muted text colour (no opacity), line numbers are muted, and the lit line has the green bar and tint, brighter ink, medium weight and a green line number. The lit line stands out and the unlit ones stay readable.
- C-file reader (sticky figure), desktop: code raised to 13px. Step 4's panel code had comments that wrapped badly; the comments are now on their own lines (`//` lines are styled as comments).
- C-file reader, phone: the sticky figure was cut off (56px at 390, up to 137px at 360). The three headers panel is shorter ("basic types and macros", "how functions are called", "helpers like cstring_to_text()"), the stamp facts sit in a 2x2 grid of one-line cells, two panel notes are a little shorter (same facts), blank code lines are squeezed, spacing is tighter, and long code lines wrap after an opening bracket. It now fits at 360 and 390 at every step.
- The trip (sticky figure), desktop: text raised (rows and panel 14px, panel code 13px, error text 12px). Phone: spacing tightened so the last step that was cut at 360 (step 4, two errors) fits.
- DatumBoxes: the point is now the box. Bigger values (18px in the box), a thick green box of fixed size in all three states, brighter captions and arrows, a 16px explanation, and the three parts stay on one row on wide screens.
- Dim text: "Makefile" chip (never touched) and "never runs" node, and other inactive states (`is-not-yet`, idle arrows, wrong choice) were raised so all are 4.5:1 or better.
- Terminals: text is 13px where the figure is wide. On a phone, long recorded lines (make output, install commands, comments) now wrap instead of scrolling out of sight. No character of any command, output or error was changed.

## 2. Looked at and judged fine
All 21 figures at 1440 and 390, every step of both stepped figures, and the whole page on a phone: no wall of prose, a figure or question every screen or two, tables fit, nothing wider than the screen. Recorded error messages wrap cleanly and none is cut off. Captions, act titles, the control-file figure, Makefile figure, Dockerfile figure, diff panes and the NULL/STRICT figure needed no change.

## 3. Seen and not fixed
- The button-stepped trip (shared `Stepper` tab strip, shared files) shows "8 C" cut by the next arrow at 1440 and "4 5" at 390. The strip scrolls, so nothing is lost, but the edge tab is clipped. Needs a shared fix.
- The simulated terminal before the first press is a mostly empty box; it is the shared layout and is kept so the figure does not jump.
- Two code/panel texts in the phone figures are 11px (the minimum allowed) to fit the sticky box.

## 4. Last lines
story-lint: `0 fail, 0 warn`
story-check: `0 fail, 0 warn`
Also: `npm run build` ok, `npx eslint` on the post folder clean, `npm run test:story` 24 pass, 0 fail. Server stopped, `published: true` unchanged.
