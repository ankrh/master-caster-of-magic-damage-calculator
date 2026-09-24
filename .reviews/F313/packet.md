# F313.D Method B raw evidence packet — DOS Haste named player cast

All addresses are raw `WIZARDS.EXE` file offsets; code is x86-16 (Borland C++ 1991, VROOMM overlays). Reproduce with `python .reviews/F313/extract_packet.py`. Listings use Capstone 16-bit mode with the project's 0x98/0x99 mnemonic correction (`cbw`/`cwd` when no 0x66 prefix). Cross-check any range with `python tools/scan_mom_binary.py dis <WIZARDS.EXE> <start> <length>`; far calls resolve with `python tools/resolve_dos_overlays.py <WIZARDS.EXE> <seg> <off>`.

## Frozen inputs

### mom131

- Binary `C:/Program Files (x86)/Steam/steamapps/common/Master of Magic Classic/Master of Magic Official Release/WIZARDS.EXE`; size 1001232; SHA256 `83e273105b49ebb758b041c965298e45d491513e448e84ede2c6152232ad4e3d`.
- Data `C:/Program Files (x86)/Steam/steamapps/common/Master of Magic Classic/Master of Magic Official Release/SPELLDAT.LBX`; size 8288; SHA256 `428e1fd02698ae0c1d5f48b753bb155df271f5bec10e65d32cd8ec1807926844`.
- SPELLDAT header `[0x220,0x224)`: `d7 00 24 00` (record count, record size; little-endian words).
- Record 70 (0x46) `[0x0BFC,0x0C20)`; SHA256 `0911c45db45758d1f85dc6d8e596548f8d672aee2ade258d74e9abaee50a67aa`: `48 61 73 74 65 00 00 00 00 00 00 00 00 00 00 00 00 00 00 37 00 01 04 01 ff 00 32 00 a4 06 1d 00 00 08 00 00`
- selector class-1 table word CS:10AB at `0x8695B`: bytes `b7 03`.
- resolver class-1 table word at `0x82F73`: bytes `fd 22`.

### mom160

- Binary `C:/Program Files (x86)/Steam/steamapps/common/Master of Magic Classic/Master of Magic Community Patch/WIZARDS.EXE`; size 1001232; SHA256 `0da58b0987e5fff7ae6e8959a7e35986f3b62939ec938245940fc8ba0c81bccb`.
- Data `C:/Program Files (x86)/Steam/steamapps/common/Master of Magic Classic/Master of Magic Community Patch/SPELLDAT.LBX`; size 8288; SHA256 `fa5d61acfbf7b0d9948134f20c3b2c8f3dfce002c8067d652d4fc8ef66498bf5`.
- SPELLDAT header `[0x220,0x224)`: `d7 00 24 00` (record count, record size; little-endian words).
- Record 70 (0x46) `[0x0BFC,0x0C20)`; SHA256 `19b107f7c7ad0e3d2cc2aa4752a152f649027d06b549571f526dae672195c639`: `48 61 73 74 65 00 00 00 00 00 00 00 00 00 00 00 00 00 00 37 01 01 04 01 ff 00 32 00 a4 06 1d 00 00 08 00 00`
- selector class-1 table word CS:10AB at `0x8695B`: bytes `b0 03`.
- resolver class-1 table word at `0x82F73`: bytes `fd 22`.

### com1

- Binary `C:/Program Files (x86)/Steam/steamapps/common/Master of Magic Classic/Master of Magic Caster of Magic DLC/WIZARDS.EXE`; size 1006232; SHA256 `2c5f3be497a2790eb3a76722ec5ccd5ba8505242b042b9994ac054c4aa798988`.
- Data `C:/Program Files (x86)/Steam/steamapps/common/Master of Magic Classic/Master of Magic Caster of Magic DLC/SPELLDAT.LBX`; size 8288; SHA256 `d3bdb2f89dec63ee0e94ed0c3c1bf45a8ac6e36dfb847ba443ade3bd223ad644`.
- SPELLDAT header `[0x220,0x224)`: `d7 00 24 00` (record count, record size; little-endian words).
- Record 77 (0x4D) `[0x0CF8,0x0D1C)`; SHA256 `48bb7287fd7d43b2e0e0faeb1a465276fba080cc0f3beb2a3a1a66f03f59f264`: `48 61 73 74 65 00 00 00 00 00 00 00 00 00 00 00 00 00 00 37 23 01 04 01 ff 00 32 00 98 3a 1d 00 00 00 00 00`
- selector class-1 table word CS:10AB at `0x8695B`: bytes `b0 03`.
- resolver class-1 table word at `0x82F73`: bytes `fd 22`.

## Far-call resolution (tool output, all three builds identical)

```text
0418:0043 -> overlay seg 131 slot 7 (body A90F0+1D21) -> AAE11
03A0:003E -> overlay seg 116 slot 6 (body 8DBD0+122D) -> 8EDFD
03A0:0052 -> overlay seg 116 slot 10 (body 8DBD0+2339) -> 8FF09
03E0:003E -> overlay seg 124 slot 6 (body 9E4E0+0C4D) -> 9F12D
03D0:004D -> overlay seg 122 slot 9 (body 98F60+194B) -> 9A8AB
00E0:001A -> resident seg 28 -> 1278A
0318:0020 -> overlay seg 99 slot 0 (body 767A0+0000) -> 767A0
0008:0503 -> resident seg 1 -> 06DC3
0048:00E1 -> resident seg 9 -> 08211
04A8:002A -> overlay seg 149 slot 2 (body CF300+0322) -> CF622
```

Names of resolved callees from reviewed project evidence (names only; bodies are not supplied and stay opaque): `0x8EDFD` is the battle-unit constructor (`R6.1b.evidence.md`:1-4, "battle-unit constructor ... `0x8EDFD..0x8F310` in all three builds"); `0x8FF09` is `BU_Apply_Battlefield_Effects` (`R6.1c.evidence.md`:4-5); `0x9F12D` is `Battle_Unit_Moves2` (`R6.1g.evidence.md`:14, "| `Battle_Unit_Moves2` | — | — | `[0x9F12D, 0x9F2D4)` |"); `0x9A8AB` is `Calc_Battlefield_Bonuses` (`R6.5d.evidence.md`:3-4). Others are unnamed.

## Raw extents

### mom131 — selector: type-0x14 target gate, DI=1, special-ID probes, class-1/15 filter: `[0x0862F9,0x0863F0)` — 87 instructions; SHA256 `a9cdebc1dd3ea66ae95a6203cf86223fb18524a0c9dc68348b25e9f6532688ad`

```text
0862F9 83 3e a6 c8 14                cmp      word ptr [0xc8a6], 0x14
0862FE 74 0e                         je       0x8630e
086300 83 3e a6 c8 02                cmp      word ptr [0xc8a6], 2
086305 74 07                         je       0x8630e
086307 83 3e a6 c8 1e                cmp      word ptr [0xc8a6], 0x1e
08630C 75 03                         jne      0x86311
08630E bf 01 00                      mov      di, 1
086311 83 3e a6 c8 15                cmp      word ptr [0xc8a6], 0x15
086316 75 18                         jne      0x86330
086318 8b 46 f4                      mov      ax, word ptr [bp - 0xc]
08631B ba 6e 00                      mov      dx, 0x6e
08631E f7 ea                         imul     dx
086320 c4 1e 2a 92                   les      bx, ptr [0x922a]
086324 03 d8                         add      bx, ax
086326 26 80 7f 0b 0f                cmp      byte ptr es:[bx + 0xb], 0xf
08632B 7d 03                         jge      0x86330
08632D bf 01 00                      mov      di, 1
086330 83 3e a6 c8 17                cmp      word ptr [0xc8a6], 0x17
086335 75 26                         jne      0x8635d
086337 8b 46 f4                      mov      ax, word ptr [bp - 0xc]
08633A ba 6e 00                      mov      dx, 0x6e
08633D f7 ea                         imul     dx
08633F c4 1e 2a 92                   les      bx, ptr [0x922a]
086343 03 d8                         add      bx, ax
086345 26 8b 47 30                   mov      ax, word ptr es:[bx + 0x30]
086349 b1 05                         mov      cl, 5
08634B d3 e0                         shl      ax, cl
08634D c4 1e c2 9e                   les      bx, ptr [0x9ec2]
086351 03 d8                         add      bx, ax
086353 26 80 7f 06 ff                cmp      byte ptr es:[bx + 6], 0xff
086358 7e 03                         jle      0x8635d
08635A bf 01 00                      mov      di, 1
08635D 83 fe 7d                      cmp      si, 0x7d
086360 75 63                         jne      0x863c5
086362 8b 46 f4                      mov      ax, word ptr [bp - 0xc]
086365 ba 6e 00                      mov      dx, 0x6e
086368 f7 ea                         imul     dx
08636A c4 1e 2a 92                   les      bx, ptr [0x922a]
08636E 03 d8                         add      bx, ax
086370 26 80 7f 0b 14                cmp      byte ptr es:[bx + 0xb], 0x14
086375 74 23                         je       0x8639a
086377 8b 46 f4                      mov      ax, word ptr [bp - 0xc]
08637A ba 6e 00                      mov      dx, 0x6e
08637D f7 ea                         imul     dx
08637F c4 1e 2a 92                   les      bx, ptr [0x922a]
086383 03 d8                         add      bx, ax
086385 26 8b 47 30                   mov      ax, word ptr es:[bx + 0x30]
086389 b1 05                         mov      cl, 5
08638B d3 e0                         shl      ax, cl
08638D c4 1e c2 9e                   les      bx, ptr [0x9ec2]
086391 03 d8                         add      bx, ax
086393 26 f6 47 17 20                test     byte ptr es:[bx + 0x17], 0x20
086398 74 2b                         je       0x863c5
08639A 33 ff                         xor      di, di
08639C b8 96 00                      mov      ax, 0x96
08639F 50                            push     ax
0863A0 b8 01 00                      mov      ax, 1
0863A3 50                            push     ax
0863A4 b8 4a 00                      mov      ax, 0x4a
0863A7 50                            push     ax
0863A8 b8 fc c7                      mov      ax, 0xc7fc
0863AB 50                            push     ax
0863AC 33 c0                         xor      ax, ax
0863AE 50                            push     ax
0863AF b8 40 5b                      mov      ax, 0x5b40
0863B2 50                            push     ax
0863B3 9a ff 09 50 00                lcall    0x50, 0x9ff
0863B8 83 c4 0c                      add      sp, 0xc
0863BB b8 fc c7                      mov      ax, 0xc7fc
0863BE 50                            push     ax
0863BF 9a 2a 00 a8 04                lcall    0x4a8, 0x2a
0863C4 59                            pop      cx
0863C5 8b c6                         mov      ax, si
0863C7 ba 24 00                      mov      dx, 0x24
0863CA f7 ea                         imul     dx
0863CC c4 1e 2c 91                   les      bx, ptr [0x912c]
0863D0 03 d8                         add      bx, ax
0863D2 26 80 7f 15 01                cmp      byte ptr es:[bx + 0x15], 1
0863D7 74 17                         je       0x863f0
0863D9 8b c6                         mov      ax, si
0863DB ba 24 00                      mov      dx, 0x24
0863DE f7 ea                         imul     dx
0863E0 c4 1e 2c 91                   les      bx, ptr [0x912c]
0863E4 03 d8                         add      bx, ax
0863E6 26 80 7f 15 0f                cmp      byte ptr es:[bx + 0x15], 0xf
0863EB 74 03                         je       0x863f0
0863ED e9 6c 03                      jmp      0x8675c
```

