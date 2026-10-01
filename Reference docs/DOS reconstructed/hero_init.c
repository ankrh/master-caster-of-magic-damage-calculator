/* MoM 1.31 native hero initialization and raw transfer bridge.
 * Address-backed Method B source; identities, bounds and unresolved context:
 * F41.1.hero-initializer.evidence.md. Physical words +2/+4 use little-endian bytes.
 */

/* Exact-width notation; these are not host-dependent C typedefs. */
typedef uint8  u8;
typedef int8   s8;
typedef uint16 u16;
typedef int16  s16;
typedef uint32 u32;
typedef int32  s32;

u16 rd16(const u8 far *p);       /* little-endian word */
void wr16(u8 far *p, u16 x);     /* p[0]=low byte; p[1]=high byte */
s16 S16(u16 bits);              /* signed reinterpretation */

/*
 * Native destination record, stride 12:
 * +00..01: reset to zero
 * +02..03: word w2, loaded into DX by flag operations
 * +04..05: word w4, loaded into AX by flag operations
 * +06:     low byte of the working value6
 * +07..0A: low-byte copies from four template words
 * +0B:     untouched by initializer
 *
 * Template, stride 18:
 * +00 count
 * +02 selector
 * +04 initial w2
 * +06 initial w4
 * +08 value6
 * +0A source for destination +07
 * +0C source for destination +08
 * +0E source for destination +09
 * +10 source for destination +0A
 */

r[4] = (u8)w4;  r[5] = (u8)(w4 >> 8);  /* word store at 4826F */
r[2] = (u8)w2;  r[3] = (u8)(w2 >> 8);  /* word store at 48273 */

u32 F = ((u32)w2 << 16) | w4;  /* register concatenation */
u32 A = w2 | ((u32)w4 << 16);  /* little-endian dword at record +2 */

F == ((A << 16) | (A >> 16)); /* 32-bit rotation */

/* count, selector, w2, w4, value6, byte7, byte8, byte9, byteA */
static const u16 T[35][9] = {
 /* 00 @27AE0 */ {0,0,0x1000,0x0000,0,0x00,0x00,0x00,0x00},
 /* 01 @27AF2 */ {0,0,0x8000,0x0000,0,0x00,0x00,0x00,0x00},
 /* 02 @27B04 */ {0,1,0x0000,0x0020,2,0x2A,0x30,0x00,0x00},
 /* 03 @27B16 */ {0,0,0x0000,0x2000,0,0x00,0x00,0x00,0x00},
 /* 04 @27B28 */ {0,0,0x0000,0x0000,1,0x02,0x00,0x00,0x00},
 /* 05 @27B3A */ {0,0,0x0001,0x4000,1,0x2E,0x35,0x00,0x00},
 /* 06 @27B4C */ {1,0,0x0000,0x0000,0,0x00,0x00,0x00,0x00},
 /* 07 @27B5E */ {1,1,0x0000,0x4000,2,0x7D,0x00,0x00,0x00},
 /* 08 @27B70 */ {1,0,0x0040,0x4000,0,0x00,0x00,0x00,0x00},
 /* 09 @27B82 */ {0,0,0x0000,0xD000,0,0x00,0x00,0x00,0x00},
 /* 10 @27B94 */ {0,0,0x0000,0x0000,2,0x0D,0x16,0x05,0x00},
 /* 11 @27BA6 */ {1,0,0x0000,0x0400,0,0x00,0x00,0x00,0x00},
 /* 12 @27BB8 */ {1,2,0x0000,0x0000,1,0x56,0x58,0x5E,0x00},
 /* 13 @27BCA */ {1,1,0x0000,0x0004,3,0x53,0x60,0x5A,0x6D},
 /* 14 @27BDC */ {1,0,0x0040,0x0000,0,0x00,0x00,0x00,0x00},
 /* 15 @27BEE */ {1,1,0x0000,0x0000,2,0x2F,0x2C,0x00,0x00},
 /* 16 @27C00 */ {0,0,0x8000,0x0000,1,0x02,0x07,0x00,0x00},
 /* 17 @27C12 */ {2,0,0x8000,0x0000,0,0x00,0x00,0x00,0x00},
 /* 18 @27C24 */ {2,1,0x0000,0x5000,3,0xA9,0xAA,0xAE,0xAC},
 /* 19 @27C36 */ {2,2,0x0000,0x0000,1,0x00,0x00,0x00,0x00},
 /* 20 @27C48 */ {2,0,0x0040,0x0000,0,0x00,0x00,0x00,0x00},
 /* 21 @27C5A */ {1,0,0x0011,0x0000,0,0x00,0x00,0x00,0x00},
 /* 22 @27C6C */ {1,0,0x8040,0x5000,0,0x00,0x00,0x00,0x00},
 /* 23 @27C7E */ {1,1,0x0000,0x0000,5,0x5B,0x65,0x68,0x00},
 /* 24 @27C90 */ {5,2,0x0000,0x0000,1,0x00,0x00,0x00,0x00},
 /* 25 @27CA2 */ {2,1,0x0000,0x4000,3,0x32,0x35,0x43,0x00},
 /* 26 @27CB4 */ {1,0,0x9209,0x0000,0,0x00,0x00,0x00,0x00},
 /* 27 @27CC6 */ {0,0,0x0000,0x7204,4,0x86,0x7D,0x8C,0x96},
 /* 28 @27CD8 */ {1,0,0x0008,0x0101,0,0x00,0x00,0x00,0x00},
 /* 29 @27CEA */ {1,0,0x9048,0x0000,0,0x00,0x00,0x00,0x00},
 /* 30 @27CFC */ {3,2,0x0040,0x4000,1,0x29,0x38,0x00,0x00},
 /* 31 @27D0E */ {1,0,0x1012,0x2000,0,0x00,0x00,0x00,0x00},
 /* 32 @27D20 */ {2,1,0x0000,0x0004,4,0xA2,0xA5,0xC3,0xB6},
 /* 33 @27D32 */ {3,2,0x1000,0x0004,3,0x00,0x00,0x00,0x00},
 /* 34 @27D44 */ {2,2,0x1002,0x0101,5,0x80,0x7D,0x7E,0x8D}
};

