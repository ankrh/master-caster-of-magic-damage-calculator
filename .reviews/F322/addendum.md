# F322 additional binary evidence

This fulfills the derivation and reciprocal-review evidence requests and corrects the initial jump-table base calculation. It is supplied unchanged to both derivation agents. Reproduce with `python .reviews/F322/extract_addendum.py`.

## Byte-backed overlay mappings

`python tools/resolve_dos_overlays.py <mom131 WIZARDS.EXE> 0x378 0x48` → `overlay seg 111 slot 8 (body 80330+1A8E) -> 81DBE`.

`python tools/resolve_dos_overlays.py <mom131 WIZARDS.EXE> 0x388 0x2a` → `overlay seg 113 slot 2 (body 858B0+0347) -> 85BF7`.

The target-screen class table is inside the same overlay-113 body. Class-13's supplied word at file `0x86973` is `0x039C`; therefore its target is `0x858B0 + 0x039C = 0x85C4C`, the supplied target-type-10 store and jump. It does **not** target `0x86128`. The later class filter at `0x86128` is reached after target setup/input through excluded internal flow. Re-derive the arithmetic from the packet's word and these body coordinates.

## mom131

### 0378:0048 resolver entry: spell argument to DI, target argument to SI: `[0x081DBE,0x081DCC)` — 7 instructions; SHA256 `fb82a8cb90b392922ace662d5c425c04574b5ea2d9e862318630ffd70ab9194d`

```text
081DBE 55                            push     bp
081DBF 8b ec                         mov      bp, sp
081DC1 83 ec 18                      sub      sp, 0x18
081DC4 56                            push     si
081DC5 57                            push     di
081DC6 8b 7e 06                      mov      di, word ptr [bp + 6]
081DC9 8b 76 08                      mov      si, word ptr [bp + 8]
```

### target-screen class dispatch continuation and target-type store: `[0x085C52,0x085C70)` — 7 instructions; SHA256 `85905ddd254996a95d653ed7929001bd726e11c6d8241bd8499ecfc816809f99`

```text
085C52 e9 b9 00                      jmp      0x85d0e
085C55 c7 06 a6 c8 0b 00             mov      word ptr [0xc8a6], 0xb
085C5B e9 b0 00                      jmp      0x85d0e
085C5E c7 06 a6 c8 1e 00             mov      word ptr [0xc8a6], 0x1e
085C64 e9 a7 00                      jmp      0x85d0e
085C67 c7 06 a6 c8 14 00             mov      word ptr [0xc8a6], 0x14
085C6D e9 9e 00                      jmp      0x85d0e
```

### class-13 realm/immunity continuation requested by GPT: `[0x08626B,0x0862F9)` — 53 instructions; SHA256 `6fe833cf0f34b59c8efcd200fa0bd235a9f8147dc46731dd825159f740048508`

```text
08626B 8b c6                         mov      ax, si
08626D ba 24 00                      mov      dx, 0x24
086270 f7 ea                         imul     dx
086272 c4 1e 2c 91                   les      bx, ptr [0x912c]
086276 03 d8                         add      bx, ax
086278 26 80 7f 17 01                cmp      byte ptr es:[bx + 0x17], 1
08627D 75 41                         jne      0x862c0
08627F 8b 46 f4                      mov      ax, word ptr [bp - 0xc]
086282 ba 6e 00                      mov      dx, 0x6e
086285 f7 ea                         imul     dx
086287 c4 1e 2a 92                   les      bx, ptr [0x922a]
08628B 03 d8                         add      bx, ax
08628D 26 f7 47 18 08 00             test     word ptr es:[bx + 0x18], 8
086293 74 2b                         je       0x862c0
086295 33 ff                         xor      di, di
086297 b8 96 00                      mov      ax, 0x96
08629A 50                            push     ax
08629B b8 01 00                      mov      ax, 1
08629E 50                            push     ax
08629F b8 49 00                      mov      ax, 0x49
0862A2 50                            push     ax
0862A3 b8 fc c7                      mov      ax, 0xc7fc
0862A6 50                            push     ax
0862A7 33 c0                         xor      ax, ax
0862A9 50                            push     ax
0862AA b8 40 5b                      mov      ax, 0x5b40
0862AD 50                            push     ax
0862AE 9a ff 09 50 00                lcall    0x50, 0x9ff
0862B3 83 c4 0c                      add      sp, 0xc
0862B6 b8 fc c7                      mov      ax, 0xc7fc
0862B9 50                            push     ax
0862BA 9a 2a 00 a8 04                lcall    0x4a8, 0x2a
0862BF 59                            pop      cx
0862C0 8b c6                         mov      ax, si
0862C2 ba 24 00                      mov      dx, 0x24
0862C5 f7 ea                         imul     dx
0862C7 c4 1e 2c 91                   les      bx, ptr [0x912c]
0862CB 03 d8                         add      bx, ax
0862CD 26 80 7f 17 04                cmp      byte ptr es:[bx + 0x17], 4
0862D2 75 22                         jne      0x862f6
0862D4 8b 46 f4                      mov      ax, word ptr [bp - 0xc]
0862D7 ba 6e 00                      mov      dx, 0x6e
0862DA f7 ea                         imul     dx
0862DC c4 1e 2a 92                   les      bx, ptr [0x922a]
0862E0 03 d8                         add      bx, ax
0862E2 26 f7 47 18 40 00             test     word ptr es:[bx + 0x18], 0x40
0862E8 74 0c                         je       0x862f6
0862EA 33 ff                         xor      di, di
0862EC b8 6b 5b                      mov      ax, 0x5b6b
0862EF 50                            push     ax
0862F0 9a 2a 00 a8 04                lcall    0x4a8, 0x2a
0862F5 59                            pop      cx
0862F6 e9 63 04                      jmp      0x8675c
```

