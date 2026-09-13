<!-- Tier: channel. Agents append; only the user merges, edits or deletes. -->

Document: C:/Users/ander/.codex/skills/claude-review/SKILL.md
Section: Independent derivation
Change: deletion
Text:
Use an evidence-only working directory for independent derivation. The wrapper's `--restricted`
option confines file tools to `--repo`; copy all permitted evidence into that directory. This is
an application restriction, not an OS filesystem sandbox. Supply global/project rules in the
prompt, since their original paths may be outside that directory.

Document: C:/Users/ander/.codex/skills/claude-review/SKILL.md
Section: Independent derivation
Change: addition
Text:
Use an evidence-only working directory for independent derivation. The wrapper always enables
native `--restricted`, confining file tools to `--repo`; no wrapper flag is needed. Copy all
permitted evidence into that directory. This is an application restriction, not an OS filesystem
sandbox. Supply global/project rules in the prompt, since their original paths may be outside
that directory.