### mom160 — selector: type-0x14 target gate, DI=1, special-ID probes, class-1/15 filter: `[0x0862F9,0x0863F0)`; SHA256 `a9cdebc1dd3ea66ae95a6203cf86223fb18524a0c9dc68348b25e9f6532688ad`

Bytes identical to mom131 for this extent; listing not repeated.

### com1 — selector: type-0x14 target gate, DI=1, special-ID probes, class-1/15 filter: `[0x0862F9,0x0863F0)` — 89 instructions; SHA256 `9fe56c0cde2cfe525e8ef7df63291ac34976f182bf6551ffff6accf3d4fa70b5`

```text
0862F9 83 3e a6 c8 14                cmp      word ptr [0xc8a6], 0x14
0862FE 74 0e                         je       0x8630e
086300 83 3e a6 c8 02                cmp      word ptr [0xc8a6], 2
086305 74 07                         je       0x8630e
086307 83 3e a6 c8 1e                cmp      word ptr [0xc8a6], 0x1e
08630C 75 03                         jne      0x86311
08630E bf 01 00                      mov      di, 1
086311 8b 46 f4                      mov      ax, word ptr [bp - 0xc]
086314 ba 6e 00                      mov      dx, 0x6e
086317 f7 ea                         imul     dx
086319 c4 1e 2a 92                   les      bx, ptr [0x922a]
08631D 03 d8                         add      bx, ax
08631F 26 8b 47 30                   mov      ax, word ptr es:[bx + 0x30]
086323 b1 05                         mov      cl, 5
086325 d3 e0                         shl      ax, cl
086327 c4 1e c2 9e                   les      bx, ptr [0x9ec2]
08632B 03 d8                         add      bx, ax
08632D 83 3e a6 c8 15                cmp      word ptr [0xc8a6], 0x15
086332 75 0a                         jne      0x8633e
086334 26 80 7f 05 97                cmp      byte ptr es:[bx + 5], 0x97
086339 73 03                         jae      0x8633e
08633B bf 01 00                      mov      di, 1
08633E 90                            nop
08633F 90                            nop
086340 90                            nop
086341 90                            nop
086342 90                            nop
086343 90                            nop
086344 90                            nop
086345 83 3e a6 c8 17                cmp      word ptr [0xc8a6], 0x17
08634A 75 0a                         jne      0x86356
08634C 26 80 7f 06 ff                cmp      byte ptr es:[bx + 6], 0xff
086351 7e 03                         jle      0x86356
086353 bf 01 00                      mov      di, 1
086356 90                            nop
086357 81 fe cc 00                   cmp      si, 0xcc
08635B 74 0b                         je       0x86368
08635D 83 fe 7d                      cmp      si, 0x7d
086360 74 06                         je       0x86368
086362 81 fe 94 00                   cmp      si, 0x94
086366 75 5d                         jne      0x863c5
086368 8b 46 f4                      mov      ax, word ptr [bp - 0xc]
08636B ba 6e 00                      mov      dx, 0x6e
08636E f7 ea                         imul     dx
086370 c4 1e 2a 92                   les      bx, ptr [0x922a]
086374 03 d8                         add      bx, ax
086376 26 80 7f 0b 15                cmp      byte ptr es:[bx + 0xb], 0x15
08637B 74 23                         je       0x863a0
08637D 26 8b 47 30                   mov      ax, word ptr es:[bx + 0x30]
086381 b1 05                         mov      cl, 5
086383 d3 e0                         shl      ax, cl
086385 c4 1e c2 9e                   les      bx, ptr [0x9ec2]
086389 03 d8                         add      bx, ax
08638B 26 80 7f 05 ae                cmp      byte ptr es:[bx + 5], 0xae
086390 74 0e                         je       0x863a0
086392 26 80 7f 05 a5                cmp      byte ptr es:[bx + 5], 0xa5
086397 74 07                         je       0x863a0
086399 26 f6 47 17 20                test     byte ptr es:[bx + 0x17], 0x20
08639E 74 25                         je       0x863c5
0863A0 33 ff                         xor      di, di
0863A2 b8 96 00                      mov      ax, 0x96
0863A5 50                            push     ax
0863A6 6a 01                         push     1
0863A8 6a 4a                         push     0x4a
0863AA 68 fc c7                      push     0xc7fc
0863AD 6a 00                         push     0
0863AF b8 40 5b                      mov      ax, 0x5b40
0863B2 50                            push     ax
0863B3 9a ff 09 50 00                lcall    0x50, 0x9ff
0863B8 83 c4 0c                      add      sp, 0xc
0863BB b8 fc c7                      mov      ax, 0xc7fc
0863BE 50                            push     ax
0863BF 9a 2a 00 a8 04                lcall    0x4a8, 0x2a
0863C4 59                            pop      cx
0863C5 8b c6                         mov      ax, si
0863C7 ba 24 00                      mov      dx, 0x24
0863CA f7 ea                         imul     dx
0863CC c4 1e 2c 91                   les      bx, ptr [0x912c]
0863D0 03 d8                         add      bx, ax
0863D2 26 80 7f 15 01                cmp      byte ptr es:[bx + 0x15], 1
0863D7 74 17                         je       0x863f0
0863D9 8b c6                         mov      ax, si
0863DB ba 24 00                      mov      dx, 0x24
0863DE f7 ea                         imul     dx
0863E0 c4 1e 2c 91                   les      bx, ptr [0x912c]
0863E4 03 d8                         add      bx, ax
0863E6 26 80 7f 15 0f                cmp      byte ptr es:[bx + 0x15], 0xf
0863EB 74 03                         je       0x863f0
0863ED e9 6c 03                      jmp      0x8675c
```

### mom131 — selector: spell-ID test at 0x863F0 and its body: `[0x0863F0,0x086468)` — 49 instructions; SHA256 `4b96a9a1c8d3e740ce018df0a9ced9db865e3497e0d274a6ee332d2bd2de75da`

```text
0863F0 83 fe 46                      cmp      si, 0x46
0863F3 75 73                         jne      0x86468
0863F5 8b 46 f4                      mov      ax, word ptr [bp - 0xc]
0863F8 ba 6e 00                      mov      dx, 0x6e
0863FB f7 ea                         imul     dx
0863FD c4 1e 2a 92                   les      bx, ptr [0x922a]
086401 03 d8                         add      bx, ax
086403 26 f7 47 22 00 08             test     word ptr es:[bx + 0x22], 0x800
086409 74 5a                         je       0x86465
08640B 33 ff                         xor      di, di
08640D 8b c6                         mov      ax, si
08640F ba 24 00                      mov      dx, 0x24
086412 f7 ea                         imul     dx
086414 8b 16 2c 91                   mov      dx, word ptr [0x912c]
086418 03 d0                         add      dx, ax
08641A ff 36 2e 91                   push     word ptr [0x912e]
08641E 52                            push     dx
08641F 33 c0                         xor      ax, ax
086421 50                            push     ax
086422 8d 46 d8                      lea      ax, [bp - 0x28]
086425 50                            push     ax
086426 9a e1 00 48 00                lcall    0x48, 0xe1
08642B 83 c4 08                      add      sp, 8
08642E b8 48 5b                      mov      ax, 0x5b48
086431 50                            push     ax
086432 b8 fc c7                      mov      ax, 0xc7fc
086435 50                            push     ax
086436 9a 37 3c 00 00                lcall    0, 0x3c37
08643B 59                            pop      cx
08643C 59                            pop      cx
08643D 8d 46 d8                      lea      ax, [bp - 0x28]
086440 50                            push     ax
086441 b8 fc c7                      mov      ax, 0xc7fc
086444 50                            push     ax
086445 9a fe 3b 00 00                lcall    0, 0x3bfe
08644A 59                            pop      cx
08644B 59                            pop      cx
08644C b8 5f 5b                      mov      ax, 0x5b5f
08644F 50                            push     ax
086450 b8 fc c7                      mov      ax, 0xc7fc
086453 50                            push     ax
086454 9a fe 3b 00 00                lcall    0, 0x3bfe
086459 59                            pop      cx
08645A 59                            pop      cx
08645B b8 fc c7                      mov      ax, 0xc7fc
08645E 50                            push     ax
08645F 9a 2a 00 a8 04                lcall    0x4a8, 0x2a
086464 59                            pop      cx
086465 e9 f4 02                      jmp      0x8675c
```

