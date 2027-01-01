# Writing a story post

How to turn one of the blog's teaching posts into a story post: an article the reader works through,
with predictions, figures that build as they scroll, and a skill map that tracks what they can do.

Read these first, in this order. They are the contract; this file is the toolkit.

1. `docs/story-blog/METHOD.md`: the teaching method and its rules (what every post must contain).
2. `docs/story-blog/plans/<slug>.md`: the plan for your post (skills, acts, questions, figures).
3. `src/app/blog/posts/attention-is-all-you-need.mdx`: the finished pilot. Copy its patterns.

The rest of this file: how the pieces fit, every component with its props, how to write figures,
the rules for copy and honesty, and a checklist a post must pass before it is done.

---

## 1. How it fits together

A story post is an ordinary MDX post with `layout: story` in its frontmatter. That one flag switches
the article to the story layout; posts without it render exactly as before.

| What | Where |
|---|---|
| The post | `src/app/blog/posts/<slug>.mdx` |
| Its skills (one per act) | `src/lib/story/posts/<slug>.ts` |
| Its figures | `src/components/blog/story/<slug>/*.tsx` |
| Its figure styles | `src/components/blog/story/<slug>/figures.css` |
| Figure registration | `src/components/blog/story/<slug>/index.ts` and `lazy.tsx` |
| The list of story posts (all 16 are already in it) | `src/lib/story/registry.ts` |
| Shared components | `src/components/story/` |
| Finished posts to learn from | `attention-is-all-you-need` (the model), `lora` (charts, computed figures), `kv-caching` (counting and memory figures), `deep-learning-from-first-principles` (real data, a model that runs in the page), `postgres-extensions` (code walk-throughs, recorded terminals), `speculative-decoding` (a simulation the reader runs) |
| Shared styles and palette | `src/styles/story.css`, `src/components/story/palette.ts` |
| Level logic (pure, tested) | `src/lib/story/levels.ts`, `src/lib/story/levels.test.mjs` |

How a page is built:

- `src/app/blog/[slug]/page.tsx` sees `layout: story`, looks the post up in the registry, inlines the
  story styles into the page head, and wraps the article in `StoryShell` (progress, map rail, map
  button, map panel).
- `CustomMDX` (`src/components/mdx.tsx`) adds the story components for story posts only, plus that
  post's own figures. They are `next/dynamic` wrappers: the shared components
  (`src/components/story/lazy.tsx`) are one chunk that only story posts download, and each post's
  figures (`src/components/blog/story/<slug>/lazy.tsx`) are a second chunk that only that post
  downloads. Everything still renders on the server: the full text, questions and figures are in the
  HTML before JavaScript runs.
- Everything a post owns is named after its slug, so two posts never share a file and several posts
  can be built at the same time.
- Progress lives in one store (`src/components/story/store.tsx`), kept in `localStorage` under
  `cj-story:v1:<slug>`. If storage is blocked it works for the visit and the map says so. The map
  panel has "Start this post over".

### Steps to convert a post

1. Read the plan. Note the skills, acts, questions and figures.
2. Fill in `src/lib/story/posts/<slug>.ts` with the skills (see section 3). The file exists as a
   placeholder and is already in `src/lib/story/registry.ts`.
3. Add `layout: story` to the post's frontmatter. Keep `title`, `publishedAt`, `image` and
   `published` as they are. You may improve `summary`.
4. Build the figures in `src/components/blog/story/<slug>/`, then register each one in that
   folder's `index.ts` and `lazy.tsx` (section 5.1). Put their styles in that folder's `figures.css`.
5. Rewrite the MDX act by act (section 2). Keep every code listing from the old post, folded with
   `<Deep>` where the plan says.
6. Run the checks in section 8 and fix what they find.

---

## 2. Anatomy of a story post

The order every post follows. Prose between the pieces is short and carries only what the reader
could not work out for themselves.

