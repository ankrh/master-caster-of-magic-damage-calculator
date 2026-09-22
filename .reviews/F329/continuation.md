# F329 shared evidence continuation

Both independent authors receive the same requested selector joins. The continuation also supplies the exact constructor P-or-I carrier slice and the later battlefield `B & ~P` delta call, because the latter—not the constructor call—is the byte-backed route by which a newly written battle-only Blood Lust bit reaches `BU_Apply_Specials`. Re-adjudicate that distinction from the bytes.

## selector special gates through nonzero-controller class block: `[0x085F55,0x086128)` — 193 instructions; SHA256 `715b9336f85cbd7187e8cce0086c23f2d9ec1cf0d06d3c68cdfdb1375ac65579`

```text
085F55 8b 46 f4                      mov      ax, word ptr [bp - 0xc]
085F58 ba 6e 00                      mov      dx, 0x6e
085F5B f7 ea                         imul     dx
085F5D c4 1e 2a 92                   les      bx, ptr [0x922a]
085F61 03 d8                         add      bx, ax
085F63 26 80 7f 0b 0f                cmp      byte ptr es:[bx + 0xb], 0xf
085F68 7d 5b                         jge      0x85fc5
085F6A 33 ff                         xor      di, di
085F6C b8 96 00                      mov      ax, 0x96
085F6F 50                            push     ax
085F70 b8 01 00                      mov      ax, 1
085F73 50                            push     ax
085F74 b8 45 00                      mov      ax, 0x45
085F77 50                            push     ax
085F78 b8 fc c7                      mov      ax, 0xc7fc
085F7B 50                            push     ax
085F7C 33 c0                         xor      ax, ax
085F7E 50                            push     ax
085F7F b8 40 5b                      mov      ax, 0x5b40
085F82 50                            push     ax
085F83 9a ff 09 50 00                lcall    0x50, 0x9ff
085F88 83 c4 0c                      add      sp, 0xc
085F8B 8b c6                         mov      ax, si
085F8D ba 24 00                      mov      dx, 0x24
085F90 f7 ea                         imul     dx
085F92 8b 16 2c 91                   mov      dx, word ptr [0x912c]
085F96 03 d0                         add      dx, ax
085F98 ff 36 2e 91                   push     word ptr [0x912e]
085F9C 52                            push     dx
085F9D 33 c0                         xor      ax, ax
085F9F 50                            push     ax
085FA0 8d 46 d8                      lea      ax, [bp - 0x28]
085FA3 50                            push     ax
085FA4 9a e1 00 48 00                lcall    0x48, 0xe1
085FA9 83 c4 08                      add      sp, 8
085FAC 8d 46 d8                      lea      ax, [bp - 0x28]
085FAF 50                            push     ax
085FB0 b8 fc c7                      mov      ax, 0xc7fc
085FB3 50                            push     ax
085FB4 9a fe 3b 00 00                lcall    0, 0x3bfe
085FB9 59                            pop      cx
085FBA 59                            pop      cx
085FBB b8 fc c7                      mov      ax, 0xc7fc
085FBE 50                            push     ax
085FBF 9a 2a 00 a8 04                lcall    0x4a8, 0x2a
085FC4 59                            pop      cx
085FC5 83 fe 40                      cmp      si, 0x40
085FC8 75 70                         jne      0x8603a
085FCA 8b 46 f4                      mov      ax, word ptr [bp - 0xc]
085FCD ba 6e 00                      mov      dx, 0x6e
085FD0 f7 ea                         imul     dx
085FD2 c4 1e 2a 92                   les      bx, ptr [0x922a]
085FD6 03 d8                         add      bx, ax
085FD8 26 80 7f 0b 0f                cmp      byte ptr es:[bx + 0xb], 0xf
085FDD 7d 5b                         jge      0x8603a
085FDF 33 ff                         xor      di, di
085FE1 b8 96 00                      mov      ax, 0x96
085FE4 50                            push     ax
085FE5 b8 01 00                      mov      ax, 1
085FE8 50                            push     ax
085FE9 b8 45 00                      mov      ax, 0x45
085FEC 50                            push     ax
085FED b8 fc c7                      mov      ax, 0xc7fc
085FF0 50                            push     ax
085FF1 33 c0                         xor      ax, ax
085FF3 50                            push     ax
085FF4 b8 40 5b                      mov      ax, 0x5b40
085FF7 50                            push     ax
085FF8 9a ff 09 50 00                lcall    0x50, 0x9ff
085FFD 83 c4 0c                      add      sp, 0xc
086000 8b c6                         mov      ax, si
086002 ba 24 00                      mov      dx, 0x24
086005 f7 ea                         imul     dx
086007 8b 16 2c 91                   mov      dx, word ptr [0x912c]
08600B 03 d0                         add      dx, ax
08600D ff 36 2e 91                   push     word ptr [0x912e]
086011 52                            push     dx
086012 33 c0                         xor      ax, ax
086014 50                            push     ax
086015 8d 46 d8                      lea      ax, [bp - 0x28]
086018 50                            push     ax
086019 9a e1 00 48 00                lcall    0x48, 0xe1
08601E 83 c4 08                      add      sp, 8
086021 8d 46 d8                      lea      ax, [bp - 0x28]
086024 50                            push     ax
086025 b8 fc c7                      mov      ax, 0xc7fc
086028 50                            push     ax
086029 9a fe 3b 00 00                lcall    0, 0x3bfe
08602E 59                            pop      cx
08602F 59                            pop      cx
086030 b8 fc c7                      mov      ax, 0xc7fc
086033 50                            push     ax
086034 9a 2a 00 a8 04                lcall    0x4a8, 0x2a
086039 59                            pop      cx
08603A e9 5d 08                      jmp      0x8689a
08603D 83 fe 7a                      cmp      si, 0x7a
086040 74 06                         je       0x86048
086042 81 fe 86 00                   cmp      si, 0x86
086046 75 4c                         jne      0x86094
086048 90                            nop
086049 90                            nop
08604A 90                            nop
08604B 90                            nop
08604C 90                            nop
08604D 8b 46 f4                      mov      ax, word ptr [bp - 0xc]
086050 ba 6e 00                      mov      dx, 0x6e
086053 f7 ea                         imul     dx
086055 c4 1e 2a 92                   les      bx, ptr [0x922a]
086059 03 d8                         add      bx, ax
08605B 26 80 7f 0b 0f                cmp      byte ptr es:[bx + 0xb], 0xf
086060 7d 32                         jge      0x86094
086062 26 80 7f 0b 14                cmp      byte ptr es:[bx + 0xb], 0x14
086067 74 2b                         je       0x86094
086069 33 ff                         xor      di, di
08606B b8 96 00                      mov      ax, 0x96
08606E 50                            push     ax
08606F b8 01 00                      mov      ax, 1
086072 50                            push     ax
086073 b8 46 00                      mov      ax, 0x46
086076 50                            push     ax
086077 b8 fc c7                      mov      ax, 0xc7fc
08607A 50                            push     ax
08607B 33 c0                         xor      ax, ax
08607D 50                            push     ax
08607E b8 40 5b                      mov      ax, 0x5b40
086081 50                            push     ax
086082 9a ff 09 50 00                lcall    0x50, 0x9ff
086087 83 c4 0c                      add      sp, 0xc
08608A b8 fc c7                      mov      ax, 0xc7fc
08608D 50                            push     ax
08608E 9a 2a 00 a8 04                lcall    0x4a8, 0x2a
086093 59                            pop      cx
086094 83 fe 05                      cmp      si, 5
086097 75 41                         jne      0x860da
086099 8b 46 f4                      mov      ax, word ptr [bp - 0xc]
08609C ba 6e 00                      mov      dx, 0x6e
08609F f7 ea                         imul     dx
0860A1 c4 1e 2a 92                   les      bx, ptr [0x922a]
0860A5 03 d8                         add      bx, ax
0860A7 26 f7 47 1c 00 08             test     word ptr es:[bx + 0x1c], 0x800
0860AD 74 2b                         je       0x860da
0860AF 33 ff                         xor      di, di
0860B1 b8 96 00                      mov      ax, 0x96
0860B4 50                            push     ax
0860B5 b8 01 00                      mov      ax, 1
0860B8 50                            push     ax
0860B9 b8 47 00                      mov      ax, 0x47
0860BC 50                            push     ax
0860BD b8 fc c7                      mov      ax, 0xc7fc
0860C0 50                            push     ax
0860C1 33 c0                         xor      ax, ax
0860C3 50                            push     ax
0860C4 b8 40 5b                      mov      ax, 0x5b40
0860C7 50                            push     ax
0860C8 9a ff 09 50 00                lcall    0x50, 0x9ff
0860CD 83 c4 0c                      add      sp, 0xc
0860D0 b8 fc c7                      mov      ax, 0xc7fc
0860D3 50                            push     ax
0860D4 9a 2a 00 a8 04                lcall    0x4a8, 0x2a
0860D9 59                            pop      cx
0860DA 83 fe 51                      cmp      si, 0x51
0860DD 75 49                         jne      0x86128
0860DF 8b 46 f4                      mov      ax, word ptr [bp - 0xc]
0860E2 ba 6e 00                      mov      dx, 0x6e
0860E5 f7 ea                         imul     dx
0860E7 c4 1e 2a 92                   les      bx, ptr [0x922a]
0860EB 03 d8                         add      bx, ax
0860ED 26 8a 47 02                   mov      al, byte ptr es:[bx + 2]
0860F1 98                            cbw
0860F2 bb 0a 00                      mov      bx, 0xa
0860F5 99                            cwd
0860F6 f7 fb                         idiv     bx
0860F8 3d 02 00                      cmp      ax, 2
0860FB 74 2b                         je       0x86128
0860FD 33 ff                         xor      di, di
0860FF b8 96 00                      mov      ax, 0x96
086102 50                            push     ax
086103 b8 01 00                      mov      ax, 1
086106 50                            push     ax
086107 b8 48 00                      mov      ax, 0x48
08610A 50                            push     ax
08610B b8 fc c7                      mov      ax, 0xc7fc
08610E 50                            push     ax
08610F 33 c0                         xor      ax, ax
086111 50                            push     ax
086112 b8 40 5b                      mov      ax, 0x5b40
086115 50                            push     ax
086116 9a ff 09 50 00                lcall    0x50, 0x9ff
08611B 83 c4 0c                      add      sp, 0xc
08611E b8 fc c7                      mov      ax, 0xc7fc
086121 50                            push     ax
086122 9a 2a 00 a8 04                lcall    0x4a8, 0x2a
086127 59                            pop      cx
```