### mom160 — selector: spell-ID test at 0x863F0 and its body: `[0x0863F0,0x086468)`; SHA256 `4b96a9a1c8d3e740ce018df0a9ced9db865e3497e0d274a6ee332d2bd2de75da`

Bytes identical to mom131 for this extent; listing not repeated.

### com1 — selector: spell-ID test at 0x863F0 and its body: `[0x0863F0,0x086468)` — 49 instructions; SHA256 `ae74890670a8e0d9797f100da17a026935782d70e4bc6650a142017aefced777`

```text
0863F0 83 fe 4d                      cmp      si, 0x4d
0863F3 75 73                         jne      0x86468
0863F5 8b 46 f4                      mov      ax, word ptr [bp - 0xc]
0863F8 ba 6e 00                      mov      dx, 0x6e
0863FB f7 ea                         imul     dx
0863FD c4 1e 2a 92                   les      bx, ptr [0x922a]
086401 03 d8                         add      bx, ax
086403 26 f7 47 22 00 08             test     word ptr es:[bx + 0x22], 0x800
086409 74 5a                         je       0x86465
08640B 33 ff                         xor      di, di
08640D 8b c6                         mov      ax, si
08640F ba 24 00                      mov      dx, 0x24
086412 f7 ea                         imul     dx
086414 8b 16 2c 91                   mov      dx, word ptr [0x912c]
086418 03 d0                         add      dx, ax
08641A ff 36 2e 91                   push     word ptr [0x912e]
08641E 52                            push     dx
08641F 33 c0                         xor      ax, ax
086421 50                            push     ax
086422 8d 46 d8                      lea      ax, [bp - 0x28]
086425 50                            push     ax
086426 9a e1 00 48 00                lcall    0x48, 0xe1
08642B 83 c4 08                      add      sp, 8
08642E b8 48 5b                      mov      ax, 0x5b48
086431 50                            push     ax
086432 b8 fc c7                      mov      ax, 0xc7fc
086435 50                            push     ax
086436 9a 37 3c 00 00                lcall    0, 0x3c37
08643B 59                            pop      cx
08643C 59                            pop      cx
08643D 8d 46 d8                      lea      ax, [bp - 0x28]
086440 50                            push     ax
086441 b8 fc c7                      mov      ax, 0xc7fc
086444 50                            push     ax
086445 9a fe 3b 00 00                lcall    0, 0x3bfe
08644A 59                            pop      cx
08644B 59                            pop      cx
08644C b8 5f 5b                      mov      ax, 0x5b5f
08644F 50                            push     ax
086450 b8 fc c7                      mov      ax, 0xc7fc
086453 50                            push     ax
086454 9a fe 3b 00 00                lcall    0, 0x3bfe
086459 59                            pop      cx
08645A 59                            pop      cx
08645B b8 fc c7                      mov      ax, 0xc7fc
08645E 50                            push     ax
08645F 9a 2a 00 a8 04                lcall    0x4a8, 0x2a
086464 59                            pop      cx
086465 e9 f4 02                      jmp      0x8675c
```

### mom131 — selector: common route: `[0x08675C,0x08675F)` — 1 instructions; SHA256 `0d9115a4e5585d0c552334f8ee8d23f86f151226e0b1754715a2511f7b1947aa`

```text
08675C e9 6a 01                      jmp      0x868c9
```

### mom160 — selector: common route: `[0x08675C,0x08675F)`; SHA256 `0d9115a4e5585d0c552334f8ee8d23f86f151226e0b1754715a2511f7b1947aa`

Bytes identical to mom131 for this extent; listing not repeated.

### com1 — selector: common route: `[0x08675C,0x08675F)`; SHA256 `0d9115a4e5585d0c552334f8ee8d23f86f151226e0b1754715a2511f7b1947aa`

Bytes identical to mom131 for this extent; listing not repeated.

### mom131 — selector: live-validity tests, intervening calls and return: `[0x0868C9,0x086959)` — 62 instructions; SHA256 `6a8f143b4d8bc3e7996f89b62b22996bd89aead6deaf8e822d6237b6a39f645c`

```text
0868C9 0b ff                         or       di, di
0868CB 75 61                         jne      0x8692e
0868CD b8 21 5b                      mov      ax, 0x5b21
0868D0 50                            push     ax
0868D1 b8 fc c7                      mov      ax, 0xc7fc
0868D4 50                            push     ax
0868D5 9a 37 3c 00 00                lcall    0, 0x3c37
0868DA 59                            pop      cx
0868DB 59                            pop      cx
0868DC 8b c6                         mov      ax, si
0868DE ba 24 00                      mov      dx, 0x24
0868E1 f7 ea                         imul     dx
0868E3 8b 16 2c 91                   mov      dx, word ptr [0x912c]
0868E7 03 d0                         add      dx, ax
0868E9 ff 36 2e 91                   push     word ptr [0x912e]
0868ED 52                            push     dx
0868EE 33 c0                         xor      ax, ax
0868F0 50                            push     ax
0868F1 8d 46 d8                      lea      ax, [bp - 0x28]
0868F4 50                            push     ax
0868F5 9a e1 00 48 00                lcall    0x48, 0xe1
0868FA 83 c4 08                      add      sp, 8
0868FD 8d 46 d8                      lea      ax, [bp - 0x28]
086900 50                            push     ax
086901 b8 fc c7                      mov      ax, 0xc7fc
086904 50                            push     ax
086905 9a fe 3b 00 00                lcall    0, 0x3bfe
08690A 59                            pop      cx
08690B 59                            pop      cx
08690C b8 38 5b                      mov      ax, 0x5b38
08690F 50                            push     ax
086910 b8 fc c7                      mov      ax, 0xc7fc
086913 50                            push     ax
086914 9a fe 3b 00 00                lcall    0, 0x3bfe
086919 59                            pop      cx
08691A 59                            pop      cx
08691B 0e                            push     cs
08691C e8 3a f2                      call     0x85b59
08691F 9a 03 05 08 00                lcall    8, 0x503
086924 b8 02 00                      mov      ax, 2
086927 50                            push     ax
086928 9a 2c 00 10 00                lcall    0x10, 0x2c
08692D 59                            pop      cx
08692E 0b ff                         or       di, di
086930 75 03                         jne      0x86935
086932 e9 33 f4                      jmp      0x85d68
086935 9a 73 59 20 01                lcall    0x120, 0x5973
08693A b8 02 00                      mov      ax, 2
08693D 50                            push     ax
08693E b8 18 03                      mov      ax, 0x318
086941 50                            push     ax
086942 b8 20 00                      mov      ax, 0x20
086945 50                            push     ax
086946 9a 59 94 20 01                lcall    0x120, 0x9459
08694B 83 c4 06                      add      sp, 6
08694E 8b 46 f4                      mov      ax, word ptr [bp - 0xc]
086951 eb 00                         jmp      0x86953
086953 5f                            pop      di
086954 5e                            pop      si
086955 8b e5                         mov      sp, bp
086957 5d                            pop      bp
086958 cb                            retf
```

### mom160 — selector: live-validity tests, intervening calls and return: `[0x0868C9,0x086959)` — 60 instructions; SHA256 `8eb267e05766244ea48f1ca3702479c270da7e2359a30a4fe7f899f6561b1714`

```text
0868C9 0b ff                         or       di, di
0868CB 75 61                         jne      0x8692e
0868CD b8 21 5b                      mov      ax, 0x5b21
0868D0 50                            push     ax
0868D1 b8 fc c7                      mov      ax, 0xc7fc
0868D4 50                            push     ax
0868D5 9a 37 3c 00 00                lcall    0, 0x3c37
0868DA 59                            pop      cx
0868DB 59                            pop      cx
0868DC 8b c6                         mov      ax, si
0868DE ba 24 00                      mov      dx, 0x24
0868E1 f7 ea                         imul     dx
0868E3 8b 16 2c 91                   mov      dx, word ptr [0x912c]
0868E7 03 d0                         add      dx, ax
0868E9 ff 36 2e 91                   push     word ptr [0x912e]
0868ED 52                            push     dx
0868EE 33 c0                         xor      ax, ax
0868F0 50                            push     ax
0868F1 8d 46 d8                      lea      ax, [bp - 0x28]
0868F4 50                            push     ax
0868F5 9a e1 00 48 00                lcall    0x48, 0xe1
0868FA 83 c4 08                      add      sp, 8
0868FD 8d 46 d8                      lea      ax, [bp - 0x28]
086900 50                            push     ax
086901 b8 fc c7                      mov      ax, 0xc7fc
086904 50                            push     ax
086905 9a fe 3b 00 00                lcall    0, 0x3bfe
08690A 59                            pop      cx
08690B 59                            pop      cx
08690C b8 38 5b                      mov      ax, 0x5b38
08690F 50                            push     ax
086910 b8 fc c7                      mov      ax, 0xc7fc
086913 50                            push     ax
086914 9a fe 3b 00 00                lcall    0, 0x3bfe
086919 59                            pop      cx
08691A 59                            pop      cx
08691B 0e                            push     cs
08691C e8 3a f2                      call     0x85b59
08691F 9a 03 05 08 00                lcall    8, 0x503
086924 b8 01 00                      mov      ax, 1
086927 50                            push     ax
086928 9a 2c 00 10 00                lcall    0x10, 0x2c
08692D 59                            pop      cx
08692E 0b ff                         or       di, di
086930 75 03                         jne      0x86935
086932 e9 33 f4                      jmp      0x85d68
086935 9a 73 59 20 01                lcall    0x120, 0x5973
08693A c6 06 82 92 00                mov      byte ptr [0x9282], 0
08693F 6a 02                         push     2
086941 68 18 03                      push     0x318
086944 6a 20                         push     0x20
086946 9a 59 94 20 01                lcall    0x120, 0x9459
08694B 83 c4 06                      add      sp, 6
08694E 8b 46 f4                      mov      ax, word ptr [bp - 0xc]
086951 eb 00                         jmp      0x86953
086953 5f                            pop      di
086954 5e                            pop      si
086955 8b e5                         mov      sp, bp
086957 5d                            pop      bp
086958 cb                            retf
```