```mdx
---
title: "..."
publishedAt: "..."
summary: "..."
image: "/blog/<topic>/cover.jpg"
published: true
layout: story
---

<p className="sb-lede">The opening puzzle, one or two lines.</p>

A concrete situation the reader cannot yet explain. No "in this post we will".

<Figure caption="..." invite="Switch the ending">
  <OpeningFigure />
</Figure>

The question the post answers, in bold.

<Diagnostic>
  <Choice id="d1-..." skill="..." folds={["act-id"]} prompt="..." choices={[...]} />
  ...three or four questions, easy to hard...
</Diagnostic>

<Act id="act-id" n={1} title="..." skill="skill-id" recap="One or two sentences.">

Open on a prediction (a question), then the figure that shows the real outcome, then short prose.
An "Are you sure?" after a key idea. Code folded with <Deep>.

<p className="sb-next">The question the next act answers.</p>

</Act>

...acts 2 to N, with unannounced callbacks to earlier skills...

## One more, for the curious

<Choice id="edge-..." role="edge" kind="edge" skill="..." ... />

## Check yourself

<CheckYourself>
  ...one question per skill in mixed order, one that needs several skills,
  and last the explain-it question (role="explain" kind="teach")...
</CheckYourself>
```

Small classes you can use on raw elements:

| Class | On | Does |
|---|---|---|
| `sb-lede` | `<p>` | Larger opening line. |
| `sb-pair` | `<div>` around paragraphs | Sets a pair of example sentences large (blank lines inside the div). |
| `sb-next` | `<p>` | The closing line of an act: the question the next act answers. |

---

## 3. The story config

`src/lib/story/posts/<slug>.ts`. One skill per act, in act order.

```ts
import type { StoryConfig } from '../levels'

const config: StoryConfig = {
  slug: 'attention-is-all-you-need',
  skills: [
    {
      id: 'ceiling',                 // used in question props: skill="ceiling"
      act: 'the-telephone-game',     // the <Act id> that teaches it
      title: 'The telephone game',   // the act title, shown in the map and rail
      can: 'Say why a model that reads one word at a time hits a ceiling, in memory and in speed',
    },
    // ...
  ],
  // Optional: where to send a reader who gets every diagnostic question right.
  allRight: { suggest: 'asking-offering-giving', note: 'You got all four, so ...' },
  // Optional: target level (default 4).
  target: 4,
}
export default config
```

It is already registered: `src/lib/story/registry.ts` lists every post by slug, with its config,
its stylesheet (`src/components/blog/story/<slug>/figures.css`) and its figures (`lazy.tsx` in the
same folder). A brand-new post needs one `entry(...)` line there.

`can` is phrased as an ability, starting with a verb ("Compute...", "Say why..."). The act header
shows it as "After this you can ...".

---

## 4. Components

All of these are available in story posts without imports. Strings in `prompt`, `label`,
`narrower`, `claim`, `caption` and similar props may use `*em*`, `**strong**` and `` `code` ``.
Anything richer can be JSX: `prompt={<>Is <em>it</em> ...</>}`.

### 4.1 Structure

#### `<Act>`

One act, teaching one skill. Tracks reading (time spent in it, then reaching its end raises the
skill to level 2), folds to its recap when the diagnostic says the reader holds the skill, and tells
the rail which act is on screen.

