# Agent and skill changelog

Maintained by Forge (`forge-meta-agent`). Newest first.

## 2026-12-01: Team built
- Created 11 agents in `.claude/agents/` with personas: Ace, Forge, Morgan, Sully,
  Juniper, Lumen, Atlas, Kit, Sigma, Hawk, Skye.
- Created 25 skills in `.claude/skills/`, with reference data: basic-strategy chart
  (multi-deck S17 DAS), counting systems, Hi-Lo Illustrious 18 / Fab 4, glass design
  tokens, `netlify.toml` template, and a wiring check script.
- Wiring: `.claude/settings.json` starts sessions as Ace; `CLAUDE.md` holds the
  roster and team rules; every agent uses `memory: project`.
- Knowledge folders: `knowledge/<agent-name>/` per agent plus `knowledge/shared/`.
- Specialists don't get the `Agent` tool, so all delegation goes through Ace.
- Built from the Claude Code subagents docs and the Agent Skills best practices.