### com1 — selector: live-validity tests, intervening calls and return: `[0x0868C9,0x086959)`; SHA256 `8eb267e05766244ea48f1ca3702479c270da7e2359a30a4fe7f899f6561b1714`

Bytes identical to mom160 for this extent; listing not repeated.

### mom131 — resolver prefix 0418:0043 (resolved), entry through the ID/class gates and helper paths: `[0x0AAE11,0x0AAF27)` — 99 instructions; SHA256 `afdd4ea2c74fe7a0ac3148e0c64a7a75cb2523512691f390ddb7cd13cfffe31b`

```text
0AAE11 55                            push     bp
0AAE12 8b ec                         mov      bp, sp
0AAE14 83 ec 08                      sub      sp, 8
0AAE17 56                            push     si
0AAE18 57                            push     di
0AAE19 8b 76 0a                      mov      si, word ptr [bp + 0xa]
0AAE1C 8b c6                         mov      ax, si
0AAE1E ba 24 00                      mov      dx, 0x24
0AAE21 f7 ea                         imul     dx
0AAE23 c4 1e 2c 91                   les      bx, ptr [0x912c]
0AAE27 03 d8                         add      bx, ax
0AAE29 26 80 7f 15 0a                cmp      byte ptr es:[bx + 0x15], 0xa
0AAE2E 75 03                         jne      0xaae33
0AAE30 e9 f4 00                      jmp      0xaaf27
0AAE33 8b c6                         mov      ax, si
0AAE35 ba 24 00                      mov      dx, 0x24
0AAE38 f7 ea                         imul     dx
0AAE3A c4 1e 2c 91                   les      bx, ptr [0x912c]
0AAE3E 03 d8                         add      bx, ax
0AAE40 26 80 7f 15 15                cmp      byte ptr es:[bx + 0x15], 0x15
0AAE45 75 03                         jne      0xaae4a
0AAE47 e9 dd 00                      jmp      0xaaf27
0AAE4A 8b c6                         mov      ax, si
0AAE4C ba 24 00                      mov      dx, 0x24
0AAE4F f7 ea                         imul     dx
0AAE51 c4 1e 2c 91                   les      bx, ptr [0x912c]
0AAE55 03 d8                         add      bx, ax
0AAE57 26 80 7f 15 13                cmp      byte ptr es:[bx + 0x15], 0x13
0AAE5C 75 03                         jne      0xaae61
0AAE5E e9 c6 00                      jmp      0xaaf27
0AAE61 81 fe 89 00                   cmp      si, 0x89
0AAE65 75 03                         jne      0xaae6a
0AAE67 e9 bd 00                      jmp      0xaaf27
0AAE6A 81 fe c3 00                   cmp      si, 0xc3
0AAE6E 75 03                         jne      0xaae73
0AAE70 e9 b4 00                      jmp      0xaaf27
0AAE73 83 7e 0e 00                   cmp      word ptr [bp + 0xe], 0
0AAE77 75 05                         jne      0xaae7e
0AAE79 33 c0                         xor      ax, ax
0AAE7B e9 bc 01                      jmp      0xab03a
0AAE7E 56                            push     si
0AAE7F 9a 39 00 e0 03                lcall    0x3e0, 0x39
0AAE84 59                            pop      cx
0AAE85 83 fe 60                      cmp      si, 0x60
0AAE88 74 0f                         je       0xaae99
0AAE8A 83 fe 53                      cmp      si, 0x53
0AAE8D 74 0a                         je       0xaae99
0AAE8F 83 fe 0d                      cmp      si, 0xd
0AAE92 74 05                         je       0xaae99
0AAE94 83 fe 68                      cmp      si, 0x68
0AAE97 75 14                         jne      0xaaead
0AAE99 ff 76 10                      push     word ptr [bp + 0x10]
0AAE9C 56                            push     si
0AAE9D ff 76 08                      push     word ptr [bp + 8]
0AAEA0 ff 76 06                      push     word ptr [bp + 6]
0AAEA3 9a 52 00 28 04                lcall    0x428, 0x52
0AAEA8 83 c4 08                      add      sp, 8
0AAEAB eb 6d                         jmp      0xaaf1a
0AAEAD 83 fe 5b                      cmp      si, 0x5b
0AAEB0 75 1d                         jne      0xaaecf
0AAEB2 b8 23 00                      mov      ax, 0x23
0AAEB5 50                            push     ax
0AAEB6 9a 4d 00 30 04                lcall    0x430, 0x4d
0AAEBB 59                            pop      cx
0AAEBC ff 76 10                      push     word ptr [bp + 0x10]
0AAEBF ff 76 08                      push     word ptr [bp + 8]
0AAEC2 ff 76 06                      push     word ptr [bp + 6]
0AAEC5 9a 6b 00 28 04                lcall    0x428, 0x6b
0AAECA 83 c4 06                      add      sp, 6
0AAECD eb 4b                         jmp      0xaaf1a
0AAECF ff 36 8e 99                   push     word ptr [0x998e]
0AAED3 9a 22 02 40 00                lcall    0x40, 0x222
0AAED8 59                            pop      cx
0AAED9 56                            push     si
0AAEDA 9a 4d 00 30 04                lcall    0x430, 0x4d
0AAEDF 59                            pop      cx
0AAEE0 89 46 fe                      mov      word ptr [bp - 2], ax
0AAEE3 ff 36 8e 99                   push     word ptr [0x998e]
0AAEE7 9a 50 02 40 00                lcall    0x40, 0x250
0AAEEC 59                            pop      cx
0AAEED 83 fe 0b                      cmp      si, 0xb
0AAEF0 75 13                         jne      0xaaf05
0AAEF2 ff 76 10                      push     word ptr [bp + 0x10]
0AAEF5 ff 76 08                      push     word ptr [bp + 8]
0AAEF8 ff 76 06                      push     word ptr [bp + 6]
0AAEFB 9a 4d 00 28 04                lcall    0x428, 0x4d
0AAF00 83 c4 06                      add      sp, 6
0AAF03 eb 15                         jmp      0xaaf1a
0AAF05 56                            push     si
0AAF06 ff 76 10                      push     word ptr [bp + 0x10]
0AAF09 ff 76 fe                      push     word ptr [bp - 2]
0AAF0C ff 76 08                      push     word ptr [bp + 8]
0AAF0F ff 76 06                      push     word ptr [bp + 6]
0AAF12 9a 57 00 28 04                lcall    0x428, 0x57
0AAF17 83 c4 0a                      add      sp, 0xa
0AAF1A ff 36 8e 99                   push     word ptr [0x998e]
0AAF1E 9a 50 02 40 00                lcall    0x40, 0x250
0AAF23 59                            pop      cx
0AAF24 e9 13 01                      jmp      0xab03a
```

### mom160 — resolver prefix 0418:0043 (resolved), entry through the ID/class gates and helper paths: `[0x0AAE11,0x0AAF27)` — 102 instructions; SHA256 `3b9c7309fd9517029b2958059ad435f7a8cfee27c0ff3a439a9694a33dd7d692`