| Prop | Type | |
|---|---|---|
| `id` | string | Anchor id. Must equal the skill's `act` in the config. |
| `n` | number | Act number. |
| `title` | string | Act title (same as the skill's `title`). |
| `skill` | string | The skill id it teaches. |
| `recap` | string | Shown instead of the act when folded. Needed for folding. |

Leave a blank line after the opening tag and before the closing tag so the markdown inside renders.

#### `<Diagnostic>`

"Where are you starting?" Holds three or four questions (any kind; usually `Choice`). Shows one at
a time, gives no feedback between them, then shows the skill map with a suggested start. Questions
inside get `role="diagnostic"` automatically.

| Prop on each question | |
|---|---|
| `skill` / `skills` | A right answer puts these skills at level 1. |
| `folds` | Act ids that fold to their recap when this is answered right. |

Optional props on `<Diagnostic>`: `title`, `intro`.

#### `<CheckYourself>`

The final check. Questions inside are numbered ("3 of 10") and get `role="final"` (they count like
callbacks). It ends with the reader's map and links to their weakest acts. Give the explain-it
question `role="explain"` explicitly.

#### `<SkillMap />`

The map on its own (the diagnostic and the final check already include it). No props.

### 4.2 Questions

Every question kind shares these props:

| Prop | Type | |
|---|---|---|
| `id` | string | Unique in the post. It is the storage key: do not rename after publishing. |
| `skill` or `skills` | string or string[] | What it tests. |
| `role` | `'act'` (default), `'callback'`, `'final'`, `'edge'`, `'explain'`, `'practice'`, `'diagnostic'` | What the answer counts towards (section 6). Inside `<Diagnostic>` and `<CheckYourself>` the default changes. |
| `kind` | `'predict'`, `'explain'`, `'flaw'`, `'apply'`, `'connect'`, `'sure'`, `'try'`, `'edge'`, `'teach'` | The small label above the prompt ("Predict", "Why?", "Find the flaw", "Apply it", "Connect", "Are you sure?", "Your turn", "An edge case", "Explain it"). |
| `prompt` | string or JSX | The question. |
| children | MDX | The explanation, shown once the question is settled (and inside "Just tell me"). |

How every kind behaves (the tutor flow):

- The reader commits. Right: "Right." and the explanation.
- Wrong the first time: the narrower question written for that wrong answer appears ("Not that one.
  Try this first ...") and they try again. If there is no narrower question for that answer, the
  answer is shown straight away.
- Wrong again: the answer is shown, with "This idea comes back later, from another side". Make sure
  it does (a callback or a final question on the same skill).
- "Just tell me" is always there. It is a native `<details>`, so it works before JavaScript loads
  and the answer text is in the HTML.
- A missed callback or final question links back to its act and says the map lowered the skill.
- Questions never block scrolling. The prose after a question must carry the story on for a reader
  who skips it, so do not hide anything essential only in the explanation.

#### `<Choice>`: choose one (or several)

```mdx
<Choice
  id="a3-self"
  kind="explain"
  skill="qkv"
  prompt="With one vector per word, every word gives most of its attention to itself. Why?"
  choices={[
    { label: "The model was trained to keep each word's own meaning", narrower: "Nothing was trained here: these are just dot products of four fixed vectors. Which pair gives the biggest dot product?" },
    { label: "A vector is most similar to itself, so its dot product with itself is usually the largest", correct: true },
    { label: "The diagonal is where position information is stored", narrower: "There is no position information in these vectors. What is special about a vector paired with itself?" },
  ]}
>

Explanation in markdown.

</Choice>
```

| Prop | | |
|---|---|---|
| `choices` | `{ label, correct?, narrower? }[]` | Exactly one `correct` unless `multi`. Every wrong option should have a `narrower`. |
| `multi` | boolean | Several are right; the reader ticks them and presses Check. |
| `claim` | string | A quoted claim shown above the options, for `kind="flaw"` and `kind="sure"` (then `prompt="What is wrong with this?"`). |

One click commits a single-answer choice. Vary where the right answer sits (A, B, C), and keep the
right answer from being the longest or the most careful-sounding option.

#### `<Estimate>`: drag to a guess

```mdx
<Estimate
  id="a1-fade" skill="ceiling"
  prompt="When the model reaches *tired*, how much of *animal* is still in its box?"
  min={0} max={1} step={0.01} initial={0.5}
  answer={0.052} tolerance={0.1} format="percent" bar
  valueLabel="Share of animal left in the box"
  minLabel="none of it" maxLabel="all of it"
  tooHigh="Each new word takes some of the room ..."
>
Explanation.
</Estimate>
```

| Prop | | |
|---|---|---|
| `min`, `max`, `step`, `initial` | number | The track. |
| `answer`, `tolerance` | number | Right if within `tolerance` of `answer`. |
| `format` | `'percent'` or `'number'` | `percent` prints 0.25 as 25%. |
| `bar` | boolean | Draw the guess as a filled bar (good for shares). |
| `valueLabel` | string | Screen-reader name of the slider. Required. |
| `minLabel`, `maxLabel` | string | Words under the ends. |
| `tooHigh`, `tooLow` | string | Narrower questions by direction. |

After locking in, the true value appears as a mark on the same track.

#### `<NumberAnswer>`: type a number

```mdx
<NumberAnswer
  id="a4-size" skill="heads" kind="predict"
  prompt="512 numbers and 8 heads, same total size. How many numbers per head?"
  answer={64} label="Numbers per head"
  hints={{ "4096": "That is 512 × 8 ...", "512": "If every head had all 512 ..." }}
  narrower="The 512 numbers are shared out between the heads."
/>
```

| Prop | | |
|---|---|---|
| `answer` | number | |
| `tolerance` | number | Default 0. |
| `unit`, `label` | string | Printed after and before the box. |
| `hints` | `{ [typedValue]: narrower }` | Narrower questions for the specific wrong numbers people give. |
| `narrower` | string | For any other wrong number. |

#### `<Pick>`: click the place in a figure

The question wraps a figure; the figure renders its clickable targets with `usePick()` (section 5.3).

```mdx
<Pick
  id="a7-mask" skill="mask" kind="try" multi
  prompt="The model is writing *was*. Click every cell in its row that it must not use."
  figure={<MaskGrid focusRow={2} />}
  answer={["2-3", "2-4"]}
  answerText="the cells for *too* and *tired*."
  narrower="A word may use itself and every word before it ..."
  hint="Click cells in the highlighted row, then Check."
/>
```

| Prop | | |
|---|---|---|
| `figure` | JSX | A figure that supports `usePick()`. |
| `answer` | string or string[] | Target values. |
| `multi` | boolean | Select several, then Check. |
| `answerText` | string or JSX | The answer in words (targets are values like `"2-3"`, so this is what the reader reads). Required. |
| `narrowers` | `{ [value]: narrower }` | For specific wrong picks. |
| `narrower` | string | For any other wrong pick. |
| `hint` | string | Instruction under the figure. |

#### `<Sort>`: put in order

```mdx
<Sort
  id="..." skill="..."
  prompt="Put the steps of attention in order."
  items={[{ id: "s", label: "Score every key" }, { id: "c", label: "Divide by √d" }, { id: "m", label: "Softmax" }]}
  start={["m", "s", "c"]}
  narrower="What has to exist before you can turn anything into weights?"
/>
```

`items` are in the right order; `start` is the order shown (default: reversed). Drag, or focus an
item and use the arrow keys. `direction="horizontal"` for short items in a row; `ends={["first", "last"]}`
labels the two ends.

#### `<Match>`: put each item in its place

```mdx
<Match
  id="a8-match" skill="designs"
  prompt="Put each task with the design that fits it best."
  targets={[{ id: "encoder", label: "Encoder only", note: "reads, gives vectors" }, ...]}
  items={[{ id: "review", label: "Tell whether a review is positive", target: "encoder", narrower: "..." }, ...]}
/>
```

Drag a chip onto a place, or tap (or press Enter on) a chip and then a place. After a wrong check,
the misplaced chips go back to the tray and the narrower question for the first one appears.

### 4.3 Figures

#### `<Figure>`

The frame every standalone figure sits in: a quiet plate, an optional instruction, a caption.

| Prop | | |
|---|---|---|
| `width` | `'body'` (default, 640px), `'wide'` (up to 880px), `'page'` (up to 1000px) | Wide and page break out of the text column on large screens; all three are the column width on phones. |
| `caption` | string | What the figure shows, then what to do. |
| `illustrative` | `true` or string | `true` appends the standard note ("Illustrative: the numbers are chosen to show the idea, not read from a trained model."); a string replaces it. Required whenever the numbers are not real. |
| `invite` | string | A short instruction at the top of the plate, starting with a verb: "Drag the words", "Switch the ending". Only for figures you can interact with. |
| `label` | string | Accessible name when there is no caption. |

Figures below the fold fade up once as they scroll in (never with reduced motion, and never ones
already on screen at load).

#### `<Steps>` and `<Step>`: a sticky figure driven by scroll

```mdx
<Steps
  figure={<AttentionByHand />}
  caption="Attention for the word *it*, step by step."
  illustrative="Made-up numbers, chosen so the arithmetic can be checked by hand."
>
<Step>

**Embeddings.** One to three sentences.

</Step>
<Step>

**Three vectors per word.** ...

</Step>
</Steps>
```

On wide screens the steps run in a narrow column on the left and the figure stays on the right; on
phones the figure sticks to the top and the text scrolls under it. The step whose text reaches the
activation line drives the figure, which reads it with `useStep()`. Without JavaScript the steps are
plain text and the figure shows step `initial` (default 0).

Rules: one figure per `<Steps>`; every child is a `<Step>`; keep each step short (the longrun.com
pattern: one idea per screen); a question may sit inside a step when it belongs to that moment
(the pilot asks for one dot product inside the "Scores" step). Do not nest `<Steps>` or put them in
a `<Figure>`. The figure must fit in 60% of a phone screen's height (it is clipped there): check it at 360×740 and use container queries to make it compact.

#### `<Stepper>`: the same, driven by buttons

```mdx
<Stepper labels={["Embeddings", "Q K V", "Scores", "Softmax", "Sum"]} figure={<AttentionByHand />} caption="..." width="wide" />
```

Back and Next buttons plus a named button per step. Use it for a sequence outside the scroll flow.
Same `useStep()` hook in the figure, so one figure works under both.

#### `<Point to="key">`: prose that lights part of a figure

```mdx
For *animal*: 1 × 2 + 2 × 1 + 0 × 1 = <Point to="hand:score:animal">4</Point>.
```

Hover, focus or tap the phrase and the figure element that calls `usePoint("hand:score:animal")`
lights up (and the other way round). `tone="q" | "k" | "v" | "accent" | "warn"` colours the dotted
underline to match the figure's role colour. Name keys `figure:thing:item`.

#### `<Scrub>`: a number in the text you can drag

```mdx
With vectors of <Scrub name="d" min={4} max={512} initial={16} step={4} label="vector size d" /> numbers ...
```

Drag sideways or use the arrow keys (Shift for bigger steps, Home and End). The figure reads the
same value with `useStoryValue("d", 16)`. `scale="log"` moves evenly through powers. Give the figure
its own slider for the same value too, so it works when the sentence is off screen.

#### `<Deep>`: maths or code the reader can fold

```mdx
<Deep label="The attention function in PyTorch (12 lines)" open>

```python
...
```

</Deep>
```

| Prop | | |
|---|---|---|
| `label` | string | A noun phrase for what is inside. |
| `kind` | `'code'` (default) or `'maths'` | |
| `open` | boolean | Start open (short, central listings). |

The map panel has a "Maths and code" switch (As written / Show all / Hide all) that opens or closes
every `<Deep>` at once. Keep every code listing from the old post; long ones start folded.

#### `<Note>`: a margin note

```mdx
A sentence that needs a source.<Note>The source, or a side remark.</Note> The paragraph goes on.
```

In the right margin on screens 1400px and wider, an indented aside elsewhere. It can sit inside a
paragraph. Keep notes short and away from wide figures.

---

## 5. Writing figures

A figure is a React client component in `src/components/blog/story/<slug>/`. It does one job.
It is server-rendered, so its first render must not touch `window` or `document`, and must not use
`Math.random()` or the time (use the seeded `rng`/`normals` helpers in
`@/components/story/seeded`).

### 5.1 Registering a figure

All in the post's own folder, `src/components/blog/story/<slug>/`:

1. Export it from its file (`'use client'` at the top).
2. Re-export it from `index.ts`: `export { MyFigure } from './MyFigure'`.
3. Add one line to `lazy.tsx`:
   `export const MyFigure = dynamic(() => load().then((m) => m.MyFigure))`

Every export of `lazy.tsx` becomes an MDX component for that post, so export figures only (no
constants, no helpers). No shared file changes. The pilot's folder
(`src/components/blog/story/attention-is-all-you-need/`) is the model.

Name new figures so they cannot clash with the older ones in `src/components/dynamic-viz.tsx`.
A new shared component goes through `src/components/story/index.ts`, `runtime.ts`, `lazy.tsx` and
`mdx-components.ts`.

### 5.2 Running example

Every figure in a post uses the same example (the same sentence, vector, numbers). Put them in one
module (`example.ts` in the pilot) and import from it, so the numbers in the prose and the figures
cannot drift apart.

### 5.3 Hooks

| Hook | From | Returns |
|---|---|---|
| `useStep(fallback?)` | `@/components/story/figure` | `{ step, count, source }` under `<Steps>` or `<Stepper>`; `{ step: fallback }` elsewhere. |
| `usePick()` | `@/components/story/questions/context` | Inside a `<Pick>`: `{ selected, pick(value), resolved, answer, wrong, multi }`; elsewhere `null`, and the figure is just a figure. |
| `usePoint(key)` | `@/components/story/store` | `{ active, on, off }`: light this element when its `<Point>` is active; call `on`/`off` on hover. |
| `usePointed()` | `@/components/story/store` | The key currently pointed at. |
| `useStoryValue(name, initial)` | `@/components/story/store` | `[value, setValue]` shared with a `<Scrub name>`. |
| `useResolved(questionId)` | `@/components/story/store` | True once that question is settled: play the real outcome, fill in a blank. |
| `useReducedMotion()` | `@/components/story/util` | True when the reader asked for less motion. |
| `useWidth(fallback)` | `@/components/story/util` | `[ref, width]`: the measured width of an element, so an SVG chart is drawn at its real size and its text never shrinks. |

Pick targets are real buttons: render `<button>` with an `aria-label`, call `pick(value)` on
click, disable values in `wrong`, and once `resolved` mark the values in `answer`. See
`PickTheWord` (`Sentence.tsx`), `RowSumHunt` (`Heads.tsx`) and `MaskGrid` (`Mask.tsx`).

### 5.4 Controls

From `@/components/story/figure`: `<Slider label value min max step onChange format? />` (a
labelled range input) and `<Segmented label value onChange options={[{ value, label }]} />` (a switch
with two or more positions, arrow-key operable). From `@/components/story/questions/Arrange`:
`<SortableList items order onChange direction label renderItem? />` (drag or arrow keys; the shuffle
test uses it). Use these rather than new controls, so every figure behaves the same.

### 5.5 Palette

Import from `@/components/story/palette` (`palette.accent` and so on), or use the CSS variables
`var(--sb-accent)` etc. in `figures.css`.

| Role | Hex | Means |
|---|---|---|
| `accent` | `#4ade80` | The site green. "Look here": attention weights, the active part, correct. |
| `q` | `#f5b54a` | Queries, what a word asks. Positive end of the diverging scale. |
| `k` | `#4aa8e8` | Keys, what a word offers. Negative end of the diverging scale. |
| `v` | `#e07ab8` | Values, what a word gives. A fourth category when there are no Q/K/V. |
| `warn` | `#ef6a4f` | Lost, broken, not allowed: fading memory, masked cells, a wrong answer. |
| `ink` / `text` / `muted` / `faint` | `#ece8e1` / `#c4c0ba` / `#9a9691` / `#807c78` | Text in figures, by importance. |
| `rule`, `fill` | white at 9% / 3.5% | Hairlines and resting fills. |

Scales: `weightFill(w)` for weights in [0, 1] (the accent at rising opacity; pair it with
`inkOn(w)` for text on top), `divergingFill(x)` for signed values in [-1, 1] (k to q). Do not use
the diverging scale in a figure that also shows queries and keys.

Every colour is at least 4.5:1 on the page (`faint`, the dimmest, is 4.8:1; `muted` is 6.7:1) and every pair stays distinct under simulated colour
blindness, but colour never carries meaning alone: pair it with a label, a shape or a position. The
site is dark and stays dark.

### 5.6 Sizes

- Text column 640px. `wide` figures up to 880px, `page` up to 1000px; on screens 1400px and wider
  `page` shrinks to leave room for the map rail. In a `<Steps>` the figure column is about 560px on
  desktop; on a 360px phone every figure is 328px wide minus the plate padding (about 300px).
- Lay figures out with HTML and CSS (grid, flex) so they reflow; use SVG for marks, not for text
  that would shrink. Never scale a whole SVG with its labels down to fit a phone: Distill's figures
  do that and their labels end up around 6px. Text in figures is at least 11px.
- Use container queries (`@container (max-width: 400px)`) in `figures.css`; every `<Figure>` plate,
  `<Steps>` figure and `<Pick>` figure is a container.
- The article's prose styles (`.story.prose li`, `ol`, `code`, `table`) are more specific than a bare
  class. If a figure uses those elements, write its rules as `.story.prose .xx-thing li` so they win.
- `<Segmented>` suits two or three short labels on a phone. For four or more, let the options wrap
  (see `Chips` in the Postgres post's `Shared.tsx`).
- Nothing may widen the page at 360, 390, 768, 1280 or 1440. Long rows wrap; grids shrink their
  cells; code scrolls inside its own box.
- Touch targets on phones are at least 44px tall. Words in a sentence that are pick targets are
  buttons with `min-height: 44px`.

### 5.7 Captions and invitations

- A caption says what the figure shows, in one sentence, then what to do if anything ("Drag the
  words into any order."). Plain words, no design terms.
- `illustrative` whenever numbers are made up, drawn by hand, simulated, or a toy model. Say which
  ("Computed live with small random weights", "a toy model in which each step keeps 72%").
- Credit sources in the caption where the example first appears.
- `invite` only on figures you can interact with, as a short imperative.

### 5.8 Motion

- Motion explains a change (a bar shrinking as a word fades); it never decorates. 0.25 to 0.7s,
  ease-out (`var(--sb-ease)`).
- Scroll steps switch states; they do not scrub animations frame by frame.
- `prefers-reduced-motion`: the story stylesheet turns off every transition and animation inside the
  story; anything you play in JavaScript must jump to its end state when `useReducedMotion()` is true.

### 5.9 Accessibility

- Every control has a real label (`aria-label`, `<label>`, or visible text).
- Figures that are pictures get `role="img"` and an `aria-label` that states what they show,
  including the numbers that matter.
- Keyboard: everything clickable is a `<button>` or a native input. Do not put ARIA roles such as
  `gridcell` on buttons (it hides them as buttons).
- Visible focus: the site's focus ring applies; do not remove outlines.

---

## 6. Levels and progress

The level rules are METHOD.md's Levels table, in `src/lib/story/levels.ts`, and tested in
`levels.test.mjs` (run `npm run test:story`).

| Level | Name in the map | Earned by |
|---|---|---|
| 0 | New to you | Start. |
| 1 | Heard of it | A diagnostic question on the skill answered right. |
| 2 | Can follow it | The act read: 15 seconds in it, then its end reached. |
| 3 | Can do it with help | A question in its own act answered right (after a narrower question counts). |
| 4 | Can do it alone | A question in its own act right first time, and a callback or final question on it right first time. |
| 5 | Can teach it | Level 4 plus a right `role="edge"` question and a right `role="explain"` question on that skill. |

A missed callback or final question (first attempt wrong) takes one level off. Asking to be told
before answering counts as neither right nor missed. `role="practice"` counts for nothing (use it
for exercises that cannot be failed).

So every skill needs, at minimum: one `role="act"` question in its act, and one later question on it
(a `role="callback"` in a later act, or a question in `<CheckYourself>`). Give callbacks a normal
`kind`; they are unannounced.

Folding: a right diagnostic answer folds the acts in its `folds`. After the diagnostic, the map
suggests the first act that is not folded (or `allRight.suggest` when every answer was right).

---

## 7. Copy and honesty rules

From METHOD.md, plus what the pilot taught:

- Facts come from the existing post (or its cited paper). Rewrite the telling freely; do not invent
  results, numbers or quotes. Flag anything in the old post that looks wrong instead of repeating it.
- Illustrative data is labelled illustrative, in the caption, every time.
- No em dashes. Short sentences. Define a term when it first appears. No design jargon in
  reader-facing text ("plate", "scrollytelling", "affordance" are for this file only).
- Feedback states what was right or wrong and why. No "Great job!".
- Every wrong option is a mistake a real reader makes, and has a narrower question written for that
  mistake. A narrower question narrows; it does not give the answer.
- One defensible answer per question. Vary its position; do not make it the longest option.
- Keep inline maths short: KaTeX inline maths cannot wrap and will widen the page on a phone. Write
  sums like "1 × 2 + 2 × 1 = 4" in plain text, and put long formulas in display maths (`$$`), which
  scrolls inside itself.
- Typographic quotes in prose (“ ” ’). Straight quotes only inside JSX attributes and code.

### MDX gotchas

- Leave a blank line after an opening tag and before a closing tag when markdown is inside
  (`<Act>`, `<Step>`, `<Deep>`, question explanations, `<div className="sb-pair">`).
- JSX attribute strings cannot contain a straight `"`; use `“ ”` or a `{'...'}` expression.
- Markdown and maths do not render inside props. Use `*em*` (handled by the components) or JSX.
- `{` and `<` in prose start JSX. Write them as `&#123;` / `&lt;` or rephrase.
- A component used inside a paragraph must render inline-safe HTML (`<Note>` does). Block
  components (`<Figure>`, questions) go on their own lines.

---

## 8. Checklist before a post is done

Method

- [ ] Opens on a puzzle; the question the post answers is stated; no "in this post we will".
- [ ] Diagnostic of 3 or 4 questions, easy to hard, each setting one or two skills; `folds` match the plan.
- [ ] Every act opens on a prediction and ends on the question the next act answers.
- [ ] Every act has at least one figure, and every figure does one job.
- [ ] Every skill has an act question and a later question (callback or final); callbacks are unannounced.
- [ ] One edge case (`role="edge"`) and one explain-it question (`role="explain"`).
- [ ] Check yourself: one question per skill in mixed order, plus one that needs several skills.
- [ ] All the old post's code listings are present, long ones in `<Deep>`.

Honesty and copy

- [ ] Every number traces to the old post, its paper, or is labelled illustrative.
- [ ] No em dashes (`grep -n "—" <post>.mdx` finds nothing). No flattery in feedback.
- [ ] Every wrong option has a narrower question; right answers vary in position and length.

Build

- [ ] `npm run build` passes (static export). `npm run lint` shows no new errors or warnings in your files.
- [ ] `npm run test:story` passes.

In a browser, at 360, 390, 768, 1280 and 1440 wide

- [ ] `document.documentElement.scrollWidth` equals the window width at every width (no sideways scroll).
- [ ] No console errors, no hydration warnings.
- [ ] Every `<Steps>` figure changes when its text is on screen, on desktop and on a phone.
- [ ] Every question kind works by mouse, by touch and by keyboard alone, with visible focus; after
      answering, focus lands on the feedback.
- [ ] With `prefers-reduced-motion`, nothing animates and nothing waits to appear.
- [ ] Answer some questions, reload: answers, levels and folded acts come back. "Start this post over"
      clears them.
- [ ] With JavaScript off, the page is styled and reads as a complete article from top to bottom.
- [ ] Pages that are not story posts are unchanged (compare the blog index and one old post with
      the live site).