/*
 * Row h starts at 0x2471C + 36*h.
 * type04: file 0x24720 + 36*h, DS:0210 + 36*h.
 * type1A: file 0x24736 + 36*h, DS:0226 + 36*h.
 */
static const u8 type04[35] = {
  0xFF,0x64,0x20,0x14,0xFF,0xFF,0x64,0x23,0x14,0xFF,
  0x26,0xFF,0x1F,0x1F,0xFF,0x22,0x14,0x65,0x1F,0x1F,
  0xFF,0xFF,0x64,0x1E,0x1F,0x20,0xFF,0x23,0xFF,0xFF,
  0x14,0xFF,0x21,0x1E,0xFF
};

static const u16 type1A[35] = {
  0x0000,0x0000,0x0000,0x0000,0x0000,
  0x0000,0x0000,0x0000,0x0000,0x0000,
  0x0000,0x0000,0x0000,0x0004,0x0000,
  0x0004,0x0000,0x0200,0x0004,0x0000,
  0x0000,0x0000,0x0000,0x0004,0x0000,
  0x0004,0x0000,0x0000,0x0020,0x0020,
  0x0000,0x0000,0x0004,0x0000,0x0024
};

#define SPEND() do {                 \
    a = S16((u16)a - 1);              \
    b = S16((u16)b - 1);              \
} while (0)

/* Called only after checking that the promoted bit is absent. */
#define PROMOTE(word, first, promoted) do { \
    if ((word) & (first)) {                 \
        (word) ^= (first);                  \
        (word) |= (promoted);               \
    } else {                               \
        (word) |= (first);                  \
    }                                      \
} while (0)

/* MAGIC DS:65AC + 4*p: far pointer, offset then segment. */
u8 far *record(s16 p, s16 h)
{
    return far_add16(far_pointer_at_DS(0x65AC + 4*p), (u16)(12*h));
}

