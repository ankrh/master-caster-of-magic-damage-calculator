/* F250.3: local overland enchantment writer and supplied post-store tails.
 * MoM 1.31 / CP 1.60 / CoM 6.08; source-shaped machine notation, not executable calculator code.
 * Evidence and coverage: F250.3.overland.evidence.md. The F404 section at the end of this file
 * holds the MoM 1.31 player target screen that precedes the writer (F404.target-screen.evidence.md).
 * Only requested entry DI=131 is bound here; admission/loading remain outside this splice.
 * Existing unitcalc.c joins DS:9EC2 to _UNITS, stride0x20, enchantments+0x18,
 * type+0x05, Status+0x0B, mutations+0x17. Raw state is retained rather than
 * replacing actual reloads, stack aliasing or returned live state with cached C fields.
 */
#include <stdint.h>
#include <stdbool.h>

#define F250_OL_DS_UNITS_PTR 0x9EC2
#define F250_OL_DS_SPELLS_PTR 0x912C
#define F250_OL_UNIT_ENCH_LOW 0x18
#define F250_OL_UNIT_ENCH_HIGH 0x1A
#define F250_OL_UNIT_LEVEL 0x0C
#define F250_OL_UNIT_STATUS 0x0B
#define F250_OL_UNIT_TYPE 5
#define F250_OL_UNIT_MUTATIONS 0x17
#define F250_OL_SPELL_MASK_LOW 0x20
#define F250_OL_SPELL_MASK_HIGH 0x22
#define F250_OL_SPELL_TAIL_KIND 0x17
#define F250_OL_TYPE_ABILITIES_TABLE 0x01BA
#define F250_OL_UA_CREATEOUTPOST 0x20
#define F250_OL_UM_UNDEAD 0x20
#define F250_OL_SPELL_HEROISM 0x0082
/* MoM 1.31 / CP 1.60 only; read at the 0xB373C compare below, annotated `com1:-`.
 * SPELLDAT.LBX record 0xAF is literally named "Black Channels" in both builds, with mask
 * word +0x20 = 0x0010 = UE_BLACK_CHANNELS -- a direct data witness, dumped in
 * F250.3.overland.evidence.md, "Spell record 0xAF, read directly". CoM1 renumbers the table
 * and puts Syphon Life at this index, which is why combat.c:6089 names the same value
 * F250_4_SPELL_SPECIAL_AF for its CoM1-only compare. Both names are correct in their own
 * build; do not unify them. */
#define F250_OL_SPELL_BLACK_CHANNELS 0x00AF
#define F250_OL_WIZARD_STRIDE 0x04C8
#define F250_OL_SPELL_STRIDE 0x0024
#define F250_OL_DS_WIZARD_COUNT 0xBD9C
#define F250_OL_DS_UNIT_COUNT 0xBD92
#define F250_OL_DS_TAIL_FLAG 0xC9F0
#define F250_OL_WIZARD_SCAN_MOM 0xA354
#define F250_OL_WIZARD_SCAN_COM1 0xA353
#define F250_OL_WIZARD_CLEAR_1 0x9F18
#define F250_OL_WIZARD_CLEAR_2 0x9F1A
#define F250_OL_WIZARD_CLEAR_3 0x9F1C
#define F250_OL_WIZARD_PUSH_1 0x9EFC
#define F250_OL_WIZARD_PUSH_2 0x9EFA
#define F250_OL_WIZARD_PUSH_3 0x9EF8
#define F250_OL_SPELL_EXIT_EXCLUDED 0x0022
#define F250_OL_SPELL_EXIT_REPLACEMENT 0x001A
#define F250_OL_NO_INDEX 0xFFFF
#define F250_OL_LOCAL_UNIT -0x0A
#define F250_OL_LOCAL_MODE -0x14
#define F250_OL_LOCAL_CANDIDATE -0x16
#define F250_OL_LOCAL_SCAN -8
#define F250_OL_LOCAL_THRESHOLD -0x32
#define F250_OL_ARG_CASTER +6
#define F250_OL_TYPE_STRIDE 0x0024
#define F250_OL_TAIL_KIND_2 2
#define F250_OL_TAIL_KIND_4 4

typedef uint8_t  u8;
typedef uint16_t u16;
typedef uint32_t u32;

typedef enum {
    MOM_131,
    MOM_160,
    COM1
} Build;

typedef struct Machine {
    u16 ax, bx, cx, dx, si, di, bp, sp;
    u16 cs, ds, es, ss, ip;
    void *flags;       /* Architectural flags, including undefined status. */
    void *memory;
} Machine;

/*
 * Source-shaped machine primitive contract
 *
 * r8/r16/w8/w16:
 *   Actual segmented x86 memory accesses; words are little-endian.
 *   Effective offsets below wrap to 16 bits without segment carry.
 *   Stack, frame, pointer tables and other addressed data may alias.
 *   Reads occur where written; raw file data never substitutes for them.
 *
 * Arithmetic:
 *   add16/or16/or8/xor16/shl16/inc16/dec16 return the corresponding
 *   instruction result and update architectural flags.
 *   INC/DEC preserve CF. Undefined flags remain undefined.
 *   CMP/TEST change flags only.
 *   Arithmetic primitives do not otherwise modify registers or memory.
 *
 * imul_ax:
 *   Capture source before modifying AX/DX.
 *   Compute signed16(AX) * signed16(source), storing the full product
 *   in DX:AX. CF/OF report failure to fit signed 16 bits; other
 *   arithmetic flags are undefined.
 *
 * Predicates:
 *   eq = ZF; lt = SF != OF; le = ZF || SF != OF.
 *   They do not change architectural flags.
 *
 * push16/pop16:
 *   Actual SS:SP accesses and wrapped SP updates, without flag changes.
 *   A PUSH source is evaluated before the stack write.
 *
 * far_call:
 *   Execute encoded far CALL, including architectural return-address
 *   stack writes, and the opaque external route.
 *   next_file identifies the expected supplied continuation, not an IP.
 *   Return to this C sequence only if execution returns there.
 *   Otherwise propagate the nonreturning/diverted execution externally.
 *   Every subsequent operation uses ALL actual returned live state:
 *   no register, segment, frame, memory, stack or flag preservation
 *   is assumed.
 *
 * leave_to_file:
 *   Transfer externally with no synthesized cleanup.
 *
 * retf:
 *   Architectural far return using the live stack, with no additional
 *   argument cleanup.
 *
 * C sequencing and labels represent the supplied instruction flow.
 * The execution adapter owns CS:IP mapping/advancement, including
 * omitted NOPs and local jumps, so CALL return addresses are exact.
 * This is a source splice over these primitives, not a standalone
 * emulator, prologue, ABI declaration or complete cast implementation.
 *
 * Build selection and fixed-build wrappers are host-side selection.
 * They execute no additional emulated instruction and change no
 * architectural flags.
 */

extern u8  r8 (Machine *, u16 segment, u16 offset);
extern u16 r16(Machine *, u16 segment, u16 offset);
extern void w8 (Machine *, u16 segment, u16 offset, u8 value);
extern void w16(Machine *, u16 segment, u16 offset, u16 value);

extern u16 add16(Machine *, u16, u16);
extern u16 or16 (Machine *, u16, u16);
extern u8  or8  (Machine *, u8, u8);
extern u16 xor16(Machine *, u16, u16);
extern u16 shl16(Machine *, u16, u8);
extern u16 inc16(Machine *, u16);
extern u16 dec16(Machine *, u16);

extern void cmp16(Machine *, u16, u16);
extern void cmp8 (Machine *, u8, u8);
extern void test8(Machine *, u8, u8);
extern void imul_ax(Machine *, u16 source);

extern bool eq(Machine *);
extern bool lt(Machine *);
extern bool le(Machine *);

extern void push16(Machine *, u16 value);
extern u16 pop16(Machine *);
extern void far_call(Machine *, u16 segment, u16 offset, u32 next_file);
extern void leave_to_file(Machine *, u32 file);
extern void retf(Machine *);

static u16 off16(u32 value)
{
    return (u16)value;
}

static u8 al(Machine *m)
{
    return (u8)m->ax;
}

static void set_al(Machine *m, u8 value)
{
    m->ax = (u16)((m->ax & 0xFF00u) | value);
}