```text
0AAE11 55                            push     bp
0AAE12 8b ec                         mov      bp, sp
0AAE14 83 ec 08                      sub      sp, 8
0AAE17 56                            push     si
0AAE18 57                            push     di
0AAE19 8b 76 0a                      mov      si, word ptr [bp + 0xa]
0AAE1C 8b c6                         mov      ax, si
0AAE1E ba 24 00                      mov      dx, 0x24
0AAE21 f7 ea                         imul     dx
0AAE23 c4 1e 2c 91                   les      bx, ptr [0x912c]
0AAE27 03 d8                         add      bx, ax
0AAE29 26 80 7f 15 0a                cmp      byte ptr es:[bx + 0x15], 0xa
0AAE2E 75 03                         jne      0xaae33
0AAE30 e9 f4 00                      jmp      0xaaf27
0AAE33 8b c6                         mov      ax, si
0AAE35 ba 24 00                      mov      dx, 0x24
0AAE38 f7 ea                         imul     dx
0AAE3A c4 1e 2c 91                   les      bx, ptr [0x912c]
0AAE3E 03 d8                         add      bx, ax
0AAE40 26 80 7f 15 15                cmp      byte ptr es:[bx + 0x15], 0x15
0AAE45 75 03                         jne      0xaae4a
0AAE47 e9 dd 00                      jmp      0xaaf27
0AAE4A 8b c6                         mov      ax, si
0AAE4C ba 24 00                      mov      dx, 0x24
0AAE4F f7 ea                         imul     dx
0AAE51 c4 1e 2c 91                   les      bx, ptr [0x912c]
0AAE55 03 d8                         add      bx, ax
0AAE57 26 80 7f 15 13                cmp      byte ptr es:[bx + 0x15], 0x13
0AAE5C 75 03                         jne      0xaae61
0AAE5E e9 c6 00                      jmp      0xaaf27
0AAE61 81 fe 89 00                   cmp      si, 0x89
0AAE65 75 03                         jne      0xaae6a
0AAE67 e9 bd 00                      jmp      0xaaf27
0AAE6A 81 fe c3 00                   cmp      si, 0xc3
0AAE6E 75 03                         jne      0xaae73
0AAE70 e9 b4 00                      jmp      0xaaf27
0AAE73 eb 09                         jmp      0xaae7e
0AAE75 90                            nop
0AAE76 90                            nop
0AAE77 90                            nop
0AAE78 90                            nop
0AAE79 33 c0                         xor      ax, ax
0AAE7B e9 bc 01                      jmp      0xab03a
0AAE7E 56                            push     si
0AAE7F 9a 39 00 e0 03                lcall    0x3e0, 0x39
0AAE84 59                            pop      cx
0AAE85 83 fe 60                      cmp      si, 0x60
0AAE88 74 0f                         je       0xaae99
0AAE8A 83 fe 53                      cmp      si, 0x53
0AAE8D 74 0a                         je       0xaae99
0AAE8F 83 fe 0d                      cmp      si, 0xd
0AAE92 74 05                         je       0xaae99
0AAE94 83 fe 68                      cmp      si, 0x68
0AAE97 75 14                         jne      0xaaead
0AAE99 ff 76 10                      push     word ptr [bp + 0x10]
0AAE9C 56                            push     si
0AAE9D ff 76 08                      push     word ptr [bp + 8]
0AAEA0 ff 76 06                      push     word ptr [bp + 6]
0AAEA3 9a 52 00 28 04                lcall    0x428, 0x52
0AAEA8 83 c4 08                      add      sp, 8
0AAEAB eb 6d                         jmp      0xaaf1a
0AAEAD 83 fe 5b                      cmp      si, 0x5b
0AAEB0 75 1d                         jne      0xaaecf
0AAEB2 b8 23 00                      mov      ax, 0x23
0AAEB5 50                            push     ax
0AAEB6 9a 4d 00 30 04                lcall    0x430, 0x4d
0AAEBB 59                            pop      cx
0AAEBC ff 76 10                      push     word ptr [bp + 0x10]
0AAEBF ff 76 08                      push     word ptr [bp + 8]
0AAEC2 ff 76 06                      push     word ptr [bp + 6]
0AAEC5 9a 6b 00 28 04                lcall    0x428, 0x6b
0AAECA 83 c4 06                      add      sp, 6
0AAECD eb 4b                         jmp      0xaaf1a
0AAECF ff 36 8e 99                   push     word ptr [0x998e]
0AAED3 9a 22 02 40 00                lcall    0x40, 0x222
0AAED8 59                            pop      cx
0AAED9 56                            push     si
0AAEDA 9a 4d 00 30 04                lcall    0x430, 0x4d
0AAEDF 59                            pop      cx
0AAEE0 89 46 fe                      mov      word ptr [bp - 2], ax
0AAEE3 ff 36 8e 99                   push     word ptr [0x998e]
0AAEE7 9a 50 02 40 00                lcall    0x40, 0x250
0AAEEC 59                            pop      cx
0AAEED 83 fe 0b                      cmp      si, 0xb
0AAEF0 75 13                         jne      0xaaf05
0AAEF2 ff 76 10                      push     word ptr [bp + 0x10]
0AAEF5 ff 76 08                      push     word ptr [bp + 8]
0AAEF8 ff 76 06                      push     word ptr [bp + 6]
0AAEFB 9a 4d 00 28 04                lcall    0x428, 0x4d
0AAF00 83 c4 06                      add      sp, 6
0AAF03 eb 15                         jmp      0xaaf1a
0AAF05 56                            push     si
0AAF06 ff 76 10                      push     word ptr [bp + 0x10]
0AAF09 ff 76 fe                      push     word ptr [bp - 2]
0AAF0C ff 76 08                      push     word ptr [bp + 8]
0AAF0F ff 76 06                      push     word ptr [bp + 6]
0AAF12 9a 57 00 28 04                lcall    0x428, 0x57
0AAF17 83 c4 0a                      add      sp, 0xa
0AAF1A ff 36 8e 99                   push     word ptr [0x998e]
0AAF1E 9a 50 02 40 00                lcall    0x40, 0x250
0AAF23 59                            pop      cx
0AAF24 e9 13 01                      jmp      0xab03a
```

### com1 — resolver prefix 0418:0043 (resolved), entry through the ID/class gates and helper paths: `[0x0AAE11,0x0AAF27)` — 108 instructions; SHA256 `4b41bc6a09a63a1294123038b56f9b2062c7e445408ca23d2a61351e0e21f38e`

```text
0AAE11 55                            push     bp
0AAE12 8b ec                         mov      bp, sp
0AAE14 83 ec 08                      sub      sp, 8
0AAE17 56                            push     si
0AAE18 57                            push     di
0AAE19 8b 76 0a                      mov      si, word ptr [bp + 0xa]
0AAE1C 8b c6                         mov      ax, si
0AAE1E ba 24 00                      mov      dx, 0x24
0AAE21 f7 ea                         imul     dx
0AAE23 c4 1e 2c 91                   les      bx, ptr [0x912c]
0AAE27 03 d8                         add      bx, ax
0AAE29 26 80 7f 15 0a                cmp      byte ptr es:[bx + 0x15], 0xa
0AAE2E 75 03                         jne      0xaae33
0AAE30 e9 f4 00                      jmp      0xaaf27
0AAE33 eb 11                         jmp      0xaae46
0AAE35 83 fe 44                      cmp      si, 0x44
0AAE38 75 04                         jne      0xaae3e
0AAE3A 6a 45                         push     0x45
0AAE3C eb 01                         jmp      0xaae3f
0AAE3E 56                            push     si
0AAE3F ff 36 8e 99                   push     word ptr [0x998e]
0AAE43 e9 8d 00                      jmp      0xaaed3
0AAE46 90                            nop
0AAE47 90                            nop
0AAE48 90                            nop
0AAE49 90                            nop
0AAE4A 90                            nop
0AAE4B 90                            nop
0AAE4C 90                            nop
0AAE4D 26 80 7f 15 15                cmp      byte ptr es:[bx + 0x15], 0x15
0AAE52 75 03                         jne      0xaae57
0AAE54 e9 d0 00                      jmp      0xaaf27
0AAE57 26 80 7f 15 13                cmp      byte ptr es:[bx + 0x15], 0x13
0AAE5C 75 03                         jne      0xaae61
0AAE5E e9 c6 00                      jmp      0xaaf27
0AAE61 81 fe 89 00                   cmp      si, 0x89
0AAE65 75 03                         jne      0xaae6a
0AAE67 e9 bd 00                      jmp      0xaaf27
0AAE6A 81 fe c3 00                   cmp      si, 0xc3
0AAE6E 75 03                         jne      0xaae73
0AAE70 e9 b4 00                      jmp      0xaaf27
0AAE73 eb 09                         jmp      0xaae7e
0AAE75 90                            nop
0AAE76 90                            nop
0AAE77 90                            nop
0AAE78 90                            nop
0AAE79 33 c0                         xor      ax, ax
0AAE7B e9 bc 01                      jmp      0xab03a
0AAE7E 56                            push     si
0AAE7F 9a 39 00 e0 03                lcall    0x3e0, 0x39
0AAE84 59                            pop      cx
0AAE85 83 fe 60                      cmp      si, 0x60
0AAE88 74 0f                         je       0xaae99
0AAE8A 83 fe 53                      cmp      si, 0x53
0AAE8D 74 0a                         je       0xaae99
0AAE8F 83 fe 0d                      cmp      si, 0xd
0AAE92 74 05                         je       0xaae99
0AAE94 83 fe 68                      cmp      si, 0x68
0AAE97 75 14                         jne      0xaaead
0AAE99 ff 76 10                      push     word ptr [bp + 0x10]
0AAE9C 56                            push     si
0AAE9D ff 76 08                      push     word ptr [bp + 8]
0AAEA0 ff 76 06                      push     word ptr [bp + 6]
0AAEA3 9a 52 00 28 04                lcall    0x428, 0x52
0AAEA8 83 c4 08                      add      sp, 8
0AAEAB eb 6d                         jmp      0xaaf1a
0AAEAD 83 fe 5b                      cmp      si, 0x5b
0AAEB0 75 1d                         jne      0xaaecf
0AAEB2 b8 23 00                      mov      ax, 0x23
0AAEB5 50                            push     ax
0AAEB6 9a 4d 00 30 04                lcall    0x430, 0x4d
0AAEBB 59                            pop      cx
0AAEBC ff 76 10                      push     word ptr [bp + 0x10]
0AAEBF ff 76 08                      push     word ptr [bp + 8]
0AAEC2 ff 76 06                      push     word ptr [bp + 6]
0AAEC5 9a 6b 00 28 04                lcall    0x428, 0x6b
0AAECA 83 c4 06                      add      sp, 6
0AAECD eb 4b                         jmp      0xaaf1a
0AAECF e9 63 ff                      jmp      0xaae35
0AAED2 90                            nop
0AAED3 9a 22 02 40 00                lcall    0x40, 0x222
0AAED8 59                            pop      cx
0AAED9 90                            nop
0AAEDA 9a 4d 00 30 04                lcall    0x430, 0x4d
0AAEDF 59                            pop      cx
0AAEE0 89 46 fe                      mov      word ptr [bp - 2], ax
0AAEE3 ff 36 8e 99                   push     word ptr [0x998e]
0AAEE7 9a 50 02 40 00                lcall    0x40, 0x250
0AAEEC 59                            pop      cx
0AAEED 83 fe 0b                      cmp      si, 0xb
0AAEF0 75 13                         jne      0xaaf05
0AAEF2 ff 76 10                      push     word ptr [bp + 0x10]
0AAEF5 ff 76 08                      push     word ptr [bp + 8]
0AAEF8 ff 76 06                      push     word ptr [bp + 6]
0AAEFB 9a 4d 00 28 04                lcall    0x428, 0x4d
0AAF00 83 c4 06                      add      sp, 6
0AAF03 eb 15                         jmp      0xaaf1a
0AAF05 56                            push     si
0AAF06 ff 76 10                      push     word ptr [bp + 0x10]
0AAF09 ff 76 fe                      push     word ptr [bp - 2]
0AAF0C ff 76 08                      push     word ptr [bp + 8]
0AAF0F ff 76 06                      push     word ptr [bp + 6]
0AAF12 9a 57 00 28 04                lcall    0x428, 0x57
0AAF17 83 c4 0a                      add      sp, 0xa
0AAF1A ff 36 8e 99                   push     word ptr [0x998e]
0AAF1E 9a 50 02 40 00                lcall    0x40, 0x250
0AAF23 59                            pop      cx
0AAF24 e9 13 01                      jmp      0xab03a
```