/* MAGIC 47CED..4834C, far routine without explicit arguments. */
void initialize_native_hero_records(void)
{
    /* 47CED..47CF4: frame, 14 local bytes, saved SI/DI. */
    /* 47CF5; 4833B..48344: signed bank loop. */
    for (s16 p = 0; p < 5; ++p) {
        /* 47CFD; 4832F..48338: signed row loop. */
        for (s16 h = 0; h < 35; ++h) {
            wr16(record(p,h) + 0, 0);            /* 47D05..47D1A */

            s16 a = 0;                          /* DI, 47D1F */
            s16 b = 0;                          /* BP-08, 47D21 */
            s16 both = 0;                       /* BP-0A, 47D26 */

            switch (T[h][1]) {                  /* 47D2B..47D47 */
            case 0:
                a = S16(T[h][0]);               /* 47D49..47D57 */
                break;
            case 1:
                b = S16(T[h][0]);               /* 47D59..47D6A */
                break;
            case 2:
                both = S16(T[h][0]);            /* 47D6C..47D7D */
                break;
            default:
                break;                         /* 47D47 -> 47D7F */
            }

            u16 w4 = T[h][3];                   /* 47D89, BP-0C */
            u16 w2 = T[h][2];                   /* 47D8D, BP-0E */
            u16 value6 = T[h][4];               /* 47D97..47DA5 */

            if (both > 0) {                     /* 47DA8..47DB4 */
                a = both;
                b = both;
            }

            /* 47DB7 initially jumps to the signed tests at 48244. */
            while (a > 0 || b > 0) {            /* 48244..48251 */
                u16 choice =
                    (u16)(random_1_to_14() - 1); /* 47DBA..47DC5 */

                if (choice > 13)                /* unsigned, 47DC7 */
                    continue;                   /* 47DCC -> 48244 */

                switch (choice) {              /* 47DCF..47DD1 */
                case 0:                         /* 47DD6..47E2D */
                    if (!(w2 & 0x0002) && a > 0) {
                        PROMOTE(w2, 0x0001, 0x0002);
                        SPEND();                /* 47E29/47E2A */
                    }
                    break;

                case 1:                         /* 47E30..47E87 */
                    if (!(w2 & 0x0010) && a > 0) {
                        PROMOTE(w2, 0x0008, 0x0010);
                        SPEND();                /* 47E83/47E84 */
                    }
                    break;

                case 2:                         /* 47E8A..47EE6 */
                    if (!(w2 & 0x0400) && a > 0) {
                        PROMOTE(w2, 0x0200, 0x0400);
                        SPEND();                /* 47EE2/47EE3 */
                    }
                    break;

                case 3:                         /* 47EE9..47F42 */
                    if (!(w2 & 0x0080) && a > 0) {
                        PROMOTE(w2, 0x0040, 0x0080);
                        SPEND();                /* 47F3E/47F3F */
                    }
                    break;

                case 4:                         /* 47F45..47FA2 */
                    if (!(w4 & 0x0001) && a > 0) {
                        if (w2 & 0x8000) {      /* 47F59..47F89 */
                            w2 ^= 0x8000;
                            w4 |= 0x0001;
                        } else {                /* 47F8B..47F95 */
                            w2 |= 0x8000;
                        }
                        SPEND();                /* 47F9E/47F9F */
                    }
                    break;

                case 5:                         /* 47FA5..48001 */
                    if (!(w2 & 0x2000) && a > 0) {
                        PROMOTE(w2, 0x1000, 0x2000);
                        SPEND();                /* 47FFD/47FFE */
                    }
                    break;

                case 6:                         /* 48004..48088 */
                    if (!(w4 & 0x0008) &&
                        b > 0 && h != 0x1F) {
                        if ((w4 & 0x0004) &&
                            (s8)type04[h] >= 0x1F &&
                            (s8)type04[h] <= 0x26) {
                            /* Signed JL/JG, 4803F/48050. */
                            w4 ^= 0x0004;        /* 4805B */
                            w4 |= 0x0008;        /* 4806D */
                        } else {
                            w4 |= 0x0004;        /* 4807B */
                        }
                        /* Spends even if the OR changed nothing. */
                        SPEND();                /* 48084/48085 */
                    }
                    break;

                case 7:                         /* 4808B..480E7 */
                    if (!(w4 & 0x0200) && b > 0) {
                        PROMOTE(w4, 0x0100, 0x0200);
                        SPEND();                /* 480E3/480E4 */
                    }
                    break;

                case 8:                         /* 480EA..480F7 */
                    if (b > 0) {
                        value6 = (u16)(value6 + 1); /* 480F0 */
                        SPEND();                /* 480F3/480F4 */
                    }
                    break;

                case 9:                         /* 480FA..48126 */
                    if (!(w4 & 0x2000) && h != 0x22) {
                        w4 |= 0x2000;            /* 48119 */
                        SPEND();                /* 48122/48123 */
                    }
                    break;                      /* no counter gate */

                case 10:                        /* 48129..48161 */
                    if (!(w4 & 0x1000) &&
                        !(type1A[h] & 0x0020)) { /* 48143 word test */
                        w4 |= 0x1000;            /* 48154 */
                        SPEND();                /* 4815D/4815E */
                    }
                    break;                      /* no counter gate */

                case 11:                        /* 48164..48187 */
                    if (!(w4 & 0x0800)) {
                        w4 |= 0x0800;            /* 4817D */
                        SPEND();                /* 48186/48187 */
                    }
                    /* Native fall-through, also when already set. */

                case 12:                        /* 4818A..481E4 */
                    if (!(w4 & 0x0400) && a > 0) {
                        PROMOTE(w4, 0x8000, 0x0400);
                        SPEND();                /* 481E0/481E1 */
                    }
                    break;

                case 13:                        /* 481E6..48242 */
                    if (!(w4 & 0x0040) && b > 0) {
                        PROMOTE(w4, 0x0020, 0x0040);
                        SPEND();                /* 4823E/4823F */
                    }
                    break;
                }
            }

            u8 far *r = record(p,h);             /* 48254..48267 */
            wr16(r + 4, w4);                     /* 4826F */
            wr16(r + 2, w2);                     /* 48273 */

            record(p,h)[6] = (u8)value6;         /* 48277..4828F */
            record(p,h)[7] = (u8)T[h][5];        /* 48293..482B6 */
            record(p,h)[8] = (u8)T[h][6];        /* 482BA..482DD */
            record(p,h)[9] = (u8)T[h][7];        /* 482E1..48304 */
            record(p,h)[10] = (u8)T[h][8];       /* 48308..4832B */
            /* No write to byte +0B. */
        }
    }
    /* 48347..4834C: restore DI, SI, frame; RETF. */
}