static void set_cl(Machine *m, u8 value)
{
    m->cx = (u16)((m->cx & 0xFF00u) | value);
}

static u16 frame16(Machine *m, int displacement)
{
    return r16(m, m->ss, off16((u32)m->bp + displacement));
}

static u8 frame8(Machine *m, int displacement)
{
    return r8(m, m->ss, off16((u32)m->bp + displacement));
}

static void put_frame16(Machine *m, int displacement, u16 value)
{
    w16(m, m->ss, off16((u32)m->bp + displacement), value);
}

/* Read both LES pointer words before changing its destinations. */
static void les(Machine *m, u16 *destination, u16 ds_offset)
{
    u16 offset = r16(m, m->ds, ds_offset);
    u16 segment = r16(m, m->ds, off16((u32)ds_offset + 2));
    *destination = offset;
    m->es = segment;
}

static void cbw(Machine *m)
{
    u8 value = al(m);
    m->ax = (value & 0x80u) ? (u16)(0xFF00u | value) : value;
    /* Flags unchanged. */
}

/*
 * Entry: file 0xB36D9, requested DI == 131 (0x0083). 131:0xB36D9 160:= com1:=
 * All other registers, segments, frame values and memory are live inputs.
 * Other supplied writer branches are retained.
 */
static void overland_writer_splice(Machine *m, Build build)
{
    /* 0xB36D9–0xB3718: common writer. */ /* 131:0xB36D9,0xB3718 160:= com1:= */
    m->ax = frame16(m, F250_OL_LOCAL_UNIT);
    set_cl(m, 5);
    m->ax = shl16(m, m->ax, (u8)m->cx);

    les(m, &m->bx, F250_OL_DS_UNITS_PTR);
    m->bx = add16(m, m->bx, m->ax);

    m->ax = r16(m, m->es, off16((u32)m->bx + F250_OL_UNIT_ENCH_HIGH));
    m->dx = r16(m, m->es, off16((u32)m->bx + F250_OL_UNIT_ENCH_LOW));

    push16(m, m->ax);                 /* Old high word first. */
    m->ax = m->di;
    m->bx = F250_OL_SPELL_STRIDE;
    push16(m, m->dx);                 /* Old low word second. */
    imul_ax(m, m->bx);

    les(m, &m->bx, F250_OL_DS_SPELLS_PTR);
    m->bx = add16(m, m->bx, m->ax);

    m->ax = pop16(m);
    m->ax = or16(m, m->ax,
                r16(m, m->es, off16((u32)m->bx + F250_OL_SPELL_MASK_LOW)));
    m->dx = pop16(m);
    m->dx = or16(m, m->dx,
                r16(m, m->es, off16((u32)m->bx + F250_OL_SPELL_MASK_HIGH)));

    m->bx = frame16(m, F250_OL_LOCAL_UNIT);        /* Fresh frame read. */
    set_cl(m, 5);
    m->bx = shl16(m, m->bx, (u8)m->cx);
    les(m, &m->si, F250_OL_DS_UNITS_PTR);           /* Fresh far-pointer read. */
    m->si = add16(m, m->si, m->bx);

    w16(m, m->es, off16((u32)m->si + F250_OL_UNIT_ENCH_HIGH), m->dx);
    w16(m, m->es, off16((u32)m->si + F250_OL_UNIT_ENCH_LOW), m->ax);
    /* High-word store precedes low-word store, even if unchanged. */

    /* 0xB371C. */ /* 131:0xB371C 160:= com1:= */
    cmp16(m, m->di, F250_OL_SPELL_HEROISM);

    if (build == COM1) {
        if (eq(m)) {
            /* 0xB3722–0xB372D. */ /* 131:— 160:— com1:0xB3722,0xB372D */
            push16(m, m->es);
            push16(m, frame16(m, F250_OL_LOCAL_UNIT));
            far_call(m, 0x03C0, 0x008E, 0x0B372B); /* 131:— 160:— com1:0xB3726 */
            m->cx = pop16(m);
            m->es = pop16(m);
            w8(m, m->es, off16((u32)m->si + F250_OL_UNIT_LEVEL), al(m));
        }

        /* 0xB3731–0xB374A: low-byte gate and inherited ES:SI. */ /* 131:— 160:— com1:0xB3731,0xB374A */
        cmp8(m, frame8(m, F250_OL_ARG_CASTER), 0);
        if (!eq(m)) {
            set_al(m, r8(m, m->es, off16((u32)m->si + F250_OL_UNIT_TYPE)));
            cbw(m);
            m->bx = F250_OL_TYPE_STRIDE;
            imul_ax(m, m->bx);
            m->bx = m->ax;

            test8(m, r8(m, m->ds, off16((u32)m->bx + F250_OL_TYPE_ABILITIES_TABLE)),
                  F250_OL_UA_CREATEOUTPOST); /* 131:— 160:— com1:0xB3743 */
            if (!eq(m))
                w8(m, m->es, off16((u32)m->si + F250_OL_UNIT_STATUS), 0);
        }

        /* 0xB374F–0xB3765: NOPs. 0xB3766: JMP 0xB480C. */ /* 131:— 160:— com1:0xB374F,0xB3765,0xB3766,0xB480C */
        goto tail_com1;
    }

    /* MoM 1.31 and 1.60: identical supplied writer bytes. */
    if (eq(m)) {
        /* 0xB3722–0xB3738. */ /* 131:0xB3722,0xB3738 160:= com1:— */
        push16(m, frame16(m, F250_OL_LOCAL_UNIT));
        far_call(m, 0x03C0, 0x008E, 0x0B372A); /* 131:0xB3725 160:= com1:— */
        m->cx = pop16(m);

        m->dx = frame16(m, F250_OL_LOCAL_UNIT);
        set_cl(m, 5);
        m->dx = shl16(m, m->dx, (u8)m->cx);
        les(m, &m->bx, F250_OL_DS_UNITS_PTR);
        m->bx = add16(m, m->bx, m->dx);
        w8(m, m->es, off16((u32)m->bx + F250_OL_UNIT_LEVEL), al(m));
    }

    /* 0xB373C: use live DI after any returning call. */ /* 131:0xB373C 160:= com1:— */
    cmp16(m, m->di, F250_OL_SPELL_BLACK_CHANNELS);
    if (eq(m)) {
        /* 0xB3742–0xB3762. */ /* 131:0xB3742,0xB3762 160:= com1:— */
        m->ax = frame16(m, F250_OL_LOCAL_UNIT);
        set_cl(m, 5);
        m->ax = shl16(m, m->ax, (u8)m->cx);
        les(m, &m->bx, F250_OL_DS_UNITS_PTR);
        m->bx = add16(m, m->bx, m->ax);

        set_al(m, r8(m, m->es, off16((u32)m->bx + F250_OL_UNIT_MUTATIONS)));
        set_al(m, or8(m, al(m), F250_OL_UM_UNDEAD));

        m->dx = frame16(m, F250_OL_LOCAL_UNIT);
        set_cl(m, 5);
        m->dx = shl16(m, m->dx, (u8)m->cx);
        les(m, &m->bx, F250_OL_DS_UNITS_PTR);
        m->bx = add16(m, m->bx, m->dx);
        w8(m, m->es, off16((u32)m->bx + F250_OL_UNIT_MUTATIONS), al(m));
    }

    /* 0xB3766 -> 0xB480C: MoM tail. */ /* 131:0xB3766,0xB480C 160:= com1:— */
    cmp16(m, frame16(m, F250_OL_LOCAL_MODE), 1);
    if (!eq(m))
        goto clear_mom;

    put_frame16(m, F250_OL_LOCAL_CANDIDATE, F250_OL_NO_INDEX);
    put_frame16(m, F250_OL_LOCAL_SCAN, 0);
    goto mom_loop_test;

mom_loop_body:
    /* 0xB481E–0xB483A. */ /* 131:0xB481E,0xB483A 160:= com1:— */
    m->ax = frame16(m, F250_OL_LOCAL_SCAN);
    m->dx = F250_OL_WIZARD_STRIDE;
    imul_ax(m, m->dx);
    m->bx = m->ax;

    cmp8(m, r8(m, m->ds, off16((u32)m->bx + F250_OL_WIZARD_SCAN_MOM)), 0);
    if (le(m))
        goto mom_loop_increment;

    m->ax = frame16(m, F250_OL_LOCAL_SCAN);
    cmp16(m, m->ax, frame16(m, F250_OL_ARG_CASTER)); /* 131:0xB4832 160:= com1:— */
    if (eq(m))
        goto mom_loop_increment;

    m->ax = frame16(m, F250_OL_LOCAL_SCAN);
    put_frame16(m, F250_OL_LOCAL_CANDIDATE, m->ax);

mom_loop_increment:
    /* 0xB483D. */ /* 131:0xB483D 160:= com1:— */
    put_frame16(m, F250_OL_LOCAL_SCAN, inc16(m, frame16(m, F250_OL_LOCAL_SCAN)));

mom_loop_test:
    /* 0xB4840–0xB4847: pretested, signed word comparison. */ /* 131:0xB4840,0xB4847 160:= com1:— */
    m->ax = frame16(m, F250_OL_LOCAL_SCAN);
    cmp16(m, m->ax, r16(m, m->ds, F250_OL_DS_WIZARD_COUNT));
    if (lt(m))
        goto mom_loop_body;

    /* 0xB4849–0xB484D. */ /* 131:0xB4849,0xB484D 160:= com1:— */
    cmp16(m, frame16(m, F250_OL_LOCAL_CANDIDATE), 0);
    if (lt(m))
        goto clear_mom;

    /* 0xB484F–0xB4861. */ /* 131:0xB484F,0xB4861 160:= com1:— */
    m->ax = m->di;
    m->dx = F250_OL_SPELL_STRIDE;
    imul_ax(m, m->dx);
    les(m, &m->bx, F250_OL_DS_SPELLS_PTR);
    m->bx = add16(m, m->bx, m->ax);

    cmp8(m, r8(m, m->es, off16((u32)m->bx + F250_OL_SPELL_TAIL_KIND)), F250_OL_TAIL_KIND_2);
    if (eq(m))
        goto mom_tail_call;

    /* 0xB4863–0xB4875: repeat multiply, LES, addition and read. */ /* 131:0xB4863,0xB4875 160:= com1:— */
    m->ax = m->di;
    m->dx = F250_OL_SPELL_STRIDE;
    imul_ax(m, m->dx);
    les(m, &m->bx, F250_OL_DS_SPELLS_PTR);
    m->bx = add16(m, m->bx, m->ax);

    cmp8(m, r8(m, m->es, off16((u32)m->bx + F250_OL_SPELL_TAIL_KIND)), F250_OL_TAIL_KIND_4);
    if (!eq(m))
        goto clear_mom;

mom_tail_call:
    /* 0xB4877–0xB4885. */ /* 131:0xB4877,0xB4885 160:= com1:— */
    w16(m, m->ds, F250_OL_DS_TAIL_FLAG, 1);
    push16(m, frame16(m, F250_OL_ARG_CASTER));
    far_call(m, 0x0408, 0x006B, 0x0B4885); /* 131:0xB4880 160:= com1:— */
    m->cx = pop16(m);

clear_mom:
    /* 0xB4886–0xB4890. */ /* 131:0xB4886,0xB4890 160:= com1:— */
    m->ax = frame16(m, F250_OL_ARG_CASTER);
    m->dx = F250_OL_WIZARD_STRIDE;
    imul_ax(m, m->dx);
    m->bx = m->ax;
    w16(m, m->ds, off16((u32)m->bx + F250_OL_WIZARD_CLEAR_1), 0);

    /* 0xB4896–0xB48A0: fresh frame read and multiplication. */ /* 131:0xB4896,0xB48A0 160:= com1:— */
    m->ax = frame16(m, F250_OL_ARG_CASTER);
    m->dx = F250_OL_WIZARD_STRIDE;
    imul_ax(m, m->dx);
    m->bx = m->ax;
    w16(m, m->ds, off16((u32)m->bx + F250_OL_WIZARD_CLEAR_2), 0);

    /* 0xB48A6–0xB48B0: third fresh frame read and multiplication. */ /* 131:0xB48A6,0xB48B0 160:= com1:— */
    m->ax = frame16(m, F250_OL_ARG_CASTER);
    m->dx = F250_OL_WIZARD_STRIDE;
    imul_ax(m, m->dx);
    m->bx = m->ax;
    w16(m, m->ds, off16((u32)m->bx + F250_OL_WIZARD_CLEAR_3), 0);
    goto epilogue;

tail_com1:
    /* 0xB480C–0xB4810. */ /* 131:— 160:— com1:0xB480C,0xB4810 */
    cmp16(m, frame16(m, F250_OL_LOCAL_MODE), 1);
    if (!eq(m))
        goto clear_com1;

    /* 0xB4812–0xB4821. */ /* 131:— 160:— com1:0xB4812,0xB4821 */
    m->ax = F250_OL_WIZARD_STRIDE;
    imul_ax(m, frame16(m, F250_OL_ARG_CASTER));
    m->bx = m->ax;
    push16(m, m->bx);

    cmp16(m, frame16(m, F250_OL_LOCAL_THRESHOLD), 0x012D);
    /* 0xB4820: NOP. */ /* 131:— 160:— com1:0xB4820 */
    if (lt(m))
        goto com1_pop_bx;

    /* 0xB4823. */ /* 131:— 160:— com1:0xB4823 */
    m->si = xor16(m, m->si, m->si);

com1_loop_body:
    /* 0xB4825: first iteration precedes any count comparison. */ /* 131:— 160:— com1:0xB4825 */
    m->ax = F250_OL_WIZARD_STRIDE;
    imul_ax(m, m->si);
    m->bx = m->ax;

    cmp8(m, r8(m, m->ds, off16((u32)m->bx + F250_OL_WIZARD_SCAN_COM1)), 0);
    if (le(m))
        goto com1_loop_increment;

    cmp16(m, m->si, frame16(m, F250_OL_ARG_CASTER)); /* 131:— 160:— com1:0xB4833 */
    if (eq(m))
        goto com1_loop_increment;

    /* 0xB4838: no immediately preceding explicit argument push. */ /* 131:— 160:— com1:0xB4838 */
    far_call(m, 0x0410, 0x0034, 0x0B483D); /* 131:— 160:— com1:0xB4838 */

    /* 0xB483D–0xB4844: returned live BX and SI. */ /* 131:— 160:— com1:0xB483D,0xB4844 */
    m->cx = m->bx;
    m->ax = F250_OL_WIZARD_STRIDE;
    imul_ax(m, m->si);
    m->bx = m->ax;

    /* 0xB4846–0xB4861: exact push/intervening-read sequence. */ /* 131:— 160:— com1:0xB4846,0xB4861 */
    push16(m, F250_OL_NO_INDEX);
    push16(m, r16(m, m->ds, off16((u32)m->bx + F250_OL_WIZARD_PUSH_1)));
    push16(m, r16(m, m->ds, off16((u32)m->bx + F250_OL_WIZARD_PUSH_2)));
    push16(m, r16(m, m->ds, off16((u32)m->bx + F250_OL_WIZARD_PUSH_3)));
    push16(m, m->si);

    m->ax = F250_OL_SPELL_STRIDE;
    imul_ax(m, m->cx);
    les(m, &m->bx, F250_OL_DS_SPELLS_PTR);
    m->bx = add16(m, m->bx, m->ax);
    push16(m, r16(m, m->es, off16((u32)m->bx + F250_OL_SPELL_MASK_LOW)));

    /* 0xB4865–0xB486A. */ /* 131:— 160:— com1:0xB4865,0xB486A */
    far_call(m, 0x03C8, 0x0020, 0x0B486A); /* 131:— 160:— com1:0xB4865 */
    m->sp = add16(m, m->sp, 0x000C);

    /* 0xB486D–0xB4877: live DS, stack and returned state. */ /* 131:— 160:— com1:0xB486D,0xB4877 */
    m->ax = r16(m, m->ds, F250_OL_DS_UNIT_COUNT);
    m->ax = dec16(m, m->ax);
    push16(m, m->ax);
    far_call(m, 0x03C0, 0x0098, 0x0B4877); /* 131:— 160:— com1:0xB4872 */
    m->ax = pop16(m);

com1_loop_increment:
    /* 0xB4878–0xB487D: live SI and fresh count read. */ /* 131:— 160:— com1:0xB4878,0xB487D */
    m->si = inc16(m, m->si);
    cmp16(m, m->si, r16(m, m->ds, F250_OL_DS_WIZARD_COUNT));
    if (lt(m))
        goto com1_loop_body;

com1_pop_bx:
    /* 0xB487F: actual live-stack POP, not a cached restoration. */ /* 131:— 160:— com1:0xB487F */
    m->bx = pop16(m);
    /* 0xB4880: JMP 0xB20C6. */ /* 131:— 160:— com1:0xB4880,0xB20C6 */
    goto com1_continuation;

com1_continuation:
    /* 0xB20C6–0xB20CC. */ /* 131:— 160:— com1:0xB20C6,0xB20CC */
    cmp16(m, frame16(m, F250_OL_LOCAL_THRESHOLD), 0x0172);
    /* 0xB20CB: NOP. */ /* 131:— 160:— com1:0xB20CB */
    if (lt(m))
        goto com1_rejoin;

    /* 0xB20CE–0xB20D3: equality-to-zero, not signed positivity. */ /* 131:— 160:— com1:0xB20CE,0xB20D3 */
    cmp8(m, r8(m, m->ds, off16((u32)m->bx + F250_OL_WIZARD_SCAN_MOM)), 0);
    if (eq(m))
        goto com1_rejoin;

    /* 0xB20D5–0xB20D8: live DI. */ /* 131:— 160:— com1:0xB20D5,0xB20D8 */
    cmp16(m, m->di, F250_OL_SPELL_EXIT_EXCLUDED);
    if (eq(m))
        goto com1_rejoin;

    /* 0xB20DA–0xB20DF: exact mutation order. */ /* 131:— 160:— com1:0xB20DA,0xB20DF */
    m->di = F250_OL_SPELL_EXIT_REPLACEMENT;
    m->ax = xor16(m, m->ax, m->ax);
    put_frame16(m, F250_OL_LOCAL_THRESHOLD, 0);

    /* 0xB20E4: NOP. 0xB20E5: external JMP, no local cleanup. */ /* 131:— 160:— com1:0xB20E4,0xB20E5 */
    leave_to_file(m, 0x0B2C82);
    return;

com1_rejoin:
    /* 0xB20E8: JMP 0xB4883. 0xB4883–0xB4885: NOPs. */ /* 131:— 160:— com1:0xB20E8,0xB4883,0xB4883,0xB4885 */
    goto clear_com1;

clear_com1:
    /* 0xB4886–0xB4890. */ /* 131:— 160:— com1:0xB4886,0xB4890 */
    m->ax = frame16(m, F250_OL_ARG_CASTER);
    m->dx = F250_OL_WIZARD_STRIDE;
    imul_ax(m, m->dx);
    m->bx = m->ax;
    w16(m, m->ds, off16((u32)m->bx + F250_OL_WIZARD_CLEAR_1), 0);

    /* 0xB4896–0xB48A0: second frame read and multiplication. */ /* 131:— 160:— com1:0xB4896,0xB48A0 */
    m->ax = frame16(m, F250_OL_ARG_CASTER);
    m->dx = F250_OL_WIZARD_STRIDE;
    imul_ax(m, m->dx);
    m->bx = m->ax;
    w16(m, m->ds, off16((u32)m->bx + F250_OL_WIZARD_CLEAR_2), 0);

    /* 0xB48A6: reuse BX; no third frame read or multiplication. */ /* 131:— 160:— com1:0xB48A6 */
    w16(m, m->ds, off16((u32)m->bx + F250_OL_WIZARD_CLEAR_3), 0);

    /* 0xB48AC–0xB48B0: NOPs. */ /* 131:— 160:— com1:0xB48AC,0xB48B0 */
    far_call(m, 0x02E0, 0x0034, 0x0B48B6); /* 131:— 160:— com1:0xB48B1 */

epilogue:
    /* 0xB48B6–0xB48BB: exact live-stack sequence. */ /* 131:0xB48B6,0xB48BB 160:= com1:= */
    m->di = pop16(m);
    m->si = pop16(m);
    m->sp = m->bp;
    m->bp = pop16(m);
    retf(m);
}

