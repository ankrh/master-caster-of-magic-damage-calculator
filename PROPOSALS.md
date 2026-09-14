<!-- Tier: channel. Agents append; only the user merges, edits or deletes. -->

Document: AGENT_WORKFLOW.md
Section: Launchers and prompts
Change: deletion
Text:
| GPT | `~/.claude/tools/codex_agent.py` | `--model gpt-6-astra --reasoning-effort medium` |
| Claude | `~/.codex/skills/claude-review/scripts/claude_agent.py` | `--model claude-fable-5-1 --effort medium` |

Document: AGENT_WORKFLOW.md
Section: Launchers and prompts
Change: addition
Text:
| GPT | `~/.claude/tools/codex_agent.py` | `--model gpt-5.6-sol --reasoning-effort low` |
| Claude | `~/.codex/skills/claude-review/scripts/claude_agent.py` | `--model claude-opus-5 --effort low` |
