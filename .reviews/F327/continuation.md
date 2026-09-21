# F327 shared evidence continuation

Both independent authors receive these exact bytes in response to the requested selector setup and resolver-table gap. Overlay resolution command: `python tools/resolve_dos_overlays.py <WIZARDS.EXE> 0x388 0x2a` returns `overlay seg 113 slot 2 (body 858B0+0347) -> 85BF7`.

## interactive-selector wrapper call, entry, saved spell index and setup: `[0x085BEF,0x085C29)` — 24 instructions; SHA256 `8b69bd34666ce0ba1d65ace486bf94a9a002d93075ec1024359168fee3c8cbb9`

```text
085BEF 0e                            push     cs
085BF0 e8 bd fc                      call     0x858b0
085BF3 8b e5                         mov      sp, bp
085BF5 5d                            pop      bp
085BF6 cb                            retf
085BF7 55                            push     bp
085BF8 8b ec                         mov      bp, sp
085BFA 83 ec 2a                      sub      sp, 0x2a
085BFD 56                            push     si
085BFE 57                            push     di
085BFF 8b 76 06                      mov      si, word ptr [bp + 6]
085C02 b8 02 00                      mov      ax, 2
085C05 50                            push     ax
085C06 b8 88 03                      mov      ax, 0x388
085C09 50                            push     ax
085C0A b8 25 00                      mov      ax, 0x25
085C0D 50                            push     ax
085C0E 9a 59 94 20 01                lcall    0x120, 0x9459
085C13 83 c4 06                      add      sp, 6
085C16 c7 06 fc c8 00 00             mov      word ptr [0xc8fc], 0
085C1C 0b f6                         or       si, si
085C1E 75 09                         jne      0x85c29
085C20 c7 06 a6 c8 01 00             mov      word ptr [0xc8a6], 1
085C26 e9 e5 00                      jmp      0x85d0e
```

## remaining target-type producers and selector UI-local setup: `[0x085C70,0x085D63)` — 114 instructions; SHA256 `95965d418804d07d3aa6946bbcce64105da0fb45232ecfd830bd42f2ccb7a156`

