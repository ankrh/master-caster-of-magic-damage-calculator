# F313.D shared evidence continuation

Supplied identically to both derivation authors in answer to the initial evidence requests. Same frozen binaries and conventions as `packet.md`; reproduce with `python .reviews/F313/extract_continuation.py`.

Supplied: the MoM 1.31 and CP 1.60 resolver entry through its class-table jump (CoM 1's counterpart is the quoted F326 boundary), and the selector class-1 target-type producer in all builds. The resolver class dispatch `jmp cs:[bx+0x2C41]` with `bx = class*2` reads CS offset `0x2C43` for class 1, which is file `0x82F73` under the quoted CS base `0x80330`; the table word there is in `packet.md`.

Not supplied: the selector path `0x85C70..0x862F9` (about 640-700 instructions per build, beyond the 1,800-instruction ceiling together with the packet); the callers of the resolver (the provenance of resolver argument `[bp+0x12]`); the DGROUP strings at `DS:5B21..5B5F`; the bodies of `0x85B59` and `0010:002C`. Those remain unresolved/opaque; the P1.3 boundary quotes stand for the selector path.

## mom131 — resolver prologue, argument loads, body and class-table dispatch: `[0x081DBE,0x081F6F)` — 163 instructions; SHA256 `fad9911480204b70992cc43cc1318456b2322d2904e200565af05a408f9395e8`

```text
081DBE 55                            push     bp
081DBF 8b ec                         mov      bp, sp
081DC1 83 ec 18                      sub      sp, 0x18
081DC4 56                            push     si
081DC5 57                            push     di
081DC6 8b 7e 06                      mov      di, word ptr [bp + 6]
081DC9 8b 76 08                      mov      si, word ptr [bp + 8]
081DCC 83 7e 0a 14                   cmp      word ptr [bp + 0xa], 0x14
081DD0 7c 08                         jl       0x81dda
081DD2 8b 46 0a                      mov      ax, word ptr [bp + 0xa]
081DD5 05 ec ff                      add      ax, 0xffec
081DD8 eb 13                         jmp      0x81ded
081DDA 8b 46 0a                      mov      ax, word ptr [bp + 0xa]
081DDD ba 6e 00                      mov      dx, 0x6e
081DE0 f7 ea                         imul     dx
081DE2 c4 1e 2a 92                   les      bx, ptr [0x922a]
081DE6 03 d8                         add      bx, ax
081DE8 26 8a 47 35                   mov      al, byte ptr es:[bx + 0x35]
081DEC 98                            cbw
081DED 89 46 fa                      mov      word ptr [bp - 6], ax
081DF0 8b c6                         mov      ax, si
081DF2 ba 6e 00                      mov      dx, 0x6e
081DF5 f7 ea                         imul     dx
081DF7 c4 1e 2a 92                   les      bx, ptr [0x922a]
081DFB 03 d8                         add      bx, ax
081DFD 26 8b 47 30                   mov      ax, word ptr es:[bx + 0x30]
081E01 b1 05                         mov      cl, 5
081E03 d3 e0                         shl      ax, cl
081E05 c4 1e c2 9e                   les      bx, ptr [0x9ec2]
081E09 03 d8                         add      bx, ax
081E0B 26 8b 47 1a                   mov      ax, word ptr es:[bx + 0x1a]
081E0F 26 8b 57 18                   mov      dx, word ptr es:[bx + 0x18]
081E13 50                            push     ax
081E14 8b 46 fc                      mov      ax, word ptr [bp - 4]
081E17 bb 6e 00                      mov      bx, 0x6e
081E1A 52                            push     dx
081E1B f7 eb                         imul     bx
081E1D c4 1e 2a 92                   les      bx, ptr [0x922a]
081E21 03 d8                         add      bx, ax
081E23 58                            pop      ax
081E24 26 0b 47 3a                   or       ax, word ptr es:[bx + 0x3a]
081E28 5a                            pop      dx
081E29 26 0b 57 3c                   or       dx, word ptr es:[bx + 0x3c]
081E2D 50                            push     ax
081E2E 8b 46 fc                      mov      ax, word ptr [bp - 4]
081E31 bb 6e 00                      mov      bx, 0x6e
081E34 52                            push     dx
081E35 f7 eb                         imul     bx
081E37 c4 1e 2a 92                   les      bx, ptr [0x922a]
081E3B 03 d8                         add      bx, ax
081E3D 58                            pop      ax
081E3E 5a                            pop      dx
081E3F 26 0b 57 2c                   or       dx, word ptr es:[bx + 0x2c]
081E43 26 0b 47 2e                   or       ax, word ptr es:[bx + 0x2e]
081E47 89 46 f4                      mov      word ptr [bp - 0xc], ax
081E4A 89 56 f2                      mov      word ptr [bp - 0xe], dx
081E4D 57                            push     di
081E4E 9a 20 00 80 03                lcall    0x380, 0x20
081E53 59                            pop      cx
081E54 89 46 f6                      mov      word ptr [bp - 0xa], ax
081E57 83 7e 0a 13                   cmp      word ptr [bp + 0xa], 0x13
081E5B 7c 03                         jl       0x81e60
081E5D e9 ce 00                      jmp      0x81f2e
081E60 8b 46 0a                      mov      ax, word ptr [bp + 0xa]
081E63 ba 6e 00                      mov      dx, 0x6e
081E66 f7 ea                         imul     dx
081E68 c4 1e 2a 92                   les      bx, ptr [0x922a]
081E6C 03 d8                         add      bx, ax
081E6E 26 8b 47 30                   mov      ax, word ptr es:[bx + 0x30]
081E72 b1 05                         mov      cl, 5
081E74 d3 e0                         shl      ax, cl
081E76 c4 1e c2 9e                   les      bx, ptr [0x9ec2]
081E7A 03 d8                         add      bx, ax
081E7C 26 80 7f 06 ff                cmp      byte ptr es:[bx + 6], 0xff
081E81 7f 03                         jg       0x81e86
081E83 e9 a8 00                      jmp      0x81f2e
081E86 c7 46 fc 00 00                mov      word ptr [bp - 4], 0
081E8B e9 97 00                      jmp      0x81f25
081E8E 8b 46 0a                      mov      ax, word ptr [bp + 0xa]
081E91 ba 6e 00                      mov      dx, 0x6e
081E94 f7 ea                         imul     dx
081E96 c4 1e 2a 92                   les      bx, ptr [0x922a]
081E9A 03 d8                         add      bx, ax
081E9C 26 8b 47 30                   mov      ax, word ptr es:[bx + 0x30]
081EA0 b1 05                         mov      cl, 5
081EA2 d3 e0                         shl      ax, cl
081EA4 c4 1e c2 9e                   les      bx, ptr [0x9ec2]
081EA8 03 d8                         add      bx, ax
081EAA 26 8a 47 06                   mov      al, byte ptr es:[bx + 6]
081EAE 98                            cbw
081EAF ba 1c 00                      mov      dx, 0x1c
081EB2 f7 ea                         imul     dx
081EB4 50                            push     ax
081EB5 8b 46 fa                      mov      ax, word ptr [bp - 6]
081EB8 ba c8 04                      mov      dx, 0x4c8
081EBB f7 ea                         imul     dx
081EBD 5a                            pop      dx
081EBE 03 c2                         add      ax, dx
081EC0 8b 56 fc                      mov      dx, word ptr [bp - 4]
081EC3 d1 e2                         shl      dx, 1
081EC5 03 c2                         add      ax, dx
081EC7 8b d8                         mov      bx, ax
081EC9 83 bf 50 9f ff                cmp      word ptr [bx - 0x60b0], -1
081ECE 7e 52                         jle      0x81f22
081ED0 8b 46 0a                      mov      ax, word ptr [bp + 0xa]
081ED3 ba 6e 00                      mov      dx, 0x6e
081ED6 f7 ea                         imul     dx
081ED8 c4 1e 2a 92                   les      bx, ptr [0x922a]
081EDC 03 d8                         add      bx, ax
081EDE 26 8b 47 30                   mov      ax, word ptr es:[bx + 0x30]
081EE2 b1 05                         mov      cl, 5
081EE4 d3 e0                         shl      ax, cl
081EE6 c4 1e c2 9e                   les      bx, ptr [0x9ec2]
081EEA 03 d8                         add      bx, ax
081EEC 26 8a 47 06                   mov      al, byte ptr es:[bx + 6]
081EF0 98                            cbw
081EF1 ba 1c 00                      mov      dx, 0x1c
081EF4 f7 ea                         imul     dx
081EF6 50                            push     ax
081EF7 8b 46 fa                      mov      ax, word ptr [bp - 6]
081EFA ba c8 04                      mov      dx, 0x4c8
081EFD f7 ea                         imul     dx
081EFF 5a                            pop      dx
081F00 03 c2                         add      ax, dx
081F02 8b 56 fc                      mov      dx, word ptr [bp - 4]
081F05 d1 e2                         shl      dx, 1
081F07 03 c2                         add      ax, dx
081F09 8b d8                         mov      bx, ax
081F0B 8b 87 50 9f                   mov      ax, word ptr [bx - 0x60b0]
081F0F ba 32 00                      mov      dx, 0x32
081F12 f7 ea                         imul     dx
081F14 c4 1e 36 91                   les      bx, ptr [0x9136]
081F18 03 d8                         add      bx, ax
081F1A 26 8a 47 2a                   mov      al, byte ptr es:[bx + 0x2a]
081F1E 98                            cbw
081F1F 29 46 f6                      sub      word ptr [bp - 0xa], ax
081F22 ff 46 fc                      inc      word ptr [bp - 4]
081F25 83 7e fc 03                   cmp      word ptr [bp - 4], 3
081F29 7d 03                         jge      0x81f2e
081F2B e9 60 ff                      jmp      0x81e8e
081F2E c7 46 fc 00 00                mov      word ptr [bp - 4], 0
081F33 eb 11                         jmp      0x81f46
081F35 8b 5e fc                      mov      bx, word ptr [bp - 4]
081F38 d1 e3                         shl      bx, 1
081F3A 8d 46 ec                      lea      ax, [bp - 0x14]
081F3D 03 d8                         add      bx, ax
081F3F c7 07 00 00                   mov      word ptr [bx], 0
081F43 ff 46 fc                      inc      word ptr [bp - 4]
081F46 83 7e fc 03                   cmp      word ptr [bp - 4], 3
081F4A 7c e9                         jl       0x81f35
081F4C 8b c7                         mov      ax, di
081F4E ba 24 00                      mov      dx, 0x24
081F51 f7 ea                         imul     dx
081F53 c4 1e 2c 91                   les      bx, ptr [0x912c]
081F57 03 d8                         add      bx, ax
081F59 26 8a 47 15                   mov      al, byte ptr es:[bx + 0x15]
081F5D 98                            cbw
081F5E 8b d8                         mov      bx, ax
081F60 83 fb 17                      cmp      bx, 0x17
081F63 76 03                         jbe      0x81f68
081F65 e9 f9 0f                      jmp      0x82f61
081F68 d1 e3                         shl      bx, 1
081F6A 2e ff a7 41 2c                jmp      word ptr cs:[bx + 0x2c41]
```

## mom131 — selector class-1 producer entry and shared tail: `[0x085C67,0x085C70)` — 2 instructions; SHA256 `9155c3e956603c34286928edfc034e42864281dd4831f2f3796a7f785b6263da`

```text
085C67 c7 06 a6 c8 14 00             mov      word ptr [0xc8a6], 0x14
085C6D e9 9e 00                      jmp      0x85d0e
```

## mom160 — resolver prologue, argument loads, body and class-table dispatch: `[0x081DBE,0x081F6F)` — 166 instructions; SHA256 `987589fd23318f8e86f3acd0e3e43021ed14f6e3b59f1205b398935b0008b4b5`

```text
081DBE 55                            push     bp
081DBF 8b ec                         mov      bp, sp
081DC1 83 ec 18                      sub      sp, 0x18
081DC4 56                            push     si
081DC5 57                            push     di
081DC6 8b 7e 06                      mov      di, word ptr [bp + 6]
081DC9 8b 76 08                      mov      si, word ptr [bp + 8]
081DCC 83 7e 0a 14                   cmp      word ptr [bp + 0xa], 0x14
081DD0 7c 08                         jl       0x81dda
081DD2 8b 46 0a                      mov      ax, word ptr [bp + 0xa]
081DD5 05 ec ff                      add      ax, 0xffec
081DD8 eb 13                         jmp      0x81ded
081DDA 8b 46 0a                      mov      ax, word ptr [bp + 0xa]
081DDD ba 6e 00                      mov      dx, 0x6e
081DE0 f7 ea                         imul     dx
081DE2 c4 1e 2a 92                   les      bx, ptr [0x922a]
081DE6 03 d8                         add      bx, ax
081DE8 26 8a 47 35                   mov      al, byte ptr es:[bx + 0x35]
081DEC 98                            cbw
081DED 89 46 fa                      mov      word ptr [bp - 6], ax
081DF0 8b c6                         mov      ax, si
081DF2 ba 6e 00                      mov      dx, 0x6e
081DF5 f7 ea                         imul     dx
081DF7 c4 1e 2a 92                   les      bx, ptr [0x922a]
081DFB 03 d8                         add      bx, ax
081DFD 26 8b 47 30                   mov      ax, word ptr es:[bx + 0x30]
081E01 b1 05                         mov      cl, 5
081E03 d3 e0                         shl      ax, cl
081E05 c4 1e c2 9e                   les      bx, ptr [0x9ec2]
081E09 03 d8                         add      bx, ax
081E0B 26 8b 47 1a                   mov      ax, word ptr es:[bx + 0x1a]
081E0F 26 8b 57 18                   mov      dx, word ptr es:[bx + 0x18]
081E13 50                            push     ax
081E14 8b c6                         mov      ax, si
081E16 90                            nop
081E17 bb 6e 00                      mov      bx, 0x6e
081E1A 52                            push     dx
081E1B f7 eb                         imul     bx
081E1D c4 1e 2a 92                   les      bx, ptr [0x922a]
081E21 03 d8                         add      bx, ax
081E23 58                            pop      ax
081E24 26 0b 47 3a                   or       ax, word ptr es:[bx + 0x3a]
081E28 5a                            pop      dx
081E29 26 0b 57 3c                   or       dx, word ptr es:[bx + 0x3c]
081E2D 50                            push     ax
081E2E 8b c6                         mov      ax, si
081E30 90                            nop
081E31 bb 6e 00                      mov      bx, 0x6e
081E34 52                            push     dx
081E35 f7 eb                         imul     bx
081E37 c4 1e 2a 92                   les      bx, ptr [0x922a]
081E3B 03 d8                         add      bx, ax
081E3D 58                            pop      ax
081E3E 5a                            pop      dx
081E3F 26 0b 57 2c                   or       dx, word ptr es:[bx + 0x2c]
081E43 26 0b 47 2e                   or       ax, word ptr es:[bx + 0x2e]
081E47 89 46 f4                      mov      word ptr [bp - 0xc], ax
081E4A 89 56 f2                      mov      word ptr [bp - 0xe], dx
081E4D 57                            push     di
081E4E 9a 20 00 80 03                lcall    0x380, 0x20
081E53 59                            pop      cx
081E54 89 46 f6                      mov      word ptr [bp - 0xa], ax
081E57 83 7e 0a 13                   cmp      word ptr [bp + 0xa], 0x13
081E5B 7c 03                         jl       0x81e60
081E5D e9 ce 00                      jmp      0x81f2e
081E60 8b 46 0a                      mov      ax, word ptr [bp + 0xa]
081E63 ba 6e 00                      mov      dx, 0x6e
081E66 f7 ea                         imul     dx
081E68 c4 1e 2a 92                   les      bx, ptr [0x922a]
081E6C 03 d8                         add      bx, ax
081E6E 26 8b 47 30                   mov      ax, word ptr es:[bx + 0x30]
081E72 b1 05                         mov      cl, 5
081E74 d3 e0                         shl      ax, cl
081E76 c4 1e c2 9e                   les      bx, ptr [0x9ec2]
081E7A 03 d8                         add      bx, ax
081E7C 26 8a 47 06                   mov      al, byte ptr es:[bx + 6]
081E80 08 c0                         or       al, al
081E82 0f 8c a8 00                   jl       0x81f2e
081E86 c7 46 fc 00 00                mov      word ptr [bp - 4], 0
081E8B 98                            cbw
081E8C 6b c0 1c                      imul     ax, ax, 0x1c
081E8F 26 8a 57 03                   mov      dl, byte ptr es:[bx + 3]
081E93 30 f6                         xor      dh, dh
081E95 69 d2 c8 04                   imul     dx, dx, 0x4c8
081E99 01 c2                         add      dx, ax
081E9B 8b 5e fc                      mov      bx, word ptr [bp - 4]
081E9E d1 e3                         shl      bx, 1
081EA0 01 d3                         add      bx, dx
081EA2 8b 87 50 9f                   mov      ax, word ptr [bx - 0x60b0]
081EA6 0b c0                         or       ax, ax
081EA8 7c 78                         jl       0x81f22
081EAA 6b c0 32                      imul     ax, ax, 0x32
081EAD eb 65                         jmp      0x81f14
081EAF ba 1c 00                      mov      dx, 0x1c
081EB2 f7 ea                         imul     dx
081EB4 50                            push     ax
081EB5 8b 46 fa                      mov      ax, word ptr [bp - 6]
081EB8 ba c8 04                      mov      dx, 0x4c8
081EBB f7 ea                         imul     dx
081EBD 5a                            pop      dx
081EBE 03 c2                         add      ax, dx
081EC0 8b 56 fc                      mov      dx, word ptr [bp - 4]
081EC3 d1 e2                         shl      dx, 1
081EC5 03 c2                         add      ax, dx
081EC7 8b d8                         mov      bx, ax
081EC9 83 bf 50 9f ff                cmp      word ptr [bx - 0x60b0], -1
081ECE 7e 52                         jle      0x81f22
081ED0 8b 46 0a                      mov      ax, word ptr [bp + 0xa]
081ED3 ba 6e 00                      mov      dx, 0x6e
081ED6 f7 ea                         imul     dx
081ED8 c4 1e 2a 92                   les      bx, ptr [0x922a]
081EDC 03 d8                         add      bx, ax
081EDE 26 8b 47 30                   mov      ax, word ptr es:[bx + 0x30]
081EE2 b1 05                         mov      cl, 5
081EE4 d3 e0                         shl      ax, cl
081EE6 c4 1e c2 9e                   les      bx, ptr [0x9ec2]
081EEA 03 d8                         add      bx, ax
081EEC 26 8a 47 06                   mov      al, byte ptr es:[bx + 6]
081EF0 98                            cbw
081EF1 ba 1c 00                      mov      dx, 0x1c
081EF4 f7 ea                         imul     dx
081EF6 50                            push     ax
081EF7 8b 46 fa                      mov      ax, word ptr [bp - 6]
081EFA ba c8 04                      mov      dx, 0x4c8
081EFD f7 ea                         imul     dx
081EFF 5a                            pop      dx
081F00 03 c2                         add      ax, dx
081F02 8b 56 fc                      mov      dx, word ptr [bp - 4]
081F05 d1 e2                         shl      dx, 1
081F07 03 c2                         add      ax, dx
081F09 8b d8                         mov      bx, ax
081F0B 8b 87 50 9f                   mov      ax, word ptr [bx - 0x60b0]
081F0F ba 32 00                      mov      dx, 0x32
081F12 f7 ea                         imul     dx
081F14 c4 1e 36 91                   les      bx, ptr [0x9136]
081F18 03 d8                         add      bx, ax
081F1A 26 8a 47 2a                   mov      al, byte ptr es:[bx + 0x2a]
081F1E 98                            cbw
081F1F 29 46 f6                      sub      word ptr [bp - 0xa], ax
081F22 ff 46 fc                      inc      word ptr [bp - 4]
081F25 83 7e fc 03                   cmp      word ptr [bp - 4], 3
081F29 7d 03                         jge      0x81f2e
081F2B e9 6d ff                      jmp      0x81e9b
081F2E c7 46 fc 00 00                mov      word ptr [bp - 4], 0
081F33 eb 11                         jmp      0x81f46
081F35 8b 5e fc                      mov      bx, word ptr [bp - 4]
081F38 d1 e3                         shl      bx, 1
081F3A 8d 46 ec                      lea      ax, [bp - 0x14]
081F3D 03 d8                         add      bx, ax
081F3F c7 07 00 00                   mov      word ptr [bx], 0
081F43 ff 46 fc                      inc      word ptr [bp - 4]
081F46 83 7e fc 03                   cmp      word ptr [bp - 4], 3
081F4A 7c e9                         jl       0x81f35
081F4C 8b c7                         mov      ax, di
081F4E ba 24 00                      mov      dx, 0x24
081F51 f7 ea                         imul     dx
081F53 c4 1e 2c 91                   les      bx, ptr [0x912c]
081F57 03 d8                         add      bx, ax
081F59 26 8a 47 15                   mov      al, byte ptr es:[bx + 0x15]
081F5D 98                            cbw
081F5E 8b d8                         mov      bx, ax
081F60 83 fb 17                      cmp      bx, 0x17
081F63 76 03                         jbe      0x81f68
081F65 e9 f9 0f                      jmp      0x82f61
081F68 d1 e3                         shl      bx, 1
081F6A 2e ff a7 41 2c                jmp      word ptr cs:[bx + 0x2c41]
```

## mom160 — selector class-1 producer entry and shared tail: `[0x085C60,0x085C70)` — 8 instructions; SHA256 `853ebcdd3c04a8247c449833b99b028acfca9d7c867a214733d83eaac590c18b`

```text
085C60 b0 14                         mov      al, 0x14
085C62 eb 02                         jmp      0x85c66
085C64 b0 15                         mov      al, 0x15
085C66 32 e4                         xor      ah, ah
085C68 a3 a6 c8                      mov      word ptr [0xc8a6], ax
085C6B 90                            nop
085C6C 90                            nop
085C6D e9 9e 00                      jmp      0x85d0e
```

## com1 — selector class-1 producer entry and shared tail: `[0x085C60,0x085C70)` — 8 instructions; SHA256 `853ebcdd3c04a8247c449833b99b028acfca9d7c867a214733d83eaac590c18b`

```text
085C60 b0 14                         mov      al, 0x14
085C62 eb 02                         jmp      0x85c66
085C64 b0 15                         mov      al, 0x15
085C66 32 e4                         xor      ah, ah
085C68 a3 a6 c8                      mov      word ptr [0xc8a6], ax
085C6B 90                            nop
085C6C 90                            nop
085C6D e9 9e 00                      jmp      0x85d0e
```

Continuation instructions: **347**; with the packet's 1,059 the total is **1406** (limit 1,800).
