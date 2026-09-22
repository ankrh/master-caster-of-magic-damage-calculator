# F329 second shared evidence continuation

Both authors receive this bounded preservation evidence. Overlay resolution maps `03A0:0052` to `0x08FF09` and `03A0:003E` to `0x08EDFD`. The reviewed P1.1/F277.1 composition boundary owns the unsupplied interiors; use these bytes to verify entry state and that the second call's `DX` low word and zero `CL` reach the Blood Lust test, where Blood Lust itself sets local mutation `0x20`.

## constructor entry and persistent mutation snapshot: `[0x08EDFD,0x08EE1F)` — 13 instructions; SHA256 `54da124c8f74dd3a1640ca27eede460438710acf7cba42eac0049043bdd5df62`

```text
08EDFD 55                            push     bp
08EDFE 8b ec                         mov      bp, sp
08EE00 83 ec 0a                      sub      sp, 0xa
08EE03 56                            push     si
08EE04 57                            push     di
08EE05 c4 5e 06                      les      bx, ptr [bp + 6]
08EE08 26 8b 77 30                   mov      si, word ptr es:[bx + 0x30]
08EE0C 26 c6 47 26 00                mov      byte ptr es:[bx + 0x26], 0
08EE11 8b c6                         mov      ax, si
08EE13 b1 05                         mov      cl, 5
08EE15 d3 e0                         shl      ax, cl
08EE17 c4 1e c2 9e                   les      bx, ptr [0x9ec2]
08EE1B 03 d8                         add      bx, ax
```

## battlefield-effects entry and battle-unit argument load: `[0x08FF09,0x08FF30)` — 13 instructions; SHA256 `96e78343a21ddc55b7db1cc6c4aa1ddb4b3931a9fa321b42d4e1b2ec8a484f23`

```text
08FF09 55                            push     bp
08FF0A 8b ec                         mov      bp, sp
08FF0C 83 ec 0c                      sub      sp, 0xc
08FF0F 56                            push     si
08FF10 57                            push     di
08FF11 c4 5e 06                      les      bx, ptr [bp + 6]
08FF14 26 8b 47 30                   mov      ax, word ptr es:[bx + 0x30]
08FF18 89 46 fe                      mov      word ptr [bp - 2], ax
08FF1B c7 46 f4 00 00                mov      word ptr [bp - 0xc], 0
08FF20 83 3e c2 c7 00                cmp      word ptr [0xc7c2], 0
08FF25 75 11                         jne      0x8ff38
08FF27 c4 5e 06                      les      bx, ptr [bp + 6]
08FF2A 26 80 7f 0b 11                cmp      byte ptr es:[bx + 0xb], 0x11
```

## BU_Apply_Specials low-word and mutation preservation to Blood Lust test: `[0x08F320,0x08F491)` — 218 instructions; SHA256 `42c3a7644ecac1866879c7edc000be6845d8fc2c7836e842aba06bdb8d6cec23`