/* Fixed-build entry points; no emulated CALL/prologue is introduced. */
void overland_writer_mom_131(Machine *m)
{
    overland_writer_splice(m, MOM_131);
}

void overland_writer_mom_160(Machine *m)
{
    overland_writer_splice(m, MOM_160);
}

void overland_writer_com1(Machine *m)
{
    overland_writer_splice(m, COM1);
}


/* ========================================================================
 * F404 -- MoM 1.31 player target screen for an overland unit enchantment: the class-1/15 case of
 * the overland cast routine 0xB29D4 (far 0438:0034) [0xB3041,0xB36D9) and its break
 * [0xB3766,0xB3769), the helper 0x986BD (far 03C8:0048), the class-5 case's Chaos Channels call
 * [0xB4057,0xB4068) and the Chaos Channels routine 0xA4EEE (far 0408:0048). The permanent writer
 * [0xB36D9,0xB3766) that follows the screen is the F250.3 splice above.
 * Source-shaped C, not the machine notation above, and not standalone compilable; its constants
 * carry the F404_ prefix. Only MoM 1.31 was examined, so each annotation carries only its 131
 * field. The picker 0x50200 (far 0230:0020) is opaque (TASKS F404).
 * Findings, context, open questions and ledgers: F404.target-screen.evidence.md.
 * ======================================================================== */
