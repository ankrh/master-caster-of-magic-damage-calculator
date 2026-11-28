<!-- Tier: channel. Agents append; only the user merges, edits or deletes. -->

Document: CLAUDE.md
Section: Rulings, new bullet after "In Warlord the Moats control is refused where City walls is None: ..."
Change: addition
Text:
- In Warlord a Combat tile terrain of a node (Chaos, Nature or Sorcery Node) is refused unless the
  Node aura is of that node's realm: with the shipped files a node land type stands only on a
  node's centre, of that node's realm (`Reference docs/Caster binary/F971.evidence.md`,
  *Verdict*), and `InitNodeAuraOn`, the only writer of `NodeAuraOn`, stores each node's `Nodetype`
  on its tiles, its centre among them, reading no owner or warp (`$005D9C23..$005D9C72`,
  `Reference docs/Caster binary/F459.11.evidence.md` T4). The reason names both controls (user,
  2026-11-28).