```text
08F320 f7 c2 00 01                   test     dx, 0x100
08F324 74 05                         je       0x8f32b
08F326 26 80 4f 16 04                or       byte ptr es:[bx + 0x16], 4
08F32B f6 c6 80                      test     dh, 0x80
08F32E 74 05                         je       0x8f335
08F330 26 83 4f 1c 40                or       word ptr es:[bx + 0x1c], 0x40
08F335 a9 40 00                      test     ax, 0x40
08F338 74 05                         je       0x8f33f
08F33A 26 80 4f 18 08                or       byte ptr es:[bx + 0x18], 8
08F33F a9 00 80                      test     ax, 0x8000
08F342 74 06                         je       0x8f34a
08F344 26 81 4f 18 00 01             or       word ptr es:[bx + 0x18], 0x100
08F34A a9 02 00                      test     ax, 2
08F34D 74 05                         je       0x8f354
08F34F 26 83 4f 16 08                or       word ptr es:[bx + 0x16], 8
08F354 f7 c2 20 00                   test     dx, 0x20
08F358 74 1d                         je       0x8f377
08F35A 26 81 4f 1c 00 08             or       word ptr es:[bx + 0x1c], 0x800
08F360 26 81 4f 18 00 01             or       word ptr es:[bx + 0x18], 0x100
08F366 26 80 4f 16 04                or       byte ptr es:[bx + 0x16], 4
08F36B 26 80 7f 27 00                cmp      byte ptr es:[bx + 0x27], 0
08F370 75 05                         jne      0x8f377
08F372 26 c6 47 27 01                mov      byte ptr es:[bx + 0x27], 1
08F377 eb 40                         jmp      0x8f3b9
08F379 8b c6                         mov      ax, si
08F37B b1 05                         mov      cl, 5
08F37D d3 e0                         shl      ax, cl
08F37F c4 1e c2 9e                   les      bx, ptr [0x9ec2]
08F383 03 d8                         add      bx, ax
08F385 26 8a 47 05                   mov      al, byte ptr es:[bx + 5]
08F389 33 ff                         xor      di, di
08F38B 2e 38 85 d7 17                cmp      byte ptr cs:[di + 0x17d7], al
08F390 74 08                         je       0x8f39a
08F392 47                            inc      di
08F393 47                            inc      di
08F394 83 ff 05                      cmp      di, 5
08F397 7c f2                         jl       0x8f38b
08F399 c3                            ret
08F39A 2e 8a 85 d8 17                mov      al, byte ptr cs:[di + 0x17d8]
08F39F c4 5e 06                      les      bx, ptr [bp + 6]
08F3A2 26 88 47 3f                   mov      byte ptr es:[bx + 0x3f], al
08F3A6 c3                            ret
08F3A7 b1 18                         mov      cl, 0x18
08F3A9 3e 0e                         push     cs
08F3AB c3                            ret
08F3AC 23 90 90 90                   and      dx, word ptr [bx + si - 0x6f70]
08F3B0 90                            nop
08F3B1 90                            nop
08F3B2 90                            nop
08F3B3 90                            nop
08F3B4 90                            nop
08F3B5 90                            nop
08F3B6 90                            nop
08F3B7 90                            nop
08F3B8 90                            nop
08F3B9 90                            nop
08F3BA 90                            nop
08F3BB 90                            nop
08F3BC 90                            nop
08F3BD 90                            nop
08F3BE 90                            nop
08F3BF 90                            nop
08F3C0 90                            nop
08F3C1 90                            nop
08F3C2 90                            nop
08F3C3 90                            nop
08F3C4 90                            nop
08F3C5 90                            nop
08F3C6 90                            nop
08F3C7 90                            nop
08F3C8 90                            nop
08F3C9 90                            nop
08F3CA 90                            nop
08F3CB 90                            nop
08F3CC 90                            nop
08F3CD 90                            nop
08F3CE 90                            nop
08F3CF 90                            nop
08F3D0 90                            nop
08F3D1 90                            nop
08F3D2 90                            nop
08F3D3 90                            nop
08F3D4 90                            nop
08F3D5 90                            nop
08F3D6 90                            nop
08F3D7 90                            nop
08F3D8 90                            nop
08F3D9 90                            nop
08F3DA 90                            nop
08F3DB 90                            nop
08F3DC 90                            nop
08F3DD 90                            nop
08F3DE 90                            nop
08F3DF 90                            nop
08F3E0 90                            nop
08F3E1 90                            nop
08F3E2 90                            nop
08F3E3 90                            nop
08F3E4 90                            nop
08F3E5 90                            nop
08F3E6 90                            nop
08F3E7 90                            nop
08F3E8 90                            nop
08F3E9 90                            nop
08F3EA 90                            nop
08F3EB 90                            nop
08F3EC 90                            nop
08F3ED 90                            nop
08F3EE 90                            nop
08F3EF 90                            nop
08F3F0 90                            nop
08F3F1 90                            nop
08F3F2 90                            nop
08F3F3 90                            nop
08F3F4 90                            nop
08F3F5 90                            nop
08F3F6 90                            nop
08F3F7 90                            nop
08F3F8 90                            nop
08F3F9 90                            nop
08F3FA 90                            nop
08F3FB 90                            nop
08F3FC 90                            nop
08F3FD 90                            nop
08F3FE 90                            nop
08F3FF 90                            nop
08F400 90                            nop
08F401 90                            nop
08F402 90                            nop
08F403 90                            nop
08F404 90                            nop
08F405 90                            nop
08F406 90                            nop
08F407 90                            nop
08F408 90                            nop
08F409 90                            nop
08F40A 90                            nop
08F40B 90                            nop
08F40C 90                            nop
08F40D 90                            nop
08F40E 90                            nop
08F40F 90                            nop
08F410 90                            nop
08F411 90                            nop
08F412 90                            nop
08F413 90                            nop
08F414 90                            nop
08F415 90                            nop
08F416 90                            nop
08F417 90                            nop
08F418 90                            nop
08F419 90                            nop
08F41A 90                            nop
08F41B 90                            nop
08F41C 90                            nop
08F41D 90                            nop
08F41E 90                            nop
08F41F 90                            nop
08F420 90                            nop
08F421 90                            nop
08F422 90                            nop
08F423 90                            nop
08F424 90                            nop
08F425 90                            nop
08F426 90                            nop
08F427 90                            nop
08F428 90                            nop
08F429 90                            nop
08F42A 90                            nop
08F42B 90                            nop
08F42C 90                            nop
08F42D 90                            nop
08F42E 90                            nop
08F42F 90                            nop
08F430 90                            nop
08F431 90                            nop
08F432 90                            nop
08F433 90                            nop
08F434 90                            nop
08F435 90                            nop
08F436 90                            nop
08F437 90                            nop
08F438 90                            nop
08F439 f7 c2 00 20                   test     dx, 0x2000
08F43D 74 0a                         je       0x8f449
08F43F 26 80 47 05 02                add      byte ptr es:[bx + 5], 2
08F444 26 80 47 66 02                add      byte ptr es:[bx + 0x66], 2
08F449 90                            nop
08F44A 90                            nop
08F44B 90                            nop
08F44C 90                            nop
08F44D 90                            nop
08F44E 90                            nop
08F44F 90                            nop
08F450 90                            nop
08F451 90                            nop
08F452 90                            nop
08F453 90                            nop
08F454 90                            nop
08F455 90                            nop
08F456 90                            nop
08F457 f6 c1 08                      test     cl, 8
08F45A 74 18                         je       0x8f474
08F45C c4 5e 06                      les      bx, ptr [bp + 6]
08F45F 26 8a 47 16                   mov      al, byte ptr es:[bx + 0x16]
08F463 0c 08                         or       al, 8
08F465 26 88 47 16                   mov      byte ptr es:[bx + 0x16], al
08F469 26 80 4f 1c 01                or       byte ptr es:[bx + 0x1c], 1
08F46E 90                            nop
08F46F 26 c6 47 0b 12                mov      byte ptr es:[bx + 0xb], 0x12
08F474 f6 c1 10                      test     cl, 0x10
08F477 74 18                         je       0x8f491
08F479 c4 5e 06                      les      bx, ptr [bp + 6]
08F47C 26 c6 47 01 04                mov      byte ptr es:[bx + 1], 4
08F481 26 c6 47 02 65                mov      byte ptr es:[bx + 2], 0x65
08F486 26 80 4f 1c 01                or       byte ptr es:[bx + 0x1c], 1
08F48B 90                            nop
08F48C 26 c6 47 0b 12                mov      byte ptr es:[bx + 0xb], 0x12
```

Additional instructions: **244**. Cumulative packet: **1752** (extended ceiling 1,800).

Return a complete replacement derivation integrating both continuations, not a delta. Do not require the full reviewed function interiors to establish the supplied named cast-to-mutation path; state the composition premise explicitly. Keep constructor P|I and battlefield B&~P calls separate.