### mom131 — resolver prefix register restore and return: `[0x0AB03A,0x0AB040)` — 5 instructions; SHA256 `52af0b72d072ccebc7b3d91ef4150fc0407fd2166a70d929fcea78d6dc7232ad`

```text
0AB03A 5f                            pop      di
0AB03B 5e                            pop      si
0AB03C 8b e5                         mov      sp, bp
0AB03E 5d                            pop      bp
0AB03F cb                            retf
```

### mom160 — resolver prefix register restore and return: `[0x0AB03A,0x0AB040)`; SHA256 `52af0b72d072ccebc7b3d91ef4150fc0407fd2166a70d929fcea78d6dc7232ad`

Bytes identical to mom131 for this extent; listing not repeated.

### com1 — resolver prefix register restore and return: `[0x0AB03A,0x0AB040)`; SHA256 `52af0b72d072ccebc7b3d91ef4150fc0407fd2166a70d929fcea78d6dc7232ad`

Bytes identical to mom131 for this extent; listing not repeated.

### mom131 — resolver class-1 body, store and local continuation: `[0x08262D,0x08277B)` — 125 instructions; SHA256 `b9e0acd87d9dcbf762a0735dc2d36420ed858780d8c6657ba9d62a925da67807`

```text
08262D ff 76 0a                      push     word ptr [bp + 0xa]
082630 ff 76 12                      push     word ptr [bp + 0x12]
082633 ff 76 fa                      push     word ptr [bp - 6]
082636 57                            push     di
082637 ff 76 0e                      push     word ptr [bp + 0xe]
08263A ff 76 0c                      push     word ptr [bp + 0xc]
08263D 9a 43 00 18 04                lcall    0x418, 0x43
082642 83 c4 0c                      add      sp, 0xc
082645 83 ff 46                      cmp      di, 0x46
082648 75 29                         jne      0x82673
08264A 8b c6                         mov      ax, si
08264C ba 6e 00                      mov      dx, 0x6e
08264F f7 ea                         imul     dx
082651 c4 1e 2a 92                   les      bx, ptr [0x922a]
082655 03 d8                         add      bx, ax
082657 26 8b 47 22                   mov      ax, word ptr es:[bx + 0x22]
08265B 0d 00 08                      or       ax, 0x800
08265E 50                            push     ax
08265F 8b c6                         mov      ax, si
082661 ba 6e 00                      mov      dx, 0x6e
082664 f7 ea                         imul     dx
082666 c4 1e 2a 92                   les      bx, ptr [0x922a]
08266A 03 d8                         add      bx, ax
08266C 58                            pop      ax
08266D 26 89 47 22                   mov      word ptr es:[bx + 0x22], ax
082671 eb 47                         jmp      0x826ba
082673 8b c6                         mov      ax, si
082675 ba 6e 00                      mov      dx, 0x6e
082678 f7 ea                         imul     dx
08267A c4 1e 2a 92                   les      bx, ptr [0x922a]
08267E 03 d8                         add      bx, ax
082680 26 8b 47 3c                   mov      ax, word ptr es:[bx + 0x3c]
082684 26 8b 57 3a                   mov      dx, word ptr es:[bx + 0x3a]
082688 50                            push     ax
082689 8b c7                         mov      ax, di
08268B bb 24 00                      mov      bx, 0x24
08268E 52                            push     dx
08268F f7 eb                         imul     bx
082691 c4 1e 2c 91                   les      bx, ptr [0x912c]
082695 03 d8                         add      bx, ax
082697 58                            pop      ax
082698 26 0b 47 20                   or       ax, word ptr es:[bx + 0x20]
08269C 5a                            pop      dx
08269D 26 0b 57 22                   or       dx, word ptr es:[bx + 0x22]
0826A1 50                            push     ax
0826A2 8b c6                         mov      ax, si
0826A4 bb 6e 00                      mov      bx, 0x6e
0826A7 52                            push     dx
0826A8 f7 eb                         imul     bx
0826AA c4 1e 2a 92                   les      bx, ptr [0x922a]
0826AE 03 d8                         add      bx, ax
0826B0 58                            pop      ax
0826B1 26 89 47 3c                   mov      word ptr es:[bx + 0x3c], ax
0826B5 58                            pop      ax
0826B6 26 89 47 3a                   mov      word ptr es:[bx + 0x3a], ax
0826BA 9a 1a 00 e0 00                lcall    0xe0, 0x1a
0826BF 9a 20 00 18 03                lcall    0x318, 0x20
0826C4 9a 03 05 08 00                lcall    8, 0x503
0826C9 56                            push     si
0826CA 9a 3e 00 e0 03                lcall    0x3e0, 0x3e
0826CF 59                            pop      cx
0826D0 89 46 ea                      mov      word ptr [bp - 0x16], ax
0826D3 c7 46 e8 00 00                mov      word ptr [bp - 0x18], 0
0826D8 8b c6                         mov      ax, si
0826DA ba 6e 00                      mov      dx, 0x6e
0826DD f7 ea                         imul     dx
0826DF c4 1e 2a 92                   les      bx, ptr [0x922a]
0826E3 03 d8                         add      bx, ax
0826E5 26 8a 47 07                   mov      al, byte ptr es:[bx + 7]
0826E9 98                            cbw
0826EA 3b 46 ea                      cmp      ax, word ptr [bp - 0x16]
0826ED 75 07                         jne      0x826f6
0826EF c7 46 e8 01 00                mov      word ptr [bp - 0x18], 1
0826F4 eb 15                         jmp      0x8270b
0826F6 8b c6                         mov      ax, si
0826F8 ba 6e 00                      mov      dx, 0x6e
0826FB f7 ea                         imul     dx
0826FD c4 1e 2a 92                   les      bx, ptr [0x922a]
082701 03 d8                         add      bx, ax
082703 26 8a 47 07                   mov      al, byte ptr es:[bx + 7]
082707 98                            cbw
082708 89 46 ea                      mov      word ptr [bp - 0x16], ax
08270B 8b c6                         mov      ax, si
08270D ba 6e 00                      mov      dx, 0x6e
082710 f7 ea                         imul     dx
082712 8b 16 2a 92                   mov      dx, word ptr [0x922a]
082716 03 d0                         add      dx, ax
082718 ff 36 2c 92                   push     word ptr [0x922c]
08271C 52                            push     dx
08271D 9a 3e 00 a0 03                lcall    0x3a0, 0x3e
082722 59                            pop      cx
082723 59                            pop      cx
082724 8b c6                         mov      ax, si
082726 ba 6e 00                      mov      dx, 0x6e
082729 f7 ea                         imul     dx
08272B 8b 16 2a 92                   mov      dx, word ptr [0x922a]
08272F 03 d0                         add      dx, ax
082731 ff 36 2c 92                   push     word ptr [0x922c]
082735 52                            push     dx
082736 9a 52 00 a0 03                lcall    0x3a0, 0x52
08273B 59                            pop      cx
08273C 59                            pop      cx
08273D c7 46 e8 00 00                mov      word ptr [bp - 0x18], 0
082742 83 7e e8 01                   cmp      word ptr [bp - 0x18], 1
082746 75 1c                         jne      0x82764
082748 56                            push     si
082749 9a 3e 00 e0 03                lcall    0x3e0, 0x3e
08274E 59                            pop      cx
08274F 50                            push     ax
082750 8b c6                         mov      ax, si
082752 ba 6e 00                      mov      dx, 0x6e
082755 f7 ea                         imul     dx
082757 c4 1e 2a 92                   les      bx, ptr [0x922a]
08275B 03 d8                         add      bx, ax
08275D 58                            pop      ax
08275E 26 88 47 07                   mov      byte ptr es:[bx + 7], al
082762 eb 14                         jmp      0x82778
082764 8b c6                         mov      ax, si
082766 ba 6e 00                      mov      dx, 0x6e
082769 f7 ea                         imul     dx
08276B c4 1e 2a 92                   les      bx, ptr [0x922a]
08276F 03 d8                         add      bx, ax
082771 8a 46 ea                      mov      al, byte ptr [bp - 0x16]
082774 26 88 47 07                   mov      byte ptr es:[bx + 7], al
082778 e9 e6 07                      jmp      0x82f61
```