/* MAGIC F484..F513; argument is always 14 at this call site. */
u16 random_1_to_14(void)
{
    u16 accumulator = 0;                       /* F49C */
    u32 state = read_DS_word(0x431E) |
                ((u32)read_DS_word(0x4320) << 16); /* F4A3..F4A7 */

    for (unsigned i = 0; i < 9; ++i) {         /* F4AB..F4E5 */
        /*
         * F4AE..F4D6:
         * low feedback bit = XOR old bits 0,1,2,4,6,31.
         * The seventh SHR DX places old bit 31 in DH bit 0.
         */
        u32 bit = (state ^ (state >> 1) ^ (state >> 2) ^
                   (state >> 4) ^ (state >> 6) ^
                   (state >> 31)) & 1;

        accumulator = (u16)((accumulator << 1) | bit); /* F4D8..F4DC */
        state = (state >> 1) | (bit << 31);           /* F4DF..F4E3 */
    }

    if (state == 0)                             /* F4E7..F4EF */
        state = 0x000030BE;                     /* F4F1 */

    write_DS_word(0x431E, (u16)state);           /* F4F4 */
    write_DS_word(0x4320, (u16)(state >> 16));    /* F4F8 */

    /* F4FE..F509: CWD, signed IDIV, remainder + 1. */
    return (u16)(accumulator % 14 + 1);
}

/*
 * Far-call stack:
 * BP+06 buffer offset
 * BP+08 buffer segment
 * BP+0A size
 * BP+0C count
 * BP+0E caller's handle argument -- never read
 *
 * DOSResult records AX and CF at the interrupt boundary.
 */
DOSResult raw_transfer(u16 offset, u16 segment,
                       s16 size, s16 count, u16 ignored_handle)
{
    /*
     * MAGIC 8926..892C
     * WIZARDS write 944A..9450 / read 941B..9421
     */
    u16 length = (u16)((s32)size * (s32)count);
    write_DS_word(length_global, length);

    /*
     * MAGIC 892F..8937
     * WIZARDS write 9453..945B / read 9424..942C
     * Native code also overwrites the segment argument's stack word.
     */
    if (segment == 0)
        segment = current_DS;

    u16 handle = read_DS_word(handle_global);

    /*
     * Preserve DS, then use caller buffer as DS:DX.
     * MAGIC interrupt 894D
     * WIZARDS write interrupt 9471 / read interrupt 9442
     */
    DOSResult result = DOS_INT21(
        .AH = transfer_is_write ? 0x40 : 0x3F,
        .BX = handle,
        .CX = (u16)length,
        .DS = segment,
        .DX = offset
    );

    /* Restore DS and return; no carry/length check or retry. */
    return result;
}

