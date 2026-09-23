# F368 continuation evidence (answers to both agents' evidence requests)

Same frozen `Caster.exe` as `packet.md`. Reproduce with `python .reviews/F368/extract_continuation.py`. Supplied identically to both derivation agents.

Still not supplied (remain opaque boundaries, state results that depend on them as conditions): the IniFile object's virtual readers (`call [ebx+4]` for strings, `call [ebx+$C]` for integers) and which file the object reads; the cached `Spells.dat` path; `$421D14` (no TD32 procedure symbol at that address). The writers of `@Vars@Maxlevel`/`@Vars@MaxNormalLevel` are not supplied.

## spells.ini sections for every spell id gated in `$0053DD31..$0053E5FF` and for [89] (verbatim, `file:line`; a section ends where the next `[n]` begins)

CoM2 1.05.11 base:
```text
spells.ini 467: [2]
spells.ini 468: Name=Resist Elements
spells.ini 469: Rarity=1
spells.ini 470: TradeValue=4
spells.ini 471: Category=4
spells.ini 472: Realm=1
spells.ini 473: CastingCost=5
spells.ini 474: ResearchCost=440
spells.ini 475: AIResearchPriority=290
spells.ini 476: AIResearchGroup=7
spells.ini 477: SpellTypeGroup=1
spells.ini 478: CastingLocation=2
spells.ini 479: EnchantmentID=16
spells.ini 480: CustomPriority=3
spells.ini 481: CustomPrioritySpecial=30
spells.ini 482: ACBuff=1
spells.ini 511: [5]
spells.ini 512: Name=Web
spells.ini 513: Rarity=1
spells.ini 514: TradeValue=20
spells.ini 515: Category=4
spells.ini 516: Realm=1
spells.ini 517: CastingCost=10
spells.ini 518: ResearchCost=480
spells.ini 519: AIResearchPriority=60
spells.ini 520: AIResearchGroup=39
spells.ini 521: SpellTypeGroup=14
spells.ini 522: CastingLocation=254
spells.ini 523: EnchantmentID=17
spells.ini 524: ACRangeBuff=3
spells.ini 525: ACAntiFly=25
spells.ini 526: Corporeal=True
spells.ini 527: NonMagic=True
spells.ini 888: [31]
spells.ini 889: Name=Regeneration
spells.ini 890: Rarity=4
spells.ini 891: TradeValue=30
spells.ini 892: Category=4
spells.ini 893: Realm=1
spells.ini 894: CastingCost=32
spells.ini 895: ResearchCost=12000
spells.ini 896: AIResearchPriority=1850
spells.ini 897: AIResearchGroup=29
spells.ini 898: SpellTypeGroup=1
spells.ini 899: CastingLocation=0
spells.ini 900: SpellBlastThis=True
spells.ini 901: EnchantmentID=22
spells.ini 902: CustomPriority=50
spells.ini 903: ACBuff=1
spells.ini 1041: [41]
spells.ini 1042: Name=Resist Magic
spells.ini 1043: Rarity=1
spells.ini 1044: TradeValue=10
spells.ini 1045: Category=4
spells.ini 1046: Realm=2
spells.ini 1047: CastingCost=8
spells.ini 1048: ResearchCost=320
spells.ini 1049: AIResearchPriority=93
spells.ini 1050: AIResearchGroup=7
spells.ini 1051: SpellTypeGroup=1
spells.ini 1052: CastingLocation=2
spells.ini 1053: EnchantmentID=23
spells.ini 1054: CustomPriority=15
spells.ini 1055: CustomPrioritySpecial=120
spells.ini 1056: ACBuff=2
spells.ini 1085: [44]
spells.ini 1086: Name=Guardian Wind
spells.ini 1087: Rarity=1
spells.ini 1088: TradeValue=6
spells.ini 1089: Category=4
spells.ini 1090: Realm=2
spells.ini 1091: CastingCost=6
spells.ini 1092: ResearchCost=200
spells.ini 1093: AIResearchPriority=96
spells.ini 1094: AIResearchGroup=7
spells.ini 1095: SpellTypeGroup=1
spells.ini 1096: CastingLocation=2
spells.ini 1097: EnchantmentID=24
spells.ini 1098: CustomPriority=10
spells.ini 1099: ACBuff=3
spells.ini 1258: [56]
spells.ini 1259: Name=Flight
spells.ini 1260: Rarity=2
spells.ini 1261: TradeValue=18
spells.ini 1262: Category=4
spells.ini 1263: Realm=2
spells.ini 1264: CastingCost=22
spells.ini 1265: ResearchCost=1280
spells.ini 1266: AIResearchPriority=618
spells.ini 1267: AIResearchGroup=10
spells.ini 1268: SpellTypeGroup=1
spells.ini 1269: CastingLocation=2
spells.ini 1270: EnchantmentID=27
spells.ini 1271: CustomPriority=15
spells.ini 1272: ACBuff=3
spells.ini 1273: ACRangeBuff=2
spells.ini 1274: ACAntiFly=5
spells.ini 1348: [62]
spells.ini 1349: Name=Invisibility
spells.ini 1350: Rarity=3
spells.ini 1351: TradeValue=30
spells.ini 1352: Category=4
spells.ini 1353: Realm=2
spells.ini 1354: CastingCost=30
spells.ini 1355: ResearchCost=3600
spells.ini 1356: AIResearchPriority=1127
spells.ini 1357: AIResearchGroup=29
spells.ini 1358: SpellTypeGroup=1
spells.ini 1359: CastingLocation=0
spells.ini 1360: EnchantmentID=28
spells.ini 1361: CustomPriority=40
spells.ini 1362: ACBuff=10
spells.ini 1434: [68]
spells.ini 1435: Name=Stasis
spells.ini 1436: Rarity=3
spells.ini 1437: TradeValue=24
spells.ini 1438: Category=0
spells.ini 1439: Realm=2
spells.ini 1440: CastingCost=25
spells.ini 1441: ResearchCost=2800
spells.ini 1442: AIResearchPriority=1350
spells.ini 1443: AIResearchGroup=14
spells.ini 1444: SavePenalty=-5
spells.ini 1445: SpellTypeGroup=5
spells.ini 1446: CastingLocation=2
spells.ini 1447: ACRangeBuff=4
spells.ini 1448: CustomPriority=8
spells.ini 1449: [69]
spells.ini 1450: Name=Magic Immunity
spells.ini 1451: Rarity=4
spells.ini 1452: TradeValue=39
spells.ini 1453: Category=4
spells.ini 1454: Realm=2
spells.ini 1455: CastingCost=36
spells.ini 1456: ResearchCost=15000
spells.ini 1457: AIResearchPriority=1595
spells.ini 1458: AIResearchGroup=29
spells.ini 1459: SpellTypeGroup=1
spells.ini 1460: CastingLocation=2
spells.ini 1461: SpellBlastThis=True
spells.ini 1462: EnchantmentID=30
spells.ini 1463: CustomPriority=20
spells.ini 1464: ACBuff=8
spells.ini 1509: [73]
spells.ini 1510: Name=Creature Binding
spells.ini 1511: Rarity=4
spells.ini 1512: TradeValue=28
spells.ini 1513: Category=4
spells.ini 1514: Realm=2
spells.ini 1515: CastingCost=50
spells.ini 1516: ResearchCost=6000
spells.ini 1517: AIResearchPriority=1900
spells.ini 1518: AIResearchGroup=77
spells.ini 1519: SavePenalty=-4
spells.ini 1520: SpellTypeGroup=13
spells.ini 1521: CastingLocation=255
spells.ini 1522: EnchantmentID=53
spells.ini 1523: ACCurse=5
spells.ini 1749: [89]
spells.ini 1750: Name=Warp Creature
spells.ini 1751: Rarity=1
spells.ini 1752: TradeValue=2
spells.ini 1753: Category=4
spells.ini 1754: Realm=3
spells.ini 1755: CastingCost=10
spells.ini 1756: ResearchCost=380
spells.ini 1757: AIResearchPriority=270
spells.ini 1758: AIResearchGroup=3
spells.ini 1759: SavePenalty=-5
spells.ini 1760: SpellTypeGroup=5
spells.ini 1761: CastingLocation=255
spells.ini 1762: ACCurse=2
spells.ini 1806: [93]
spells.ini 1807: Name=Chaos Channels
spells.ini 1808: Rarity=2
spells.ini 1809: TradeValue=12
spells.ini 1810: Category=4
spells.ini 1811: Realm=3
spells.ini 1812: CastingCost=50
spells.ini 1813: ResearchCost=640
spells.ini 1814: AIResearchPriority=180
spells.ini 1815: AIResearchGroup=7
spells.ini 1816: SpellTypeGroup=5
spells.ini 1817: CastingLocation=1
spells.ini 1818: CustomPriority=15
spells.ini 1899: [99]
spells.ini 1900: Name=Immolation
spells.ini 1901: Rarity=2
spells.ini 1902: TradeValue=10
spells.ini 1903: Category=4
spells.ini 1904: Realm=3
spells.ini 1905: CastingCost=12
spells.ini 1906: ResearchCost=1280
spells.ini 1907: AIResearchPriority=628
spells.ini 1908: AIResearchGroup=10
spells.ini 1909: Attack=10
spells.ini 1910: Area=True
spells.ini 1911: Fire=True
spells.ini 1912: SpellTypeGroup=1
spells.ini 1913: CastingLocation=0
spells.ini 1914: EnchantmentID=36
spells.ini 1915: CustomPriority=15
spells.ini 1916: ACBuff=4
spells.ini 2292: [125]
spells.ini 2293: Name=Healing
spells.ini 2294: Rarity=1
spells.ini 2295: TradeValue=15
spells.ini 2296: Category=0
spells.ini 2297: Realm=4
spells.ini 2298: CastingCost=15
spells.ini 2299: ResearchCost=320
spells.ini 2300: AIResearchPriority=50
spells.ini 2301: AIResearchGroup=19
spells.ini 2302: SpellTypeGroup=5
spells.ini 2303: CastingLocation=255
spells.ini 2304: ACSummon=2
spells.ini 2362: [130]
spells.ini 2363: Name=Heroism
spells.ini 2364: Rarity=1
spells.ini 2365: TradeValue=15
spells.ini 2366: Category=4
spells.ini 2367: Realm=4
spells.ini 2368: CastingCost=15
spells.ini 2369: ResearchCost=320
spells.ini 2370: AIResearchPriority=90
spells.ini 2371: AIResearchGroup=10
spells.ini 2372: SpellTypeGroup=15
spells.ini 2373: CastingLocation=0
spells.ini 2374: EnchantmentID=40
spells.ini 2375: CustomPriority=18
spells.ini 2376: CustomPrioritySpecial=110
spells.ini 2377: ACBuff=3
spells.ini 2378: [131]
spells.ini 2379: Name=True Sight
spells.ini 2380: Rarity=2
spells.ini 2381: TradeValue=9
spells.ini 2382: Category=4
spells.ini 2383: Realm=4
spells.ini 2384: CastingCost=15
spells.ini 2385: ResearchCost=420
spells.ini 2386: AIResearchPriority=623
spells.ini 2387: AIResearchGroup=7
spells.ini 2388: SpellTypeGroup=1
spells.ini 2389: CastingLocation=2
spells.ini 2390: EnchantmentID=41
spells.ini 2391: CustomPriority=5
spells.ini 2392: CustomPrioritySpecial=15
spells.ini 2393: ACBuff=1
spells.ini 2852: [164]
spells.ini 2853: Name=Cloak of Fear
spells.ini 2854: Rarity=1
spells.ini 2855: TradeValue=2
spells.ini 2856: Category=4
spells.ini 2857: Realm=5
spells.ini 2858: CastingCost=12
spells.ini 2859: ResearchCost=260
spells.ini 2860: AIResearchPriority=210
spells.ini 2861: AIResearchGroup=7
spells.ini 2862: SavePenalty=-3
spells.ini 2863: SpellTypeGroup=1
spells.ini 2864: CastingLocation=0
spells.ini 2865: EnchantmentID=45
spells.ini 2866: CustomPriority=5
spells.ini 2867: ACBuff=2
spells.ini 2912: [168]
spells.ini 2913: Name=Wraith Form
spells.ini 2914: Rarity=1
spells.ini 2915: TradeValue=15
spells.ini 2916: Category=4
spells.ini 2917: Realm=5
spells.ini 2918: CastingCost=11
spells.ini 2919: ResearchCost=440
spells.ini 2920: AIResearchPriority=80
spells.ini 2921: AIResearchGroup=7
spells.ini 2922: AIWatermove=True
spells.ini 2923: SpellTypeGroup=1
spells.ini 2924: CastingLocation=0
spells.ini 2925: EnchantmentID=47
spells.ini 2926: CustomPriority=15
spells.ini 2927: CustomPrioritySpecial=33
spells.ini 2928: ACBuff=1
spells.ini 2970: [172]
spells.ini 2971: Name=Possession
spells.ini 2972: Rarity=2
spells.ini 2973: TradeValue=26
spells.ini 2974: Category=4
spells.ini 2975: Realm=5
spells.ini 2976: CastingCost=35
spells.ini 2977: ResearchCost=1280
spells.ini 2978: AIResearchPriority=505
spells.ini 2979: AIResearchGroup=24
spells.ini 2980: SavePenalty=-3
spells.ini 2981: SpellTypeGroup=16
spells.ini 2982: CastingLocation=254
spells.ini 2983: EnchantmentID=52
spells.ini 2984: ACCurse=4
spells.ini 2985: ACSummon=4
spells.ini 2986: Death=True
spells.ini 2987: NonHero=True
spells.ini 2988: [173]
spells.ini 2989: Name=Lycanthropy
spells.ini 2990: Rarity=2
spells.ini 2991: TradeValue=18
spells.ini 2992: Category=4
spells.ini 2993: Realm=5
spells.ini 2994: CastingCost=105
spells.ini 2995: ResearchCost=420
spells.ini 2996: AIResearchPriority=20
spells.ini 2997: AIResearchGroup=46
spells.ini 2998: SpellTypeGroup=5
spells.ini 2999: CastingLocation=1
spells.ini 3000: NonHero=True
spells.ini 3790: [229]
spells.ini 3791: Name=Destiny
spells.ini 3792: Rarity=4
spells.ini 3793: TradeValue=36
spells.ini 3794: Category=4
spells.ini 3795: Realm=4
spells.ini 3796: CastingCost=360
spells.ini 3797: ResearchCost=15000
spells.ini 3798: AIResearchPriority=1828
spells.ini 3799: AIResearchGroup=99
spells.ini 3800: SpellTypeGroup=15
spells.ini 3801: CastingLocation=1
spells.ini 3802: SpellBlastThis=True
spells.ini 3803: EnchantmentID=57
spells.ini 3804: NonHero=True
```