/* ===== Types (layouts: F398.records.evidence.md); explicit padding places every field at its offset ===== */
struct s_UNIT {                          /* _UNITS[], far ptr DS 0x9EC2, stride 0x20 (shl ax,5: 131:0xB308E) */
    signed char   wx;                    /* +0x00  131:0xB36C7 */
    signed char   wy;                    /* +0x01  131:0xB36B4 */
    signed char   wp;                    /* +0x02  131:0xB36A1 */
    signed char   owner_idx;             /* +0x03  (not read here) */
    signed char   moves2_max;            /* +0x04  (not read here) */
    unsigned char type;                  /* +0x05  131:0xB3297 */
    unsigned char pad_06[0x11];          /* +0x06..+0x16 (Level +0x0C etc.; not read here) */
    unsigned char mutations;             /* +0x17  131:0x986F5, 0xB35FE, 0xA4F9A */
    unsigned long enchantments;          /* +0x18 lo / +0x1A hi  131:0xB309C, 0xB3098 */
    unsigned char pad_1C[4];             /* +0x1C..+0x1F */
};
struct s_UNIT_TYPE {                     /* unit_types[], DS 0x019C, stride 0x24 */
    unsigned char pad_00[0x1A];          /* +0x00..+0x19 */
    unsigned int  Attribs_1;             /* +0x1A -> DS 0x1B6  131:0xB3362 */
    unsigned char Attribs_2;             /* +0x1C -> DS 0x1B8  131:0xB32A4 */
    unsigned char pad_1D;                /* +0x1D */
    unsigned int  Abilities;             /* +0x1E -> DS 0x1BA  131:0x986E1 */
    unsigned int  attack_attributes;     /* +0x20 (not read here) */
    unsigned char pad_22[2];             /* +0x22..+0x23 */
};
struct s_SPELL_DATA {                    /* SPELLDAT, far ptr DS 0x912C/0x912E, stride 0x24 */
    char          name[19];              /* +0x00..+0x12 */
    unsigned char byte_13;               /* +0x13 */
    unsigned char byte_14;               /* +0x14 */
    signed char   byte_15;               /* +0x15 class byte (cbw at 131:0xB2C93)  131:0xB3226 */
    unsigned char byte_16;               /* +0x16 */
    signed char   byte_17;               /* +0x17 (context only) */
    unsigned char pad_18[8];             /* +0x18..+0x1F */
    unsigned long mask_20;               /* +0x20 lo / +0x22 hi  131:0xB30B0, 0xB30B5 */
};

extern struct s_UNIT       far *_UNITS;      /* DS 0x9EC2 */
extern struct s_SPELL_DATA far *spell_data;  /* DS 0x912C / 0x912E */
extern struct s_UNIT_TYPE  unit_types[];     /* DS 0x019C */

/* ===== Fixed globals ===== */
extern int  g_C9F0;                      /* DS 0xC9F0  131:0xA4FD7 */
extern int  g_998E;                      /* DS 0x998E  131:0xA4FCD */
extern char g_C7FC[];                    /* DS 0xC7FC, BSS text buffer  131:0xB30D0 */

