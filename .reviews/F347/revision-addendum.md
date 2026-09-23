# F347 revision addendum (binary evidence; supplied identically to both revision sessions)

The two reviews disagree on one fact that the bytes decide mechanically: the instruction count of the tail. The coordinator counted it with Capstone over the frozen `Caster.exe` (the same decoder and file as `packet.md`):

| Range | Instructions |
|---|---:|
| `$53E5FF..$53E9BA` | 248 |
| `$53E8D7..$53E8FD` | 10 |
| `$53E8FD..$53E958` | 23 |

The ten instructions of `$53E8D7..$53E8FD`, as decoded:

```text
53E8D7  mov  eax, dword ptr [ebp - 0xc]
53E8DA  cmp  eax, 0x190
53E8DF  jbe  0x53e8e6
53E8E1  call 0x406ee0
53E8E6  imul eax, eax, 0x17
53E8E9  jno  0x53e8f0
53E8EB  call 0x406ee8
53E8F0  mov  edx, dword ptr [0x708164]
53E8F6  cmp  dword ptr [edx + eax*8 + 0x2c], 4
53E8FB  je   0x53e958
```

No other new evidence is supplied. The IniFile virtual reader, `$409DE8` and the cached `Spells.dat` path stay opaque; state any shipped flag value that rests on them as conditional on that boundary.