Warlord 1.5.12.9:
```text
spells.ini 749: [2]
spells.ini 750: Name=Resist Elements
spells.ini 751: Rarity=1
spells.ini 752: TradeValue=4
spells.ini 753: Category=4
spells.ini 754: Realm=1
spells.ini 755: CastingCost=5
spells.ini 756: ResearchCost=320
spells.ini 757: AIResearchPriority=290
spells.ini 758: AIResearchGroup=7
spells.ini 759: SpellTypeGroup=1
spells.ini 760: CastingLocation=2
spells.ini 761: EnchantmentID=16
spells.ini 762: CustomPriority=3
spells.ini 763: CustomPrioritySpecial=30
spells.ini 764: ACBuff=1
spells.ini 793: [5]
spells.ini 794: Name=Web
spells.ini 795: Rarity=1
spells.ini 796: TradeValue=20
spells.ini 797: Category=4
spells.ini 798: Realm=1
spells.ini 799: CastingCost=10
spells.ini 800: ResearchCost=400
spells.ini 801: AIResearchPriority=60
spells.ini 802: AIResearchGroup=39
spells.ini 803: SpellTypeGroup=14
spells.ini 804: CastingLocation=254
spells.ini 805: EnchantmentID=17
spells.ini 806: ACRangeBuff=3
spells.ini 807: ACAntiFly=25
spells.ini 808: Corporeal=True
spells.ini 809: NonMagic=True
spells.ini 1182: [31]
spells.ini 1183: Name=Regeneration
spells.ini 1184: Rarity=4
spells.ini 1185: TradeValue=30
spells.ini 1186: Category=4
spells.ini 1187: Realm=1
spells.ini 1188: CastingCost=32
spells.ini 1189: ResearchCost=8000
spells.ini 1190: AIResearchPriority=1850
spells.ini 1191: AIResearchGroup=29
spells.ini 1192: SpellTypeGroup=1
spells.ini 1193: CastingLocation=0
spells.ini 1194: SpellBlastThis=True
spells.ini 1195: EnchantmentID=22
spells.ini 1196: CustomPriority=50
spells.ini 1197: ACBuff=1
spells.ini 1338: [41]
spells.ini 1339: Name=Resist Magic
spells.ini 1340: Rarity=1
spells.ini 1341: TradeValue=10
spells.ini 1342: Category=4
spells.ini 1343: Realm=2
spells.ini 1344: CastingCost=8
spells.ini 1345: ResearchCost=280
spells.ini 1346: AIResearchPriority=93
spells.ini 1347: AIResearchGroup=7
spells.ini 1348: SpellTypeGroup=1
spells.ini 1349: CastingLocation=2
spells.ini 1350: EnchantmentID=23
spells.ini 1351: CustomPriority=15
spells.ini 1352: CustomPrioritySpecial=120
spells.ini 1353: ACBuff=2
spells.ini 1383: [44]
spells.ini 1384: Name=Guardian Wind
spells.ini 1385: Rarity=1
spells.ini 1386: TradeValue=7
spells.ini 1387: Category=4
spells.ini 1388: Realm=2
spells.ini 1389: CastingCost=6
spells.ini 1390: ResearchCost=200
spells.ini 1391: AIResearchPriority=96
spells.ini 1392: AIResearchGroup=7
spells.ini 1393: SpellTypeGroup=1
spells.ini 1394: CastingLocation=2
spells.ini 1395: EnchantmentID=24
spells.ini 1396: CustomPriority=10
spells.ini 1397: ACBuff=3
spells.ini 1561: [56]
spells.ini 1562: Name=Flight
spells.ini 1563: Rarity=2
spells.ini 1564: TradeValue=18
spells.ini 1565: Category=4
spells.ini 1566: Realm=2
spells.ini 1567: CastingCost=22
spells.ini 1568: ResearchCost=1000
spells.ini 1569: AIResearchPriority=618
spells.ini 1570: AIResearchGroup=10
spells.ini 1571: SpellTypeGroup=1
spells.ini 1572: CastingLocation=2
spells.ini 1573: EnchantmentID=27
spells.ini 1574: CustomPriority=15
spells.ini 1575: ACBuff=3
spells.ini 1576: ACRangeBuff=2
spells.ini 1577: ACAntiFly=5
spells.ini 1652: [62]
spells.ini 1653: Name=Invisibility
spells.ini 1654: Rarity=3
spells.ini 1655: TradeValue=30
spells.ini 1656: Category=4
spells.ini 1657: Realm=2
spells.ini 1658: CastingCost=30
spells.ini 1659: ResearchCost=3500
spells.ini 1660: AIResearchPriority=1127
spells.ini 1661: AIResearchGroup=29
spells.ini 1662: SpellTypeGroup=1
spells.ini 1663: CastingLocation=0
spells.ini 1664: EnchantmentID=28
spells.ini 1665: CustomPriority=40
spells.ini 1666: ACBuff=10
spells.ini 1741: [68]
spells.ini 1742: Name=Stasis
spells.ini 1743: Rarity=3
spells.ini 1744: TradeValue=28
spells.ini 1745: Category=0
spells.ini 1746: Realm=2
spells.ini 1747: CastingCost=35
spells.ini 1748: ResearchCost=3200
spells.ini 1749: AIResearchPriority=1345
spells.ini 1750: AIResearchGroup=14
spells.ini 1751: SavePenalty=-7
spells.ini 1752: SpellTypeGroup=5
spells.ini 1753: CastingLocation=2
spells.ini 1754: ACRangeBuff=4
spells.ini 1755: CustomPriority=8
spells.ini 1756: [69]
spells.ini 1757: Name=Magic Immunity
spells.ini 1758: Rarity=4
spells.ini 1759: TradeValue=39
spells.ini 1760: Category=4
spells.ini 1761: Realm=2
spells.ini 1762: CastingCost=45
spells.ini 1763: ResearchCost=15000
spells.ini 1764: AIResearchPriority=1595
spells.ini 1765: AIResearchGroup=29
spells.ini 1766: SpellTypeGroup=1
spells.ini 1767: CastingLocation=6
spells.ini 1768: SpellBlastThis=True
spells.ini 1769: EnchantmentID=30
spells.ini 1770: CustomPriority=20
spells.ini 1771: ACBuff=8
spells.ini 1816: [73]
spells.ini 1817: Name=Creature Binding
spells.ini 1818: Rarity=4
spells.ini 1819: TradeValue=38
spells.ini 1820: Category=4
spells.ini 1821: Realm=2
spells.ini 1822: CastingCost=55
spells.ini 1823: ResearchCost=8000
spells.ini 1824: AIResearchPriority=1600
spells.ini 1825: AIResearchGroup=47
spells.ini 1826: SavePenalty=-5
spells.ini 1827: SpellTypeGroup=13
spells.ini 1828: CastingLocation=255
spells.ini 1829: EnchantmentID=53
spells.ini 1830: ACCurse=5
spells.ini 2062: [89]
spells.ini 2063: Name=Warp Creature
spells.ini 2064: Rarity=1
spells.ini 2065: TradeValue=5
spells.ini 2066: Category=4
spells.ini 2067: Realm=3
spells.ini 2068: CastingCost=10
spells.ini 2069: ResearchCost=320
spells.ini 2070: AIResearchPriority=270
spells.ini 2071: AIResearchGroup=3
spells.ini 2072: SavePenalty=-5
spells.ini 2073: SpellTypeGroup=5
spells.ini 2074: CastingLocation=255
spells.ini 2075: ACCurse=2
spells.ini 2121: [93]
spells.ini 2122: Name=Chaos Channels
spells.ini 2123: Rarity=2
spells.ini 2124: TradeValue=15
spells.ini 2125: Category=4
spells.ini 2126: Realm=3
spells.ini 2127: CastingCost=50
spells.ini 2128: ResearchCost=700
spells.ini 2129: AIResearchPriority=180
spells.ini 2130: AIResearchGroup=7
spells.ini 2131: SpellTypeGroup=5
spells.ini 2132: CastingLocation=1
spells.ini 2133: CustomPriority=15
spells.ini 2218: [99]
spells.ini 2219: Name=Immolation
spells.ini 2220: Rarity=2
spells.ini 2221: TradeValue=9
spells.ini 2222: Category=4
spells.ini 2223: Realm=3
spells.ini 2224: CastingCost=13
spells.ini 2225: ResearchCost=1000
spells.ini 2226: AIResearchPriority=628
spells.ini 2227: AIResearchGroup=10
spells.ini 2228: Attack=10
spells.ini 2229: Area=True
spells.ini 2230: Fire=True
spells.ini 2231: SpellTypeGroup=1
spells.ini 2232: CastingLocation=0
spells.ini 2233: EnchantmentID=36
spells.ini 2234: CustomPriority=15
spells.ini 2235: ACBuff=4
spells.ini 2622: [125]
spells.ini 2623: Name=Healing
spells.ini 2624: Rarity=1
spells.ini 2625: TradeValue=15
spells.ini 2626: Category=0
spells.ini 2627: Realm=4
spells.ini 2628: CastingCost=15
spells.ini 2629: ResearchCost=280
spells.ini 2630: AIResearchPriority=50
spells.ini 2631: AIResearchGroup=19
spells.ini 2632: SpellTypeGroup=5
spells.ini 2633: CastingLocation=255
spells.ini 2634: ACSummon=2
spells.ini 2693: [130]
spells.ini 2694: Name=Heroism
spells.ini 2695: Rarity=1
spells.ini 2696: TradeValue=15
spells.ini 2697: Category=4
spells.ini 2698: Realm=4
spells.ini 2699: CastingCost=15
spells.ini 2700: ResearchCost=280
spells.ini 2701: AIResearchPriority=90
spells.ini 2702: AIResearchGroup=10
spells.ini 2703: SpellTypeGroup=15
spells.ini 2704: CastingLocation=0
spells.ini 2705: EnchantmentID=40
spells.ini 2706: CustomPriority=18
spells.ini 2707: CustomPrioritySpecial=110
spells.ini 2708: ACBuff=3
spells.ini 2709: [131]
spells.ini 2710: Name=True Sight
spells.ini 2711: Rarity=2
spells.ini 2712: TradeValue=10
spells.ini 2713: Category=4
spells.ini 2714: Realm=4
spells.ini 2715: CastingCost=12
spells.ini 2716: ResearchCost=500
spells.ini 2717: AIResearchPriority=623
spells.ini 2718: AIResearchGroup=7
spells.ini 2719: SpellTypeGroup=1
spells.ini 2720: CastingLocation=2
spells.ini 2721: EnchantmentID=41
spells.ini 2722: CustomPriority=5
spells.ini 2723: CustomPrioritySpecial=15
spells.ini 2724: ACBuff=1
spells.ini 2725: ACRangeBuff=2
spells.ini 3185: [164]
spells.ini 3186: Name=Cloak of Fear
spells.ini 3187: Rarity=1
spells.ini 3188: TradeValue=3
spells.ini 3189: Category=4
spells.ini 3190: Realm=5
spells.ini 3191: CastingCost=12
spells.ini 3192: ResearchCost=240
spells.ini 3193: AIResearchPriority=210
spells.ini 3194: AIResearchGroup=7
spells.ini 3195: SavePenalty=-3
spells.ini 3196: SpellTypeGroup=1
spells.ini 3197: CastingLocation=0
spells.ini 3198: EnchantmentID=45
spells.ini 3199: CustomPriority=5
spells.ini 3200: ACBuff=2
spells.ini 3245: [168]
spells.ini 3246: Name=Wraith Form
spells.ini 3247: Rarity=1
spells.ini 3248: TradeValue=15
spells.ini 3249: Category=4
spells.ini 3250: Realm=5
spells.ini 3251: CastingCost=11
spells.ini 3252: ResearchCost=360
spells.ini 3253: AIResearchPriority=80
spells.ini 3254: AIResearchGroup=7
spells.ini 3255: AIWatermove=True
spells.ini 3256: SpellTypeGroup=1
spells.ini 3257: CastingLocation=0
spells.ini 3258: EnchantmentID=47
spells.ini 3259: CustomPriority=15
spells.ini 3260: CustomPrioritySpecial=33
spells.ini 3261: ACBuff=1
spells.ini 3304: [172]
spells.ini 3305: Name=Possession
spells.ini 3306: Rarity=2
spells.ini 3307: TradeValue=26
spells.ini 3308: Category=4
spells.ini 3309: Realm=5
spells.ini 3310: CastingCost=35
spells.ini 3311: ResearchCost=1400
spells.ini 3312: AIResearchPriority=505
spells.ini 3313: AIResearchGroup=23
spells.ini 3314: SavePenalty=-3
spells.ini 3315: SpellTypeGroup=16
spells.ini 3316: CastingLocation=254
spells.ini 3317: EnchantmentID=52
spells.ini 3318: ACCurse=4
spells.ini 3319: ACSummon=4
spells.ini 3320: Death=True
spells.ini 3321: NonHero=True
spells.ini 3322: [173]
spells.ini 3323: Name=Lycanthropy
spells.ini 3324: Rarity=2
spells.ini 3325: TradeValue=16
spells.ini 3326: Category=4
spells.ini 3327: Realm=5
spells.ini 3328: CastingCost=95
spells.ini 3329: ResearchCost=700
spells.ini 3330: AIResearchPriority=20
spells.ini 3331: AIResearchGroup=46
spells.ini 3332: SpellTypeGroup=5
spells.ini 3333: CastingLocation=1
spells.ini 3334: NonHero=True
spells.ini 4143: [229]
spells.ini 4144: ; Destiny rename to Apotheosis, Apotheosis's casting cost increase to 444 to compensate for how better normal units become
spells.ini 4145: Name=Apotheosis
spells.ini 4146: Rarity=4
spells.ini 4147: TradeValue=37
spells.ini 4148: Category=4
spells.ini 4149: Realm=4
spells.ini 4150: CastingCost=360
spells.ini 4151: ResearchCost=12000
spells.ini 4152: AIResearchPriority=1828
spells.ini 4153: AIResearchGroup=55
spells.ini 4154: SpellTypeGroup=15
spells.ini 4155: CastingLocation=1
spells.ini 4156: SpellBlastThis=True
spells.ini 4157: EnchantmentID=57
spells.ini 4158: NonHero=True
```