/* ===== DS strings (DGROUP file base 0x294A0) ===== */
extern char str_6A5E[];  /* DS 0x6A5E "message"                                        */
extern char str_6A8C[];  /* DS 0x6A8C "That unit already has "                         */
extern char str_6AA3[];  /* DS 0x6AA3 " cast on it"                                    */
extern char str_6AAF[];  /* DS 0x6AAF "Only normal units may have "                    */
extern char str_6ACB[];  /* DS 0x6ACB " cast on them"                                  */
extern char str_6AD9[];  /* DS 0x6AD9 "Only normal units and created undead may have " */
extern char str_66E5[];  /* DS 0x66E5 "message"                                        */
extern char str_66ED[];  /* DS 0x66ED "Chaos Channels"                                 */

/* ===== Symbolic constants (raw value = the instruction's immediate) ===== */
#define F404_HUMAN_PLAYER_IDX          0      /* cmp [bp+6],0 131:0xB3041, 0xB367B; or di,di 0xA4EF9, 0xA4FC4 */
#define F404_STATUS_CHOSEN             1      /* cmp [bp-0x14],1 131:0xB3082, 0xB3651, 0xB3672; cmp si,1 0xA4F63, 0xA4FBC */
#define F404_SD_CLASS_UNKNOWN_01       0x01   /* jump table 0xB48C4 index 1 -> 0xB3041 */
#define F404_SD_CLASS_UNKNOWN_05       0x05   /* jump table 0xB48C4 index 5 -> 0xB3F65 */
#define F404_SD_CLASS_UNKNOWN_0F       0x0F   /* jump table index 15 -> 0xB3041; cmp at 131:0xB3226 */

/* SPELLDAT record indices (names from SPELLDAT.LBX) */
#define F404_SPL_RESIST_ELEMENTS       0x02   /* 131:0xB3160 */
#define F404_SPL_STONE_SKIN            0x07   /* 131:0xB3103 */
#define F404_SPL_REGENERATION          0x1F   /* 131:0xB357F */
#define F404_SPL_RESIST_MAGIC          0x29   /* 131:0xB31BD */
#define F404_SPL_INVISIBILITY          0x3E   /* 131:0xB3461 (record spelled "Invisiblity") */
#define F404_SPL_WIND_WALKING          0x3F   /* 131:0xB3520 */
#define F404_SPL_MAGIC_IMMUNITY        0x45   /* 131:0xB33A2 */
#define F404_SPL_CHAOS_CHANNELS        0x5D   /* 131:0xB322D, 0xB4057, 0xA4FA7, 0xA4FDD, 0xA4FE7 */
#define F404_SPL_IMMOLATION            0x63   /* 131:0xB3285 */
#define F404_SPL_TRUE_SIGHT            0x83   /* 131:0xB3342 */
#define F404_SPL_PLANAR_TRAVEL         0x8A   /* 131:0xB3401 */
#define F404_SPL_CLOAK_OF_FEAR         0xA4   /* 131:0xB32E3 */
#define F404_SPL_BLACK_CHANNELS        0xAF   /* 131:0xB35DE */
#define F404_SPL_WRAITH_FORM           0xB5   /* 131:0xB34C0 */

/* _UNITS[].enchantments (names = executable table at 0x2D13E) */
#define F404_UE_WRAITH_FORM            0x00000020UL   /* table 0x2D170; and dx,0x20 / and ax,0  131:0xB31D7 */
#define F404_UE_ELEMENTAL_ARMOR        0x00000400UL   /* table 0x2D198; and dx,0x400 / and ax,0 131:0xB317A */
#define F404_UE_IRON_SKIN              0x00001000UL   /* table 0x2D1B6; and dx,0x1000 / and ax,0 131:0xB311D */

/* _UNITS[].mutations (unitcalc.c names) */
#define F404_UM_CHAOS_CHANNELS_ARMOR   0x04   /* unitcalc.c name; component of raw aggregate 0x3C at 131:0xA4F9A */
#define F404_UM_CHAOS_CHANNELS_WINGS   0x08   /* unitcalc.c name; component of raw aggregate 0x3C at 131:0xA4F9A */
#define F404_UM_CHAOS_CHANNELS_BREATH  0x10   /* unitcalc.c name; component of raw aggregate 0x3C at 131:0xA4F9A */
#define F404_UM_UNDEAD                 0x20   /* unitcalc.c name; 131:0x986F5, 0xB35FE; component of 0x3C at 0xA4F9A */

/* unit_types[].Abilities (executable's Abilities table, file 0x2CFA8) */
#define F404_UA_FANTASTIC              0x0001 /* unitcalc.c name (the table has no 0x0001 row); 131:0x986E1, 0xA4F82 */
#define F404_UA_PLANE_SHIFT            0x0004 /* table 0x2CFB0; 131:0xB3421 */
#define F404_UA_INVISIBILITY           0x0040 /* table 0x2CFD0; 131:0xB3480 */
#define F404_UA_NONCORPOREAL           0x0800 /* table 0x2CFF8; 131:0xB34E0 */
#define F404_UA_WIND_WALKING           0x1000 /* table 0x2D000; 131:0xB353F */
#define F404_UA_REGENERATION           0x2000 /* table 0x2D008; 131:0xB359E */
/* unit_types[].Attribs_1 (executable's Attribs_1 table, file 0x2D020) */
#define F404_UTA1_ILLUSIONS_IMMUNITY   0x0008 /* table 0x2D050; 131:0xB3362 */
#define F404_UTA1_MAGIC_IMMUNITY       0x0020 /* table 0x2D060; 131:0xB33C1 */
/* unit_types[].Attribs_2 (unitcalc.c names; the same masks and names as table rows 0x2D088, 0x2D090, whose group the executable does not label) */
#define F404_USA2_IMMOLATION           0x08   /* 131:0xB32A4 */
#define F404_USA2_CAUSE_FEAR           0x20   /* 131:0xB3303 */

/* MESSAGE.LBX entry 0 */
#define F404_MESSAGE_LBX_ENTRY_0                  0     /* xor ax,ax push 131:0xB3147 */
#define F404_MESSAGE_RECORD_SIZE                  0x96  /* 131:0xB3137 (= LBX header record size 150) */
#define F404_MSG_ARG_UNKNOWN_1                    1     /* 131:0xB313B */
#define F404_MSG_STONE_SKIN_NOT_WITH_IRON_SKIN    0x16  /* 131:0xB313F */
#define F404_MSG_RESIST_ELEM_NOT_WITH_ELEM_ARMOR  0x17  /* 131:0xB319C */
#define F404_MSG_RESIST_MAGIC_NOT_WITH_MAGIC_IMM  0x18  /* 131:0xB31F8 */
#define F404_MSG_ONLY_NORMAL_CHAOS_CHANNELED      0x1D  /* 131:0xA4F18 */
#define F404_MSG_ALREADY_HAS_SPECIAL_ABILITY      0x57  /* 131:0xB32C2, 0xB3321, 0xB3381, 0xB33E0, 0xB3440,
                                                      0xB349F, 0xB34FF, 0xB355E, 0xB35BD */
#define F404_PICKER_ARG_UNKNOWN_0                 0     /* xor ax,ax push 131:0xB3074, 0xB3664, 0xA4F56, 0xA4FAF */

/* ===== Opaque callees: far operand -> file target (tools/resolve_dos_overlays.py); behaviour not reconstructed ===== */
int  far far_0230_0020(int a0, int *out_unit_idx, int *o3, int *o4, int *o5, int *o6,
                       char *name);                          /* 0230:0020 -> 0x50200; AX stored */
int  far far_04E0_00ED(int a0, int *out_unit_idx, int spell_idx,
                       int player_idx);                      /* 04E0:00ED -> 0xE1330; AX stored */
void far far_0200_0020(void);                                /* 0200:0020 -> 0x4A5D0; AX not read */
void far far_0430_0039(void);                                /* 0430:0039 -> 0xB16B3; AX not read */
void far far_0430_004D(int spell_idx);                       /* 0430:004D -> 0xB1A03; AX not read */
void far far_0430_0052(int spell_idx);                       /* 0430:0052 -> 0xB1D29; AX not read */
void far far_0430_0057(int wx, int wy, int wp);              /* 0430:0057 -> 0xB1D9F; AX not read */
void far far_04A8_002F(char *buf);                           /* 04A8:002F -> 0xCF636; AX not read */
void far far_0050_09FF(char *file, int entry, char *buf, int rec, int a4,
                       int rec_size);                        /* 0050:09FF -> 0x08C3F; AX not read */
