# F325 shared additional binary evidence

Claude correctly identified that the initial packet mislabeled the class-table word at `0x86971`. The actual 24-word table begins at file `0x86959`; F322's reviewed overlay mapping fixes the target-screen body file base at `0x858B0`. Class 14 therefore reads table entry `[0x86975,0x86977)`, not `[0x86971,0x86973)`. Both initial derivations also requested the intervening ID probes on record 67's live path; the same corrective evidence is supplied to both authors.

## mom131

Full class table `[0x086959,0x086989)`; SHA256 `a13b63b9086f67376cabe94371cf71f557aa9928a3900f95f837ebf98dc0ee9e`:
`c9 03 b7 03 5e 04 5e 04 9c 03 de 03 5e 04 5e 04 5e 04 5e 04 5e 04 5e 04 9c 03 9c 03 9c 03 c0 03 a5 03 5e 04 ae 03 5e 04 5e 04 5e 04 9c 03 9c 03`
Class-14 entry `[0x086975,0x086977)`: `9c 03`. Interpret the little-endian word relative to reviewed overlay body file base `0x858B0`.

### spell-0x49 probe: `[0x085F50,0x085F55)` — 2 instructions; SHA256 `1eb1519f95c4e78577ed7696936c9e6266879f9224bd09ab93673291aff310f9`

```text
085F50 83 fe 49                      cmp      si, 0x49
085F53 75 70                         jne      0x85fc5
```

### spell-0x40 probe: `[0x085FC5,0x085FCA)` — 2 instructions; SHA256 `1f1ea5498b23bec7fede18b2ece8980f6e68351cd54329e6e20f4911eeb7ed19`

```text
085FC5 83 fe 40                      cmp      si, 0x40
085FC8 75 70                         jne      0x8603a
```

### spell-0x7A probe: `[0x08603A,0x08603F)` — 2 instructions; SHA256 `e9053543028af812c1839457b9dfd494ddae6379766b48d1dfb7da63d7a49bf5`

```text
08603A 83 fe 7a                      cmp      si, 0x7a
08603D 75 55                         jne      0x86094
```

### spell-5 probe: `[0x086094,0x086099)` — 2 instructions; SHA256 `7d0500a5099ac55338339359ff66badfd81c2d890f16e42ab3de7f6bc068a8a5`

```text
086094 83 fe 05                      cmp      si, 5
086097 75 41                         jne      0x860da
```

### spell-0x51 probe: `[0x0860DA,0x0860DF)` — 2 instructions; SHA256 `5ff45e7b234c837865821cf46f7a5e178b75a150331108f861766524cd92466f`

```text
0860DA 83 fe 51                      cmp      si, 0x51
0860DD 75 49                         jne      0x86128
```

## mom160

Full class table `[0x086959,0x086989)`; SHA256 `a71371ac019ff6f21b3f8c41249353461b46af0fd5ca99155fd762c66fb419b9`:
`c9 03 b0 03 5e 04 5e 04 9c 03 de 03 5e 04 5e 04 5e 04 5e 04 5e 04 5e 04 9c 03 9c 03 9c 03 b4 03 a0 03 5e 04 ac 03 5e 04 5e 04 5e 04 9c 03 9c 03`
Class-14 entry `[0x086975,0x086977)`: `9c 03`. Interpret the little-endian word relative to reviewed overlay body file base `0x858B0`.

### spell-0x49 probe: `[0x085F50,0x085F55)` — 2 instructions; SHA256 `1eb1519f95c4e78577ed7696936c9e6266879f9224bd09ab93673291aff310f9`

```text
085F50 83 fe 49                      cmp      si, 0x49
085F53 75 70                         jne      0x85fc5
```

### spell-0x40 probe: `[0x085FC5,0x085FCA)` — 2 instructions; SHA256 `1f1ea5498b23bec7fede18b2ece8980f6e68351cd54329e6e20f4911eeb7ed19`

```text
085FC5 83 fe 40                      cmp      si, 0x40
085FC8 75 70                         jne      0x8603a
```

### spell-0x7A/0x86 probes: `[0x08603A,0x086045)` — 4 instructions; SHA256 `dceff1113e909f16b8f3451d677dab739e87a890544915ad7a3126fdf734849c`

```text
08603A 83 fe 7a                      cmp      si, 0x7a
08603D 74 0e                         je       0x8604d
08603F 81 fe 86 00                   cmp      si, 0x86
086043 75 4f                         jne      0x86094
```