## Declarations (verbatim `Typedec.pas`)

```text
Typedec.pas 36: Type ItemT = record
Typedec.pas 37:              name : string[30];
Typedec.pas 38:              spellcharge,chargeamount : integer;
Typedec.pas 39:              it, icon : integer;
Typedec.pas 40:              named : boolean;
Typedec.pas 41:              powers : array[1..maxmaxitempowers] of boolean;
Typedec.pas 42:              PLACEHOLDER : array[1..44] of byte;
Typedec.pas 43:              end;
Typedec.pas 149: type AttackFlagsT = record
Typedec.pas 150: doom,illusion,supernatural,armorpiercing,mysticsurge : boolean;
Typedec.pas 151: lifesteal,poison,destruction,stoningtouch,deathtouch,exorcise : boolean;
Typedec.pas 152: lifestealvalue,poisonvalue,destructionvalue,stoningtouchvalue,deathtouchvalue,exorcisevalue : integer;
Typedec.pas 153: placeholder : array[1..10] of integer;
Typedec.pas 154: end;
Typedec.pas 449: Type SpellTableT = array[0..MaxMaxspells] of record
Typedec.pas 450: name : string[30];
Typedec.pas 451: Rarity : integer;
Typedec.pas 452: AICat : integer;
Typedec.pas 453: AItrade: integer;
Typedec.pas 454: SpellGroup : integer;
Typedec.pas 455: Category : integer;
Typedec.pas 456: Realm : integer;
Typedec.pas 457: Loc,CCost, RCost : integer;
Typedec.pas 458: Disabled : boolean;
Typedec.pas 459: Attack,savepen : integer;
Typedec.pas 460: Illusion,Doom,Piercing,Lightning,Area : boolean;
Typedec.pas 461: Poison,Fire,Cold,Missile,Stoning,Death,Nonmagic,Corporeal : boolean;
Typedec.pas 462: Nonhero : boolean;
Typedec.pas 463: hitchance : integer;
Typedec.pas 464: Undeadpen,fantasticpen,normalpen : integer;
Typedec.pas 465: treasureoverride : integer;
Typedec.pas 466: invalidtreasure : boolean;
Typedec.pas 467: aiwatermove : boolean;
Typedec.pas 468: iscustom : boolean;
Typedec.pas 469: customanimation, custompriority, customprioritycombat, custompriorityspecial, customsound : integer;
Typedec.pas 470: summonedunit : integer;
Typedec.pas 471: EnchantmentID : integer;
Typedec.pas 472: irrecoverable, undeaddamage, spellblastneeded : boolean;
Typedec.pas 473: ACEffect : array[1..NofACEffects] of integer;
Typedec.pas 474: end;
```

