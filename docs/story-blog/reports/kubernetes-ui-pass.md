# UI report: kubernetes

## 1. What I changed
- Parts map, dimmed parts: dimming used opacity 0.4, which made the one-line tags 2.0:1. Dimmed parts now keep full opacity with a quieter border and fill, name in muted and tag in muted (both readable, 4.5:1 or better). Wrong-answer parts go from opacity 0.6 to 0.8.
- Parts map, connections: "everything talks only to the API server" was one line of words. It is now a rail (lines either side of the sentence) with a short stem up from each control-plane part below it. The worker group gets a matching rail, "kubelet and kube-proxy talk to it too". On phone steps only the rail and stems show (the words are hidden to fit).
- Phone stepped figure: the added rail cut step 4 off by 3px; tightened rail and stem spacing in the compact map. Each step still works without the hidden notes because the text under the figure says what happens and the lit parts show where.
- Figure text: every 11px (0.6875rem) size in figures.css is now 12px.
- Terminal: long output lines wrapped and lost their columns. Output lines now never wrap and the box scrolls sideways (prose-like error lines still wrap). The starting note says wide output scrolls sideways.
- Empty machines in the manifest figure ("Ready", "no pods") were at opacity 0.5 (3.4:1); now 0.85.
- Phone: pod IP addresses split across two lines in three narrow columns ("10.244.1.1 / 2"). Below 400px the machines stack in one column when they show an address.

## 2. Looked at and judged fine
All 12 figures at 1440 and 390, every step of both stepped figures, the prose (no wall-of-text paragraphs), the whole page on a phone (montages of all 68 s-390 shots, skimmed for layout), the thermostat, Service, Deployment and YAML figures, captions, and all "Simulated" labels (kept).

## 3. Seen and not fixed
- In stepped figures on a phone there is blank space between the sticky figure and the step text. It comes from the shared step layout, not this post.
- The floating "Map 0/7" chip overlaps the end of some captions in screenshots (shared).
- I did not read every s-390 page shot at full size; I skimmed them as montages.

## 4. Final lines
- story-lint: `0 fail, 0 warn`
- story-check: `0 fail, 0 warn` (was 1 fail at 360x740 mid-round, fixed)
- build ok, test:story 24 pass 0 fail. eslint on the figures folder: clean (the .mdx path is not covered by the eslint config).
- `published` is set back to false as the last step; server stopped; `.next` removed.