u16 native_open(near_string filename, near_string mode)
{
    DOSResult result;

    if (compare_mode(mode, "r") == 0 ||
        compare_mode(mode, "rb") == 0) {
        /* MAGIC 88A4..88AC; WIZARDS 93C8..93D0 */
        result = DOS_INT21(.AX=0x3D00, .DS_DX=filename);
    } else if (compare_mode(mode, "w") == 0 ||
               compare_mode(mode, "wb") == 0) {
        /* MAGIC 88D1..88DC; WIZARDS 93F5..9400 */
        result = DOS_INT21(.AX=0x3C00, .CX=0, .DS_DX=filename);
    } else {
        /* MAGIC 88E1..88E9; WIZARDS 9405..940D */
        result = DOS_INT21(.AX=0x3D02, .DS_DX=filename);
    }

    write_DS_word(handle_global, result.AX); /* including failure */
    return read_DS_word(handle_global);
}

s16 compare_mode(const u8 *a, const u8 *b)
{
    for (;;) {
        u8 x = *a++;
        u8 y = *b;
        if (x == 0)
            return (s16)x - (s16)y;
        ++b;
        if (x == y)
            continue;
        if (x >= 'a' && x <= 'z') x -= 0x20;
        if (y >= 'a' && y <= 'z') y -= 0x20;
        if (x != y)
            return (s16)x - (s16)y;
    }
}

/* MAGIC 2EFF0..2F04B */
helper_4E12((u16)(argument + 1), &local_BP_minus_2A, 10); /* 2F007 */
helper_5779(&local_BP_minus_16, DS_string(0x28E4));      /* 2F017 */
helper_5740(&local_BP_minus_16, &local_BP_minus_2A);     /* 2F026 */
helper_5740(&local_BP_minus_16, DS_string(0x28E9));      /* 2F035 */
SI = native_open(&local_BP_minus_16, DS_string(0x28EE));/* 2F044 */

/* WIZARDS 37F90..37FEB */
helper_5CD0((u16)(argument + 1), &local_BP_minus_2A, 10); /* 37FA7 */
helper_6637(&local_BP_minus_16, DS_string(0x2904));      /* 37FB7 */
helper_65FE(&local_BP_minus_16, &local_BP_minus_2A);     /* 37FC6 */
helper_65FE(&local_BP_minus_16, DS_string(0x2909));      /* 37FD5 */
SI = native_open(&local_BP_minus_16, DS_string(0x290E));/* 37FE4 */

/* WIZARDS 38388..383FA */
helper_5CD0((u16)(argument + 1), &local_BP_minus_28, 10); /* 3839D */
helper_6637(&local_BP_minus_14, DS_string(0x2904));      /* 383AD */
helper_65FE(&local_BP_minus_14, &local_BP_minus_28);     /* 383BC */
helper_65FE(&local_BP_minus_14, DS_string(0x2909));      /* 383CB */

DI = 0;                                               /* 383D2 */
ResultWords q = helper_7396(&local_BP_minus_14);        /* 383D8 */
if (q.DX != 0x0001 || q.AX != 0xE1A4)                 /* 383DE..383E6 */
    DI = 1;                                           /* 383E8 */

SI = native_open(&local_BP_minus_14, DS_string(0x291B));/* 383F3 */

/* Not native loops: notation for six unrolled calls. */

/* MAGIC 2F04D..2F0E0 */
for (unsigned p = 0; p < 6; ++p)
    write_8923(far_pointer_at_DS(0x65AC + 4*p), 12, 35, SI);

/* WIZARDS 37FED..38080 */
for (unsigned p = 0; p < 6; ++p)
    write_9447(far_pointer_at_DS(0x9232 + 4*p), 12, 35, SI);

/* WIZARDS 383FC..3848F */
for (unsigned p = 0; p < 6; ++p)
    read_9418(far_pointer_at_DS(0x9232 + 4*p), 12, 35, SI);

file_offset = 0x1A4 * bank + 12 * row + byte_offset;
/* bank 0..5; row 0..34; byte_offset 0..11 */

/* 8FB47..8FB6E */
u8 far *u = far_add16(far_pointer_at_DS(0x9EC2),
                     (u16)(32 * unit_index));

