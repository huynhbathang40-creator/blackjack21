# Knowledge folders

Drop files here to teach the agents. Each agent reads its own folder plus `shared/`
before every task.

| Folder | Agent | Good things to add |
|---|---|---|
| `shared/` | Everyone | Your goals, preferences, decisions you've made, glossary |
| `ace-orchestrator/` | Ace (orchestrator) | How you like updates, priorities, what to ask you about |
| `forge-meta-agent/` | Forge (meta agent) | Agent/skill authoring guides, examples you like |
| `morgan-product-strategist/` | Morgan (product) | Target users, competitor notes, business goals |
| `sully-blackjack-expert/` | Sully (blackjack) | Strategy charts, counting books/notes, house rules you want |
| `juniper-ux-designer/` | Juniper (UX) | Journeys, user research, interaction references, screenshots |
| `lumen-ui-designer/` | Lumen (UI) | Mood boards, glass references, brand colours, screenshots |
| `atlas-architect/` | Atlas (architecture) | Technical constraints, preferred libraries |
| `kit-frontend-developer/` | Kit (frontend) | Code style, component snippets, examples |
| `sigma-simulation-analyst/` | Sigma (simulation) | Methods, reference results, papers |
| `hawk-qa-engineer/` | Hawk (QA) | Test cases, bug reports, device list |
| `skye-netlify-expert/` | Skye (Netlify) | Site name, domain, deploy preferences |

Tips:
- Any format works: `.md`, `.txt`, `.json`, `.csv`, images, PDFs.
- Give files descriptive names (`hi-lo-deviations.md`, not `notes2.md`).
- **Never put secrets** (API keys, passwords) in these folders; they are committed to git.
- This is different from `.claude/agent-memory/`, which is where each agent writes its own notes.
