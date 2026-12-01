#!/usr/bin/env python3
"""Check that the team's agents, skills, knowledge folders and settings are wired together.

Run from the repository root:
    python3 .claude/skills/agent-and-skill-authoring/scripts/check_team.py

Exits with status 1 and lists every problem found; prints OK otherwise.
Uses only the Python standard library (no PyYAML), so it parses the simple
frontmatter style this project uses.
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path.cwd()
AGENTS_DIR = ROOT / ".claude" / "agents"
SKILLS_DIR = ROOT / ".claude" / "skills"
KNOWLEDGE_DIR = ROOT / "knowledge"
SETTINGS = ROOT / ".claude" / "settings.json"

KNOWN_AGENT_FIELDS = {
    "name", "description", "tools", "disallowedTools", "model", "permissionMode",
    "maxTurns", "autoCompactWindow", "skills", "mcpServers", "hooks", "memory",
    "background", "omitClaudeMd", "effort", "isolation", "color", "initialPrompt",
    "experimental",
}
NAME_RE = re.compile(r"^[a-z0-9-]{1,64}$")


def frontmatter(path):
    """Return (fields, list_fields) from a '---' delimited frontmatter block."""
    text = path.read_text(encoding="utf-8")
    m = re.match(r"^---\n(.*?)\n---\n", text, re.S)
    if not m:
        return None, None
    fields, lists, current = {}, {}, None
    for line in m.group(1).splitlines():
        if re.match(r"^\s+-\s+", line) and current:
            lists.setdefault(current, []).append(line.split("-", 1)[1].strip())
            continue
        km = re.match(r"^([A-Za-z]+):\s*(.*)$", line)
        if km:
            current = km.group(1)
            fields[current] = km.group(2).strip()
    return fields, lists


def main():
    problems = []
    skills = {}
    for skill_md in sorted(SKILLS_DIR.glob("*/SKILL.md")):
        fm, _ = frontmatter(skill_md)
        folder = skill_md.parent.name
        if fm is None:
            problems.append(f"{skill_md}: missing frontmatter")
            continue
        name, desc = fm.get("name", ""), fm.get("description", "")
        if name != folder:
            problems.append(f"{skill_md}: name '{name}' does not match folder '{folder}'")
        if not NAME_RE.match(name) or "claude" in name or "anthropic" in name:
            problems.append(f"{skill_md}: invalid skill name '{name}'")
        if not desc or len(desc) > 1024:
            problems.append(f"{skill_md}: description missing or over 1024 characters")
        lines = len(skill_md.read_text(encoding="utf-8").splitlines())
        if lines > 500:
            problems.append(f"{skill_md}: {lines} lines (keep under 500)")
        skills[name] = skill_md

    agents = {}
    for agent_md in sorted(AGENTS_DIR.glob("*.md")):
        fm, lists = frontmatter(agent_md)
        if fm is None or "name" not in fm:
            problems.append(f"{agent_md}: missing frontmatter or name")
            continue
        name = fm["name"]
        agents[name] = agent_md
        if not fm.get("description"):
            problems.append(f"{agent_md}: missing description")
        unknown = set(fm) - KNOWN_AGENT_FIELDS
        if unknown:
            problems.append(f"{agent_md}: unknown frontmatter fields {sorted(unknown)}")
        for skill in lists.get("skills", []):
            if skill not in skills:
                problems.append(f"{agent_md}: preloads missing skill '{skill}'")
        if not (KNOWLEDGE_DIR / name).is_dir():
            problems.append(f"knowledge/{name}/ folder missing for agent '{name}'")

    if not (KNOWLEDGE_DIR / "shared").is_dir():
        problems.append("knowledge/shared/ folder missing")

    if SETTINGS.exists():
        main_agent = json.loads(SETTINGS.read_text()).get("agent")
        if main_agent and main_agent not in agents:
            problems.append(f"settings.json agent '{main_agent}' has no agent file")

    used = set()
    for agent_md in agents.values():
        _, lists = frontmatter(agent_md)
        used.update(lists.get("skills", []))
    catalog = (ROOT / "docs" / "skills" / "README.md")
    catalog_text = catalog.read_text(encoding="utf-8") if catalog.exists() else ""
    for skill in skills:
        if skill not in used and f"### {skill}" not in catalog_text:
            problems.append(f"skill '{skill}' is neither preloaded nor in the catalog")

    if problems:
        print("Problems found:")
        for p in problems:
            print(" -", p)
        sys.exit(1)
    print(f"OK: {len(agents)} agents, {len(skills)} skills, knowledge folders and settings wired.")


if __name__ == "__main__":
    main()
