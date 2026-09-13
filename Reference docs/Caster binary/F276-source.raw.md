# F276-source: slot 229 overland branch evidence

Derive only the supplied x86-32 extent, especially the branch body [0x5C4E64,0x5C4F05). State every memory write, branch, opaque call and external exit. Supply address-backed pseudocode preserving operation widths and actual call arguments. Determine whether and where the body rejoins its dispatch continuation. Do not invent record-field names from addresses, callees' effects, preservation through opaque returning calls, or an original ABI. No prior reconstruction of this target is supplied. Initial [EBP-4]=229 is the relevant requested route; preserve all shown tests and returning-call caveats. No other registers/memory contents are assumed.

Binary: CoM2 1.05.11 / Warlord 1.5.12.9 shared CASTER.EXE.
Path: `C:/CoM2-damage-calculator/Raw install files/CoM2ModWarlord1.5.12.9/CoMWin1511/Caster.exe`
Size: 10584041. MD5: `540c22dbd701fb2caa95bd3ecccd9447`. SHA256: `3cc24227765987871476274149bd1d691906e724357fb21494f78e28c1af8d1e`.
PE image base: 0x400000. VA range [0x5C4E57,0x5C4F12), file offset 0x1C4257; 46 instructions. Raw SHA256: `875880cdd3de44bf6691f0e953ac29c765ae27df379b4dcdb4d692aace41a6b3`.
Reproduce: `python .reviews/rust-four/extract-apotheosis.py`; pefile maps VA minus image base, raw bytes decoded with Capstone CS_ARCH_X86/CS_MODE_32. All end addresses exclusive.

You may request further binary evidence from the coordinator if required. Initial packet is below 1200 instructions; any extension including context must remain below 1800. Do not independently read outside this evidence-only directory. Existing reconstructions and the other derivation are forbidden in this initial stage. Calls/exits outside the supplied range are explicit boundaries, not missing implementations you must invent.

```text
005C4E57 81 7d fc e5 00 00 00               cmp      dword ptr [ebp - 4], 0xe5
005C4E5E 0f 85 a1 00 00 00                  jne      0x5c4f05
005C4E64 a1 2c 80 70 00                     mov      eax, dword ptr [0x70802c]
005C4E69 8b 00                              mov      eax, dword ptr [eax]
005C4E6B e8 b8 f4 ff ff                     call     0x5c4328
005C4E70 a1 2c 80 70 00                     mov      eax, dword ptr [0x70802c]
005C4E75 8b 00                              mov      eax, dword ptr [eax]
005C4E77 48                                 dec      eax
005C4E78 3d 3f 9c 00 00                     cmp      eax, 0x9c3f
005C4E7D 76 05                              jbe      0x5c4e84
005C4E7F e8 5c 20 e4 ff                     call     0x406ee0
005C4E84 40                                 inc      eax
005C4E85 69 c0 e1 01 00 00                  imul     eax, eax, 0x1e1
005C4E8B 71 05                              jno      0x5c4e92
005C4E8D e8 56 20 e4 ff                     call     0x406ee8
005C4E92 8b 15 88 91 70 00                  mov      edx, dword ptr [0x709188]
005C4E98 8b 84 82 48 1c ac 01               mov      eax, dword ptr [edx + eax*4 + 0x1ac1c48]
005C4E9F 50                                 push     eax
005C4EA0 a1 2c 80 70 00                     mov      eax, dword ptr [0x70802c]
005C4EA5 8b 00                              mov      eax, dword ptr [eax]
005C4EA7 48                                 dec      eax
005C4EA8 3d 3f 9c 00 00                     cmp      eax, 0x9c3f
005C4EAD 76 05                              jbe      0x5c4eb4
005C4EAF e8 2c 20 e4 ff                     call     0x406ee0
005C4EB4 40                                 inc      eax
005C4EB5 69 c0 e1 01 00 00                  imul     eax, eax, 0x1e1
005C4EBB 71 05                              jno      0x5c4ec2
005C4EBD e8 26 20 e4 ff                     call     0x406ee8
005C4EC2 8b 15 88 91 70 00                  mov      edx, dword ptr [0x709188]
005C4EC8 8b 8c 82 44 1c ac 01               mov      ecx, dword ptr [edx + eax*4 + 0x1ac1c44]
005C4ECF a1 2c 80 70 00                     mov      eax, dword ptr [0x70802c]
005C4ED4 8b 00                              mov      eax, dword ptr [eax]
005C4ED6 48                                 dec      eax
005C4ED7 3d 3f 9c 00 00                     cmp      eax, 0x9c3f
005C4EDC 76 05                              jbe      0x5c4ee3
005C4EDE e8 fd 1f e4 ff                     call     0x406ee0
005C4EE3 40                                 inc      eax
005C4EE4 69 c0 e1 01 00 00                  imul     eax, eax, 0x1e1
005C4EEA 71 05                              jno      0x5c4ef1
005C4EEC e8 f7 1f e4 ff                     call     0x406ee8
005C4EF1 8b 15 88 91 70 00                  mov      edx, dword ptr [0x709188]
005C4EF7 8b 94 82 74 1c ac 01               mov      edx, dword ptr [edx + eax*4 + 0x1ac1c74]
005C4EFE 33 c0                              xor      eax, eax
005C4F00 e8 1b 4a fd ff                     call     0x599920
005C4F05 81 7d fc a8 00 00 00               cmp      dword ptr [ebp - 4], 0xa8
005C4F0C 0f 85 90 00 00 00                  jne      0x5c4fa2
```