```text
085C70 c7 06 a6 c8 15 00             mov      word ptr [0xc8a6], 0x15
085C76 e9 95 00                      jmp      0x85d0e
085C79 83 3e 86 c5 00                cmp      word ptr [0xc586], 0
085C7E 75 08                         jne      0x85c88
085C80 b0 04                         mov      al, 4
085C82 90                            nop
085C83 90                            nop
085C84 90                            nop
085C85 90                            nop
085C86 eb 06                         jmp      0x85c8e
085C88 b0 05                         mov      al, 5
085C8A 90                            nop
085C8B 90                            nop
085C8C 90                            nop
085C8D 90                            nop
085C8E 90                            nop
085C8F 90                            nop
085C90 90                            nop
085C91 90                            nop
085C92 90                            nop
085C93 90                            nop
085C94 83 fe 7d                      cmp      si, 0x7d
085C97 74 06                         je       0x85c9f
085C99 81 fe 94 00                   cmp      si, 0x94
085C9D 75 02                         jne      0x85ca1
085C9F b0 14                         mov      al, 0x14
085CA1 81 fe 89 00                   cmp      si, 0x89
085CA5 74 06                         je       0x85cad
085CA7 81 fe c3 00                   cmp      si, 0xc3
085CAB 75 0d                         jne      0x85cba
085CAD 83 3e 86 c5 00                cmp      word ptr [0xc586], 0
085CB2 75 04                         jne      0x85cb8
085CB4 b0 04                         mov      al, 4
085CB6 eb 02                         jmp      0x85cba
085CB8 b0 05                         mov      al, 5
085CBA 83 fe 59                      cmp      si, 0x59
085CBD 74 0a                         je       0x85cc9
085CBF 83 fe 49                      cmp      si, 0x49
085CC2 74 05                         je       0x85cc9
085CC4 83 fe 51                      cmp      si, 0x51
085CC7 75 02                         jne      0x85ccb
085CC9 b0 0a                         mov      al, 0xa
085CCB 83 fe 44                      cmp      si, 0x44
085CCE 75 02                         jne      0x85cd2
085CD0 b0 0a                         mov      al, 0xa
085CD2 90                            nop
085CD3 90                            nop
085CD4 90                            nop
085CD5 90                            nop
085CD6 90                            nop
085CD7 90                            nop
085CD8 90                            nop
085CD9 90                            nop
085CDA 90                            nop
085CDB 90                            nop
085CDC 90                            nop
085CDD 90                            nop
085CDE 90                            nop
085CDF 90                            nop
085CE0 83 fe 01                      cmp      si, 1
085CE3 74 05                         je       0x85cea
085CE5 83 fe 0b                      cmp      si, 0xb
085CE8 75 02                         jne      0x85cec
085CEA b0 02                         mov      al, 2
085CEC 83 fe 69                      cmp      si, 0x69
085CEF 75 02                         jne      0x85cf3
085CF1 b0 01                         mov      al, 1
085CF3 83 fe 52                      cmp      si, 0x52
085CF6 75 02                         jne      0x85cfa
085CF8 b0 03                         mov      al, 3
085CFA 81 fe cc 00                   cmp      si, 0xcc
085CFE 75 02                         jne      0x85d02
085D00 b0 17                         mov      al, 0x17
085D02 83 fe 2f                      cmp      si, 0x2f
085D05 75 02                         jne      0x85d09
085D07 b0 14                         mov      al, 0x14
085D09 32 e4                         xor      ah, ah
085D0B a3 a6 c8                      mov      word ptr [0xc8a6], ax
085D0E 9a 73 59 20 01                lcall    0x120, 0x5973
085D13 b8 ff ff                      mov      ax, 0xffff
085D16 50                            push     ax
085D17 8d 46 f8                      lea      ax, [bp - 8]
085D1A 50                            push     ax
085D1B 8d 46 fa                      lea      ax, [bp - 6]
085D1E 50                            push     ax
085D1F b8 a8 00                      mov      ax, 0xa8
085D22 50                            push     ax
085D23 b8 3f 01                      mov      ax, 0x13f
085D26 50                            push     ax
085D27 b8 01 00                      mov      ax, 1
085D2A 50                            push     ax
085D2B b8 01 00                      mov      ax, 1
085D2E 50                            push     ax
085D2F 33 c0                         xor      ax, ax
085D31 50                            push     ax
085D32 33 c0                         xor      ax, ax
085D34 50                            push     ax
085D35 9a 27 51 20 01                lcall    0x120, 0x5127
085D3A 83 c4 12                      add      sp, 0x12
085D3D 89 46 fe                      mov      word ptr [bp - 2], ax
085D40 b8 ff ff                      mov      ax, 0xffff
085D43 50                            push     ax
085D44 b8 1f 5b                      mov      ax, 0x5b1f
085D47 50                            push     ax
085D48 ff 36 22 c4                   push     word ptr [0xc422]
085D4C b8 1e 5b                      mov      ax, 0x5b1e
085D4F 50                            push     ax
085D50 b8 ba 00                      mov      ax, 0xba
085D53 50                            push     ax
085D54 b8 07 01                      mov      ax, 0x107
085D57 50                            push     ax
085D58 9a 19 4b 20 01                lcall    0x120, 0x4b19
085D5D 83 c4 0c                      add      sp, 0xc
085D60 89 46 fc                      mov      word ptr [bp - 4], ax
```

## resolver jump-table alignment gap: `[0x082F6E,0x082F71)` — 3 instructions; SHA256 `e65ca7c06ae3e9bacd16f6d87026d2fd51447f87f8771676568af93c6313d707`

```text
082F6E 90                            nop
082F6F 90                            nop
082F70 90                            nop
```

Additional instructions: **141**. Cumulative packet: **1337** (extended ceiling 1,800).

Return a complete replacement derivation integrating this evidence, not merely a delta. Preserve all prior packet-ledger entries and add these extents.