### Load_Battle_Unit Combat_Effects clear: `[0x08EAF2,0x08EAFB)` — 2 instructions; SHA256 `b3b264fc337231431e479d143ef336238dd0b2c7e0e9c52419673027a169a806`

```text
08EAF2 c4 5e 08                      les      bx, ptr [bp + 8]
08EAF5 26 c7 47 22 00 00             mov      word ptr es:[bx + 0x22], 0
```

## mom160

### 0378:0048 resolver entry: spell argument to DI, target argument to SI: `[0x081DBE,0x081DCC)` — 7 instructions; SHA256 `fb82a8cb90b392922ace662d5c425c04574b5ea2d9e862318630ffd70ab9194d`

```text
081DBE 55                            push     bp
081DBF 8b ec                         mov      bp, sp
081DC1 83 ec 18                      sub      sp, 0x18
081DC4 56                            push     si
081DC5 57                            push     di
081DC6 8b 7e 06                      mov      di, word ptr [bp + 6]
081DC9 8b 76 08                      mov      si, word ptr [bp + 8]
```

### target-screen class dispatch continuation and target-type store: `[0x085C52,0x085C70)` — 14 instructions; SHA256 `ed07115db7a7dd3ad3180c1a8f6e1b5bccebead75e05bcddde95528b2da477a4`

```text
085C52 81 fe ac 00                   cmp      si, 0xac
085C56 75 0e                         jne      0x85c66
085C58 b0 0c                         mov      al, 0xc
085C5A eb 0a                         jmp      0x85c66
085C5C b0 1e                         mov      al, 0x1e
085C5E eb 06                         jmp      0x85c66
085C60 b0 14                         mov      al, 0x14
085C62 eb 02                         jmp      0x85c66
085C64 b0 15                         mov      al, 0x15
085C66 32 e4                         xor      ah, ah
085C68 a3 a6 c8                      mov      word ptr [0xc8a6], ax
085C6B 90                            nop
085C6C 90                            nop
085C6D e9 9e 00                      jmp      0x85d0e
```

### class-13 realm/immunity continuation requested by GPT: `[0x08626B,0x0862F9)` — 53 instructions; SHA256 `6fe833cf0f34b59c8efcd200fa0bd235a9f8147dc46731dd825159f740048508`

