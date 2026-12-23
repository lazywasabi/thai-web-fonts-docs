---
title: AI Agent Integration
description: Connect Thai Web Fonts to AI agents via Agent Skill, llms.txt, JSON catalog, and Markdown pages to generate accurate Thai web font CSS.
toc: true
order: 250
---

Let your AI agent use fonts from Thai Web Fonts by installing the Agent Skill or reading machine-friendly endpoints instead of scraping HTML pages.

## Agent Skill

If your AI agent supports the [Agent Skills](https://agentskills.io/) standard, install the skill so it can choose suitable Thai fonts and generate accurate CDN CSS snippets automatically:

```bash
npx skills add lazywasabi/thai-web-fonts
```

Or download [SKILL.md](/.well-known/agent-skills/thai-web-fonts/SKILL.md) directly.

## Direct Data Access

If you prefer not to install the skill, point your agent directly to these endpoints:

- [**llms.txt**](/llms.txt) — Index of documentation links and all available fonts.
- [**fonts.json**](/fonts.json) — Complete font catalog in JSON format.
- **Markdown twins** — Append `.md` to any font or docs page URL to read plain Markdown, e.g. [/fonts/noto-sans-thai.md](/fonts/noto-sans-thai.md).