### spell-5 probe: `[0x086094,0x086099)` — 2 instructions; SHA256 `7d0500a5099ac55338339359ff66badfd81c2d890f16e42ab3de7f6bc068a8a5`

```text
086094 83 fe 05                      cmp      si, 5
086097 75 41                         jne      0x860da
```

### spell-0x51 probe: `[0x0860DA,0x0860DF)` — 2 instructions; SHA256 `5ff45e7b234c837865821cf46f7a5e178b75a150331108f861766524cd92466f`

```text
0860DA 83 fe 51                      cmp      si, 0x51
0860DD 75 49                         jne      0x86128
```

## com1

Full class table `[0x086959,0x086989)`; SHA256 `a71371ac019ff6f21b3f8c41249353461b46af0fd5ca99155fd762c66fb419b9`:
`c9 03 b0 03 5e 04 5e 04 9c 03 de 03 5e 04 5e 04 5e 04 5e 04 5e 04 5e 04 9c 03 9c 03 9c 03 b4 03 a0 03 5e 04 ac 03 5e 04 5e 04 5e 04 9c 03 9c 03`
Class-14 entry `[0x086975,0x086977)`: `9c 03`. Interpret the little-endian word relative to reviewed overlay body file base `0x858B0`.

### spell-0x49 probe: `[0x085F50,0x085F55)` — 2 instructions; SHA256 `1eb1519f95c4e78577ed7696936c9e6266879f9224bd09ab93673291aff310f9`

```text
085F50 83 fe 49                      cmp      si, 0x49
085F53 75 70                         jne      0x85fc5
```

### spell-0x40 probe: `[0x085FC5,0x085FCA)` — 2 instructions; SHA256 `1f1ea5498b23bec7fede18b2ece8980f6e68351cd54329e6e20f4911eeb7ed19`

```text
085FC5 83 fe 40                      cmp      si, 0x40
085FC8 75 70                         jne      0x8603a
```

### detour and spell-0x7A/0x86 probes: `[0x08603A,0x086048)` — 5 instructions; SHA256 `1f2d413525aa870ce35d48db6d9f43c11fc972b6ae6901a0aa6dbe6ff921a483`

```text
08603A e9 5d 08                      jmp      0x8689a
08603D 83 fe 7a                      cmp      si, 0x7a
086040 74 06                         je       0x86048
086042 81 fe 86 00                   cmp      si, 0x86
086046 75 4c                         jne      0x86094
```

### CoM detour spell-0xAC/0x49 probes: `[0x08689A,0x0868A5)` — 4 instructions; SHA256 `26b2d151eee04e7a30929fb6c73aba531cbdea784db8bbda11f467c6b3d07dfb`

```text
08689A 81 fe ac 00                   cmp      si, 0xac
08689E 74 05                         je       0x868a5
0868A0 83 fe 49                      cmp      si, 0x49
0868A3 eb 13                         jmp      0x868b8
```

### CoM detour return: `[0x0868B8,0x0868BB)` — 1 instructions; SHA256 `58a015c6424609df3b05aa180eb80c74ca00c3ae3c385151c372a660b2e2f655`

```text
0868B8 e9 82 f7                      jmp      0x8603d
```

### spell-5 probe: `[0x086094,0x086099)` — 2 instructions; SHA256 `7d0500a5099ac55338339359ff66badfd81c2d890f16e42ab3de7f6bc068a8a5`

```text
086094 83 fe 05                      cmp      si, 5
086097 75 41                         jne      0x860da
```

### spell-0x51 probe: `[0x0860DA,0x0860DF)` — 2 instructions; SHA256 `5ff45e7b234c837865821cf46f7a5e178b75a150331108f861766524cd92466f`

```text
0860DA 83 fe 51                      cmp      si, 0x51
0860DD 75 49                         jne      0x86128
```

## Reviewed joins and response to other requests

`F250.3.mind-truesight.evidence.md`'s reviewed class-14 island is an allowed composition boundary explicitly required by F325. Use that boundary for its exact address-backed local Magic/Illusion guards, store and immediate continuation; do not request or rederive its raw bytes.

The supplied probe chain establishes record 67 reaches `0x86128` without taking a spell-specific body. Together with the initial controller/type slice and corrected target type, it closes the relevant player admission path without supplying the excluded bodies.

The calculator comparison stated in the initial packet is a permitted final comparison target; its source is not binary evidence. The coordinator separately verifies the final comparison against the workspace.

Additional supplied instructions: **40**. Combined with the initial packet: **1045**.