s16 bank = (s8)u[3]; /* 8FB54..8FB59, CBW into SI */
u16 row  = u[5];     /* 8FB68..8FB6E, AH=0 into DI */

/*
 * WIZARDS 8FB42..8FF08.
 * BP+6: unit index
 * BP+8: output far pointer
 *
 * Pointer addition and table indexing use native 16-bit offsets.
 * No range check on bank or row occurs here.
 */
void consume_native_record(u16 unit_index, u8 far *O)
{
    /* 8FB47..8FB6E */
    s16 bank = (s8)U(unit_index)[3];
    u16 row  = U(unit_index)[5];

    /*
     * R(bank,row) =
     * far_add16(far_pointer_at_DS((u16)(0x9232 + 4*bank)),
     *           (u16)(12*row)).
     *
     * U(unit_index) =
     * far_add16(far_pointer_at_DS(0x9EC2), (u16)(32*unit_index)).
     */

    /* 8FB70..8FBA8 */
    if ((rd16(R(bank,row) + 4) & 0x2000) ||
        (s8)read_DS_byte((u16)(0x9F3B + 0x04C8*bank)) > 0)
        O[0x0A] = 0;                         /* 8FBA8 */

    /* 8FBAD..8FBEF: byte arithmetic, no CBW. */
    if (rd16(R(bank,row) + 4) & 0x8000)
        O[5] = (u8)(U(unit_index)[0x0C] + O[5] + 1); /* 8FBEF */

    /* 8FBF3..8FC41: signed arithmetic, division toward zero. */
    if (rd16(R(bank,row) + 4) & 0x0400) {
        s16 n = (s8)U(unit_index)[0x0C] + 1;
        O[5] = (u8)(O[5] + (n * 3) / 2);     /* 8FC41 */
    }

    /* 8FC45..8FC8E */
    if (rd16(R(bank,row) + 2) & 0x0040) {
        s16 n = (s8)U(unit_index)[0x0C] + 1;
        O[4] = (u8)(O[4] + n / 2);           /* 8FC8E */
    }

    /* 8FC92..8FCE2: IDIV by 4 at 8FCD4. */
    if (rd16(R(bank,row) + 2) & 0x0080) {
        s16 n = (s8)U(unit_index)[0x0C] + 1;
        O[4] = (u8)(O[4] + (n * 3) / 4);     /* 8FCE2 */
    }

    /* 8FCE6..8FD28: byte arithmetic, no CBW. */
    if (rd16(R(bank,row) + 2) & 0x8000)
        O[0] = (u8)(U(unit_index)[0x0C] + O[0] + 1); /* 8FD28 */

    /* 8FD2B..8FD78 */
    if (rd16(R(bank,row) + 4) & 0x0001) {
        s16 n = (s8)U(unit_index)[0x0C] + 1;
        O[0] = (u8)(O[0] + (n * 3) / 2);     /* 8FD78 */
    }

    /* 8FD7B..8FDD0: signed IDIV gate at 8FDAC. */
    if ((rd16(R(bank,row) + 4) & 0x0004) &&
        (s8)O[2] / 10 == 3)
        O[1] = (u8)(U(unit_index)[0x0C] + O[1] + 1); /* 8FDD0 */

    /* 8FDD4..8FE35: gate is evaluated again at 8FE05. */
    if ((rd16(R(bank,row) + 4) & 0x0008) &&
        (s8)O[2] / 10 == 3) {
        s16 n = (s8)U(unit_index)[0x0C] + 1;
        O[1] = (u8)(O[1] + (n * 3) / 2);     /* 8FE35 */
    }

    /* 8FE39..8FE9B */
    if ((s8)R(bank,row)[6] > 0) {             /* signed JLE at 8FE51 */
        s16 value6 = (s8)R(bank,row)[6];      /* 8FE66..8FE6B */
        s16 n = (s8)U(unit_index)[0x0C] + 1;

        /* Each IMUL retains its low 16-bit result. */
        s16 product = S16((u16)((value6 + 1) * n)); /* 8FE83 */
        product = S16((u16)((s32)product * 5));     /* 8FE88 */

        /* CWD; SUB AX,DX; SAR AX,1: division toward zero. */
        O[0x3F] = (u8)(product / 2);          /* 8FE92 */
    } else {
        O[0x3F] = 0;                         /* 8FE9B */
    }

    /* 8FEA0..8FF01 */
    if (rd16(R(bank,row) + 4) & 0x0800) {
        O[4]    = (u8)(O[4]    + 1);         /* 8FED1 */
        O[0x26] = (u8)(O[0x26] + 1);         /* 8FEE1 */
        O[6]    = (u8)(O[6]    + 1);         /* 8FEF1 */
        O[0x67] = (u8)(O[0x67] + 1);         /* 8FF01 */
    }

    /* 8FF05..8FF08: restore DI/SI/BP; RETF. */
}

