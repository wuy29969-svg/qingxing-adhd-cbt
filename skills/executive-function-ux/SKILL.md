---
name: executive-function-ux
description: Design or audit low-cognitive-load digital support for everyday task initiation, attention recovery, task organization, time estimation, and pressure. Use for product workflows involving ADHD-related executive difficulties or CBT-inspired self-help, not generic UI decoration, diagnosis or treatment.
---

# Executive Function UX

Help the user get from intention to a real action, with minimal unnecessary cognitive effort. Respect their choice to pause, skip, switch methods or use support indefinitely. This skill concerns design and implementation, not clinical practice.

## Workflow

1. **Identify the concrete obstacle.** Ask what real-world task the user is trying to accomplish and what currently blocks it. If the information is unknown, allow a useful general example or a low-effort choice. Do not infer a diagnosis or force a questionnaire.
2. **Map the shortest useful path.** Organize entry points by the user's present difficulty (cannot start, distracted, overwhelmed, pressure, tired), not professional labels or implementation modules. Make high-frequency actions readily findable. Keep education, settings and history secondary rather than creating a competing dashboard.
3. **Design active support.** For the current task, offer an observable smallest next action; use plain language and relevant examples. Ask for only feedback that changes the next step. Distinguish real progress, preparation and no action. If a method fails, ask only what is needed to offer a meaningfully different strategy. Do not imply that clicking, timing, or reading equals task completion.
4. **Support pauses and recovery.** Save expected progress locally when appropriate; surface the task, last position and next action on return. Allow an easy exit without loss of work. Offer an optional way to try less assistance when the user wants to; do not punish continued use or inactivity.
5. **Use evidence cautiously.** Read [references/evidence-principles.md](references/evidence-principles.md) when choosing ADHD or CBT-related features. Explain the difference between a research finding, a design hypothesis and demonstrated software effectiveness. Avoid diagnostic scores, treatment claims, simplistic neurotransmitter explanations or medication advice.
6. **Validate outcomes rather than feature count.** Test main paths with real browser interaction when feasible: stuck start, unsuccessful attempt, interrupted action, resumption, rest and return. Use synthetic data. Record operation count, first concrete assistance, whether feedback changes the next step, and data persistence. If you cannot test real users, label observations as engineering or usability hypotheses, not clinical outcomes.

## Non-negotiable constraints

- Prioritize readability, findability and rapid responsiveness over visual novelty. Keep motion functional, nonblocking and compatible with reduced motion.
- Preserve user autonomy and the ability to stop. Avoid gamified shame, forced reflection, artificial waiting, and attention-grabbing engagement loops.
- Minimize sensitive data collection. No upload or sharing without explicit informed authorization; avoid private data in screenshots, logs, tests and public code.
- Preserve the requested scope, existing functional behavior and accessibility. Integrate useful capabilities before adding new screens.
- For reviews or implementation planning, consult [references/scenario-review.md](references/scenario-review.md) for concrete failure cases and validation criteria.