```text
08626B 8b c6                         mov      ax, si
08626D ba 24 00                      mov      dx, 0x24
086270 f7 ea                         imul     dx
086272 c4 1e 2c 91                   les      bx, ptr [0x912c]
086276 03 d8                         add      bx, ax
086278 26 80 7f 17 01                cmp      byte ptr es:[bx + 0x17], 1
08627D 75 41                         jne      0x862c0
08627F 8b 46 f4                      mov      ax, word ptr [bp - 0xc]
086282 ba 6e 00                      mov      dx, 0x6e
086285 f7 ea                         imul     dx
086287 c4 1e 2a 92                   les      bx, ptr [0x922a]
08628B 03 d8                         add      bx, ax
08628D 26 f7 47 18 08 00             test     word ptr es:[bx + 0x18], 8
086293 74 2b                         je       0x862c0
086295 33 ff                         xor      di, di
086297 b8 96 00                      mov      ax, 0x96
08629A 50                            push     ax
08629B b8 01 00                      mov      ax, 1
08629E 50                            push     ax
08629F b8 49 00                      mov      ax, 0x49
0862A2 50                            push     ax
0862A3 b8 fc c7                      mov      ax, 0xc7fc
0862A6 50                            push     ax
0862A7 33 c0                         xor      ax, ax
0862A9 50                            push     ax
0862AA b8 40 5b                      mov      ax, 0x5b40
0862AD 50                            push     ax
0862AE 9a ff 09 50 00                lcall    0x50, 0x9ff
0862B3 83 c4 0c                      add      sp, 0xc
0862B6 b8 fc c7                      mov      ax, 0xc7fc
0862B9 50                            push     ax
0862BA 9a 2a 00 a8 04                lcall    0x4a8, 0x2a
0862BF 59                            pop      cx
0862C0 8b c6                         mov      ax, si
0862C2 ba 24 00                      mov      dx, 0x24
0862C5 f7 ea                         imul     dx
0862C7 c4 1e 2c 91                   les      bx, ptr [0x912c]
0862CB 03 d8                         add      bx, ax
0862CD 26 80 7f 17 04                cmp      byte ptr es:[bx + 0x17], 4
0862D2 75 22                         jne      0x862f6
0862D4 8b 46 f4                      mov      ax, word ptr [bp - 0xc]
0862D7 ba 6e 00                      mov      dx, 0x6e
0862DA f7 ea                         imul     dx
0862DC c4 1e 2a 92                   les      bx, ptr [0x922a]
0862E0 03 d8                         add      bx, ax
0862E2 26 f7 47 18 40 00             test     word ptr es:[bx + 0x18], 0x40
0862E8 74 0c                         je       0x862f6
0862EA 33 ff                         xor      di, di
0862EC b8 6b 5b                      mov      ax, 0x5b6b
0862EF 50                            push     ax
0862F0 9a 2a 00 a8 04                lcall    0x4a8, 0x2a
0862F5 59                            pop      cx
0862F6 e9 63 04                      jmp      0x8675c
```

### Load_Battle_Unit Combat_Effects clear: `[0x08EAF2,0x08EAFB)` — 2 instructions; SHA256 `b3b264fc337231431e479d143ef336238dd0b2c7e0e9c52419673027a169a806`

```text
08EAF2 c4 5e 08                      les      bx, ptr [bp + 8]
08EAF5 26 c7 47 22 00 00             mov      word ptr es:[bx + 0x22], 0
```

## com1

### 0378:0048 resolver entry: spell argument to DI, target argument to SI: `[0x081DBE,0x081DCC)` — 7 instructions; SHA256 `1513e1e649cc1928542e4d07833be064ae02d71c3bfe272cf76662c5c7ac1341`

```text
081DBE 55                            push     bp
081DBF 8b ec                         mov      bp, sp
081DC1 83 ec 18                      sub      sp, 0x18
081DC4 56                            push     si
081DC5 57                            push     di
081DC6 8b 7e 06                      mov      di, word ptr [bp + 6]
081DC9 e9 6d 02                      jmp      0x82039
```

### target-screen class dispatch continuation and target-type store: `[0x085C52,0x085C70)` — 14 instructions; SHA256 `9d84373a910b1fc1ea03c8de33bed926ad6e30f6db190943dd24782cf7604437`

```text
085C52 81 fe ac 00                   cmp      si, 0xac
085C56 75 0e                         jne      0x85c66
085C58 b0 0b                         mov      al, 0xb
085C5A eb 0a                         jmp      0x85c66
085C5C b0 1e                         mov      al, 0x1e
085C5E eb 06                         jmp      0x85c66
085C60 b0 14                         mov      al, 0x14
085C62 eb 02                         jmp      0x85c66
085C64 b0 15                         mov      al, 0x15
085C66 32 e4                         xor      ah, ah
085C68 a3 a6 c8                      mov      word ptr [0xc8a6], ax
085C6B 90                            nop
085C6C 90                            nop
085C6D e9 9e 00                      jmp      0x85d0e
```