Spell table: `[$708164]` -> `@Vars@SpellTable`, stride `$17*8 = $B8`, index bound `0..$190`.

## `@Vars@ExpToLevel` reference census (reconnaissance)

Every instruction in `$401000..$680000` whose operand is the pointer variable `[$708200]` (which holds `@Vars@ExpToLevel`'s address), with the next instruction that uses the loaded register as a memory operand, classified as a store if that operand is the destination (coordinator byte scan and Capstone decode; not a derivation):

- `$53DDA1` in `@Spelltargeting@ValidUnitSpellTarget`: read (`$53DDA7` `cmp eax, dword ptr [edx + 0xc]`)
- `$5580B4` in `@Aispelltargeting@AIResurrectionTarget`: read (`$5580BA` `mov eax, dword ptr [edx + eax*4 - 4]`)
- `$57F648` in `@Newgame@GenerateNewGame`: read (`$57F64E` `mov eax, dword ptr [edx + eax*4 - 4]`)
- `$58DDED` in `@Scripts@Run`: read (`$58DDF3` `mov eax, dword ptr [edx + eax*4 - 4]`)
- `$59370D` in `@Heroes@IncreaseHeroLevel`: read (`$593713` `mov eax, dword ptr [edx + eax*4 - 4]`)
- `$593742` in `@Heroes@IncreaseHeroLevel`: read (`$593748` `mov eax, dword ptr [edx + eax*4 - 4]`)
- `$5A7C44` in `@Units@unitgainexp`: read (`$5A7C4A` `mov eax, dword ptr [edx + eax*4 - 4]`)
- `$5A7C92` in `@Units@unitgainexp`: read (`$5A7C98` `mov eax, dword ptr [edx + eax*4 - 4]`)
- `$5A7D24` in `@Units@unitgainexp`: read (`$5A7D2A` `mov eax, dword ptr [edx + eax*4 - 4]`)
- `$5A7D72` in `@Units@unitgainexp`: read (`$5A7D78` `mov eax, dword ptr [edx + eax*4 - 4]`)
- `$5A7F72` in `@Units@UnitEXPToLevel`: read (`$5A7F78` `mov eax, dword ptr [edx + eax*4 - 4]`)
- `$5C5FB2` in `@Spells@SpellEffect`: read (`$5C5FB8` `cmp eax, dword ptr [ecx + edx*4 - 4]`)
- `$5EFB4C` in `@Game@AwardLairTreasure`: read (`$5EFB52` `cmp eax, dword ptr [ecx + edx*4 - 4]`)
- `$5F32C3` in `@Game@HeroOffer`: read (`$5F32C9` `cmp eax, dword ptr [ecx + edx*4 - 4]`)
- `$5F421A` in `@Game@MercenaryOffer`: read (`$5F4220` `mov eax, dword ptr [edx + eax*4 - 4]`)
- `$5F4501` in `@Game@HumanHireMercenary`: read (`$5F4507` `mov eax, dword ptr [edx + eax*4 - 4]`)
- `$5FDE5A` in `@Neutrals@GenerateRaiders`: read (`$5FDE60` `mov eax, dword ptr [edx + eax*4 - 4]`)
- `$633AA2` in `@Init@GameInitialize`: store (`$633AA8` `mov dword ptr [ecx + edx*4 - 4], eax`)
- `$649167` in `@Castercore@CreateMercenaryPreview`: read (`$64916D` `mov eax, dword ptr [edx + eax*4 - 4]`)

## UnicodeString literals referenced by the loader blocks

- `$62DD04` `'SpellTypeGroup'`
- `$62E038` `'EnchantmentID'`
- `$62E090` `'False'`
- `$62E0CC` `'True'`
- `$62E41C` `'Illusion'`
- `$62E530` `'Poison'`
- `$62E54C` `'Fire'`
- `$62E564` `'Cold'`
- `$62E57C` `'Missile'`
- `$62E598` `'Stoning'`
- `$62E5B4` `'Death'`
- `$62E5CC` `'NonMagic'`
- `$62E5EC` `'NonHero'`
- `$62E608` `'Corporeal'`

In the loader blocks `[ebp-4]` is the loop's spell index and `$421D14` converts it to the section-name string passed in `edx` (opaque; the section headers above are `[n]`).

## Disassembly

### @Game@Max, complete routine (TD32 bounds) (inside `@Game@Max`): `[$5FCFA8,$5FCFD1)` — 17 instructions; SHA256 `49c955facc5f11778f85a56df0a81a45ea4b090826ef875efba89ee22465fc31`

```text
5FCFA8  55                     push    ebp
5FCFA9  8bec                   mov     ebp, esp
5FCFAB  83c4f4                 add     esp, -0xc
5FCFAE  8955f8                 mov     dword ptr [ebp - 8{j}], edx
5FCFB1  8945fc                 mov     dword ptr [ebp - 4{i}], eax
5FCFB4  8b45fc                 mov     eax, dword ptr [ebp - 4{i}]
5FCFB7  3b45f8                 cmp     eax, dword ptr [ebp - 8{j}]
5FCFBA  7e08                   jle     0x5fcfc4
5FCFBC  8b45fc                 mov     eax, dword ptr [ebp - 4{i}]
5FCFBF  8945f4                 mov     dword ptr [ebp - 0xc{Result}], eax
5FCFC2  eb06                   jmp     0x5fcfca
5FCFC4  8b45f8                 mov     eax, dword ptr [ebp - 8{j}]
5FCFC7  8945f4                 mov     dword ptr [ebp - 0xc{Result}], eax
5FCFCA  8b45f4                 mov     eax, dword ptr [ebp - 0xc{Result}]
5FCFCD  8be5                   mov     esp, ebp
5FCFCF  5d                     pop     ebp
5FCFD0  c3                     ret
```

### INI loader block storing spell-table dword `+$2C` (inside `@Init@LoadSpellsINI`): `[$62BD19,$62BD60)` — 18 instructions; SHA256 `51ec1c44f86f7f78623f04e747f282c62f2980effa69f94f29434ce2e946f043`

```text
62BD19  6a00                   push    0
62BD1B  8d951cfcffff           lea     edx, [ebp - 0x3e4]
62BD21  8b45fc                 mov     eax, dword ptr [ebp - 4]
62BD24  e8eb5fdfff             call    0x421d14  ; ?
62BD29  8b951cfcffff           mov     edx, dword ptr [ebp - 0x3e4]
62BD2F  b904dd6200             mov     ecx, 0x62dd04
62BD34  8b45f4                 mov     eax, dword ptr [ebp - 0xc]
62BD37  8b18                   mov     ebx, dword ptr [eax]
62BD39  ff530c                 call    dword ptr [ebx + 0xc]
62BD3C  8b55fc                 mov     edx, dword ptr [ebp - 4]
62BD3F  81fa90010000           cmp     edx, 0x190
62BD45  7605                   jbe     0x62bd4c
62BD47  e894b1ddff             call    0x406ee0  ; @System@@BoundErr
62BD4C  6bd217                 imul    edx, edx, 0x17
62BD4F  7105                   jno     0x62bd56
62BD51  e892b1ddff             call    0x406ee8  ; @System@@IntOver
62BD56  8b0d64817000           mov     ecx, dword ptr [0x708164]
62BD5C  8944d12c               mov     dword ptr [ecx + edx*8 + 0x2c], eax
```

### INI loader block storing spell-table dword `+$90` (inside `@Init@LoadSpellsINI`): `[$62C49B,$62C4E5)` — 18 instructions; SHA256 `3686e9e05ada49e0634b777b39ddc3cd47d9ac59f4d1cf92501e8b436767087f`

```text
62C49B  6aff                   push    -1
62C49D  8d9588fbffff           lea     edx, [ebp - 0x478]
62C4A3  8b45fc                 mov     eax, dword ptr [ebp - 4]
62C4A6  e86958dfff             call    0x421d14  ; ?
62C4AB  8b9588fbffff           mov     edx, dword ptr [ebp - 0x478]
62C4B1  b938e06200             mov     ecx, 0x62e038
62C4B6  8b45f4                 mov     eax, dword ptr [ebp - 0xc]
62C4B9  8b18                   mov     ebx, dword ptr [eax]
62C4BB  ff530c                 call    dword ptr [ebx + 0xc]
62C4BE  8b55fc                 mov     edx, dword ptr [ebp - 4]
62C4C1  81fa90010000           cmp     edx, 0x190
62C4C7  7605                   jbe     0x62c4ce
62C4C9  e812aaddff             call    0x406ee0  ; @System@@BoundErr
62C4CE  6bd217                 imul    edx, edx, 0x17
62C4D1  7105                   jno     0x62c4d8
62C4D3  e810aaddff             call    0x406ee8  ; @System@@IntOver
62C4D8  8b0d64817000           mov     ecx, dword ptr [0x708164]
62C4DE  8984d190000000         mov     dword ptr [ecx + edx*8 + 0x90], eax
```

### INI loader block storing spell-table byte `+$50` (inside `@Init@LoadSpellsINI`): `[$62CCDE,$62CD67)` — 34 instructions; SHA256 `45b29a61aa10af57f910b93f0ec1917e4a8508d267088a9afe49e0f3c1a160af`

```text
62CCDE  6890e06200             push    0x62e090
62CCE3  8d850cfbffff           lea     eax, [ebp - 0x4f4]
62CCE9  50                     push    eax
62CCEA  8d9508fbffff           lea     edx, [ebp - 0x4f8]
62CCF0  8b45fc                 mov     eax, dword ptr [ebp - 4]
62CCF3  e81c50dfff             call    0x421d14  ; ?
62CCF8  8b9508fbffff           mov     edx, dword ptr [ebp - 0x4f8]
62CCFE  b91ce46200             mov     ecx, 0x62e41c
62CD03  8b45f4                 mov     eax, dword ptr [ebp - 0xc]
62CD06  8b18                   mov     ebx, dword ptr [eax]
62CD08  ff5304                 call    dword ptr [ebx + 4]
62CD0B  8b850cfbffff           mov     eax, dword ptr [ebp - 0x4f4]
62CD11  bacce06200             mov     edx, 0x62e0cc
62CD16  e8cdd0ddff             call    0x409de8  ; @System@@UStrEqual
62CD1B  7526                   jne     0x62cd43
62CD1D  8b45fc                 mov     eax, dword ptr [ebp - 4]
62CD20  3d90010000             cmp     eax, 0x190
62CD25  7605                   jbe     0x62cd2c
62CD27  e8b4a1ddff             call    0x406ee0  ; @System@@BoundErr
62CD2C  6bc017                 imul    eax, eax, 0x17
62CD2F  7105                   jno     0x62cd36
62CD31  e8b2a1ddff             call    0x406ee8  ; @System@@IntOver
62CD36  8b1564817000           mov     edx, dword ptr [0x708164]
62CD3C  c644c25001             mov     byte ptr [edx + eax*8 + 0x50], 1
62CD41  eb24                   jmp     0x62cd67
62CD43  8b45fc                 mov     eax, dword ptr [ebp - 4]
62CD46  3d90010000             cmp     eax, 0x190
62CD4B  7605                   jbe     0x62cd52
62CD4D  e88ea1ddff             call    0x406ee0  ; @System@@BoundErr
62CD52  6bc017                 imul    eax, eax, 0x17
62CD55  7105                   jno     0x62cd5c
62CD57  e88ca1ddff             call    0x406ee8  ; @System@@IntOver
62CD5C  8b1564817000           mov     edx, dword ptr [0x708164]
62CD62  c644c25000             mov     byte ptr [edx + eax*8 + 0x50], 0
```

### INI loader block storing spell-table byte `+$55` (inside `@Init@LoadSpellsINI`): `[$62D0E8,$62D171)` — 34 instructions; SHA256 `c1381fe0ce4267bb1608ed3d930d3d8f43a45e8b60fcedea8a729be9490dc681`

```text
62D0E8  6890e06200             push    0x62e090
62D0ED  8d85d4faffff           lea     eax, [ebp - 0x52c]
62D0F3  50                     push    eax
62D0F4  8d95d0faffff           lea     edx, [ebp - 0x530]
62D0FA  8b45fc                 mov     eax, dword ptr [ebp - 4]
62D0FD  e8124cdfff             call    0x421d14  ; ?
62D102  8b95d0faffff           mov     edx, dword ptr [ebp - 0x530]
62D108  b930e56200             mov     ecx, 0x62e530
62D10D  8b45f4                 mov     eax, dword ptr [ebp - 0xc]
62D110  8b18                   mov     ebx, dword ptr [eax]
62D112  ff5304                 call    dword ptr [ebx + 4]
62D115  8b85d4faffff           mov     eax, dword ptr [ebp - 0x52c]
62D11B  bacce06200             mov     edx, 0x62e0cc
62D120  e8c3ccddff             call    0x409de8  ; @System@@UStrEqual
62D125  7526                   jne     0x62d14d
62D127  8b45fc                 mov     eax, dword ptr [ebp - 4]
62D12A  3d90010000             cmp     eax, 0x190
62D12F  7605                   jbe     0x62d136
62D131  e8aa9dddff             call    0x406ee0  ; @System@@BoundErr
62D136  6bc017                 imul    eax, eax, 0x17
62D139  7105                   jno     0x62d140
62D13B  e8a89dddff             call    0x406ee8  ; @System@@IntOver
62D140  8b1564817000           mov     edx, dword ptr [0x708164]
62D146  c644c25501             mov     byte ptr [edx + eax*8 + 0x55], 1
62D14B  eb24                   jmp     0x62d171
62D14D  8b45fc                 mov     eax, dword ptr [ebp - 4]
62D150  3d90010000             cmp     eax, 0x190
62D155  7605                   jbe     0x62d15c
62D157  e8849dddff             call    0x406ee0  ; @System@@BoundErr
62D15C  6bc017                 imul    eax, eax, 0x17
62D15F  7105                   jno     0x62d166
62D161  e8829dddff             call    0x406ee8  ; @System@@IntOver
62D166  8b1564817000           mov     edx, dword ptr [0x708164]
62D16C  c644c25500             mov     byte ptr [edx + eax*8 + 0x55], 0
```

### INI loader block storing spell-table byte `+$56` (inside `@Init@LoadSpellsINI`): `[$62D171,$62D1FA)` — 34 instructions; SHA256 `de11c39aecb5812acf922ae174f27dcde533ee630cc95b808422a93f8b8c619c`

```text
62D171  6890e06200             push    0x62e090
62D176  8d85ccfaffff           lea     eax, [ebp - 0x534]
62D17C  50                     push    eax
62D17D  8d95c8faffff           lea     edx, [ebp - 0x538]
62D183  8b45fc                 mov     eax, dword ptr [ebp - 4]
62D186  e8894bdfff             call    0x421d14  ; ?
62D18B  8b95c8faffff           mov     edx, dword ptr [ebp - 0x538]
62D191  b94ce56200             mov     ecx, 0x62e54c
62D196  8b45f4                 mov     eax, dword ptr [ebp - 0xc]
62D199  8b18                   mov     ebx, dword ptr [eax]
62D19B  ff5304                 call    dword ptr [ebx + 4]
62D19E  8b85ccfaffff           mov     eax, dword ptr [ebp - 0x534]
62D1A4  bacce06200             mov     edx, 0x62e0cc
62D1A9  e83accddff             call    0x409de8  ; @System@@UStrEqual
62D1AE  7526                   jne     0x62d1d6
62D1B0  8b45fc                 mov     eax, dword ptr [ebp - 4]
62D1B3  3d90010000             cmp     eax, 0x190
62D1B8  7605                   jbe     0x62d1bf
62D1BA  e8219dddff             call    0x406ee0  ; @System@@BoundErr
62D1BF  6bc017                 imul    eax, eax, 0x17
62D1C2  7105                   jno     0x62d1c9
62D1C4  e81f9dddff             call    0x406ee8  ; @System@@IntOver
62D1C9  8b1564817000           mov     edx, dword ptr [0x708164]
62D1CF  c644c25601             mov     byte ptr [edx + eax*8 + 0x56], 1
62D1D4  eb24                   jmp     0x62d1fa
62D1D6  8b45fc                 mov     eax, dword ptr [ebp - 4]
62D1D9  3d90010000             cmp     eax, 0x190
62D1DE  7605                   jbe     0x62d1e5
62D1E0  e8fb9cddff             call    0x406ee0  ; @System@@BoundErr
62D1E5  6bc017                 imul    eax, eax, 0x17
62D1E8  7105                   jno     0x62d1ef
62D1EA  e8f99cddff             call    0x406ee8  ; @System@@IntOver
62D1EF  8b1564817000           mov     edx, dword ptr [0x708164]
62D1F5  c644c25600             mov     byte ptr [edx + eax*8 + 0x56], 0
```

### INI loader block storing spell-table byte `+$57` (inside `@Init@LoadSpellsINI`): `[$62D1FA,$62D283)` — 34 instructions; SHA256 `bb69f1cb7be930e1f992d59e109eec77cdffe367ced97e155a45942726896776`

```text
62D1FA  6890e06200             push    0x62e090
62D1FF  8d85c4faffff           lea     eax, [ebp - 0x53c]
62D205  50                     push    eax
62D206  8d95c0faffff           lea     edx, [ebp - 0x540]
62D20C  8b45fc                 mov     eax, dword ptr [ebp - 4]
62D20F  e8004bdfff             call    0x421d14  ; ?
62D214  8b95c0faffff           mov     edx, dword ptr [ebp - 0x540]
62D21A  b964e56200             mov     ecx, 0x62e564
62D21F  8b45f4                 mov     eax, dword ptr [ebp - 0xc]
62D222  8b18                   mov     ebx, dword ptr [eax]
62D224  ff5304                 call    dword ptr [ebx + 4]
62D227  8b85c4faffff           mov     eax, dword ptr [ebp - 0x53c]
62D22D  bacce06200             mov     edx, 0x62e0cc
62D232  e8b1cbddff             call    0x409de8  ; @System@@UStrEqual
62D237  7526                   jne     0x62d25f
62D239  8b45fc                 mov     eax, dword ptr [ebp - 4]
62D23C  3d90010000             cmp     eax, 0x190
62D241  7605                   jbe     0x62d248
62D243  e8989cddff             call    0x406ee0  ; @System@@BoundErr
62D248  6bc017                 imul    eax, eax, 0x17
62D24B  7105                   jno     0x62d252
62D24D  e8969cddff             call    0x406ee8  ; @System@@IntOver
62D252  8b1564817000           mov     edx, dword ptr [0x708164]
62D258  c644c25701             mov     byte ptr [edx + eax*8 + 0x57], 1
62D25D  eb24                   jmp     0x62d283
62D25F  8b45fc                 mov     eax, dword ptr [ebp - 4]
62D262  3d90010000             cmp     eax, 0x190
62D267  7605                   jbe     0x62d26e
62D269  e8729cddff             call    0x406ee0  ; @System@@BoundErr
62D26E  6bc017                 imul    eax, eax, 0x17
62D271  7105                   jno     0x62d278
62D273  e8709cddff             call    0x406ee8  ; @System@@IntOver
62D278  8b1564817000           mov     edx, dword ptr [0x708164]
62D27E  c644c25700             mov     byte ptr [edx + eax*8 + 0x57], 0
```

### INI loader block storing spell-table byte `+$58` (inside `@Init@LoadSpellsINI`): `[$62D283,$62D30C)` — 34 instructions; SHA256 `6eed803c44ca2c16db035ed01f252d91dc7d4875274134e444a16fd803259a5e`

```text
62D283  6890e06200             push    0x62e090
62D288  8d85bcfaffff           lea     eax, [ebp - 0x544]
62D28E  50                     push    eax
62D28F  8d95b8faffff           lea     edx, [ebp - 0x548]
62D295  8b45fc                 mov     eax, dword ptr [ebp - 4]
62D298  e8774adfff             call    0x421d14  ; ?
62D29D  8b95b8faffff           mov     edx, dword ptr [ebp - 0x548]
62D2A3  b97ce56200             mov     ecx, 0x62e57c
62D2A8  8b45f4                 mov     eax, dword ptr [ebp - 0xc]
62D2AB  8b18                   mov     ebx, dword ptr [eax]
62D2AD  ff5304                 call    dword ptr [ebx + 4]
62D2B0  8b85bcfaffff           mov     eax, dword ptr [ebp - 0x544]
62D2B6  bacce06200             mov     edx, 0x62e0cc
62D2BB  e828cbddff             call    0x409de8  ; @System@@UStrEqual
62D2C0  7526                   jne     0x62d2e8
62D2C2  8b45fc                 mov     eax, dword ptr [ebp - 4]
62D2C5  3d90010000             cmp     eax, 0x190
62D2CA  7605                   jbe     0x62d2d1
62D2CC  e80f9cddff             call    0x406ee0  ; @System@@BoundErr
62D2D1  6bc017                 imul    eax, eax, 0x17
62D2D4  7105                   jno     0x62d2db
62D2D6  e80d9cddff             call    0x406ee8  ; @System@@IntOver
62D2DB  8b1564817000           mov     edx, dword ptr [0x708164]
62D2E1  c644c25801             mov     byte ptr [edx + eax*8 + 0x58], 1
62D2E6  eb24                   jmp     0x62d30c
62D2E8  8b45fc                 mov     eax, dword ptr [ebp - 4]
62D2EB  3d90010000             cmp     eax, 0x190
62D2F0  7605                   jbe     0x62d2f7
62D2F2  e8e99bddff             call    0x406ee0  ; @System@@BoundErr
62D2F7  6bc017                 imul    eax, eax, 0x17
62D2FA  7105                   jno     0x62d301
62D2FC  e8e79bddff             call    0x406ee8  ; @System@@IntOver
62D301  8b1564817000           mov     edx, dword ptr [0x708164]
62D307  c644c25800             mov     byte ptr [edx + eax*8 + 0x58], 0
```

### INI loader block storing spell-table byte `+$59` (inside `@Init@LoadSpellsINI`): `[$62D30C,$62D395)` — 34 instructions; SHA256 `9af2f88bcae727503c03130a9fee39b13432d32e9a823eb95bab5984c6a3fd67`

```text
62D30C  6890e06200             push    0x62e090
62D311  8d85b4faffff           lea     eax, [ebp - 0x54c]
62D317  50                     push    eax
62D318  8d95b0faffff           lea     edx, [ebp - 0x550]
62D31E  8b45fc                 mov     eax, dword ptr [ebp - 4]
62D321  e8ee49dfff             call    0x421d14  ; ?
62D326  8b95b0faffff           mov     edx, dword ptr [ebp - 0x550]
62D32C  b998e56200             mov     ecx, 0x62e598
62D331  8b45f4                 mov     eax, dword ptr [ebp - 0xc]
62D334  8b18                   mov     ebx, dword ptr [eax]
62D336  ff5304                 call    dword ptr [ebx + 4]
62D339  8b85b4faffff           mov     eax, dword ptr [ebp - 0x54c]
62D33F  bacce06200             mov     edx, 0x62e0cc
62D344  e89fcaddff             call    0x409de8  ; @System@@UStrEqual
62D349  7526                   jne     0x62d371
62D34B  8b45fc                 mov     eax, dword ptr [ebp - 4]
62D34E  3d90010000             cmp     eax, 0x190
62D353  7605                   jbe     0x62d35a
62D355  e8869bddff             call    0x406ee0  ; @System@@BoundErr
62D35A  6bc017                 imul    eax, eax, 0x17
62D35D  7105                   jno     0x62d364
62D35F  e8849bddff             call    0x406ee8  ; @System@@IntOver
62D364  8b1564817000           mov     edx, dword ptr [0x708164]
62D36A  c644c25901             mov     byte ptr [edx + eax*8 + 0x59], 1
62D36F  eb24                   jmp     0x62d395
62D371  8b45fc                 mov     eax, dword ptr [ebp - 4]
62D374  3d90010000             cmp     eax, 0x190
62D379  7605                   jbe     0x62d380
62D37B  e8609bddff             call    0x406ee0  ; @System@@BoundErr
62D380  6bc017                 imul    eax, eax, 0x17
62D383  7105                   jno     0x62d38a
62D385  e85e9bddff             call    0x406ee8  ; @System@@IntOver
62D38A  8b1564817000           mov     edx, dword ptr [0x708164]
62D390  c644c25900             mov     byte ptr [edx + eax*8 + 0x59], 0
```

### INI loader block storing spell-table byte `+$5A` (inside `@Init@LoadSpellsINI`): `[$62D395,$62D41E)` — 34 instructions; SHA256 `59e687f4469f0baa7f08f895a6dc1bdb2aad77298dcda1ff2d521fd91d7bb7ef`

```text
62D395  6890e06200             push    0x62e090
62D39A  8d85acfaffff           lea     eax, [ebp - 0x554]
62D3A0  50                     push    eax
62D3A1  8d95a8faffff           lea     edx, [ebp - 0x558]
62D3A7  8b45fc                 mov     eax, dword ptr [ebp - 4]
62D3AA  e86549dfff             call    0x421d14  ; ?
62D3AF  8b95a8faffff           mov     edx, dword ptr [ebp - 0x558]
62D3B5  b9b4e56200             mov     ecx, 0x62e5b4
62D3BA  8b45f4                 mov     eax, dword ptr [ebp - 0xc]
62D3BD  8b18                   mov     ebx, dword ptr [eax]
62D3BF  ff5304                 call    dword ptr [ebx + 4]
62D3C2  8b85acfaffff           mov     eax, dword ptr [ebp - 0x554]
62D3C8  bacce06200             mov     edx, 0x62e0cc
62D3CD  e816caddff             call    0x409de8  ; @System@@UStrEqual
62D3D2  7526                   jne     0x62d3fa
62D3D4  8b45fc                 mov     eax, dword ptr [ebp - 4]
62D3D7  3d90010000             cmp     eax, 0x190
62D3DC  7605                   jbe     0x62d3e3
62D3DE  e8fd9addff             call    0x406ee0  ; @System@@BoundErr
62D3E3  6bc017                 imul    eax, eax, 0x17
62D3E6  7105                   jno     0x62d3ed
62D3E8  e8fb9addff             call    0x406ee8  ; @System@@IntOver
62D3ED  8b1564817000           mov     edx, dword ptr [0x708164]
62D3F3  c644c25a01             mov     byte ptr [edx + eax*8 + 0x5a], 1
62D3F8  eb24                   jmp     0x62d41e
62D3FA  8b45fc                 mov     eax, dword ptr [ebp - 4]
62D3FD  3d90010000             cmp     eax, 0x190
62D402  7605                   jbe     0x62d409
62D404  e8d79addff             call    0x406ee0  ; @System@@BoundErr
62D409  6bc017                 imul    eax, eax, 0x17
62D40C  7105                   jno     0x62d413
62D40E  e8d59addff             call    0x406ee8  ; @System@@IntOver
62D413  8b1564817000           mov     edx, dword ptr [0x708164]
62D419  c644c25a00             mov     byte ptr [edx + eax*8 + 0x5a], 0
```

### INI loader block storing spell-table byte `+$5B` (inside `@Init@LoadSpellsINI`): `[$62D41E,$62D4A7)` — 34 instructions; SHA256 `98dc9534c355051b5db99db9defd828262b71b04185c994056484c833e91ba9d`

```text
62D41E  6890e06200             push    0x62e090
62D423  8d85a4faffff           lea     eax, [ebp - 0x55c]
62D429  50                     push    eax
62D42A  8d95a0faffff           lea     edx, [ebp - 0x560]
62D430  8b45fc                 mov     eax, dword ptr [ebp - 4]
62D433  e8dc48dfff             call    0x421d14  ; ?
62D438  8b95a0faffff           mov     edx, dword ptr [ebp - 0x560]
62D43E  b9cce56200             mov     ecx, 0x62e5cc
62D443  8b45f4                 mov     eax, dword ptr [ebp - 0xc]
62D446  8b18                   mov     ebx, dword ptr [eax]
62D448  ff5304                 call    dword ptr [ebx + 4]
62D44B  8b85a4faffff           mov     eax, dword ptr [ebp - 0x55c]
62D451  bacce06200             mov     edx, 0x62e0cc
62D456  e88dc9ddff             call    0x409de8  ; @System@@UStrEqual
62D45B  7526                   jne     0x62d483
62D45D  8b45fc                 mov     eax, dword ptr [ebp - 4]
62D460  3d90010000             cmp     eax, 0x190
62D465  7605                   jbe     0x62d46c
62D467  e8749addff             call    0x406ee0  ; @System@@BoundErr
62D46C  6bc017                 imul    eax, eax, 0x17
62D46F  7105                   jno     0x62d476
62D471  e8729addff             call    0x406ee8  ; @System@@IntOver
62D476  8b1564817000           mov     edx, dword ptr [0x708164]
62D47C  c644c25b01             mov     byte ptr [edx + eax*8 + 0x5b], 1
62D481  eb24                   jmp     0x62d4a7
62D483  8b45fc                 mov     eax, dword ptr [ebp - 4]
62D486  3d90010000             cmp     eax, 0x190
62D48B  7605                   jbe     0x62d492
62D48D  e84e9addff             call    0x406ee0  ; @System@@BoundErr
62D492  6bc017                 imul    eax, eax, 0x17
62D495  7105                   jno     0x62d49c
62D497  e84c9addff             call    0x406ee8  ; @System@@IntOver
62D49C  8b1564817000           mov     edx, dword ptr [0x708164]
62D4A2  c644c25b00             mov     byte ptr [edx + eax*8 + 0x5b], 0
```

### INI loader block storing spell-table byte `+$5C` (inside `@Init@LoadSpellsINI`): `[$62D530,$62D5B9)` — 34 instructions; SHA256 `d1ccc46483beaefeef7f659e085b44105003f02f4f62cd30fa87ada47800b93b`

```text
62D530  6890e06200             push    0x62e090
62D535  8d8594faffff           lea     eax, [ebp - 0x56c]
62D53B  50                     push    eax
62D53C  8d9590faffff           lea     edx, [ebp - 0x570]
62D542  8b45fc                 mov     eax, dword ptr [ebp - 4]
62D545  e8ca47dfff             call    0x421d14  ; ?
62D54A  8b9590faffff           mov     edx, dword ptr [ebp - 0x570]
62D550  b908e66200             mov     ecx, 0x62e608
62D555  8b45f4                 mov     eax, dword ptr [ebp - 0xc]
62D558  8b18                   mov     ebx, dword ptr [eax]
62D55A  ff5304                 call    dword ptr [ebx + 4]
62D55D  8b8594faffff           mov     eax, dword ptr [ebp - 0x56c]
62D563  bacce06200             mov     edx, 0x62e0cc
62D568  e87bc8ddff             call    0x409de8  ; @System@@UStrEqual
62D56D  7526                   jne     0x62d595
62D56F  8b45fc                 mov     eax, dword ptr [ebp - 4]
62D572  3d90010000             cmp     eax, 0x190
62D577  7605                   jbe     0x62d57e
62D579  e86299ddff             call    0x406ee0  ; @System@@BoundErr
62D57E  6bc017                 imul    eax, eax, 0x17
62D581  7105                   jno     0x62d588
62D583  e86099ddff             call    0x406ee8  ; @System@@IntOver
62D588  8b1564817000           mov     edx, dword ptr [0x708164]
62D58E  c644c25c01             mov     byte ptr [edx + eax*8 + 0x5c], 1
62D593  eb24                   jmp     0x62d5b9
62D595  8b45fc                 mov     eax, dword ptr [ebp - 4]
62D598  3d90010000             cmp     eax, 0x190
62D59D  7605                   jbe     0x62d5a4
62D59F  e83c99ddff             call    0x406ee0  ; @System@@BoundErr
62D5A4  6bc017                 imul    eax, eax, 0x17
62D5A7  7105                   jno     0x62d5ae
62D5A9  e83a99ddff             call    0x406ee8  ; @System@@IntOver
62D5AE  8b1564817000           mov     edx, dword ptr [0x708164]
62D5B4  c644c25c00             mov     byte ptr [edx + eax*8 + 0x5c], 0
```

### INI loader block storing spell-table byte `+$5D` (inside `@Init@LoadSpellsINI`): `[$62D4A7,$62D530)` — 34 instructions; SHA256 `3770e590fb3040c0c3abb7bc5718975da6da5f6ae55c84240318ca7b59a5792d`

```text
62D4A7  6890e06200             push    0x62e090
62D4AC  8d859cfaffff           lea     eax, [ebp - 0x564]
62D4B2  50                     push    eax
62D4B3  8d9598faffff           lea     edx, [ebp - 0x568]
62D4B9  8b45fc                 mov     eax, dword ptr [ebp - 4]
62D4BC  e85348dfff             call    0x421d14  ; ?
62D4C1  8b9598faffff           mov     edx, dword ptr [ebp - 0x568]
62D4C7  b9ece56200             mov     ecx, 0x62e5ec
62D4CC  8b45f4                 mov     eax, dword ptr [ebp - 0xc]
62D4CF  8b18                   mov     ebx, dword ptr [eax]
62D4D1  ff5304                 call    dword ptr [ebx + 4]
62D4D4  8b859cfaffff           mov     eax, dword ptr [ebp - 0x564]
62D4DA  bacce06200             mov     edx, 0x62e0cc
62D4DF  e804c9ddff             call    0x409de8  ; @System@@UStrEqual
62D4E4  7526                   jne     0x62d50c
62D4E6  8b45fc                 mov     eax, dword ptr [ebp - 4]
62D4E9  3d90010000             cmp     eax, 0x190
62D4EE  7605                   jbe     0x62d4f5
62D4F0  e8eb99ddff             call    0x406ee0  ; @System@@BoundErr
62D4F5  6bc017                 imul    eax, eax, 0x17
62D4F8  7105                   jno     0x62d4ff
62D4FA  e8e999ddff             call    0x406ee8  ; @System@@IntOver
62D4FF  8b1564817000           mov     edx, dword ptr [0x708164]
62D505  c644c25d01             mov     byte ptr [edx + eax*8 + 0x5d], 1
62D50A  eb24                   jmp     0x62d530
62D50C  8b45fc                 mov     eax, dword ptr [ebp - 4]
62D50F  3d90010000             cmp     eax, 0x190
62D514  7605                   jbe     0x62d51b
62D516  e8c599ddff             call    0x406ee0  ; @System@@BoundErr
62D51B  6bc017                 imul    eax, eax, 0x17
62D51E  7105                   jno     0x62d525
62D520  e8c399ddff             call    0x406ee8  ; @System@@IntOver
62D525  8b1564817000           mov     edx, dword ptr [0x708164]
62D52B  c644c25d00             mov     byte ptr [edx + eax*8 + 0x5d], 0
```

Total continuation instructions: **393** (packet 778; combined limit 1,800).
