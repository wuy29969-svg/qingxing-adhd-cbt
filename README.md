# Qingxing · 清行 — ADHD & CBT: From Intention to Action

**An evidence-informed, local-first tool and reusable AI design skill for everyday executive-function difficulties.**

清行是一款关注 ADHD 相关执行困难的 CBT 启发式自助工具。它面向明明想做事却迟迟无法开始、容易分心、忘记下一步或陷入自责的人，帮助用户找到一个具体的行动，并在需要时调整方法。

> **Early open-source release · 0.1.0.** The website is based on the V19 implementation (V18's interaction redesign plus its scientific notes). It is not a diagnostic tool, treatment, or clinically validated intervention.

## What it does · 功能

- **Start a task / 开始一件事：** choose a practical obstacle, receive a small action, and adjust after a real attempt.
- **Return to a task / 找回注意：** resume using a saved task cue; park distractions; recover after interruptions.
- **Organize and estimate / 理清任务与时间：** identify the next action and optionally compare estimated with actual time.
- **Manage pressure / 缓解内耗：** optional CBT-inspired reflection and rest; not mandatory journaling.
- **Learn what helps / 记录有效方法：** distinguish action from preparation and keep optional feedback, without streak penalties.
- **Local-first / 本机优先：** local records, backup and import, installable PWA shell, and scientific explanations.

The public edition removes the private deployment's cloud-summary integration, server authentication, and database bindings. There are no AI API keys or accounts required. Raw records remain in browser storage, not a server. Browser storage is not encrypted medical storage; shared devices and exported backups require care.

## Run locally · 本地运行

Requires Node.js 20 or later. No dependency installation is required.

```sh
npm run dev
```

Open http://127.0.0.1:4173. The UI is currently Chinese. PWA offline caching requires a successful initial visit and headers supplied by the included server. To deploy on a phone, use an HTTPS origin with the same routing and asset headers. This is not configured for GitHub Pages repository subpaths.

```sh
npm test
```

The tests exercise guide records, backup merging, HTTP asset serving, missing sharing routes, and simulated service-worker offline behavior. They are engineering tests, not evidence of clinical effectiveness.

## Research and agent skill · 研究与技能

- [Research evidence map / ADHD 研究与设计依据](research/evidence-map.md): a focused literature scan, proposed design mechanisms, limitations, and references.
- [Executive Function UX Skill](skills/executive-function-ux/SKILL.md): a portable design/audit workflow for agents building assistance for execution difficulties. It is a candidate skill, not a validated therapy protocol.
- [Evaluation scenarios](evals/README.md): a proposed reusable comparison protocol for testing agents with and without the skill. No comparative results are claimed.

Use the skill by placing its complete directory in your agent's supported skill location, or explicitly asking the agent to read its SKILL.md and referenced documents.

## Why Qingxing? · 开发初衷

This project began with a practical question: how can someone move from intending to act to actually taking a step? It evolved through real user feedback, iterative AI-assisted development, and a focused review of ADHD and CBT literature. The goal is not to demand perfect productivity or permanent software use, but to make helpful strategies easier to discover, apply, and eventually use independently when desired.

AI assisted with research synthesis, content writing, implementation, and engineering tests. Neither the website nor the skill has been evaluated in a clinical trial. Persistent or severe difficulties deserve assessment and support from qualified professionals.

## Contributing · 参与改进

Use synthetic examples in issues, pull requests, and test fixtures. Please do not post private notes, medical details, identifying information, or browser backups. Prefer small changes with a concrete scenario and a way to verify it. Avoid equating engagement, clicks, or completion of a form with real-world progress.

## License

Project code and original documents are offered under the MIT License. Bundled third-party Motion and Framer Motion components retain their original notices in `website/vendor/`. Cited publications remain subject to their respective rights; the research notes summarize and link to them rather than redistributing them.