void far far_0000_3C37(char *dst, char *src);                /* 0000:3C37 -> 0x06637; AX not read */
void far far_0000_3BFE(char *dst, char *src);                /* 0000:3BFE -> 0x065FE; AX not read */
void far far_0040_0222(int);                                 /* 0040:0222 -> 0x07CC2; AX not read */
void far far_0040_0250(int);                                 /* 0040:0250 -> 0x07CF0; AX not read */
void far far_A4DEF(int unit_idx);                            /* near "push cs; call 0xA4DEF"; AX not read */

/* ================================================================== */
/* 0x986BD, far 03C8:0048. Called at 131:0xB3235 and 131:0xB35E7.     */
int far unit_not_fantastic_or_undead_986BD(int unit_idx)                  /* SI, 131:0x986C2 */
{
    int result;                                                            /* DI */
    result = 1;                                                            /* 131:0x986C5 */
    if ((unit_types[_UNITS[unit_idx].type].Abilities & F404_UA_FANTASTIC) != 0  /* 131:0x986E1 */
     || (_UNITS[unit_idx].mutations & F404_UM_UNDEAD) != 0)                     /* 131:0x986F5 */
        result = 0;                                                        /* 131:0x986FC */
    return result;                                                         /* 131:0x986FE */
}

/* ================================================================== */
/* 0xA4EEE, far 0408:0048, Chaos Channels. Called at 131:0xB405F. */
int far ChaosChannels_A4EEE(int player_idx)                               /* DI, 131:0xA4EF6 */
{
    int refused_before;                  /* [bp-0x02] */
    int unit_idx;                        /* [bp-0x04] */
    int out_6, out_8, out_A, out_C;      /* [bp-0x06..-0x0C], not read here */
    int result;                          /* SI */

    if (player_idx == F404_HUMAN_PLAYER_IDX) {                                  /* 131:0xA4EF9 */
        refused_before = 0;                                                /* 131:0xA4F00 */
        do {
            if (refused_before == 1) {                                     /* 131:0xA4F05 */
                far_0430_0039();                                           /* 131:0xA4F0B */
                far_0050_09FF(str_66E5, F404_MESSAGE_LBX_ENTRY_0, g_C7FC,
                              F404_MSG_ONLY_NORMAL_CHAOS_CHANNELED,
                              F404_MSG_ARG_UNKNOWN_1, F404_MESSAGE_RECORD_SIZE);     /* 131:0xA4F10, 131:0xA4F27 */
                far_04A8_002F(g_C7FC);                                     /* 131:0xA4F2F, 0xA4F33 */
            }
            refused_before = 1;                                            /* 131:0xA4F39 */
            result = far_0230_0020(F404_PICKER_ARG_UNKNOWN_0, &unit_idx, &out_6, &out_8,
                                   &out_A, &out_C, str_66ED);              /* 131:0xA4F3E, 131:0xA4F59, 131:0xA4F61 */
        } while (result == F404_STATUS_CHOSEN                                   /* 131:0xA4F63 */
              && ((unit_types[_UNITS[unit_idx].type].Abilities & F404_UA_FANTASTIC) != 0 /* 131:0xA4F82 */
               || (_UNITS[unit_idx].mutations
                   & (F404_UM_CHAOS_CHANNELS_ARMOR | F404_UM_CHAOS_CHANNELS_WINGS
                      | F404_UM_CHAOS_CHANNELS_BREATH | F404_UM_UNDEAD)) != 0));     /* raw mask 0x3C; 131:0xA4F9A */
    } else {
        result = far_04E0_00ED(F404_PICKER_ARG_UNKNOWN_0, &unit_idx,
                               F404_SPL_CHAOS_CHANNELS, player_idx);            /* 131:0xA4FA6, 131:0xA4FB2, 131:0xA4FBA */
    }

    if (result == F404_STATUS_CHOSEN) {                                         /* 131:0xA4FBC */
        if (player_idx == F404_HUMAN_PLAYER_IDX) {                              /* 131:0xA4FC4 */
            far_0200_0020();                                               /* 131:0xA4FC8 */
            far_0040_0222(g_998E);                                         /* 131:0xA4FCD, 0xA4FD1 */
            g_C9F0 = 1;                                                    /* 131:0xA4FD7 */
            far_0430_0052(F404_SPL_CHAOS_CHANNELS);                             /* 131:0xA4FDD, 0xA4FE1 */
            far_0430_004D(F404_SPL_CHAOS_CHANNELS);                             /* 131:0xA4FE7, 0xA4FEB */
            far_0430_0057(_UNITS[unit_idx].wx, _UNITS[unit_idx].wy,
                          _UNITS[unit_idx].wp);                            /* 131:0xA4FF1, 131:0xA5029 */
            far_0430_0039();                                               /* 131:0xA5031 */
            far_0040_0250(g_998E);                                         /* 131:0xA5036, 0xA503A */
        }
        far_A4DEF(unit_idx);                                               /* 131:0xA5040, 131:0xA5044 */
    }
    return result;                                                         /* 131:0xA5048 */
}

/* ================================================================== */
/* 0xB29D4, far 0438:0034: overland cast routine. Only the class-1/15 case, its break and the
   class-5 record-0x5D call are reconstructed; everything marked "context" is summarised in F404.target-screen.evidence.md, *Context*. */
int far ChaosChannels_A4EEE(int player_idx);                              /* 0408:0048 -> 0xA4EEE */

