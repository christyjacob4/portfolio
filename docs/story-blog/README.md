# Story posts

The blog's teaching posts are being rewritten as interactive stories. Three documents:

- `METHOD.md`: how the Socratic Tutor method becomes an article. The contract for every post.
- `plans/<slug>.md`: one teaching plan per post: the opening puzzle, the running example, the skill
  map, the diagnostic, the acts with their questions and figures, the callbacks, the final check, and
  things in the old post that need checking.
- `AUTHORING.md`: how to build a post with the shared components (written with the first post).

## Posts

The course, in order:

| # | Post | Plan | Status |
|---|---|---|---|
| 1 | Deep Learning from First Principles | `plans/deep-learning-from-first-principles.md` | built and checked |
| 2 | Optimizers & Training | `plans/optimizers.md` | built and checked |
| 3 | Regularization & Stability | `plans/regularization.md` | built and checked |
| 4 | Language Modeling & Recurrent Networks | `plans/language-modeling.md` | built and checked |
| 5 | Attention Is All You Need | `plans/attention-is-all-you-need.md` | built and approved |
| 6 | KV Caching | `plans/kv-caching.md` | built and checked |
| 7 | Flash Attention | `plans/flash-attention.md` | built and checked |

Standalone:

| Post | Plan | Status |
|---|---|---|
| LoRA & Parameter-Efficient Fine-Tuning | `plans/lora.md` | built and checked |
| Mixture of Experts | `plans/mixture-of-experts.md` | built and checked |
| Model Quantization | `plans/model-quantization.md` | built and checked |
| RLHF | `plans/rlhf.md` | built and checked |
| Speculative Decoding | `plans/speculative-decoding.md` | built and checked |
| TurboQuant | `plans/turboquant.md` | built and checked |
| Why LLMs Can't Count the Letters in "Mississippi" | `plans/tokenization-letter-counting.md` | built and checked, stays unpublished |
| Kubernetes: Zero to One | `plans/kubernetes.md` | built and checked, stays unpublished |
| PG 101: Building Postgres Extensions | `plans/postgres-extensions.md` | built and checked |

Left as they are, because they are not teaching posts: Hello World (a typography test page), Craft (a
gallery of components), Blog covers powered by GPT-4o (an image gallery), Fantastic Agents (a 75-word
unpublished stub with nothing yet to rewrite).

## Things found in the old posts that look wrong

Collected from the plans' honesty notes. Each is to be checked and corrected when its post is rewritten.

- **KV Caching:** the Llama 2 70B cache is given as about 20.0 GB; the post's own formula with the
  arguments shown gives 10.0 GB, and that model shares keys and values across heads, which makes it
  smaller again.
- **Speculative Decoding:** four of the five printed results under `expected_tokens` do not match the
  function (3.16, 3.97, 4.87, 5.23 printed; the function gives 2.94, 3.69, 4.69, 5.30).
- **Flash Attention:** "about 20 MB [of fast memory] per streaming multiprocessor" is roughly the total
  across the chip in the paper, not per unit; SRAM is expanded as "Shared Memory".
- **Mississippi:** "GPT-3 would tell you two, early GPT-4 three" has no source.
- **TurboQuant:** venue, date and the headline guarantees need checking against the paper.