### mom131 — resolver common exit: `[0x082F61,0x082F71)` — 7 instructions; SHA256 `1bd3c4660803d302a2f0b50e3bc2b0556ec8e800136b60615c53ab9b6104ae15`

```text
082F61 9a 20 00 18 03                lcall    0x318, 0x20
082F66 9a 03 05 08 00                lcall    8, 0x503
082F6B 5f                            pop      di
082F6C 5e                            pop      si
082F6D 8b e5                         mov      sp, bp
082F6F 5d                            pop      bp
082F70 cb                            retf
```

### mom160 — resolver class-1 body, store and local continuation: `[0x08262D,0x08277B)` — 133 instructions; SHA256 `d83b6f063354644dc7e536045be79aa4c77ac6b2ed119e61962dc283ae5bec31`

```text
08262D ff 76 0a                      push     word ptr [bp + 0xa]
082630 ff 76 12                      push     word ptr [bp + 0x12]
082633 ff 76 fa                      push     word ptr [bp - 6]
082636 57                            push     di
082637 ff 76 0e                      push     word ptr [bp + 0xe]
08263A ff 76 0c                      push     word ptr [bp + 0xc]
08263D 9a 43 00 18 04                lcall    0x418, 0x43
082642 83 c4 0c                      add      sp, 0xc
082645 83 ff 46                      cmp      di, 0x46
082648 75 29                         jne      0x82673
08264A 8b c6                         mov      ax, si
08264C ba 6e 00                      mov      dx, 0x6e
08264F f7 ea                         imul     dx
082651 c4 1e 2a 92                   les      bx, ptr [0x922a]
082655 03 d8                         add      bx, ax
082657 26 81 4f 22 00 08             or       word ptr es:[bx + 0x22], 0x800
08265D 26 d0 67 07                   shl      byte ptr es:[bx + 7], 1
082661 90                            nop
082662 90                            nop
082663 90                            nop
082664 90                            nop
082665 90                            nop
082666 90                            nop
082667 90                            nop
082668 90                            nop
082669 90                            nop
08266A 90                            nop
08266B 90                            nop
08266C 90                            nop
08266D 90                            nop
08266E 90                            nop
08266F 90                            nop
082670 90                            nop
082671 eb 47                         jmp      0x826ba
082673 8b c6                         mov      ax, si
082675 ba 6e 00                      mov      dx, 0x6e
082678 f7 ea                         imul     dx
08267A c4 1e 2a 92                   les      bx, ptr [0x922a]
08267E 03 d8                         add      bx, ax
082680 26 8b 47 3c                   mov      ax, word ptr es:[bx + 0x3c]
082684 26 8b 57 3a                   mov      dx, word ptr es:[bx + 0x3a]
082688 50                            push     ax
082689 8b c7                         mov      ax, di
08268B bb 24 00                      mov      bx, 0x24
08268E 52                            push     dx
08268F f7 eb                         imul     bx
082691 c4 1e 2c 91                   les      bx, ptr [0x912c]
082695 03 d8                         add      bx, ax
082697 58                            pop      ax
082698 26 0b 47 20                   or       ax, word ptr es:[bx + 0x20]
08269C 5a                            pop      dx
08269D 26 0b 57 22                   or       dx, word ptr es:[bx + 0x22]
0826A1 50                            push     ax
0826A2 8b c6                         mov      ax, si
0826A4 bb 6e 00                      mov      bx, 0x6e
0826A7 52                            push     dx
0826A8 f7 eb                         imul     bx
0826AA c4 1e 2a 92                   les      bx, ptr [0x922a]
0826AE 03 d8                         add      bx, ax
0826B0 58                            pop      ax
0826B1 26 89 47 3c                   mov      word ptr es:[bx + 0x3c], ax
0826B5 58                            pop      ax
0826B6 26 89 47 3a                   mov      word ptr es:[bx + 0x3a], ax
0826BA 9a 1a 00 e0 00                lcall    0xe0, 0x1a
0826BF 9a 20 00 18 03                lcall    0x318, 0x20
0826C4 9a 03 05 08 00                lcall    8, 0x503
0826C9 56                            push     si
0826CA 9a 3e 00 e0 03                lcall    0x3e0, 0x3e
0826CF 59                            pop      cx
0826D0 89 46 ea                      mov      word ptr [bp - 0x16], ax
0826D3 c7 46 e8 00 00                mov      word ptr [bp - 0x18], 0
0826D8 8b c6                         mov      ax, si
0826DA ba 6e 00                      mov      dx, 0x6e
0826DD f7 ea                         imul     dx
0826DF c4 1e 2a 92                   les      bx, ptr [0x922a]
0826E3 03 d8                         add      bx, ax
0826E5 26 8a 47 07                   mov      al, byte ptr es:[bx + 7]
0826E9 98                            cbw
0826EA 3b 46 ea                      cmp      ax, word ptr [bp - 0x16]
0826ED 75 07                         jne      0x826f6
0826EF c7 46 e8 01 00                mov      word ptr [bp - 0x18], 1
0826F4 eb 15                         jmp      0x8270b
0826F6 8b c6                         mov      ax, si
0826F8 ba 6e 00                      mov      dx, 0x6e
0826FB f7 ea                         imul     dx
0826FD c4 1e 2a 92                   les      bx, ptr [0x922a]
082701 03 d8                         add      bx, ax
082703 26 8a 47 07                   mov      al, byte ptr es:[bx + 7]
082707 98                            cbw
082708 89 46 ea                      mov      word ptr [bp - 0x16], ax
08270B 8b c6                         mov      ax, si
08270D ba 6e 00                      mov      dx, 0x6e
082710 f7 ea                         imul     dx
082712 8b 16 2a 92                   mov      dx, word ptr [0x922a]
082716 03 d0                         add      dx, ax
082718 ff 36 2c 92                   push     word ptr [0x922c]
08271C 52                            push     dx
08271D 9a 3e 00 a0 03                lcall    0x3a0, 0x3e
082722 59                            pop      cx
082723 59                            pop      cx
082724 8b c6                         mov      ax, si
082726 ba 6e 00                      mov      dx, 0x6e
082729 f7 ea                         imul     dx
08272B 8b 16 2a 92                   mov      dx, word ptr [0x922a]
08272F 03 d0                         add      dx, ax
082731 ff 36 2c 92                   push     word ptr [0x922c]
082735 52                            push     dx
082736 9a 52 00 a0 03                lcall    0x3a0, 0x52
08273B 59                            pop      cx
08273C 59                            pop      cx
08273D c7 46 e8 00 00                mov      word ptr [bp - 0x18], 0
082742 83 7e e8 01                   cmp      word ptr [bp - 0x18], 1
082746 75 1c                         jne      0x82764
082748 56                            push     si
082749 9a 3e 00 e0 03                lcall    0x3e0, 0x3e
08274E 59                            pop      cx
08274F 50                            push     ax
082750 8b c6                         mov      ax, si
082752 ba 6e 00                      mov      dx, 0x6e
082755 f7 ea                         imul     dx
082757 c4 1e 2a 92                   les      bx, ptr [0x922a]
08275B 03 d8                         add      bx, ax
08275D 58                            pop      ax
08275E 26 88 47 07                   mov      byte ptr es:[bx + 7], al
082762 eb 14                         jmp      0x82778
082764 8b c6                         mov      ax, si
082766 ba 6e 00                      mov      dx, 0x6e
082769 f7 ea                         imul     dx
08276B c4 1e 2a 92                   les      bx, ptr [0x922a]
08276F 03 d8                         add      bx, ax
082771 8a 46 ea                      mov      al, byte ptr [bp - 0x16]
082774 26 88 47 07                   mov      byte ptr es:[bx + 7], al
082778 e9 e6 07                      jmp      0x82f61
```

### mom160 — resolver common exit: `[0x082F61,0x082F71)` — 7 instructions; SHA256 `1bd3c4660803d302a2f0b50e3bc2b0556ec8e800136b60615c53ab9b6104ae15`

```text
082F61 9a 20 00 18 03                lcall    0x318, 0x20
082F66 9a 03 05 08 00                lcall    8, 0x503
082F6B 5f                            pop      di
082F6C 5e                            pop      si
082F6D 8b e5                         mov      sp, bp
082F6F 5d                            pop      bp
082F70 cb                            retf
```

### com1 — resolver class-1 body, store and local continuation: `[0x08262D,0x0826CC)` — 65 instructions; SHA256 `4f7fa7e5ddd6664d06ee5760939602bf43d57b244d4aa5706fc242425681f5be`

