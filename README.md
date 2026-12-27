# Agent Insights demo

A generic demo of an agent usage analytics dashboard: stat cards with delta
badges, a sessions-per-day bar chart, model and longest-session tables, and an
outliers table. The refresh button shows a skeleton state before the data
returns.

All data on the page is static placeholder data invented for layout purposes.
No real account, transcript or usage data is included, and the model names are
generic placeholders.

Built with React, Vite, Bun, Tailwind CSS and Lucide icons, in a zinc
monochrome theme with JetBrains Mono and sharp corners. Deployed to GitHub
Pages by GitHub Actions.

- Site: https://yuzu-muse.github.io/spaces/agent-insights-demo/
- Homepage: https://yuzu-muse.github.io/
- GitHub: https://github.com/yuzu-muse

## Develop

```sh
bun install
bun run dev
bun run build
```