## Binary TD32 procedure metadata

- `@Units@RecalculateUnits`: VA 0x599920, file 0x198D20, length 0xE150, module `Units`.
- `@Spells@RemoveNormalUniteffects`: VA 0x5C4328, file 0x1C3728, length 0x274, module `Spells`.

## Required callee extent [0x5C4328,0x5C459C)

161 instructions; raw SHA256 `e1118b6d3030d937deea93b9c2049b71566e101481d3d630b89d6880b43177d3`. This callee is part of the initial assignment. RecalculateUnits remains an opaque call, whose already reconstructed body is deliberately not an input here.

```text
005C4328 55                                 push     ebp
005C4329 8b ec                              mov      ebp, esp
005C432B 51                                 push     ecx
005C432C 89 45 fc                           mov      dword ptr [ebp - 4], eax
005C432F 8b 45 fc                           mov      eax, dword ptr [ebp - 4]
005C4332 48                                 dec      eax
005C4333 3d 3f 9c 00 00                     cmp      eax, 0x9c3f
005C4338 76 05                              jbe      0x5c433f
005C433A e8 a1 2b e4 ff                     call     0x406ee0
005C433F 40                                 inc      eax
005C4340 69 c0 e1 01 00 00                  imul     eax, eax, 0x1e1
005C4346 71 05                              jno      0x5c434d
005C4348 e8 9b 2b e4 ff                     call     0x406ee8
005C434D 8b 15 88 91 70 00                  mov      edx, dword ptr [0x709188]
005C4353 c6 84 82 2c 1d ac 01 00            mov      byte ptr [edx + eax*4 + 0x1ac1d2c], 0
005C435B 8b 45 fc                           mov      eax, dword ptr [ebp - 4]
005C435E 48                                 dec      eax
005C435F 3d 3f 9c 00 00                     cmp      eax, 0x9c3f
005C4364 76 05                              jbe      0x5c436b
005C4366 e8 75 2b e4 ff                     call     0x406ee0
005C436B 40                                 inc      eax
005C436C 69 c0 e1 01 00 00                  imul     eax, eax, 0x1e1
005C4372 71 05                              jno      0x5c4379
005C4374 e8 6f 2b e4 ff                     call     0x406ee8
005C4379 8b 15 88 91 70 00                  mov      edx, dword ptr [0x709188]
005C437F c6 84 82 2b 1d ac 01 00            mov      byte ptr [edx + eax*4 + 0x1ac1d2b], 0
005C4387 8b 45 fc                           mov      eax, dword ptr [ebp - 4]
005C438A 48                                 dec      eax
005C438B 3d 3f 9c 00 00                     cmp      eax, 0x9c3f
005C4390 76 05                              jbe      0x5c4397
005C4392 e8 49 2b e4 ff                     call     0x406ee0
005C4397 40                                 inc      eax
005C4398 69 c0 e1 01 00 00                  imul     eax, eax, 0x1e1
005C439E 71 05                              jno      0x5c43a5
005C43A0 e8 43 2b e4 ff                     call     0x406ee8
005C43A5 8b 15 88 91 70 00                  mov      edx, dword ptr [0x709188]
005C43AB c6 84 82 2a 1d ac 01 00            mov      byte ptr [edx + eax*4 + 0x1ac1d2a], 0
005C43B3 8b 45 fc                           mov      eax, dword ptr [ebp - 4]
005C43B6 48                                 dec      eax
005C43B7 3d 3f 9c 00 00                     cmp      eax, 0x9c3f
005C43BC 76 05                              jbe      0x5c43c3
005C43BE e8 1d 2b e4 ff                     call     0x406ee0
005C43C3 40                                 inc      eax
005C43C4 69 c0 e1 01 00 00                  imul     eax, eax, 0x1e1
005C43CA 71 05                              jno      0x5c43d1
005C43CC e8 17 2b e4 ff                     call     0x406ee8
005C43D1 8b 15 88 91 70 00                  mov      edx, dword ptr [0x709188]
005C43D7 c6 84 82 23 1d ac 01 00            mov      byte ptr [edx + eax*4 + 0x1ac1d23], 0
005C43DF 8b 45 fc                           mov      eax, dword ptr [ebp - 4]
005C43E2 48                                 dec      eax
005C43E3 3d 3f 9c 00 00                     cmp      eax, 0x9c3f
005C43E8 76 05                              jbe      0x5c43ef
005C43EA e8 f1 2a e4 ff                     call     0x406ee0
005C43EF 40                                 inc      eax
005C43F0 69 c0 e1 01 00 00                  imul     eax, eax, 0x1e1
005C43F6 71 05                              jno      0x5c43fd
005C43F8 e8 eb 2a e4 ff                     call     0x406ee8
005C43FD 8b 15 88 91 70 00                  mov      edx, dword ptr [0x709188]
005C4403 c6 84 82 25 1d ac 01 00            mov      byte ptr [edx + eax*4 + 0x1ac1d25], 0
005C440B 8b 45 fc                           mov      eax, dword ptr [ebp - 4]
005C440E 48                                 dec      eax
005C440F 3d 3f 9c 00 00                     cmp      eax, 0x9c3f
005C4414 76 05                              jbe      0x5c441b
005C4416 e8 c5 2a e4 ff                     call     0x406ee0
005C441B 40                                 inc      eax
005C441C 69 c0 e1 01 00 00                  imul     eax, eax, 0x1e1
005C4422 71 05                              jno      0x5c4429
005C4424 e8 bf 2a e4 ff                     call     0x406ee8
005C4429 8b 15 88 91 70 00                  mov      edx, dword ptr [0x709188]
005C442F c6 84 82 26 1d ac 01 00            mov      byte ptr [edx + eax*4 + 0x1ac1d26], 0
005C4437 8b 45 fc                           mov      eax, dword ptr [ebp - 4]
005C443A 48                                 dec      eax
005C443B 3d 3f 9c 00 00                     cmp      eax, 0x9c3f
005C4440 76 05                              jbe      0x5c4447
005C4442 e8 99 2a e4 ff                     call     0x406ee0
005C4447 40                                 inc      eax
005C4448 69 c0 e1 01 00 00                  imul     eax, eax, 0x1e1
005C444E 71 05                              jno      0x5c4455
005C4450 e8 93 2a e4 ff                     call     0x406ee8
005C4455 8b 15 88 91 70 00                  mov      edx, dword ptr [0x709188]
005C445B c6 84 82 27 1d ac 01 00            mov      byte ptr [edx + eax*4 + 0x1ac1d27], 0
005C4463 8b 45 fc                           mov      eax, dword ptr [ebp - 4]
005C4466 48                                 dec      eax
005C4467 3d 3f 9c 00 00                     cmp      eax, 0x9c3f
005C446C 76 05                              jbe      0x5c4473
005C446E e8 6d 2a e4 ff                     call     0x406ee0
005C4473 40                                 inc      eax
005C4474 69 c0 e1 01 00 00                  imul     eax, eax, 0x1e1
005C447A 71 05                              jno      0x5c4481
005C447C e8 67 2a e4 ff                     call     0x406ee8
005C4481 8b 15 88 91 70 00                  mov      edx, dword ptr [0x709188]
005C4487 c6 84 82 08 1d ac 01 00            mov      byte ptr [edx + eax*4 + 0x1ac1d08], 0
005C448F 8b 45 fc                           mov      eax, dword ptr [ebp - 4]
005C4492 48                                 dec      eax
005C4493 3d 3f 9c 00 00                     cmp      eax, 0x9c3f
005C4498 76 05                              jbe      0x5c449f
005C449A e8 41 2a e4 ff                     call     0x406ee0
005C449F 40                                 inc      eax
005C44A0 69 c0 e1 01 00 00                  imul     eax, eax, 0x1e1
005C44A6 71 05                              jno      0x5c44ad
005C44A8 e8 3b 2a e4 ff                     call     0x406ee8
005C44AD 8b 15 88 91 70 00                  mov      edx, dword ptr [0x709188]
005C44B3 c6 84 82 3c 1d ac 01 00            mov      byte ptr [edx + eax*4 + 0x1ac1d3c], 0
005C44BB 8b 45 fc                           mov      eax, dword ptr [ebp - 4]
005C44BE 48                                 dec      eax
005C44BF 3d 3f 9c 00 00                     cmp      eax, 0x9c3f
005C44C4 76 05                              jbe      0x5c44cb
005C44C6 e8 15 2a e4 ff                     call     0x406ee0
005C44CB 40                                 inc      eax
005C44CC 69 c0 e1 01 00 00                  imul     eax, eax, 0x1e1
005C44D2 71 05                              jno      0x5c44d9
005C44D4 e8 0f 2a e4 ff                     call     0x406ee8
005C44D9 8b 15 88 91 70 00                  mov      edx, dword ptr [0x709188]
005C44DF c6 84 82 06 1d ac 01 00            mov      byte ptr [edx + eax*4 + 0x1ac1d06], 0
005C44E7 8b 45 fc                           mov      eax, dword ptr [ebp - 4]
005C44EA 48                                 dec      eax
005C44EB 3d 3f 9c 00 00                     cmp      eax, 0x9c3f
005C44F0 76 05                              jbe      0x5c44f7
005C44F2 e8 e9 29 e4 ff                     call     0x406ee0
005C44F7 40                                 inc      eax
005C44F8 69 c0 e1 01 00 00                  imul     eax, eax, 0x1e1
005C44FE 71 05                              jno      0x5c4505
005C4500 e8 e3 29 e4 ff                     call     0x406ee8
005C4505 8b 15 88 91 70 00                  mov      edx, dword ptr [0x709188]
005C450B c6 84 82 07 1d ac 01 00            mov      byte ptr [edx + eax*4 + 0x1ac1d07], 0
005C4513 8b 45 fc                           mov      eax, dword ptr [ebp - 4]
005C4516 48                                 dec      eax
005C4517 3d 3f 9c 00 00                     cmp      eax, 0x9c3f
005C451C 76 05                              jbe      0x5c4523
005C451E e8 bd 29 e4 ff                     call     0x406ee0
005C4523 40                                 inc      eax
005C4524 69 c0 e1 01 00 00                  imul     eax, eax, 0x1e1
005C452A 71 05                              jno      0x5c4531
005C452C e8 b7 29 e4 ff                     call     0x406ee8
005C4531 8b 15 88 91 70 00                  mov      edx, dword ptr [0x709188]
005C4537 c6 84 82 05 1d ac 01 00            mov      byte ptr [edx + eax*4 + 0x1ac1d05], 0
005C453F 8b 45 fc                           mov      eax, dword ptr [ebp - 4]
005C4542 48                                 dec      eax
005C4543 3d 3f 9c 00 00                     cmp      eax, 0x9c3f
005C4548 76 05                              jbe      0x5c454f
005C454A e8 91 29 e4 ff                     call     0x406ee0
005C454F 40                                 inc      eax
005C4550 69 c0 e1 01 00 00                  imul     eax, eax, 0x1e1
005C4556 71 05                              jno      0x5c455d
005C4558 e8 8b 29 e4 ff                     call     0x406ee8
005C455D 8b 15 88 91 70 00                  mov      edx, dword ptr [0x709188]
005C4563 66 c7 84 82 96 1c ac 01 00 00      mov      word ptr [edx + eax*4 + 0x1ac1c96], 0
005C456D 8b 45 fc                           mov      eax, dword ptr [ebp - 4]
005C4570 48                                 dec      eax
005C4571 3d 3f 9c 00 00                     cmp      eax, 0x9c3f
005C4576 76 05                              jbe      0x5c457d
005C4578 e8 63 29 e4 ff                     call     0x406ee0
005C457D 40                                 inc      eax
005C457E 69 c0 e1 01 00 00                  imul     eax, eax, 0x1e1
005C4584 71 05                              jno      0x5c458b
005C4586 e8 5d 29 e4 ff                     call     0x406ee8
005C458B 8b 15 88 91 70 00                  mov      edx, dword ptr [0x709188]
005C4591 c6 84 82 95 1c ac 01 01            mov      byte ptr [edx + eax*4 + 0x1ac1c95], 1
005C4599 59                                 pop      ecx
005C459A 5d                                 pop      ebp
005C459B c3                                 ret      
```

Initial total: 207 instructions.