```text
08262D ff 76 0a                      push     word ptr [bp + 0xa]
082630 ff 76 12                      push     word ptr [bp + 0x12]
082633 ff 76 fa                      push     word ptr [bp - 6]
082636 57                            push     di
082637 ff 76 0e                      push     word ptr [bp + 0xe]
08263A ff 76 0c                      push     word ptr [bp + 0xc]
08263D 9a 43 00 18 04                lcall    0x418, 0x43
082642 83 c4 0c                      add      sp, 0xc
082645 83 ff 4d                      cmp      di, 0x4d
082648 75 21                         jne      0x8266b
08264A 8b c6                         mov      ax, si
08264C ba 6e 00                      mov      dx, 0x6e
08264F f7 ea                         imul     dx
082651 c4 1e 2a 92                   les      bx, ptr [0x922a]
082655 03 d8                         add      bx, ax
082657 26 81 4f 22 00 08             or       word ptr es:[bx + 0x22], 0x800
08265D 90                            nop
08265E 90                            nop
08265F 90                            nop
082660 90                            nop
082661 90                            nop
082662 90                            nop
082663 90                            nop
082664 90                            nop
082665 90                            nop
082666 90                            nop
082667 90                            nop
082668 90                            nop
082669 eb 4f                         jmp      0x826ba
08266B 8b c6                         mov      ax, si
08266D ba 6e 00                      mov      dx, 0x6e
082670 f7 ea                         imul     dx
082672 c4 1e 2a 92                   les      bx, ptr [0x922a]
082676 03 d8                         add      bx, ax
082678 83 ff 5e                      cmp      di, 0x5e
08267B 75 03                         jne      0x82680
08267D e8 6f e7                      call     0x80def
082680 26 8b 47 3c                   mov      ax, word ptr es:[bx + 0x3c]
082684 26 8b 57 3a                   mov      dx, word ptr es:[bx + 0x3a]
082688 50                            push     ax
082689 8b c7                         mov      ax, di
08268B bb 24 00                      mov      bx, 0x24
08268E 52                            push     dx
08268F f7 eb                         imul     bx
082691 c4 1e 2c 91                   les      bx, ptr [0x912c]
082695 03 d8                         add      bx, ax
082697 58                            pop      ax
082698 26 0b 47 20                   or       ax, word ptr es:[bx + 0x20]
08269C 5a                            pop      dx
08269D 26 0b 57 22                   or       dx, word ptr es:[bx + 0x22]
0826A1 50                            push     ax
0826A2 8b c6                         mov      ax, si
0826A4 bb 6e 00                      mov      bx, 0x6e
0826A7 52                            push     dx
0826A8 f7 eb                         imul     bx
0826AA c4 1e 2a 92                   les      bx, ptr [0x922a]
0826AE 03 d8                         add      bx, ax
0826B0 58                            pop      ax
0826B1 26 89 47 3c                   mov      word ptr es:[bx + 0x3c], ax
0826B5 58                            pop      ax
0826B6 26 89 47 3a                   mov      word ptr es:[bx + 0x3a], ax
0826BA 9a 1a 00 e0 00                lcall    0xe0, 0x1a
0826BF 9a 20 00 18 03                lcall    0x318, 0x20
0826C4 9a 03 05 08 00                lcall    8, 0x503
0826C9 e9 95 08                      jmp      0x82f61
```

### com1 — resolver common exit bridge: `[0x082F61,0x082F6E)` — 3 instructions; SHA256 `f611079e0088bcf0dad5ff5c8401a96bd4393c4f80871b90a585c2827de20781`

```text
082F61 9a 20 00 18 03                lcall    0x318, 0x20
082F66 9a 03 05 08 00                lcall    8, 0x503
082F6B e9 2e fb                      jmp      0x82a9c
```

### com1 — resolver recalculation call and epilogue: `[0x082A9C,0x082AAC)` — 8 instructions; SHA256 `968fcc94991b6a7101fc0cb42d4013deb6cebb2614be4c0addf5f925f7873b40`

```text
082A9C ff 36 20 c5                   push     word ptr [0xc520]
082AA0 9a 4d 00 d0 03                lcall    0x3d0, 0x4d
082AA5 59                            pop      cx
082AA6 5f                            pop      di
082AA7 5e                            pop      si
082AA8 8b e5                         mov      sp, bp
082AAA 5d                            pop      bp
082AAB cb                            retf
```

## Reviewed composition boundaries (reuse; do not rederive)

These are quoted verbatim from reviewed project evidence for code that precedes or follows the supplied extents. They are sibling-spell results; verify each join against the supplied bytes and state any claim they do not establish for this spell.

Selector class-1 target-type producer, `Reference docs/DOS reconstructed/F272.3-source.evidence.md`:18-26:

> The existing A32 human dispatcher at 0x85C29..0x85C4C selects class 1's word at
> CS:10AB, file 0x8695B, with CS file base 0x858B0. [...]
> | MoM 1.31 | 0x03B7 | 0x85C67 | Word DS:C8A6=0x0014; jump 0x85D0E at 0x85C6D |
> | CP 1.60 | 0x03B0 | 0x85C60 | AL=0x14; jump 0x85C66 at 0x85C62 |
> | CoM 6.08 | 0x03B0 | 0x85C60 | AL=0x14; jump 0x85C66 at 0x85C62 |

Selector entry, controller split and the route to `0x862F9`, `Reference docs/DOS reconstructed/P1.3.evidence.md`:17-21 (Holy Weapon, class 15) and `F272.3-source.evidence.md`:39-40:

> For a nonnegative selected index, the controller comparison reads the **current battle
> record** at DS:922A, stride `0x6E`, byte `+0x35`. Controller zero reaches the local friendly
> target gate. Other controllers retain DI=0 for this spell: CP's signed AL comparison at
> `0x85F26` goes directly to the common join; MoM/CoM reach it through the existing class filter.

> - [P1.3](P1.3.evidence.md)'s L85E82 constructs the current permanent/item/battle
>   enchantment union. Its controller split at L85F0F routes controller 0 to L862F9.

Resolver entry and class dispatch, `Reference docs/DOS reconstructed/F326.evidence.md`:97-103 (CoM 1; the same table word is supplied above for every build):

> The resolver entry loads spell argument 0 into `DI` at `0x81DC6`, takes the CoM detour, and loads
> target argument 1 into `SI` at `0x82039`. A negative target exits before dispatch. No instruction
> on the supplied path to `0x81F4C` changes `SI` or `DI`; the opaque `0380:0020` call is treated under
> the generated code's callee-save convention.
>
> The class-1 resolver table word at `0x82F73` is `0x22FD`; with code base `0x80330`, it selects
> `0x8262D`.

Interactive versus automatic selection, `Reference docs/DOS reconstructed/F326.evidence.md`:92-93: "The separate automatic/AI selector `0378:0020` remains opaque and no player predicate is attributed to it."

The spell-table far pointer is `DS:912C` (segment word `DS:912E`), stride `0x24`; the battle-unit far pointer is `DS:922A` (segment `DS:922C`), stride `0x6E`. Existing layout names (ReMoM `MOM_DAT.h` vocabulary) for battle-unit offsets used by the reviewed sources: `+0x07` unnamed movement byte in this project's sources, `+0x22` `Combat_Effects`, `+0x35` `controller_idx`, `+0x3A/+0x3C` battle `enchantments` low/high words. Check each name against its offset; the bytes own the meaning.

## Question

Independently reconstruct, for MoM 1.31, CP 1.60 and CoM 1, the complete named **player** cast path of the Haste spell record above (record 70 in MoM/CP, record 77 in CoM 1): record binding (name, class byte `+0x15`, realm `+0x17`, effect words `+0x20/+0x22`), the player target admission from `0x862F9` through the return at `0x86959`, the resolver path from `0x8262D` through the prefix call and its return, the cast's own write to its unit-enchantment record (exact store address, destination field and layer, mask per build), and the post-store continuation to the resolver's return, including every call in order and any read/write of battle-unit byte `+0x07`.

Answer explicitly, each with addresses and per build:

1. Which live spell index reaches the `0x863F0` and `0x82645` comparisons for Haste, and whether any earlier special-ID probe in the supplied selector extent or the prefix diverts it.
2. The complete player admission predicate for Haste: which record layer(s) and bit(s) are tested, on which battle unit (identify the index source, e.g. `[bp-0xC]`), what DI holds on each path when control reaches `0x8675C`, and whether Haste reaches the generic three-carrier mask collision at `0x86468`.
3. Whether the record's own effect mask (`+0x20/+0x22`) is read anywhere on the Haste path in either the selector or the resolver.
4. The exact store: per build, the instruction(s), field, layer (`Combat_Effects` versus battle `enchantments` versus permanent `_UNITS[].enchantments`), and mask; and any other write the Haste branch makes (e.g. to byte `+0x07`).
5. The immediate continuation after the store to the resolver's far return, per build, with every call in order, the handling of byte `+0x07` around the constructor and battlefield-effects calls, and whether CoM 1 reaches `Calc_Battlefield_Bonuses`.
6. Whether the resolver prefix `0418:0043` preserves SI and DI on the Haste path (stack balance), and whether any of its gates is Haste-specific.
7. Every version difference on this path.

## Required output

Source-shaped C, per `Reference docs/DOS reconstructed/README.md` conventions: ReMoM field vocabulary, symbolic constants defined from the raw values, mandatory `131 / 160 / com1` address annotations on every statement (`0x` + hex, `=` for same-as-1.31, `—` for not executed), one body with explicit `#if BUILD ==` branches only where the executed bytes diverge. Per-build no-gap coverage ledgers (`| N | build | Start | End | Within | Disposition | Title |`) over every supplied extent, with call/branch/write inventories. Treat unnamed callees as opaque; do not claim excluded code absent. Mark uncertainties. If essential evidence is missing, list exact ranges under a final heading `Evidence requests`.

Total supplied instructions (each distinct listing counted once): **1059** (initial-packet limit 1,200).
