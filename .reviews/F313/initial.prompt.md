# F313.D independent Method B derivation — DOS Haste named player cast (MoM 1.31, CP 1.60, CoM 1)

Stage: initial independent derivation only. You are one of two derivation authors. Do not review another agent, delegate, edit any file, run shell commands that modify anything, or launch the project's task protocol. Read only `packet.md` and `conventions.md` in your working directory and return the complete derivation as your final answer; the launcher saves it verbatim.

Rules from the project contract (`CLAUDE.md`), quoted:

> Authority rules: binaries outrank prose.

> The main agent prepares an address-backed evidence packet from the binary, recording version, binary path and hash, extraction commands, address range and instruction count. It includes the disassembly and relevant raw data, without an existing reconstruction of the target. Both agents receive the same packet and independently derive the source code.

> Game bugs are reproduced faithfully.

From the global contract: "If you're uncertain about an API's behavior, a library's semantics, or how something in this repo actually works, say so and check ... Don't produce a confident-sounding answer from training-data intuition."

`conventions.md` is the project's DOS reconstruction convention file (`Reference docs/DOS reconstructed/README.md`); follow its C, symbolic-constant, per-build annotation and ledger rules. Every substantive claim is re-derived from the supplied bytes and cited by address. The reviewed boundaries quoted in the packet are sibling-spell results: verify each join against the bytes and say what they do not establish for Haste. Say "unresolved" rather than guess; keep unsupplied callees opaque; do not claim excluded code is absent.

Answer the packet's seven numbered questions explicitly, then give the complete source-shaped C and the per-build ledgers. If essential evidence is missing, request exact address ranges or raw data at the end under a heading "Evidence requests"; the coordinator will supply the same evidence to both authors.
