---
name: agent-and-skill-authoring
description: Creates and improves Claude Code subagents (.claude/agents/*.md) and Agent Skills (.claude/skills/*/SKILL.md) - frontmatter fields, prompt structure, skill descriptions that trigger reliably, progressive disclosure, tool scoping and debugging underperforming agents. Use when writing, editing, reviewing or fixing an agent or a skill.
---

# Agent and skill authoring

Sources: Claude Code subagents docs (code.claude.com/docs/en/sub-agents) and Agent
Skills best practices (platform.claude.com/docs/en/agents-and-tools/agent-skills/best-practices).
Re-check them when something behaves unexpectedly; fields change between versions.

## Subagent files (`.claude/agents/<file>.md`)

Frontmatter (only `name` and `description` are required; unknown fields are silently
ignored, so spell them exactly):

| Field | Use in this project |
|---|---|
| `name` | `<persona>-<role>`, lowercase-hyphen, no `:` |
| `description` | Persona + what it does + **when to use it**; this is how it gets picked |
| `tools` | Least privilege list, e.g. `Read, Write, Edit, Glob, Grep, Bash, WebFetch, WebSearch, Skill`. Omit `Agent` so specialists don't spawn their own subagents |
| `disallowedTools` | Alternative to `tools` when the agent needs MCP tools: inherit everything, remove `Agent` |
| `model` | `inherit` by default; `sonnet`/`haiku`/`opus`/`fable` or a full model ID to override |
| `skills` | List of skills to **preload** (full content injected). Preload only core skills; others stay reachable via the Skill tool |
| `memory` | `project` → `.claude/agent-memory/<name>/`, shared via git |
| `color` | red, blue, green, yellow, purple, orange, pink, cyan |
| `initialPrompt` | Only for agents run as the main session |

Other fields exist (`permissionMode`, `maxTurns`, `mcpServers`, `hooks`, `effort`,
`isolation`, `background`, `omitClaudeMd`); use only with a reason.

The main session runs as an agent via `"agent": "<name>"` in `.claude/settings.json`
or `claude --agent <name>`.

### Body (system prompt) structure used by this team
1. Identity line: "You are **<Persona>**, the <role> of the Blackjack Strategy Lab team."
2. Personality (3–4 bullets)
3. Before you start: read `knowledge/<name>/`, `knowledge/shared/`, memory, relevant docs
4. Responsibilities with **output paths**
5. Hard rules (if any) and "Stay in your lane"
6. Definition of done
7. Standard report format
8. What to save to memory

## Skill files (`.claude/skills/<name>/SKILL.md`)

- `name`: max 64 chars, lowercase letters/numbers/hyphens, no "anthropic"/"claude".
- `description`: max 1024 chars, third person, says **what** it does and **when** to
  use it, with the key terms a request would contain.
- Body under 500 lines. Only add what Claude doesn't already know.
- Put detail in reference files linked **directly** from SKILL.md (one level deep);
  give long reference files a table of contents.
- Prefer data files and scripts for deterministic things (strategy tables, tokens).
- Workflows as copyable checklists; validation loops for quality-critical steps.
- Forward slashes in paths; consistent terminology; no time-sensitive statements.
- MCP tools referenced by full name (`Server:tool`).

## Checklist after any change

```
- [ ] Frontmatter fields spelled exactly; name/description present
- [ ] Every skill listed in an agent's `skills:` exists in .claude/skills/
- [ ] Description says when to use it
- [ ] Ownership table (docs/agents/README.md) and matrix (docs/skills/README.md) still agree
- [ ] CLAUDE.md roster and knowledge/ folders match agent names
- [ ] docs/agents/CHANGELOG.md updated
```

Run `scripts/check_team.py` from the repo root to verify the wiring:

```bash
python3 .claude/skills/agent-and-skill-authoring/scripts/check_team.py
```

## Debugging an underperforming agent
1. Did it get picked? If not, sharpen its `description`.
2. Did it have the knowledge? Missing skill, unread doc, or empty knowledge folder.
3. Did it have the tools? Check `tools`/`disallowedTools`.
4. Did it stray from its lane? Strengthen "Stay in your lane" with the specific case.
5. Fix the smallest thing, re-run the same task, compare.