/* MoM 1.31 WIZARDS.EXE hero label projection. Independently tested physical bits are
 * emitted separately, including both members of a pair when both are present.
 * The native super suffix is DS:0x4569, bytes 7D 00; its font glyph is outside this extent.
 * The calculator spells that variant "Super" using the existing talent vocabulary.
 * Numeric display values and metadata are not part of this label projection.
 * Evidence: F41.1-labels.evidence.md. */
struct Hero_Label_Row {
    unsigned short mask02, mask04, label_ds;
    const char *label;
    int append_super_suffix;
};
/* DS:0x3A50, file 0x2CEF0: 23 eight-byte producer records.
 * Each selected key dispatches through CS:0x1B6B/0x1B99/0x1BC7
 * (file 0x5DD4B/0x5DD79/0x5DDA7), CS body base 0x5C1E0. */
static const struct Hero_Label_Row hero_label_rows[23] = {
    {0x0001, 0x0000, 0x455E, "Leadership", 0}, /* producer 0; 131:0x5C68B */
    {0x0002, 0x0000, 0x455E, "Leadership", 1}, /* producer 1; 131:0x5C6C2 */
    {0x0008, 0x0000, 0x456B, "Legendary", 0}, /* producer 2; 131:0x5C708 */
    {0x0010, 0x0000, 0x456B, "Legendary", 1}, /* producer 3; 131:0x5C721 */
    {0x0040, 0x0000, 0x4575, "Blademaster", 0}, /* producer 4; 131:0x5C76A */
    {0x0080, 0x0000, 0x4575, "Blademaster", 1}, /* producer 5; 131:0x5C783 */
    {0x0200, 0x0000, 0x4581, "Armsmaster", 0}, /* producer 6; 131:0x5C7D1 */
    {0x0400, 0x0000, 0x4581, "Armsmaster", 1}, /* producer 7; 131:0x5C801 */
    {0x1000, 0x0000, 0x458C, "Constitution", 0}, /* producer 8; 131:0x5C84C */
    {0x2000, 0x0000, 0x458C, "Constitution", 1}, /* producer 9; 131:0x5C852 */
    {0x8000, 0x0000, 0x4599, "Might", 0}, /* producer 10; 131:0x5C858 */
    {0x0000, 0x0001, 0x4599, "Might", 1}, /* producer 11; 131:0x5C85E */
    {0x0000, 0x0004, 0x459F, "Arcane Power", 0}, /* producer 12; 131:0x5C864 */
    {0x0000, 0x0008, 0x459F, "Arcane Power", 1}, /* producer 13; 131:0x5C86A */
    {0x0000, 0x0020, 0x45AC, "Sage", 0}, /* producer 14; 131:0x5C870 */
    {0x0000, 0x0040, 0x45AC, "Sage", 1}, /* producer 15; 131:0x5C8FF */
    {0x0000, 0x0100, 0x45B7, "Prayermaster", 0}, /* producer 16; 131:0x5C967 */
    {0x0000, 0x0200, 0x45B7, "Prayermaster", 1}, /* producer 17; 131:0x5C96C */
    {0x0000, 0x8000, 0x45C4, "Agility", 0}, /* producer 18; 131:0x5C971 */
    {0x0000, 0x0400, 0x45C4, "Agility", 1}, /* producer 19; 131:0x5C99F */
    {0x0000, 0x0800, 0x4128, "Lucky", 0}, /* producer 20; 131:0x5C9EF */
    {0x0000, 0x1000, 0x45CC, "Charmed", 0}, /* producer 21; 131:0x5C9F4 */
    {0x0000, 0x2000, 0x45D4, "Noble", 0}, /* producer 22; 131:0x5C9F9 */
};
/* 131:0x5C617..0x5C687 and 0x5CAC7..0x5CAD0.
 * label_append_ds copies the selected DS string to the current output row.
 * The native body subsequently supplies its numeric/metadata continuation. */