int far OverlandCast_B29D4(int player_idx)                                /* [bp+6] */
{
    char local_30[0x14];   /* [bp-0x30]: text passed to the picker and appended to messages (open question 3) */
    int  local_1C;         /* [bp-0x1C]: context */
    int  local_16;         /* [bp-0x16]: here 1 before each pick, 0 after any failing test;
                              the exit reuses it for a player index or -1 (context) */
    int  local_14;         /* [bp-0x14]: status; 1 = go on */
    int  local_10, local_12, local_E, local_C;   /* picker out-params, not read here */
    int  unit_idx;         /* [bp-0x0A]: never initialised before the pick */
    int  local_8, local_6; /* [bp-0x08], [bp-0x06]: context */
    int  spell_idx;        /* DI: player word 0x9F1C (context, 131:0xB2A03) */

    /* context [0xB29D4,0xB2C82): spell_idx load, return 0 if none, local_30 fill,
       three pre-screen loops that may set local_14 = 0, status gate, record 0xD5 */

    switch (spell_data[spell_idx].byte_15) {     /* context [0xB2C82,0xB2CA5), table 0xB48C4 */

    case F404_SD_CLASS_UNKNOWN_01:
    case F404_SD_CLASS_UNKNOWN_0F:                    /* table indices 1 and 15 -> 0xB3041 */
        if (player_idx == F404_HUMAN_PLAYER_IDX) {                              /* 131:0xB3041 */
            local_16 = 0;                                                  /* 131:0xB304A */
            local_14 = 1;                                                  /* 131:0xB304F */
            while (local_16 == 0 && local_14 == F404_STATUS_CHOSEN) {           /* 131:0xB364B, 131:0xB3651 */
                local_16 = 1;                                              /* 131:0xB3057 */
                local_14 = far_0230_0020(F404_PICKER_ARG_UNKNOWN_0, &unit_idx, &local_C, &local_E,
                                         &local_12, &local_10, local_30);  /* 131:0xB305C, 131:0xB3077, 131:0xB307F */
                if (local_14 == F404_STATUS_CHOSEN) {                           /* 131:0xB3082 */
                    /* own mask already carried */
                    if ((_UNITS[unit_idx].enchantments
                         & spell_data[spell_idx].mask_20) != 0) {          /* 131:0xB30B0, 131:0xB30B5 */
                        local_16 = 0;                                      /* 131:0xB30BD */
                        far_0200_0020();                                   /* 131:0xB30C2 */
                        far_0430_0039();                                   /* 131:0xB30C7 */
                        far_0000_3C37(g_C7FC, str_6A8C);                   /* 131:0xB30CC, 0xB30D4 */
                        far_0000_3BFE(g_C7FC, local_30);                   /* 131:0xB30DB, 0xB30E3 */
                        far_0000_3BFE(g_C7FC, str_6AA3);                   /* 131:0xB30EA, 0xB30F2 */
                        far_04A8_002F(g_C7FC);                             /* 131:0xB30F9, 0xB30FD */
                    }
                    /* Stone Skin vs Iron Skin */
                    if (spell_idx == F404_SPL_STONE_SKIN                        /* 131:0xB3103 */
                     && (_UNITS[unit_idx].enchantments & F404_UE_IRON_SKIN) != 0) { /* 131:0xB311D */
                        local_16 = 0;                                      /* 131:0xB3128 */
                        far_0200_0020();                                   /* 131:0xB312D */
                        far_0430_0039();                                   /* 131:0xB3132 */
                        far_0050_09FF(str_6A5E, F404_MESSAGE_LBX_ENTRY_0, g_C7FC,
                                      F404_MSG_STONE_SKIN_NOT_WITH_IRON_SKIN,
                                      F404_MSG_ARG_UNKNOWN_1, F404_MESSAGE_RECORD_SIZE); /* 131:0xB3137, 131:0xB314E */
                        far_04A8_002F(g_C7FC);                             /* 131:0xB3156, 0xB315A */
                    }
                    /* Resist Elements vs Elemental Armor */
                    if (spell_idx == F404_SPL_RESIST_ELEMENTS                   /* 131:0xB3160 */
                     && (_UNITS[unit_idx].enchantments & F404_UE_ELEMENTAL_ARMOR) != 0) { /* 131:0xB317A */
                        local_16 = 0;                                      /* 131:0xB3185 */
                        far_0200_0020();                                   /* 131:0xB318A */
                        far_0430_0039();                                   /* 131:0xB318F */
                        far_0050_09FF(str_6A5E, F404_MESSAGE_LBX_ENTRY_0, g_C7FC,
                                      F404_MSG_RESIST_ELEM_NOT_WITH_ELEM_ARMOR,
                                      F404_MSG_ARG_UNKNOWN_1, F404_MESSAGE_RECORD_SIZE); /* 131:0xB3194, 131:0xB31AB */
                        far_04A8_002F(g_C7FC);                             /* 131:0xB31B3, 0xB31B7 */
                    }
                    /* Resist Magic vs enchantment 0x20 (Wraith Form in table 0x2D13E, not Magic Immunity) */
                    if (spell_idx == F404_SPL_RESIST_MAGIC                      /* 131:0xB31BD */
                     && (_UNITS[unit_idx].enchantments & F404_UE_WRAITH_FORM) != 0) { /* 131:0xB31D7 */
                        local_16 = 0;                                      /* 131:0xB31E1 */
                        far_0200_0020();                                   /* 131:0xB31E6 */
                        far_0430_0039();                                   /* 131:0xB31EB */
                        far_0050_09FF(str_6A5E, F404_MESSAGE_LBX_ENTRY_0, g_C7FC,
                                      F404_MSG_RESIST_MAGIC_NOT_WITH_MAGIC_IMM,
                                      F404_MSG_ARG_UNKNOWN_1, F404_MESSAGE_RECORD_SIZE); /* 131:0xB31F0, 131:0xB3207 */
                        far_04A8_002F(g_C7FC);                             /* 131:0xB320F, 0xB3213 */
                    }
                    /* class 15 (or record 0x5D, unreachable here): normal units only */
                    if ((spell_data[spell_idx].byte_15 == F404_SD_CLASS_UNKNOWN_0F /* 131:0xB3226 */
                         || spell_idx == F404_SPL_CHAOS_CHANNELS)               /* 131:0xB322D */
                     && unit_not_fantastic_or_undead_986BD(unit_idx) == 0) { /* 131:0xB3235, 131:0xB323B */
                        local_16 = 0;                                      /* 131:0xB323F */
                        far_0200_0020();                                   /* 131:0xB3244 */
                        far_0430_0039();                                   /* 131:0xB3249 */
                        far_0000_3C37(g_C7FC, str_6AAF);                   /* 131:0xB324E, 0xB3256 */
                        far_0000_3BFE(g_C7FC, local_30);                   /* 131:0xB325D, 0xB3265 */
                        far_0000_3BFE(g_C7FC, str_6ACB);                   /* 131:0xB326C, 0xB3274 */
                        far_04A8_002F(g_C7FC);                             /* 131:0xB327B, 0xB327F */
                    }
                    /* Immolation vs Attribs_2 Immolation */
                    if (spell_idx == F404_SPL_IMMOLATION                        /* 131:0xB3285 */
                     && (unit_types[_UNITS[unit_idx].type].Attribs_2 & F404_USA2_IMMOLATION) != 0) { /* 131:0xB32A4 */
                        local_16 = 0;                                      /* 131:0xB32AB */
                        far_0200_0020();                                   /* 131:0xB32B0 */
                        far_0430_0039();                                   /* 131:0xB32B5 */
                        far_0050_09FF(str_6A5E, F404_MESSAGE_LBX_ENTRY_0, g_C7FC,
                                      F404_MSG_ALREADY_HAS_SPECIAL_ABILITY,
                                      F404_MSG_ARG_UNKNOWN_1, F404_MESSAGE_RECORD_SIZE); /* 131:0xB32BA, 131:0xB32D1 */
                        far_04A8_002F(g_C7FC);                             /* 131:0xB32D9, 0xB32DD */
                    }
                    /* Cloak of Fear vs Attribs_2 Cause Fear */
                    if (spell_idx == F404_SPL_CLOAK_OF_FEAR                     /* 131:0xB32E3 */
                     && (unit_types[_UNITS[unit_idx].type].Attribs_2 & F404_USA2_CAUSE_FEAR) != 0) { /* 131:0xB3303 */
                        local_16 = 0;                                      /* 131:0xB330A */
                        far_0200_0020();                                   /* 131:0xB330F */
                        far_0430_0039();                                   /* 131:0xB3314 */
                        far_0050_09FF(str_6A5E, F404_MESSAGE_LBX_ENTRY_0, g_C7FC,
                                      F404_MSG_ALREADY_HAS_SPECIAL_ABILITY,
                                      F404_MSG_ARG_UNKNOWN_1, F404_MESSAGE_RECORD_SIZE); /* 131:0xB3319, 131:0xB3330 */
                        far_04A8_002F(g_C7FC);                             /* 131:0xB3338, 0xB333C */
                    }
                    /* True Sight vs Illusions Immunity */
                    if (spell_idx == F404_SPL_TRUE_SIGHT                        /* 131:0xB3342 */
                     && (unit_types[_UNITS[unit_idx].type].Attribs_1 & F404_UTA1_ILLUSIONS_IMMUNITY) != 0) { /* 131:0xB3362 */
                        local_16 = 0;                                      /* 131:0xB336A */
                        far_0200_0020();                                   /* 131:0xB336F */
                        far_0430_0039();                                   /* 131:0xB3374 */
                        far_0050_09FF(str_6A5E, F404_MESSAGE_LBX_ENTRY_0, g_C7FC,
                                      F404_MSG_ALREADY_HAS_SPECIAL_ABILITY,
                                      F404_MSG_ARG_UNKNOWN_1, F404_MESSAGE_RECORD_SIZE); /* 131:0xB3379, 131:0xB3390 */
                        far_04A8_002F(g_C7FC);                             /* 131:0xB3398, 0xB339C */
                    }
                    /* Magic Immunity vs Attribs_1 Magic Immunity */
                    if (spell_idx == F404_SPL_MAGIC_IMMUNITY                    /* 131:0xB33A2 */
                     && (unit_types[_UNITS[unit_idx].type].Attribs_1 & F404_UTA1_MAGIC_IMMUNITY) != 0) { /* 131:0xB33C1 */
                        local_16 = 0;                                      /* 131:0xB33C9 */
                        far_0200_0020();                                   /* 131:0xB33CE */
                        far_0430_0039();                                   /* 131:0xB33D3 */
                        far_0050_09FF(str_6A5E, F404_MESSAGE_LBX_ENTRY_0, g_C7FC,
                                      F404_MSG_ALREADY_HAS_SPECIAL_ABILITY,
                                      F404_MSG_ARG_UNKNOWN_1, F404_MESSAGE_RECORD_SIZE); /* 131:0xB33D8, 131:0xB33EF */
                        far_04A8_002F(g_C7FC);                             /* 131:0xB33F7, 0xB33FB */
                    }
                    /* Planar Travel vs Plane Shift */
                    if (spell_idx == F404_SPL_PLANAR_TRAVEL                     /* 131:0xB3401 */
                     && (unit_types[_UNITS[unit_idx].type].Abilities & F404_UA_PLANE_SHIFT) != 0) { /* 131:0xB3421 */
                        local_16 = 0;                                      /* 131:0xB3429 */
                        far_0200_0020();                                   /* 131:0xB342E */
                        far_0430_0039();                                   /* 131:0xB3433 */
                        far_0050_09FF(str_6A5E, F404_MESSAGE_LBX_ENTRY_0, g_C7FC,
                                      F404_MSG_ALREADY_HAS_SPECIAL_ABILITY,
                                      F404_MSG_ARG_UNKNOWN_1, F404_MESSAGE_RECORD_SIZE); /* 131:0xB3438, 131:0xB344F */
                        far_04A8_002F(g_C7FC);                             /* 131:0xB3457, 0xB345B */
                    }
                    /* Invisibility vs Invisibility ability */
                    if (spell_idx == F404_SPL_INVISIBILITY                      /* 131:0xB3461 */
                     && (unit_types[_UNITS[unit_idx].type].Abilities & F404_UA_INVISIBILITY) != 0) { /* 131:0xB3480 */
                        local_16 = 0;                                      /* 131:0xB3488 */
                        far_0200_0020();                                   /* 131:0xB348D */
                        far_0430_0039();                                   /* 131:0xB3492 */
                        far_0050_09FF(str_6A5E, F404_MESSAGE_LBX_ENTRY_0, g_C7FC,
                                      F404_MSG_ALREADY_HAS_SPECIAL_ABILITY,
                                      F404_MSG_ARG_UNKNOWN_1, F404_MESSAGE_RECORD_SIZE); /* 131:0xB3497, 131:0xB34AE */
                        far_04A8_002F(g_C7FC);                             /* 131:0xB34B6, 0xB34BA */
                    }
                    /* Wraith Form vs Non Corporeal */
                    if (spell_idx == F404_SPL_WRAITH_FORM                       /* 131:0xB34C0 */
                     && (unit_types[_UNITS[unit_idx].type].Abilities & F404_UA_NONCORPOREAL) != 0) { /* 131:0xB34E0 */
                        local_16 = 0;                                      /* 131:0xB34E8 */
                        far_0200_0020();                                   /* 131:0xB34ED */
                        far_0430_0039();                                   /* 131:0xB34F2 */
                        far_0050_09FF(str_6A5E, F404_MESSAGE_LBX_ENTRY_0, g_C7FC,
                                      F404_MSG_ALREADY_HAS_SPECIAL_ABILITY,
                                      F404_MSG_ARG_UNKNOWN_1, F404_MESSAGE_RECORD_SIZE); /* 131:0xB34F7, 131:0xB350E */
                        far_04A8_002F(g_C7FC);                             /* 131:0xB3516, 0xB351A */
                    }
                    /* Wind Walking vs Wind Walking ability */
                    if (spell_idx == F404_SPL_WIND_WALKING                      /* 131:0xB3520 */
                     && (unit_types[_UNITS[unit_idx].type].Abilities & F404_UA_WIND_WALKING) != 0) { /* 131:0xB353F */
                        local_16 = 0;                                      /* 131:0xB3547 */
                        far_0200_0020();                                   /* 131:0xB354C */
                        far_0430_0039();                                   /* 131:0xB3551 */
                        far_0050_09FF(str_6A5E, F404_MESSAGE_LBX_ENTRY_0, g_C7FC,
                                      F404_MSG_ALREADY_HAS_SPECIAL_ABILITY,
                                      F404_MSG_ARG_UNKNOWN_1, F404_MESSAGE_RECORD_SIZE); /* 131:0xB3556, 131:0xB356D */
                        far_04A8_002F(g_C7FC);                             /* 131:0xB3575, 0xB3579 */
                    }
                    /* Regeneration vs Regeneration ability */
                    if (spell_idx == F404_SPL_REGENERATION                      /* 131:0xB357F */
                     && (unit_types[_UNITS[unit_idx].type].Abilities & F404_UA_REGENERATION) != 0) { /* 131:0xB359E */
                        local_16 = 0;                                      /* 131:0xB35A6 */
                        far_0200_0020();                                   /* 131:0xB35AB */
                        far_0430_0039();                                   /* 131:0xB35B0 */
                        far_0050_09FF(str_6A5E, F404_MESSAGE_LBX_ENTRY_0, g_C7FC,
                                      F404_MSG_ALREADY_HAS_SPECIAL_ABILITY,
                                      F404_MSG_ARG_UNKNOWN_1, F404_MESSAGE_RECORD_SIZE); /* 131:0xB35B5, 131:0xB35CC */
                        far_04A8_002F(g_C7FC);                             /* 131:0xB35D4, 0xB35D8 */
                    }
                    /* Black Channels: normal units and Undead-mutated units only */
                    if (spell_idx == F404_SPL_BLACK_CHANNELS                    /* 131:0xB35DE */
                     && unit_not_fantastic_or_undead_986BD(unit_idx) == 0  /* 131:0xB35E7, 131:0xB35ED */
                     && (_UNITS[unit_idx].mutations & F404_UM_UNDEAD) == 0) {   /* 131:0xB35FE */
                        local_16 = 0;                                      /* 131:0xB3605 */
                        far_0200_0020();                                   /* 131:0xB360A */
                        far_0430_0039();                                   /* 131:0xB360F */
                        far_0000_3C37(g_C7FC, str_6AD9);                   /* 131:0xB3614, 0xB361C */
                        far_0000_3BFE(g_C7FC, local_30);                   /* 131:0xB3623, 0xB362B */
                        far_0000_3BFE(g_C7FC, str_6ACB);                   /* 131:0xB3632, 0xB363A */
                        far_04A8_002F(g_C7FC);                             /* 131:0xB3641, 0xB3645 */
                    }
                }
            }
        } else {
            local_14 = far_04E0_00ED(F404_PICKER_ARG_UNKNOWN_0, &unit_idx,
                                     spell_idx, player_idx);               /* 131:0xB365C, 131:0xB3667, 131:0xB366F */
        }
        if (local_14 == F404_STATUS_CHOSEN) {                                   /* 131:0xB3672 (else jmp 0xB3766 at 0xB3678) */
            if (player_idx == F404_HUMAN_PLAYER_IDX) {                          /* 131:0xB367B */
                far_0200_0020();                                           /* 131:0xB3681 */
                far_0430_0052(spell_idx);                                  /* 131:0xB3686, 0xB3687 */
                far_0430_004D(spell_idx);                                  /* 131:0xB368D, 0xB368E */
                far_0430_0057(_UNITS[unit_idx].wx, _UNITS[unit_idx].wy,
                              _UNITS[unit_idx].wp);                        /* 131:0xB3694, 131:0xB36CC */
                far_0430_0039();                                           /* 131:0xB36D4 */
            }
            /* control continues here into the permanent writer [0xB36D9,0xB3766) (context, not
               reconstructed): human path falls through from 0xB36D4, non-human path is the jne at
               0xB367F. The writer leaves at 0xB3766 by falling off 0xB3762 or by its jne at 0xB3740. */
        }
        break;                                                             /* 131:0xB3766 (jmp 0xB480C) */

    case F404_SD_CLASS_UNKNOWN_05:                    /* table index 5 -> 0xB3F65 */
        /* context [0xB3F65,0xB4057): g_C9F0 = 1; per-record calls for other records */
        if (spell_idx == F404_SPL_CHAOS_CHANNELS)                               /* 131:0xB4057 */
            local_14 = ChaosChannels_A4EEE(player_idx);                    /* 131:0xB405C, 131:0xB405F, 131:0xB4065 */
        /* context [0xB4068,0xB414A): further per-record calls; break at 0xB4147 */
        break;

    /* other cases and default: context */
    }
    /* context [0xB480A,0xB48BC): common exit (evidence, *Context*) */
}
