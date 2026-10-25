<!-- Tier: channel. Agents append; only the user merges, edits or deletes. -->

Document: CLAUDE.md
Section: Architecture, after the paragraph ending "CoM2 and Warlord share the routines of their one `Caster.exe`, and each has its own script functions and INI data."
Change: addition
Text:
The exact-distribution solver is one engine-free core shared by both engines; each engine supplies
its own step kinds, kernels, plan and sampler, in its own wasm build, so the core holds no game
rule (user, 2026-10-25; `Reference docs/Modern solver design.md`, option (c)).