### class-13 realm/immunity continuation requested by GPT: `[0x08626B,0x0862F9)` — 54 instructions; SHA256 `b30f282d55b44edf979a4d2909376d0e3ed00106af7dbe4fa668e2705105bd5a`

```text
08626B 90                            nop
08626C 90                            nop
08626D 83 fe 49                      cmp      si, 0x49
086270 74 4e                         je       0x862c0
086272 81 fe a2 00                   cmp      si, 0xa2
086276 74 7e                         je       0x862f6
086278 26 80 7f 17 01                cmp      byte ptr es:[bx + 0x17], 1
08627D 75 41                         jne      0x862c0
08627F 8b 46 f4                      mov      ax, word ptr [bp - 0xc]
086282 ba 6e 00                      mov      dx, 0x6e
086285 f7 ea                         imul     dx
086287 c4 1e 2a 92                   les      bx, ptr [0x922a]
08628B 03 d8                         add      bx, ax
08628D 26 f7 47 18 08 00             test     word ptr es:[bx + 0x18], 8
086293 74 2b                         je       0x862c0
086295 33 ff                         xor      di, di
086297 b8 96 00                      mov      ax, 0x96
08629A 50                            push     ax
08629B b8 01 00                      mov      ax, 1
08629E 50                            push     ax
08629F b8 49 00                      mov      ax, 0x49
0862A2 50                            push     ax
0862A3 b8 fc c7                      mov      ax, 0xc7fc
0862A6 50                            push     ax
0862A7 33 c0                         xor      ax, ax
0862A9 50                            push     ax
0862AA b8 40 5b                      mov      ax, 0x5b40
0862AD 50                            push     ax
0862AE 9a ff 09 50 00                lcall    0x50, 0x9ff
0862B3 83 c4 0c                      add      sp, 0xc
0862B6 b8 fc c7                      mov      ax, 0xc7fc
0862B9 50                            push     ax
0862BA 9a 2a 00 a8 04                lcall    0x4a8, 0x2a
0862BF 59                            pop      cx
0862C0 8b c6                         mov      ax, si
0862C2 ba 24 00                      mov      dx, 0x24
0862C5 f7 ea                         imul     dx
0862C7 c4 1e 2c 91                   les      bx, ptr [0x912c]
0862CB 03 d8                         add      bx, ax
0862CD 26 80 7f 17 04                cmp      byte ptr es:[bx + 0x17], 4
0862D2 75 22                         jne      0x862f6
0862D4 8b 46 f4                      mov      ax, word ptr [bp - 0xc]
0862D7 ba 6e 00                      mov      dx, 0x6e
0862DA f7 ea                         imul     dx
0862DC c4 1e 2a 92                   les      bx, ptr [0x922a]
0862E0 03 d8                         add      bx, ax
0862E2 26 f7 47 18 40 00             test     word ptr es:[bx + 0x18], 0x40
0862E8 74 0c                         je       0x862f6
0862EA 33 ff                         xor      di, di
0862EC b8 6b 5b                      mov      ax, 0x5b6b
0862EF 50                            push     ax
0862F0 9a 2a 00 a8 04                lcall    0x4a8, 0x2a
0862F5 59                            pop      cx
0862F6 e9 63 04                      jmp      0x8675c
```

### Load_Battle_Unit Combat_Effects clear: `[0x08EAF2,0x08EAFB)` — 2 instructions; SHA256 `b3b264fc337231431e479d143ef336238dd0b2c7e0e9c52419673027a169a806`

```text
08EAF2 c4 5e 08                      les      bx, ptr [bp + 8]
08EAF5 26 c7 47 22 00 00             mov      word ptr es:[bx + 0x22], 0
```

## Reviewed lifetime boundary

`Reference docs/DOS reconstructed/D41.evidence.md:24-30` states that `Load_Battle_Unit` copies `0x24` bytes into a battle record and that `0x8EAF5: 26 C7 47 22 00 00` immediately clears the over-copy landing in `bu->Combat_Effects`. The raw clear is supplied above. This establishes initialization/reset of a newly loaded battle record, not an in-combat dispel or cast-duration timer; do not broaden it.

Additional supplied instructions across all builds: **222**. Combined with the initial 1,061: **1283**, under the 1,800 extension ceiling.