void project_hero_talent_labels(unsigned short word02, unsigned short word04)
{
    for (int i = 0; i < 23; ++i) {
        const struct Hero_Label_Row *r = &hero_label_rows[i];
        if (!((word02 & r->mask02) | (word04 & r->mask04))) continue;
        label_append_ds(r->label_ds);
        if (r->append_super_suffix) label_append_ds(0x4569);
        label_finish_native_body(i);
    }
}

/* Rank label slice, 131:0x5C233..0x5C2E7; F41.1-labels.evidence.md.
 * Data arrays describe the supplied words, not a bound enforced by the lookup. */
struct Rank_Label_Word { unsigned short label_ds; const char *label; };
static const struct Rank_Label_Word normal_rank_labels[6] = {
    {0x44D3, "Recruit"}, /* DS:0x3F46, file 0x2D3E6 */
    {0x44DB, "Regular"}, /* DS:0x3F48, file 0x2D3E8 */
    {0x44E3, "Veteran"}, /* DS:0x3F4A, file 0x2D3EA */
    {0x44EB, "Elite"}, /* DS:0x3F4C, file 0x2D3EC */
    {0x44F1, "Ultra Elite"}, /* DS:0x3F4E, file 0x2D3EE */
    {0x44FD, "Champion"}, /* DS:0x3F50, file 0x2D3F0 */
};
static const struct Rank_Label_Word hero_rank_labels[9] = {
    {0x4506, "Hero"}, /* DS:0x3F52, file 0x2D3F2 */
    {0x450B, "Myrmidon"}, /* DS:0x3F54, file 0x2D3F4 */
    {0x4514, "Captain"}, /* DS:0x3F56, file 0x2D3F6 */
    {0x451C, "Commander"}, /* DS:0x3F58, file 0x2D3F8 */
    {0x44FD, "Champion"}, /* DS:0x3F5A, file 0x2D3FA */
    {0x4526, "Lord"}, /* DS:0x3F5C, file 0x2D3FC */
    {0x452B, "Grand Lord"}, /* DS:0x3F5E, file 0x2D3FE */
    {0x4536, "Super Hero"}, /* DS:0x3F60, file 0x2D400 */
    {0x4541, "Demi-God"}, /* DS:0x3F62, file 0x2D402 */
};
/* Native repeated far addressing is offset += (uint16_t)(unit_index << 5).
 * read_unit_byte denotes DS:0x9EC2's far record with that 32-byte stride.
 * Broader record-field identities come from the separate record-layout evidence. */
enum Rank_Label_Exit { RANK_CONTINUE_5C3DD, RANK_CONTINUE_5C2E8 };
enum Rank_Label_Exit project_rank_label(unsigned short unit_index,
                                      unsigned short destination_ds,
                                      unsigned short output_word_ds)
{
    unsigned short saved_b05 = read_unit_byte(unit_index, 0x05); /* zero-extended; 131:0x5C240..0x5C246 */
    write_ds_word(output_word_ds, 0); /* near pointer store, 131:0x5C249..0x5C24C */
    if ((signed char)read_unit_byte(unit_index, 0x0C) < 0) return RANK_CONTINUE_5C3DD; /* 131:0x5C25F..0x5C266 */
    if (saved_b05 >= 0x9A) return RANK_CONTINUE_5C3DD; /* 131:0x5C269..0x5C270 */
    if (read_unit_byte(unit_index, 0x17) & 0x20) return RANK_CONTINUE_5C3DD; /* 131:0x5C280..0x5C287 */
    unsigned short table_ds = read_unit_byte(unit_index, 0x06) == 0xFF ? 0x3F46 : 0x3F52; /* 131:0x5C297..0x5C29C */
    short level = (signed char)read_unit_byte(unit_index, 0x0C); /* CBW; 131:0x5C2AB/0x5C2C7 */
    unsigned short label_ds = read_ds_word((unsigned short)(table_ds + 2 * level)); /* 131:0x5C2B4/0x5C2D0; no upper bound */
    call_0000_3C37(destination_ds, label_ds); /* DI is zero; 131:0x5C2D4..0x5C2E7; helper body outside scope */
    return RANK_CONTINUE_5C2E8;
}