## zero-controller continuation into class gate: `[0x086356,0x0863C5)` — 40 instructions; SHA256 `64f3bd783dc0578df8c1105a46685b965c1abb8a091c296b079c26f1e0b50510`

```text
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
```

## class-gate continuation into collision test: `[0x0863F5,0x086468)` — 47 instructions; SHA256 `b711bddf6afccf1d14c47ca8ada636700366d84bcd1f2c413081d0b8650f62db`

```text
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

## no-collision special gates and validity join: `[0x0864E9,0x08675C)` — 250 instructions; SHA256 `034bb6c258fac1bb8bcbf4ac2e519b29ad7eb7b983922f7587b28752a26ad8ae`

```text
0864E9 8b 46 f4                      mov      ax, word ptr [bp - 0xc]
0864EC ba 6e 00                      mov      dx, 0x6e
0864EF f7 ea                         imul     dx
0864F1 c4 1e 2a 92                   les      bx, ptr [0x922a]
0864F5 03 d8                         add      bx, ax
0864F7 26 f6 47 1a 08                test     byte ptr es:[bx + 0x1a], 8
0864FC 74 2b                         je       0x86529
0864FE 33 ff                         xor      di, di
086500 b8 96 00                      mov      ax, 0x96
086503 50                            push     ax
086504 b8 01 00                      mov      ax, 1
086507 50                            push     ax
086508 b8 57 00                      mov      ax, 0x57
08650B 50                            push     ax
08650C b8 fc c7                      mov      ax, 0xc7fc
08650F 50                            push     ax
086510 33 c0                         xor      ax, ax
086512 50                            push     ax
086513 b8 8f 5b                      mov      ax, 0x5b8f
086516 50                            push     ax
086517 9a ff 09 50 00                lcall    0x50, 0x9ff
08651C 83 c4 0c                      add      sp, 0xc
08651F b8 fc c7                      mov      ax, 0xc7fc
086522 50                            push     ax
086523 9a 2a 00 a8 04                lcall    0x4a8, 0x2a
086528 59                            pop      cx
086529 81 fe a4 00                   cmp      si, 0xa4
08652D 75 40                         jne      0x8656f
08652F 8b 46 f4                      mov      ax, word ptr [bp - 0xc]
086532 ba 6e 00                      mov      dx, 0x6e
086535 f7 ea                         imul     dx
086537 c4 1e 2a 92                   les      bx, ptr [0x922a]
08653B 03 d8                         add      bx, ax
08653D 26 f6 47 1a 20                test     byte ptr es:[bx + 0x1a], 0x20
086542 74 2b                         je       0x8656f
086544 33 ff                         xor      di, di
086546 b8 96 00                      mov      ax, 0x96
086549 50                            push     ax
08654A b8 01 00                      mov      ax, 1
08654D 50                            push     ax
08654E b8 57 00                      mov      ax, 0x57
086551 50                            push     ax
086552 b8 fc c7                      mov      ax, 0xc7fc
086555 50                            push     ax
086556 33 c0                         xor      ax, ax
086558 50                            push     ax
086559 b8 8f 5b                      mov      ax, 0x5b8f
08655C 50                            push     ax
08655D 9a ff 09 50 00                lcall    0x50, 0x9ff
086562 83 c4 0c                      add      sp, 0xc
086565 b8 fc c7                      mov      ax, 0xc7fc
086568 50                            push     ax
086569 9a 2a 00 a8 04                lcall    0x4a8, 0x2a
08656E 59                            pop      cx
08656F 81 fe 83 00                   cmp      si, 0x83
086573 75 41                         jne      0x865b6
086575 8b 46 f4                      mov      ax, word ptr [bp - 0xc]
086578 ba 6e 00                      mov      dx, 0x6e
08657B f7 ea                         imul     dx
08657D c4 1e 2a 92                   les      bx, ptr [0x922a]
086581 03 d8                         add      bx, ax
086583 26 f7 47 18 08 00             test     word ptr es:[bx + 0x18], 8
086589 74 2b                         je       0x865b6
08658B 33 ff                         xor      di, di
08658D b8 96 00                      mov      ax, 0x96
086590 50                            push     ax
086591 b8 01 00                      mov      ax, 1
086594 50                            push     ax
086595 b8 57 00                      mov      ax, 0x57
086598 50                            push     ax
086599 b8 fc c7                      mov      ax, 0xc7fc
08659C 50                            push     ax
08659D 33 c0                         xor      ax, ax
08659F 50                            push     ax
0865A0 b8 8f 5b                      mov      ax, 0x5b8f
0865A3 50                            push     ax
0865A4 9a ff 09 50 00                lcall    0x50, 0x9ff
0865A9 83 c4 0c                      add      sp, 0xc
0865AC b8 fc c7                      mov      ax, 0xc7fc
0865AF 50                            push     ax
0865B0 9a 2a 00 a8 04                lcall    0x4a8, 0x2a
0865B5 59                            pop      cx
0865B6 83 fe 45                      cmp      si, 0x45
0865B9 75 41                         jne      0x865fc
0865BB 8b 46 f4                      mov      ax, word ptr [bp - 0xc]
0865BE ba 6e 00                      mov      dx, 0x6e
0865C1 f7 ea                         imul     dx
0865C3 c4 1e 2a 92                   les      bx, ptr [0x922a]
0865C7 03 d8                         add      bx, ax
0865C9 26 f7 47 18 20 00             test     word ptr es:[bx + 0x18], 0x20
0865CF 74 2b                         je       0x865fc
0865D1 33 ff                         xor      di, di
0865D3 b8 96 00                      mov      ax, 0x96
0865D6 50                            push     ax
0865D7 b8 01 00                      mov      ax, 1
0865DA 50                            push     ax
0865DB b8 57 00                      mov      ax, 0x57
0865DE 50                            push     ax
0865DF b8 fc c7                      mov      ax, 0xc7fc
0865E2 50                            push     ax
0865E3 33 c0                         xor      ax, ax
0865E5 50                            push     ax
0865E6 b8 8f 5b                      mov      ax, 0x5b8f
0865E9 50                            push     ax
0865EA 9a ff 09 50 00                lcall    0x50, 0x9ff
0865EF 83 c4 0c                      add      sp, 0xc
0865F2 b8 fc c7                      mov      ax, 0xc7fc
0865F5 50                            push     ax
0865F6 9a 2a 00 a8 04                lcall    0x4a8, 0x2a
0865FB 59                            pop      cx
0865FC 81 fe 8a 00                   cmp      si, 0x8a
086600 75 41                         jne      0x86643
086602 8b 46 f4                      mov      ax, word ptr [bp - 0xc]
086605 ba 6e 00                      mov      dx, 0x6e
086608 f7 ea                         imul     dx
08660A c4 1e 2a 92                   les      bx, ptr [0x922a]
08660E 03 d8                         add      bx, ax
086610 26 f7 47 1c 04 00             test     word ptr es:[bx + 0x1c], 4
086616 74 2b                         je       0x86643
086618 33 ff                         xor      di, di
08661A b8 96 00                      mov      ax, 0x96
08661D 50                            push     ax
08661E b8 01 00                      mov      ax, 1
086621 50                            push     ax
086622 b8 57 00                      mov      ax, 0x57
086625 50                            push     ax
086626 b8 fc c7                      mov      ax, 0xc7fc
086629 50                            push     ax
08662A 33 c0                         xor      ax, ax
08662C 50                            push     ax
08662D b8 8f 5b                      mov      ax, 0x5b8f
086630 50                            push     ax
086631 9a ff 09 50 00                lcall    0x50, 0x9ff
086636 83 c4 0c                      add      sp, 0xc
086639 b8 fc c7                      mov      ax, 0xc7fc
08663C 50                            push     ax
08663D 9a 2a 00 a8 04                lcall    0x4a8, 0x2a
086642 59                            pop      cx
086643 83 fe 3e                      cmp      si, 0x3e
086646 75 41                         jne      0x86689
086648 8b 46 f4                      mov      ax, word ptr [bp - 0xc]
08664B ba 6e 00                      mov      dx, 0x6e
08664E f7 ea                         imul     dx
086650 c4 1e 2a 92                   les      bx, ptr [0x922a]
086654 03 d8                         add      bx, ax
086656 26 f7 47 1c 40 00             test     word ptr es:[bx + 0x1c], 0x40
08665C 74 2b                         je       0x86689
08665E 33 ff                         xor      di, di
086660 b8 96 00                      mov      ax, 0x96
086663 50                            push     ax
086664 b8 01 00                      mov      ax, 1
086667 50                            push     ax
086668 b8 57 00                      mov      ax, 0x57
08666B 50                            push     ax
08666C b8 fc c7                      mov      ax, 0xc7fc
08666F 50                            push     ax
086670 33 c0                         xor      ax, ax
086672 50                            push     ax
086673 b8 8f 5b                      mov      ax, 0x5b8f
086676 50                            push     ax
086677 9a ff 09 50 00                lcall    0x50, 0x9ff
08667C 83 c4 0c                      add      sp, 0xc
08667F b8 fc c7                      mov      ax, 0xc7fc
086682 50                            push     ax
086683 9a 2a 00 a8 04                lcall    0x4a8, 0x2a
086688 59                            pop      cx
086689 81 fe a8 00                   cmp      si, 0xa8
08668D 75 41                         jne      0x866d0
08668F 8b 46 f4                      mov      ax, word ptr [bp - 0xc]
086692 ba 6e 00                      mov      dx, 0x6e
086695 f7 ea                         imul     dx
086697 c4 1e 2a 92                   les      bx, ptr [0x922a]
08669B 03 d8                         add      bx, ax
08669D 26 f7 47 1c 00 08             test     word ptr es:[bx + 0x1c], 0x800
0866A3 74 2b                         je       0x866d0
0866A5 33 ff                         xor      di, di
0866A7 b8 96 00                      mov      ax, 0x96
0866AA 50                            push     ax
0866AB b8 01 00                      mov      ax, 1
0866AE 50                            push     ax
0866AF b8 57 00                      mov      ax, 0x57
0866B2 50                            push     ax
0866B3 b8 fc c7                      mov      ax, 0xc7fc
0866B6 50                            push     ax
0866B7 33 c0                         xor      ax, ax
0866B9 50                            push     ax
0866BA b8 8f 5b                      mov      ax, 0x5b8f
0866BD 50                            push     ax
0866BE 9a ff 09 50 00                lcall    0x50, 0x9ff
0866C3 83 c4 0c                      add      sp, 0xc
0866C6 b8 fc c7                      mov      ax, 0xc7fc
0866C9 50                            push     ax
0866CA 9a 2a 00 a8 04                lcall    0x4a8, 0x2a
0866CF 59                            pop      cx
0866D0 83 fe 3f                      cmp      si, 0x3f
0866D3 75 41                         jne      0x86716
0866D5 8b 46 f4                      mov      ax, word ptr [bp - 0xc]
0866D8 ba 6e 00                      mov      dx, 0x6e
0866DB f7 ea                         imul     dx
0866DD c4 1e 2a 92                   les      bx, ptr [0x922a]
0866E1 03 d8                         add      bx, ax
0866E3 26 f7 47 1c 00 10             test     word ptr es:[bx + 0x1c], 0x1000
0866E9 74 2b                         je       0x86716
0866EB 33 ff                         xor      di, di
0866ED b8 96 00                      mov      ax, 0x96
0866F0 50                            push     ax
0866F1 b8 01 00                      mov      ax, 1
0866F4 50                            push     ax
0866F5 b8 57 00                      mov      ax, 0x57
0866F8 50                            push     ax
0866F9 b8 fc c7                      mov      ax, 0xc7fc
0866FC 50                            push     ax
0866FD 33 c0                         xor      ax, ax
0866FF 50                            push     ax
086700 b8 8f 5b                      mov      ax, 0x5b8f
086703 50                            push     ax
086704 9a ff 09 50 00                lcall    0x50, 0x9ff
086709 83 c4 0c                      add      sp, 0xc
08670C b8 fc c7                      mov      ax, 0xc7fc
08670F 50                            push     ax
086710 9a 2a 00 a8 04                lcall    0x4a8, 0x2a
086715 59                            pop      cx
086716 83 fe 1f                      cmp      si, 0x1f
086719 75 41                         jne      0x8675c
08671B 8b 46 f4                      mov      ax, word ptr [bp - 0xc]
08671E ba 6e 00                      mov      dx, 0x6e
086721 f7 ea                         imul     dx
086723 c4 1e 2a 92                   les      bx, ptr [0x922a]
086727 03 d8                         add      bx, ax
086729 26 f7 47 1c 00 20             test     word ptr es:[bx + 0x1c], 0x2000
08672F 74 2b                         je       0x8675c
086731 33 ff                         xor      di, di
086733 b8 96 00                      mov      ax, 0x96
086736 50                            push     ax
086737 b8 01 00                      mov      ax, 1
08673A 50                            push     ax
08673B b8 57 00                      mov      ax, 0x57
08673E 50                            push     ax
08673F b8 fc c7                      mov      ax, 0xc7fc
086742 50                            push     ax
086743 33 c0                         xor      ax, ax
086745 50                            push     ax
086746 b8 8f 5b                      mov      ax, 0x5b8f
086749 50                            push     ax
08674A 9a ff 09 50 00                lcall    0x50, 0x9ff
08674F 83 c4 0c                      add      sp, 0xc
086752 b8 fc c7                      mov      ax, 0xc7fc
086755 50                            push     ax
086756 9a 2a 00 a8 04                lcall    0x4a8, 0x2a
08675B 59                            pop      cx
```

## constructor persistent-or-item enchantment locals: `[0x08EFEF,0x08F00E)` — 9 instructions; SHA256 `6bc09e14030c36e9af7d20feed37632cd3d2576feb7a668acfad535b08c23f49`

```text
08EFEF 26 8b 47 1a                   mov      ax, word ptr es:[bx + 0x1a]
08EFF3 26 8b 57 18                   mov      dx, word ptr es:[bx + 0x18]
08EFF7 c4 5e 06                      les      bx, ptr [bp + 6]
08EFFA 26 80 67 2c 7f                and      byte ptr es:[bx + 0x2c], 0x7f
08EFFF 90                            nop
08F000 26 0b 57 2c                   or       dx, word ptr es:[bx + 0x2c]
08F004 26 0b 47 2e                   or       ax, word ptr es:[bx + 0x2e]
08F008 89 46 fc                      mov      word ptr [bp - 4], ax
08F00B 89 56 fa                      mov      word ptr [bp - 6], dx
```

## battlefield delta and second BU_Apply_Specials call: `[0x0906F4,0x090749)` — 29 instructions; SHA256 `0da85ea28b5b8ebd8954579520f3f9e2f0978940e9eea05090a7ad039b6f6457`

```text
0906F4 26 8b 47 30                   mov      ax, word ptr es:[bx + 0x30]
0906F8 b1 05                         mov      cl, 5
0906FA d3 e0                         shl      ax, cl
0906FC c4 1e c2 9e                   les      bx, ptr [0x9ec2]
090700 03 d8                         add      bx, ax
090702 26 8b 47 1a                   mov      ax, word ptr es:[bx + 0x1a]
090706 26 8b 57 18                   mov      dx, word ptr es:[bx + 0x18]
09070A 89 46 fc                      mov      word ptr [bp - 4], ax
09070D 89 56 fa                      mov      word ptr [bp - 6], dx
090710 c4 5e 06                      les      bx, ptr [bp + 6]
090713 8b 46 fc                      mov      ax, word ptr [bp - 4]
090716 8b 56 fa                      mov      dx, word ptr [bp - 6]
090719 26 33 57 3a                   xor      dx, word ptr es:[bx + 0x3a]
09071D 26 33 47 3c                   xor      ax, word ptr es:[bx + 0x3c]
090721 c4 5e 06                      les      bx, ptr [bp + 6]
090724 26 23 57 3a                   and      dx, word ptr es:[bx + 0x3a]
090728 26 23 47 3c                   and      ax, word ptr es:[bx + 0x3c]
09072C 89 46 fc                      mov      word ptr [bp - 4], ax
09072F 89 56 fa                      mov      word ptr [bp - 6], dx
090732 90                            nop
090733 33 c0                         xor      ax, ax
090735 50                            push     ax
090736 ff 76 fc                      push     word ptr [bp - 4]
090739 ff 76 fa                      push     word ptr [bp - 6]
09073C ff 76 08                      push     word ptr [bp + 8]
09073F ff 76 06                      push     word ptr [bp + 6]
090742 0e                            push     cs
090743 e8 ca eb                      call     0x8f310
090746 83 c4 0a                      add      sp, 0xa
```

## BU_Apply_Specials argument loads: `[0x08F310,0x08F320)` — 7 instructions; SHA256 `f6e185931903e3b249c20860f443bd19d9fec7298efa74b804ce0528da667fe4`

```text
08F310 55                            push     bp
08F311 8b ec                         mov      bp, sp
08F313 56                            push     si
08F314 8a 4e 0e                      mov      cl, byte ptr [bp + 0xe]
08F317 c4 5e 06                      les      bx, ptr [bp + 6]
08F31A 8b 46 0c                      mov      ax, word ptr [bp + 0xc]
08F31D 8b 56 0a                      mov      dx, word ptr [bp + 0xa]
```

Additional instructions: **575**. Cumulative packet: **1508** (extended ceiling 1,800).

Return a complete replacement derivation integrating this evidence, not a delta. Preserve the original ledger and add these extents. Distinguish constructor P|I from battlefield B&~P, and distinguish the proved Create Outpost clear from any unproved Blood Lust-flag clear.
