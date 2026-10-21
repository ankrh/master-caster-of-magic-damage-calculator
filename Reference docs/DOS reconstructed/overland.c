/* F250.3: local overland enchantment writer and supplied post-store tails.
 * MoM 1.31 / CP 1.60 / CoM 6.08; source-shaped machine notation, not executable calculator code.
 * Evidence and coverage: F250.3.overland.evidence.md. The F404 section near the end of this file
 * holds the MoM 1.31 player target screen that precedes the writer (F404.target-screen.evidence.md),
 * and the F404b section after it the picker that screen calls (F404b.target-picker.evidence.md).
 * The F405 section after those holds the MoM 1.31 spellbook lists the overland and combat casts
 * are chosen from (F405.spell-eligibility.evidence.md).
 * The F778 section at the end holds the MoM 1.31 Lycanthropy routine 0xAD83C
 * (F778.in-place-conversions.evidence.md).
 * Only requested entry DI=131 is bound here; admission/loading remain outside this splice.
 * Existing unitcalc.c joins DS:9EC2 to _UNITS, stride0x20, enchantments+0x18,
 * type+0x05, Status+0x0B, mutations+0x17. Raw state is retained rather than
 * replacing actual reloads, stack aliasing or returned live state with cached C fields.
 */
#include <stdint.h>
#include "dos_globals.h"
#include <stdbool.h>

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
 * and puts Syphon Life at this index, which is why combat.c names the same value
 * F250_4_SPELL_SPECIAL_AF in F250_4_supplied_player_target_slices for its CoM1-only
 * compare. Both names are correct in their own build; do not unify them. */
#define F250_OL_SPELL_BLACK_CHANNELS 0x00AF
#define F250_OL_WIZARD_STRIDE 0x04C8
#define F250_OL_SPELL_STRIDE 0x0024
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

    les(m, &m->bx, DS_UNITS);
    m->bx = add16(m, m->bx, m->ax);

    m->ax = r16(m, m->es, off16((u32)m->bx + F250_OL_UNIT_ENCH_HIGH));
    m->dx = r16(m, m->es, off16((u32)m->bx + F250_OL_UNIT_ENCH_LOW));

    push16(m, m->ax);                 /* Old high word first. */
    m->ax = m->di;
    m->bx = F250_OL_SPELL_STRIDE;
    push16(m, m->dx);                 /* Old low word second. */
    imul_ax(m, m->bx);

    les(m, &m->bx, DS_SPELL_DATA_TABLE);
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
    les(m, &m->si, DS_UNITS);           /* Fresh far-pointer read. */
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
        les(m, &m->bx, DS_UNITS);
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
        les(m, &m->bx, DS_UNITS);
        m->bx = add16(m, m->bx, m->ax);

        set_al(m, r8(m, m->es, off16((u32)m->bx + F250_OL_UNIT_MUTATIONS)));
        set_al(m, or8(m, al(m), F250_OL_UM_UNDEAD));

        m->dx = frame16(m, F250_OL_LOCAL_UNIT);
        set_cl(m, 5);
        m->dx = shl16(m, m->dx, (u8)m->cx);
        les(m, &m->bx, DS_UNITS);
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
    cmp16(m, m->ax, r16(m, m->ds, DS_NUM_PLAYERS));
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
    les(m, &m->bx, DS_SPELL_DATA_TABLE);
    m->bx = add16(m, m->bx, m->ax);

    cmp8(m, r8(m, m->es, off16((u32)m->bx + F250_OL_SPELL_TAIL_KIND)), F250_OL_TAIL_KIND_2);
    if (eq(m))
        goto mom_tail_call;

    /* 0xB4863–0xB4875: repeat multiply, LES, addition and read. */ /* 131:0xB4863,0xB4875 160:= com1:— */
    m->ax = m->di;
    m->dx = F250_OL_SPELL_STRIDE;
    imul_ax(m, m->dx);
    les(m, &m->bx, DS_SPELL_DATA_TABLE);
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
    les(m, &m->bx, DS_SPELL_DATA_TABLE);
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
    cmp16(m, m->si, r16(m, m->ds, DS_NUM_PLAYERS));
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
 * carry the F404_ prefix. MoM 1.31 was derived; CP 1.60 (F448.5) and CoM 1 (F449.5g) are diff
 * passes. CoM 1 keeps every routine here at 1.31's address and differs only at its `com1:`
 * annotations; every other 131 address is also its CoM 1 address (`com1:=`). The picker 0x50200
 * (far 0230:0020) is called here as Overland_Target_Picker; its body is the F404b section below
 * (Overland_Target_Picker).
 * Findings, context, open questions and ledgers: F404.target-screen.evidence.md.
 * ======================================================================== */
/* ===== Types (layouts: F398.records.evidence.md); explicit padding places every field at its offset ===== */
struct s_UNIT {                          /* _UNITS[], far ptr DS 0x9EC2, stride 0x20 (shl ax,5: 131:0xB308E) */
    signed char   wx;                    /* +0x00  131:0xB36C7 */
    signed char   wy;                    /* +0x01  131:0xB36B4 */
    signed char   wp;                    /* +0x02  131:0xB36A1 */
    signed char   owner_idx;             /* +0x03  F404b: 131:0x50410, 0x5ED06, 0x453BD, 0x4DD30 */
    signed char   moves2_max;            /* +0x04  (not read here) */
    unsigned char type;                  /* +0x05  131:0xB3297 */
    unsigned char pad_06[0x0C];          /* +0x06..+0x11 (Level +0x0C etc.; not read here) */
    signed char   Draw_Priority;         /* +0x12  F398 name; F404b: signed rank of a map cell's occupant 131:0x4DE36, 0x4DE65, 0x4DE95 */
    unsigned char UNKNOWN_13;            /* +0x13  CoM 1 compares it with 1 where 1.31 compares in_tower: com1:0x4DD92, 0x5ED70 */
    int           in_tower;              /* +0x14  F398 name; F404b: 131:0x5ED70, 0x4DD92 */
    unsigned char pad_16;                /* +0x16 */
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
extern struct s_SPELL_DATA far *_SPELL_DATA;  /* DS 0x912C / 0x912E */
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
extern char str_6AD9[];  /* DS 0x6AD9 "Only normal units and created undead may have " (CoM 1: "Sharpshooter", not pushed) */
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
/* The record indices above are 1.31's; CoM 1 compares the same immediates, and its SPELLDAT.LBX
   holds other spells at some of them (F404.target-screen.evidence.md, *CoM 1*). The record the
   0xB35DE test names: */
#if BUILD == COM1
#define F404_SPL_B35DE_TEST            F404_SPL_CHAOS_CHANNELS /* cmp di,0x5D com1:0xB35DE; a class-5 record, so the test never passes in this case */
#else
#define F404_SPL_B35DE_TEST            F404_SPL_BLACK_CHANNELS
#endif
#define F404_COM1_UT_NORMAL_CEILING    0x97   /* unsigned _UNITS.type bound, cmp es:[bx+5],0x97 com1:0xB323A;
                                                 the CoM 1 normal/fantastic cut (R6.1a.evidence.md, Q18) */

/* _UNITS[].enchantments (names = executable table at 0x2D13E) */
#define F404_UE_WRAITH_FORM            0x00000020UL   /* table 0x2D170; and dx,0x20 / and ax,0  131:0xB31D7 */
#define F404_UE_ELEMENTAL_ARMOR        0x00000400UL   /* table 0x2D198; and dx,0x400 / and ax,0 131:0xB317A */
#define F404_UE_IRON_SKIN              0x00001000UL   /* table 0x2D1B6; and dx,0x1000 / and ax,0 131:0xB311D */
#define F404_UE_MAGIC_IMMUNITY         0x00080000UL   /* SPELLDAT record 0x45 'Magic Immunity' +0x20 mask;
                                                         and dx,0 / and ax,8  160:0xB31D7  com1:0xB31D7 */
#if BUILD == CP160 || BUILD == COM1
#define F404_UE_RESIST_MAGIC_REFUSE    F404_UE_MAGIC_IMMUNITY
#else
#define F404_UE_RESIST_MAGIC_REFUSE    F404_UE_WRAITH_FORM
#endif

/* _UNITS[].mutations (unitcalc.c names) */
#define F404_UM_CHAOS_CHANNELS_ARMOR   0x04   /* unitcalc.c name; component of raw aggregate 0x3C at 131:0xA4F9A */
#define F404_UM_CHAOS_CHANNELS_WINGS   0x08   /* unitcalc.c name; component of raw aggregate 0x3C at 131:0xA4F9A */
#define F404_UM_CHAOS_CHANNELS_BREATH  0x10   /* unitcalc.c name; component of raw aggregate 0x3C at 131:0xA4F9A */
#define F404_UM_UNDEAD                 0x20   /* unitcalc.c name; 131:0x986F5, 0xB35FE; component of 0x3C at 0xA4F9A */
#if BUILD == CP160 || BUILD == COM1
#define F404_UM_NOT_NORMAL             (F404_UM_CHAOS_CHANNELS_ARMOR | F404_UM_CHAOS_CHANNELS_WINGS                                         | F404_UM_CHAOS_CHANNELS_BREATH | F404_UM_UNDEAD)
                                              /* raw 0x3C: and al,0x3C 160:0x986D8  com1:0x986D8 */
#else
#define F404_UM_NOT_NORMAL             F404_UM_UNDEAD
#endif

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
int  far Overland_Target_Picker(int a0, int *out_unit_idx, int *o3, int *o4, int *o5, int *o6,
                       char *name);                          /* 0230:0020 -> 0x50200 (F404b Overland_Target_Picker); AX stored */
int  far FUN_E1330(int a0, int *out_unit_idx, int spell_idx,
                       int player_idx);                      /* 04E0:00ED -> 0xE1330; AX stored */
void far FUN_4A5D0(void);                                    /* 0200:0020 -> 0x4A5D0; AX not read */
void far FUN_B16B3(void);                                    /* 0430:0039 -> 0xB16B3; AX not read */
void far FUN_B1A03(int spell_idx);                           /* 0430:004D -> 0xB1A03; AX not read */
void far FUN_B1D29(int spell_idx);                           /* 0430:0052 -> 0xB1D29; AX not read */
void far FUN_B1D9F(int wx, int wy, int wp);                  /* 0430:0057 -> 0xB1D9F; AX not read */
void far FUN_CF636(char *buf);                               /* 04A8:002F -> 0xCF636; AX not read */
void far LBX_Load_Data_Static(char *file, int entry, char *buf, int rec, int a4,
                       int rec_size);                        /* 0050:09FF -> 0x08C3F; AX not read */
char *far strcpy(char *dst, const char *src);                /* 0000:3C37 -> 0x06637; AX not read */
void far FUN_065FE(char *dst, char *src);                    /* 0000:3BFE -> 0x065FE; AX not read */
void far Mark_Block(int);                                    /* 0040:0222 -> 0x07CC2; AX not read */
void far Release_Block(int);                                 /* 0040:0250 -> 0x07CF0; AX not read */
void far Apply_Chaos_Channels(int unit_idx);                 /* near "push cs; call 0xA4DEF"; AX not read */

/* ================================================================== */
/* 0x986BD, far 03C8:0048. Called at 131:0xB3235 and 131:0xB35E7, and in all three builds at
   0xB034E (outside the cast routine, not read). CP 1.60 tests the mutations first, against
   all four outcome bits, and then the type row; one LES (0x986CE) serves both reads. CoM 1's
   bytes are CP 1.60's; CoM 1 calls it at com1:0xB35E7, in a block its case never enters, and
   not at 0xB3235. */
int far unit_not_fantastic_or_undead_986BD(int unit_idx)                  /* SI, 131:0x986C2  160:=  com1:0x986C2 */
{
    int result;                                                            /* DI */
    result = 1;                                                            /* 131:0x986C5  160:=  com1:0x986C5 */
#if BUILD == MOM131
    if ((unit_types[_UNITS[unit_idx].type].Abilities & F404_UA_FANTASTIC) != 0  /* 131:0x986E1 */
     || (_UNITS[unit_idx].mutations & F404_UM_NOT_NORMAL) != 0)                 /* 131:0x986F5 */
#else
    if ((_UNITS[unit_idx].mutations & F404_UM_NOT_NORMAL) != 0                  /* 160:0x986D4 0x986D8 cmp 0x986DA, jne 0x986DC ->0x986FC
                                                                                    com1:0x986D4 0x986D8 0x986DA 0x986DC */
     || (unit_types[_UNITS[unit_idx].type].Abilities & F404_UA_FANTASTIC) != 0) /* 160:0x986E7 0x986F4, je 0x986FA ->0x986FE;
                                                                                    0x986DE..0x986E6 nop
                                                                                    com1:0x986E7 0x986F4 0x986FA */
#endif
        result = 0;                                                        /* 131:0x986FC  160:=  com1:0x986FC */
    return result;                                                         /* 131:0x986FE  160:=  com1:0x986FE */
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
                FUN_B16B3();                                               /* 131:0xA4F0B */
                LBX_Load_Data_Static(str_66E5, F404_MESSAGE_LBX_ENTRY_0, g_C7FC,
                              F404_MSG_ONLY_NORMAL_CHAOS_CHANNELED,
                              F404_MSG_ARG_UNKNOWN_1, F404_MESSAGE_RECORD_SIZE);     /* 131:0xA4F10, 131:0xA4F27 */
                FUN_CF636(g_C7FC);                                         /* 131:0xA4F2F, 0xA4F33 */
            }
            refused_before = 1;                                            /* 131:0xA4F39 */
            result = Overland_Target_Picker(F404_PICKER_ARG_UNKNOWN_0, &unit_idx, &out_6, &out_8,
                                   &out_A, &out_C, str_66ED);              /* 131:0xA4F3E, 131:0xA4F59, 131:0xA4F61 */
        } while (result == F404_STATUS_CHOSEN                                   /* 131:0xA4F63 */
              && ((unit_types[_UNITS[unit_idx].type].Abilities & F404_UA_FANTASTIC) != 0 /* 131:0xA4F82 */
               || (_UNITS[unit_idx].mutations
                   & (F404_UM_CHAOS_CHANNELS_ARMOR | F404_UM_CHAOS_CHANNELS_WINGS
                      | F404_UM_CHAOS_CHANNELS_BREATH | F404_UM_UNDEAD)) != 0));     /* raw mask 0x3C; 131:0xA4F9A */
    } else {
        result = FUN_E1330(F404_PICKER_ARG_UNKNOWN_0, &unit_idx,
                               F404_SPL_CHAOS_CHANNELS, player_idx);            /* 131:0xA4FA6, 131:0xA4FB2, 131:0xA4FBA */
    }

    if (result == F404_STATUS_CHOSEN) {                                         /* 131:0xA4FBC */
        if (player_idx == F404_HUMAN_PLAYER_IDX) {                              /* 131:0xA4FC4 */
            FUN_4A5D0();                                                   /* 131:0xA4FC8 */
            Mark_Block(g_998E);                                            /* 131:0xA4FCD, 0xA4FD1 */
            g_C9F0 = 1;                                                    /* 131:0xA4FD7 */
            FUN_B1D29(F404_SPL_CHAOS_CHANNELS);                                 /* 131:0xA4FDD, 0xA4FE1 */
            FUN_B1A03(F404_SPL_CHAOS_CHANNELS);                                 /* 131:0xA4FE7, 0xA4FEB */
            FUN_B1D9F(_UNITS[unit_idx].wx, _UNITS[unit_idx].wy,
                          _UNITS[unit_idx].wp);                            /* 131:0xA4FF1, 131:0xA5029 */
            FUN_B16B3();                                                   /* 131:0xA5031 */
            Release_Block(g_998E);                                         /* 131:0xA5036, 0xA503A */
        }
        Apply_Chaos_Channels(unit_idx);                                    /* 131:0xA5040, 131:0xA5044 */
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

    switch (_SPELL_DATA[spell_idx].byte_15) {     /* context [0xB2C82,0xB2CA5), table 0xB48C4 */

    case F404_SD_CLASS_UNKNOWN_01:
    case F404_SD_CLASS_UNKNOWN_0F:                    /* table indices 1 and 15 -> 0xB3041 */
        if (player_idx == F404_HUMAN_PLAYER_IDX) {                              /* 131:0xB3041 */
            local_16 = 0;                                                  /* 131:0xB304A */
            local_14 = 1;                                                  /* 131:0xB304F */
            while (local_16 == 0 && local_14 == F404_STATUS_CHOSEN) {           /* 131:0xB364B, 131:0xB3651 */
                local_16 = 1;                                              /* 131:0xB3057 */
                local_14 = Overland_Target_Picker(F404_PICKER_ARG_UNKNOWN_0, &unit_idx, &local_C, &local_E,
                                         &local_12, &local_10, local_30);  /* 131:0xB305C, 131:0xB3077, 131:0xB307F */
                if (local_14 == F404_STATUS_CHOSEN) {                           /* 131:0xB3082 */
                    /* own mask already carried */
                    if ((_UNITS[unit_idx].enchantments
                         & _SPELL_DATA[spell_idx].mask_20) != 0) {          /* 131:0xB30B0, 131:0xB30B5 */
                        local_16 = 0;                                      /* 131:0xB30BD */
                        FUN_4A5D0();                                       /* 131:0xB30C2 */
                        FUN_B16B3();                                       /* 131:0xB30C7 */
                        strcpy(g_C7FC, str_6A8C);                          /* 131:0xB30CC, 0xB30D4 */
                        FUN_065FE(g_C7FC, local_30);                       /* 131:0xB30DB, 0xB30E3 */
                        FUN_065FE(g_C7FC, str_6AA3);                       /* 131:0xB30EA, 0xB30F2 */
                        FUN_CF636(g_C7FC);                                 /* 131:0xB30F9, 0xB30FD */
                    }
                    /* Stone Skin vs Iron Skin */
                    if (spell_idx == F404_SPL_STONE_SKIN                        /* 131:0xB3103 */
                     && (_UNITS[unit_idx].enchantments & F404_UE_IRON_SKIN) != 0) { /* 131:0xB311D */
                        local_16 = 0;                                      /* 131:0xB3128 */
                        FUN_4A5D0();                                       /* 131:0xB312D */
                        FUN_B16B3();                                       /* 131:0xB3132 */
                        LBX_Load_Data_Static(str_6A5E, F404_MESSAGE_LBX_ENTRY_0, g_C7FC,
                                      F404_MSG_STONE_SKIN_NOT_WITH_IRON_SKIN,
                                      F404_MSG_ARG_UNKNOWN_1, F404_MESSAGE_RECORD_SIZE); /* 131:0xB3137, 131:0xB314E */
                        FUN_CF636(g_C7FC);                                 /* 131:0xB3156, 0xB315A */
                    }
                    /* Resist Elements vs Elemental Armor. CoM 1 keeps the compare (com1:0xB3160) and
                       replaces its jne with jmp 0xB31BD (com1:0xB3163): no pick is refused here, and
                       [0xB3165,0xB31BD) is unreachable (no branch in the routine targets it). */
#if BUILD == MOM131 || BUILD == CP160
                    if (spell_idx == F404_SPL_RESIST_ELEMENTS                   /* 131:0xB3160 */
                     && (_UNITS[unit_idx].enchantments & F404_UE_ELEMENTAL_ARMOR) != 0) { /* 131:0xB317A */
                        local_16 = 0;                                      /* 131:0xB3185 */
                        FUN_4A5D0();                                       /* 131:0xB318A */
                        FUN_B16B3();                                       /* 131:0xB318F */
                        LBX_Load_Data_Static(str_6A5E, F404_MESSAGE_LBX_ENTRY_0, g_C7FC,
                                      F404_MSG_RESIST_ELEM_NOT_WITH_ELEM_ARMOR,
                                      F404_MSG_ARG_UNKNOWN_1, F404_MESSAGE_RECORD_SIZE); /* 131:0xB3194, 131:0xB31AB */
                        FUN_CF636(g_C7FC);                                 /* 131:0xB31B3, 0xB31B7 */
                    }
#else
                    /* cmp di,2 com1:0xB3160; jmp 0xB31BD com1:0xB3163 */
#endif
                    /* Resist Magic vs enchantment 0x20 (Wraith Form in table 0x2D13E, not Magic Immunity);
                       CP 1.60 and CoM 1: vs Magic Immunity's own mask */
                    if (spell_idx == F404_SPL_RESIST_MAGIC                      /* 131:0xB31BD  160:=  com1:= */
                     && (_UNITS[unit_idx].enchantments & F404_UE_RESIST_MAGIC_REFUSE) != 0) { /* 131:0xB31D7  160:=  com1:0xB31D7 */
                        local_16 = 0;                                      /* 131:0xB31E1 */
                        FUN_4A5D0();                                       /* 131:0xB31E6 */
                        FUN_B16B3();                                       /* 131:0xB31EB */
                        LBX_Load_Data_Static(str_6A5E, F404_MESSAGE_LBX_ENTRY_0, g_C7FC,
                                      F404_MSG_RESIST_MAGIC_NOT_WITH_MAGIC_IMM,
                                      F404_MSG_ARG_UNKNOWN_1, F404_MESSAGE_RECORD_SIZE); /* 131:0xB31F0, 131:0xB3207 */
                        FUN_CF636(g_C7FC);                                 /* 131:0xB320F, 0xB3213 */
                    }
                    /* class 15 (or record 0x5D, unreachable here): normal units only.
                       CoM 1 tests the type byte against its normal ceiling instead of calling the
                       helper, and refuses through the 0xB35DE block's message body (com1:0xB3605),
                       skipping the tests in between; [0xB3246,0xB3285) is unreachable. */
#if BUILD == COM1
                    if (_SPELL_DATA[spell_idx].byte_15 == F404_SD_CLASS_UNKNOWN_0F /* com1:0xB3226, jne 0xB322B ->0xB3285 */
                     && _UNITS[unit_idx].type >= F404_COM1_UT_NORMAL_CEILING) {    /* com1:0xB322D 0xB323A unsigned, jb 0xB323F ->0xB3285 */
                        goto refuse_only_normal;                                   /* com1:0xB3243 jmp 0xB3605; 0xB3241..0xB3242 nop */
                    }
#else
                    if ((_SPELL_DATA[spell_idx].byte_15 == F404_SD_CLASS_UNKNOWN_0F /* 131:0xB3226 */
                         || spell_idx == F404_SPL_CHAOS_CHANNELS)               /* 131:0xB322D */
                     && unit_not_fantastic_or_undead_986BD(unit_idx) == 0) { /* 131:0xB3235, 131:0xB323B */
                        local_16 = 0;                                      /* 131:0xB323F */
                        FUN_4A5D0();                                       /* 131:0xB3244 */
                        FUN_B16B3();                                       /* 131:0xB3249 */
                        strcpy(g_C7FC, str_6AAF);                          /* 131:0xB324E, 0xB3256 */
                        FUN_065FE(g_C7FC, local_30);                       /* 131:0xB325D, 0xB3265 */
                        FUN_065FE(g_C7FC, str_6ACB);                       /* 131:0xB326C, 0xB3274 */
                        FUN_CF636(g_C7FC);                                 /* 131:0xB327B, 0xB327F */
                    }
#endif
                    /* Immolation vs Attribs_2 Immolation */
                    if (spell_idx == F404_SPL_IMMOLATION                        /* 131:0xB3285 */
                     && (unit_types[_UNITS[unit_idx].type].Attribs_2 & F404_USA2_IMMOLATION) != 0) { /* 131:0xB32A4 */
                        local_16 = 0;                                      /* 131:0xB32AB */
                        FUN_4A5D0();                                       /* 131:0xB32B0 */
                        FUN_B16B3();                                       /* 131:0xB32B5 */
                        LBX_Load_Data_Static(str_6A5E, F404_MESSAGE_LBX_ENTRY_0, g_C7FC,
                                      F404_MSG_ALREADY_HAS_SPECIAL_ABILITY,
                                      F404_MSG_ARG_UNKNOWN_1, F404_MESSAGE_RECORD_SIZE); /* 131:0xB32BA, 131:0xB32D1 */
                        FUN_CF636(g_C7FC);                                 /* 131:0xB32D9, 0xB32DD */
                    }
                    /* Cloak of Fear vs Attribs_2 Cause Fear */
                    if (spell_idx == F404_SPL_CLOAK_OF_FEAR                     /* 131:0xB32E3 */
                     && (unit_types[_UNITS[unit_idx].type].Attribs_2 & F404_USA2_CAUSE_FEAR) != 0) { /* 131:0xB3303 */
                        local_16 = 0;                                      /* 131:0xB330A */
                        FUN_4A5D0();                                       /* 131:0xB330F */
                        FUN_B16B3();                                       /* 131:0xB3314 */
                        LBX_Load_Data_Static(str_6A5E, F404_MESSAGE_LBX_ENTRY_0, g_C7FC,
                                      F404_MSG_ALREADY_HAS_SPECIAL_ABILITY,
                                      F404_MSG_ARG_UNKNOWN_1, F404_MESSAGE_RECORD_SIZE); /* 131:0xB3319, 131:0xB3330 */
                        FUN_CF636(g_C7FC);                                 /* 131:0xB3338, 0xB333C */
                    }
                    /* True Sight vs Illusions Immunity */
                    if (spell_idx == F404_SPL_TRUE_SIGHT                        /* 131:0xB3342 */
                     && (unit_types[_UNITS[unit_idx].type].Attribs_1 & F404_UTA1_ILLUSIONS_IMMUNITY) != 0) { /* 131:0xB3362 */
                        local_16 = 0;                                      /* 131:0xB336A */
                        FUN_4A5D0();                                       /* 131:0xB336F */
                        FUN_B16B3();                                       /* 131:0xB3374 */
                        LBX_Load_Data_Static(str_6A5E, F404_MESSAGE_LBX_ENTRY_0, g_C7FC,
                                      F404_MSG_ALREADY_HAS_SPECIAL_ABILITY,
                                      F404_MSG_ARG_UNKNOWN_1, F404_MESSAGE_RECORD_SIZE); /* 131:0xB3379, 131:0xB3390 */
                        FUN_CF636(g_C7FC);                                 /* 131:0xB3398, 0xB339C */
                    }
                    /* Magic Immunity vs Attribs_1 Magic Immunity */
                    if (spell_idx == F404_SPL_MAGIC_IMMUNITY                    /* 131:0xB33A2 */
                     && (unit_types[_UNITS[unit_idx].type].Attribs_1 & F404_UTA1_MAGIC_IMMUNITY) != 0) { /* 131:0xB33C1 */
                        local_16 = 0;                                      /* 131:0xB33C9 */
                        FUN_4A5D0();                                       /* 131:0xB33CE */
                        FUN_B16B3();                                       /* 131:0xB33D3 */
                        LBX_Load_Data_Static(str_6A5E, F404_MESSAGE_LBX_ENTRY_0, g_C7FC,
                                      F404_MSG_ALREADY_HAS_SPECIAL_ABILITY,
                                      F404_MSG_ARG_UNKNOWN_1, F404_MESSAGE_RECORD_SIZE); /* 131:0xB33D8, 131:0xB33EF */
                        FUN_CF636(g_C7FC);                                 /* 131:0xB33F7, 0xB33FB */
                    }
                    /* Planar Travel vs Plane Shift */
                    if (spell_idx == F404_SPL_PLANAR_TRAVEL                     /* 131:0xB3401 */
                     && (unit_types[_UNITS[unit_idx].type].Abilities & F404_UA_PLANE_SHIFT) != 0) { /* 131:0xB3421 */
                        local_16 = 0;                                      /* 131:0xB3429 */
                        FUN_4A5D0();                                       /* 131:0xB342E */
                        FUN_B16B3();                                       /* 131:0xB3433 */
                        LBX_Load_Data_Static(str_6A5E, F404_MESSAGE_LBX_ENTRY_0, g_C7FC,
                                      F404_MSG_ALREADY_HAS_SPECIAL_ABILITY,
                                      F404_MSG_ARG_UNKNOWN_1, F404_MESSAGE_RECORD_SIZE); /* 131:0xB3438, 131:0xB344F */
                        FUN_CF636(g_C7FC);                                 /* 131:0xB3457, 0xB345B */
                    }
                    /* Invisibility vs Invisibility ability */
                    if (spell_idx == F404_SPL_INVISIBILITY                      /* 131:0xB3461 */
                     && (unit_types[_UNITS[unit_idx].type].Abilities & F404_UA_INVISIBILITY) != 0) { /* 131:0xB3480 */
                        local_16 = 0;                                      /* 131:0xB3488 */
                        FUN_4A5D0();                                       /* 131:0xB348D */
                        FUN_B16B3();                                       /* 131:0xB3492 */
                        LBX_Load_Data_Static(str_6A5E, F404_MESSAGE_LBX_ENTRY_0, g_C7FC,
                                      F404_MSG_ALREADY_HAS_SPECIAL_ABILITY,
                                      F404_MSG_ARG_UNKNOWN_1, F404_MESSAGE_RECORD_SIZE); /* 131:0xB3497, 131:0xB34AE */
                        FUN_CF636(g_C7FC);                                 /* 131:0xB34B6, 0xB34BA */
                    }
                    /* Wraith Form vs Non Corporeal */
                    if (spell_idx == F404_SPL_WRAITH_FORM                       /* 131:0xB34C0 */
                     && (unit_types[_UNITS[unit_idx].type].Abilities & F404_UA_NONCORPOREAL) != 0) { /* 131:0xB34E0 */
                        local_16 = 0;                                      /* 131:0xB34E8 */
                        FUN_4A5D0();                                       /* 131:0xB34ED */
                        FUN_B16B3();                                       /* 131:0xB34F2 */
                        LBX_Load_Data_Static(str_6A5E, F404_MESSAGE_LBX_ENTRY_0, g_C7FC,
                                      F404_MSG_ALREADY_HAS_SPECIAL_ABILITY,
                                      F404_MSG_ARG_UNKNOWN_1, F404_MESSAGE_RECORD_SIZE); /* 131:0xB34F7, 131:0xB350E */
                        FUN_CF636(g_C7FC);                                 /* 131:0xB3516, 0xB351A */
                    }
                    /* Wind Walking vs Wind Walking ability */
                    if (spell_idx == F404_SPL_WIND_WALKING                      /* 131:0xB3520 */
                     && (unit_types[_UNITS[unit_idx].type].Abilities & F404_UA_WIND_WALKING) != 0) { /* 131:0xB353F */
                        local_16 = 0;                                      /* 131:0xB3547 */
                        FUN_4A5D0();                                       /* 131:0xB354C */
                        FUN_B16B3();                                       /* 131:0xB3551 */
                        LBX_Load_Data_Static(str_6A5E, F404_MESSAGE_LBX_ENTRY_0, g_C7FC,
                                      F404_MSG_ALREADY_HAS_SPECIAL_ABILITY,
                                      F404_MSG_ARG_UNKNOWN_1, F404_MESSAGE_RECORD_SIZE); /* 131:0xB3556, 131:0xB356D */
                        FUN_CF636(g_C7FC);                                 /* 131:0xB3575, 0xB3579 */
                    }
                    /* Regeneration vs Regeneration ability */
                    if (spell_idx == F404_SPL_REGENERATION                      /* 131:0xB357F */
                     && (unit_types[_UNITS[unit_idx].type].Abilities & F404_UA_REGENERATION) != 0) { /* 131:0xB359E */
                        local_16 = 0;                                      /* 131:0xB35A6 */
                        FUN_4A5D0();                                       /* 131:0xB35AB */
                        FUN_B16B3();                                       /* 131:0xB35B0 */
                        LBX_Load_Data_Static(str_6A5E, F404_MESSAGE_LBX_ENTRY_0, g_C7FC,
                                      F404_MSG_ALREADY_HAS_SPECIAL_ABILITY,
                                      F404_MSG_ARG_UNKNOWN_1, F404_MESSAGE_RECORD_SIZE); /* 131:0xB35B5, 131:0xB35CC */
                        FUN_CF636(g_C7FC);                                 /* 131:0xB35D4, 0xB35D8 */
                    }
                    /* Black Channels: normal units and Undead-mutated units only. CoM 1 compares
                       record 0x5D, which never reaches this case, and its body is the class-15
                       refusal's target, with the "Only normal units may have " text. */
                    if (spell_idx == F404_SPL_B35DE_TEST                        /* 131:0xB35DE  com1:0xB35DE */
                     && unit_not_fantastic_or_undead_986BD(unit_idx) == 0  /* 131:0xB35E7, 131:0xB35ED  com1:0xB35E7 */
                     && (_UNITS[unit_idx].mutations & F404_UM_UNDEAD) == 0) {   /* 131:0xB35FE  com1:0xB35FE */
#if BUILD == COM1
                    refuse_only_normal:                                    /* com1:0xB3605, from 0xB3243 */
#endif
                        local_16 = 0;                                      /* 131:0xB3605  com1:0xB3605 */
                        FUN_4A5D0();                                       /* 131:0xB360A  com1:0xB360A */
                        FUN_B16B3();                                       /* 131:0xB360F  com1:0xB360F */
#if BUILD == COM1
                        strcpy(g_C7FC, str_6AAF);                          /* com1:0xB3614, 0xB361C */
#else
                        strcpy(g_C7FC, str_6AD9);                          /* 131:0xB3614, 0xB361C */
#endif
                        FUN_065FE(g_C7FC, local_30);                       /* 131:0xB3623, 0xB362B  com1:0xB3623, 0xB362B */
                        FUN_065FE(g_C7FC, str_6ACB);                       /* 131:0xB3632, 0xB363A  com1:0xB3632, 0xB363A */
                        FUN_CF636(g_C7FC);                                 /* 131:0xB3641, 0xB3645  com1:0xB3641, 0xB3645 */
                    }
                }
            }
        } else {
            local_14 = FUN_E1330(F404_PICKER_ARG_UNKNOWN_0, &unit_idx,
                                     spell_idx, player_idx);               /* 131:0xB365C, 131:0xB3667, 131:0xB366F */
        }
        if (local_14 == F404_STATUS_CHOSEN) {                                   /* 131:0xB3672 (else jmp 0xB3766 at 0xB3678) */
            if (player_idx == F404_HUMAN_PLAYER_IDX) {                          /* 131:0xB367B */
                FUN_4A5D0();                                               /* 131:0xB3681 */
                FUN_B1D29(spell_idx);                                      /* 131:0xB3686, 0xB3687 */
                FUN_B1A03(spell_idx);                                      /* 131:0xB368D, 0xB368E */
                FUN_B1D9F(_UNITS[unit_idx].wx, _UNITS[unit_idx].wy,
                              _UNITS[unit_idx].wp);                        /* 131:0xB3694, 131:0xB36CC */
                FUN_B16B3();                                               /* 131:0xB36D4 */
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

/* ========================================================================
 * F404b -- MoM 1.31 overland target picker 0x50200 (far 0230:0020), the routine the F404 screen
 * calls with first argument 0, and what it calls to decide the pick: the map-cell table builder
 * 0x4DCE7 (far 0218:0048), the stack popup 0x5EC80 (far 0278:0020) with its field builder
 * 0x5F637, the city collector 0x4533A (far 01D8:002A), the picker segment's result helpers
 * [0x50DE8,0x50F0A) and abs 0x02CC8 (far 0000:02C8).
 * Source-shaped C, not standalone compilable; constants carry the F404B_ prefix and each
 * annotation only its 131 field, except where CP 1.60 (F448.5) or CoM 1 (F449.5g) differs. CoM 1
 * keeps 1.31's bytes and addresses everywhere here except its `com1:` sites: the entity codes,
 * the in-tower byte and the [0xC072] field's call; it has none of CP 1.60's changes.
 * It shares struct s_UNIT and _UNITS with the F404 section above.
 * Findings, open questions and ledgers: F404b.target-picker.evidence.md.
 * ======================================================================== */

/* ---- sentinels, entity codes ---- */
#define F404B_NONE                    (-1)    /* raw 0xFFFF: 0x50236, 0x503AB, 0x505D3, 0x5ECAB, 0x4DD0A */
#define F404B_FIELD_NONE              (-1000) /* raw 0xFC18: 0x502E7, 0x50AB5, 0x5F64D */
#if BUILD == CP160
#define F404B_ENTITY_CITY_BASE        0x1000  /* 160:0x503FE, 0x507B7, 0x4E0F2; subtracted as 0xF000 at 0x5045B, 0x508F3 */
#define F404B_ENTITY_UNKNOWN7_BASE    0x2000  /* 160:0x503B0, 0x50450, 0x508E6, 0x4E22E; subtracted as 0xE000 at 0x50527 */
#elif BUILD == COM1
#define F404B_ENTITY_CITY_BASE        3000    /* raw 0x0BB8: com1:0x503FE, 0x507B7, 0x4E0F2; subtracted as 0xF448 at 0x5045B, 0x508F3 */
#define F404B_ENTITY_UNKNOWN7_BASE    4000    /* raw 0x0FA0: com1:0x503B0, 0x50450, 0x508E6, 0x4E22E; subtracted as 0xF060 at 0x50527 */
#else
#define F404B_ENTITY_CITY_BASE        1000    /* raw 0x03E8: 0x503FE, 0x507B7, 0x4E0F2; subtracted as 0xFC18 at 0x5045B, 0x508F3 */
#define F404B_ENTITY_UNKNOWN7_BASE    1100    /* raw 0x044C: 0x503B0, 0x50450, 0x508E6, 0x4E22E; subtracted as 0xFBB4 at 0x50527 */
#endif
#define F404B_OWNER_NONE              (-1)    /* raw byte 0xFF: cmp es:[bx+3],0xff at 0x4DD30 */
#define F404B_6D9A2_PASS              1       /* cmp ax,1 at 0x4DD68 */
#define F404B_51E69_EXCLUDE           1       /* cmp ax,1 at 0x5EDCD */
#define F404B_9442_NONE               (-1)    /* raw 0xFFFF: 0x4DE9C, 0x4DF85 */
#define F404B_CITY_WP_UNKNOWN_2       2       /* cmp es:[bx+0x11],2 at 0x4DFDA; meaning unknown */

/* ---- picker modes (first argument); "OWN" = owner equals g_BD8C ---- */
#define DOS_PICK_OWN_UNIT_STACK     0  /* both supplied callers: 0xB3074, 0xA4F56 */
#define F404B_PICK_OWN_UNIT_DIRECT    1
#define F404B_PICK_OTHER_UNIT_STACK   2
#define F404B_PICK_OTHER_UNIT_DIRECT  3
#define F404B_PICK_MAP_SQUARE         4
#define F404B_PICK_OWN_CITY           5
#define F404B_PICK_OTHER_CITY         6
#define F404B_PICK_UNKNOWN_7          7  /* entity source 0x457A2; meaning unknown */

#define F404B_DONE_NO                 0
#define F404B_DONE_PICKED             1     /* 0x50591, 0x505DA, 0x50672 */
#define F404B_DONE_CANCEL             (-1)  /* raw 0xFFFF: 0x50319 */
#define F404B_RESULT_CANCEL           0     /* 0x50314 */
#define F404B_RESULT_DEFAULT          1     /* 0x50231 */
#define F404B_ADMITTED                1     /* 0x5052F, 0x5097C */
#define F404B_REDRAWN                 1     /* 0x5062B … 0x509CF */
#define F404B_LEAVE_C010_FIELD        1     /* 0x5EEF8 */
#define F404B_LEAVE_ROW               (-1)  /* raw 0xFFFF: 0x5EF1F */
#define F404B_IN_VIEW                 1     /* 0x4E0B2, 0x4E0D6, tested 0x4E0DB */

/* ---- records ---- */
#define F404B_UNIT_STRIDE             0x20  /* shl 5: 0x50406, 0x5ECFE, 0x4535A, 0x4DD26 */
#define F404B_CITY_STRIDE             0x72  /* 0x50475, 0x45349, 0x4DFB8 */
#define F404B_9F1C_STRIDE             0x4C8 /* 0x50211 */
#define F404B_IN_TOWER_SET            1     /* 0x5ED70, 0x4DD92 */
#define F404B_STACK_MAX               9     /* 0x5EDEC, 0x453EA, 0x5F652 */
#define F404B_STACK_LIST_BYTES        0x12  /* 0x5ECDF, 0x5ECEC */

/* ---- map grid / world ---- */
#define F404B_GRID_CELL_W             20    /* 0x14 */
#define F404B_GRID_CELL_H             18    /* 0x12 */
#define F404B_GRID_TOP                20    /* 0x14 */
#define F404B_GRID_COLS               12    /* 0x0C: 0x50B00, 0x4DD11, 0x4DDEA; row stride 0x18 bytes */
#define F404B_GRID_ROWS               10    /* 0x0A: 0x50AFC, 0x4DD19, 0x4DDBE */
#define F404B_GRID_COL_FIRST          0
#define F404B_GRID_COL_LAST           11    /* 0x0B: 0x5054E */
#define F404B_GRID_ROW_FIRST          0
#define F404B_GRID_ROW_LAST           9     /* 0x50564 */
#define F404B_GRID_HALF_COLS          6     /* 0x5071D, 0x509D9 (as 0xFFFA) */
#define F404B_GRID_HALF_ROWS          5     /* 0x50716, 0x509E3 (as 0xFFFB) */
#define F404B_WORLD_WIDTH             60    /* 0x3C: 0x5039A, 0x50EA4, 0x4DEC1, 0x4E014 */
#define F404B_WORLD_HEIGHT            40    /* 0x28: 0x5038C */
#define F404B_MAP_9CB0_PLANE_BYTES    0x960 /* 0x50EC5, 0x4DFF6 */
#define F404B_MAP_9CB0_EMPTY          0     /* 0x50EDE, 0x4E030 */
#define F404B_C13E_UNKNOWN_0A         0x0A  /* 0x50EE4 */

/* ---- UI arguments (opaque callees) ---- */
#define F404B_REDRAW_CB_OFF           0x2A  /* 0230:002A pushed to 0x224B9: 0x50275 */
#define F404B_REDRAW_CB_SEG           0x230
#define F404B_POPUP_CB_OFF            0x25  /* 0x5EE9A */
#define F404B_POPUP_CB_SEG            0x278
#define F404B_UNKNOWN_224B9_1         1
#define F404B_UNKNOWN_1FC82_4         4     /* 0x502C6 */
#define F404B_UNKNOWN_1FC82_1         1     /* 0x5EEA6 */
#define F404B_UNKNOWN_181FC_1         1     /* 0x50A21, 0x5ECBA */
#define F404B_UNKNOWN_181FC_EE        0xEE  /* 0x50A1D, 0x5ECB6 */
#define F404B_UNKNOWN_0726C_1         1     /* 0x50A05, 0x5EF42 */
#define F404B_UNKNOWN_0C62F_0         0     /* 0x5025F */
#define F404B_UNKNOWN_4E61C_3A        0x3A  /* 0x5070F */
#define F404B_UNKNOWN_4E61C_1E        0x1E  /* 0x5070B */
#define F404B_POPUP_WITH_ROWS         1     /* 0x505C3, 0x5F65D */
#define F404B_POPUP_VIEW_ONLY         0     /* 0x5080C, 0x50892 */
#define F404B_9C8E_PICKER_ENTRY       0     /* 0x50208 */
#define F404B_9C8E_POPUP_EXIT         3     /* 0x5EF58 */
#define F404B_UNKNOWN_07AD2_100       0x64  /* 0x5ECC5 */
#define F404B_UNKNOWN_07B09_100       0x64  /* 0x5ECD2 */
#define F404B_UNKNOWN_07D1E_1         1     /* 0x5EE3B */
#define F404B_UNKNOWN_1DF57_49E6      0x49E6 /* 0x5EED2 */
#define F404B_POPUP_LEFT              0x2D  /* 0x5EDF6 */
#define F404B_POPUP_TOP_INIT          0     /* 0x5EDFC */
#define F404B_POPUP_ROW_INSET_X       8     /* 0x5EE02 */
#define F404B_POPUP_ROW_INSET_Y       0x18  /* 0x5EE08 */
#define F404B_POPUP_ROW_H             0x13  /* 0x5EE11, 0x5F6A7 */
#define F404B_POPUP_CENTRE_Y          0x61  /* 0x5EE28 */
#define F404B_POPUP_W                 0xEE  /* 0x5EE79 */
#define F404B_POPUP_BOTTOM_PAD        5     /* 0x5EE72 */
#define F404B_POPUP_ANCHOR_W          0x13  /* 0x5EE65 */
#define F404B_POPUP_ANCHOR_H          0x10  /* 0x5EE5E */
#define F404B_UNKNOWN_D1167_1         1     /* 0x5EE57 */
#define F404B_POPUP_ROW_FIELD_W       0xDE  /* 0x5F68B */
#define F404B_POPUP_ROW_FIELD_H       0x12  /* 0x5F684 */
#define F404B_POPUP_BOX_FIELD_W       0xED  /* 0x5F6C3 */
#define F404B_POPUP_BOX_FIELD_PAD     4     /* 0x5F6BC */
#define F404B_UNKNOWN_1DCC9_49E7      0x49E7 /* 0x5F67E, 0x5F6B5 */
#define F404B_UNKNOWN_1DCC9_4A0A      0x4A0A /* 0x5F6DE */
#define F404B_UNKNOWN_1DCC9_FFFF      (-1)   /* 0x5F67A, 0x5F6B1, 0x5F6DA */
#define F404B_C010_FIELD_RIGHT        0x13F  /* 0x5F6E6; "screen edge" is inferred */
#define F404B_C010_FIELD_BOTTOM       0xC7   /* 0x5F6E2; "screen edge" is inferred */

/* ---- records used ---- */
/* struct s_UNIT: the F404 definition above, whose +0x03, +0x12 and +0x14 fields F404b reads */
struct s_CITY {                /* stride 0x72 at far [0x9CBC] (F398 l.256) */
    uint8_t _00[0x0F];
    int8_t  wx;                /* +0x0F  0x45378, 0x4E028 */
    int8_t  wy;                /* +0x10  0x4539B, 0x4E00F */
    int8_t  wp;                /* +0x11  0x45354, 0x4DFC3 */
    int8_t  UNKNOWN_12;        /* +0x12  compared with g_BD8C (0x50480 …) and with _UNITS[].owner_idx (0x453D1) */
    uint8_t _13[0x5F];
};
struct s_9F1C { int16_t UNKNOWN_00; uint8_t _02[F404B_9F1C_STRIDE - 2]; }; /* DS 0x9F1C: 0x50218 */

/* ---- globals (DGROUP offsets) ---- */
extern struct s_CITY far *_CITIES;         /* [0x9CBC] */
extern uint8_t far *g_9CB0_map;            /* [0x9CB0] bytes [plane][y][x]; meaning unknown */
extern struct s_9F1C g_9F1C[];             /* DS 0x9F1C */
extern int16_t g_BD8C;                     /* compared with owners; census E11: only stores are 0 (0x6EB1, 0xEC682) */
extern int16_t g_BD92;                     /* bound of the _UNITS loops: 0x5EDE6, 0x453E4, 0x4DFA8 */
extern int16_t num_cities;                 /* DS:0xBD94, loop test 131:0x4E0FD */
extern int16_t g_9442;                     /* UNKNOWN: 0x4DE9C */
extern int16_t g_view_plane;               /* [0xBD86] */
extern int16_t g_view_y;                   /* [0xBD88] */
extern int16_t g_view_x;                   /* [0xBD8A] */
extern int16_t g_grid_col;                 /* [0x9750] */
extern int16_t g_grid_row;                 /* [0x974E] */
extern int16_t g_964C_cell_entity[F404B_GRID_ROWS][F404B_GRID_COLS]; /* DS 0x964C */
extern int16_t g_9644;                     /* 0x50981 */
extern int16_t g_pick_map_field;           /* [0x9740] (0x50B1B) */
extern int16_t g_pick_field_973E;          /* [0x973E] (0x50B5C) */
extern int16_t g_pick_cancel_field;        /* [0xC174] (0x50B7F) */
extern int16_t g_C072;                     /* 7th field id built by 0x446DA (0x447CF) */
extern int16_t g_974C, g_974A, g_9744, g_9742; /* UNKNOWN */
extern int16_t g_9C8E, g_C13E, g_C170, g_C172, g_C144, g_C142, g_C140; /* UNKNOWN */
#if BUILD == CP160 || BUILD == COM1
extern int16_t g_999C;                     /* [0x999C] UNKNOWN; CP 1.60 zeroes the word for the pick and restores it
                                              (160:0x50221, 0x50A3B); CoM 1 zeroes its low byte on a [0xC072] click (com1:0x50337) */
#endif
#if BUILD == CP160
#define F404B_KEY_STRING_84AA         0x84AA  /* DS string, CP 1.60 data; push 160:0x506FA */
#define F404B_KEY_STRING_854D         0x854D  /* DS string, CP 1.60 data; push 160:0x50706 */
#define F404B_43FE0_ARG_UNKNOWN_FFFF  (-1)    /* push 0xFFFF 160:0x50715 */
#define F404B_VIEW_BUF_BYTES          0x28    /* [bp-0x50]..[bp-0x29]: sub sp,0x50 160:0x50203 (131: 0x28) */
#endif
extern int16_t g_pick_mode;                /* [0xC164] */
extern int16_t g_pick_index;               /* [0xC16A] */
extern int16_t g_pick_map_y;               /* [0xC168] */
extern int16_t g_pick_map_plane;           /* [0xC166] */
extern int16_t g_pick_cell_col;            /* [0xC162] */
extern int16_t g_pick_cell_row;            /* [0xC160] */
extern int16_t g_popup_unit;               /* [0xC2CC] */
extern int16_t g_popup_owner;              /* [0xC2C2] */
extern int16_t g_popup_count;              /* [0xC2C6] */
extern int16_t *g_popup_units;             /* [0xC2CA] */
extern int16_t *g_popup_row_fields;        /* [0xC2C8] */
extern int16_t g_popup_left, g_popup_top;  /* [0xC2D4], [0xC2D2] */
extern int16_t g_popup_row_inset_x, g_popup_row_inset_y; /* [0xC2D0], [0xC2CE] */
extern int16_t g_popup_bottom;             /* [0xC2C0] */
extern int16_t g_popup_box_field;          /* [0xC00E] */
extern int16_t g_popup_field_C010;         /* [0xC010]: field over raw rect (0,0)-(0x13F,0xC7) */
extern int16_t g_BFBC, g_BFBA, g_9756, g_998E; /* UNKNOWN */

/* ================= abs  far 0000:02C8 = 0x02CC8 ================= */
int16_t abs(int16_t v)
{
    if (v < 0)                                                    /* 131:0x02CCB 131:0x02CD0 */
        v = (int16_t)(0u - (uint16_t)v);                          /* 131:0x02CD2  16-bit neg: 0x8000 stays 0x8000 */
    return v;
}

/* ================= Build_Cell_Entities  far 0218:0048 = 0x4DCE7 ================= */
void Build_Cell_Entities(int16_t view_x, int16_t view_y, int16_t plane)
{
    int16_t row;         /* bp-0x2 */
    int16_t col_map;     /* bp-0x4 */
    int16_t row_map;     /* bp-0x6 */
    int16_t in_view;     /* bp-0x8 */
    int16_t occupant;    /* bp-0xA */
    int16_t i;           /* di */

    for (row = 0; row < F404B_GRID_ROWS; row++)                   /* 131:0x4DCEF 131:0x4DD19 131:0x4DD16 */
        for (i = 0; i < F404B_GRID_COLS; i++)                     /* 131:0x4DCF6 131:0x4DD11 131:0x4DD10 */
            g_964C_cell_entity[row][i] = F404B_NONE;              /* 131:0x4DCFA */

    for (i = 0; i < g_BD92; i++) {                                /* 131:0x4DD1F 131:0x4DFA8 131:0x4DFA7 */
        if (_UNITS[i].owner_idx == F404B_OWNER_NONE)              /* 131:0x4DD24 131:0x4DD35 */
            continue;
        if (FUN_6D9A2(_UNITS[i].wx, _UNITS[i].wy, plane)          /* 131:0x4DD3A 131:0x4DD60  02E0:0025 */
            != F404B_6D9A2_PASS)                                  /* 131:0x4DD68 131:0x4DD6B */
            continue;
        if (_UNITS[i].wp != plane                                 /* 131:0x4DD70 131:0x4DD84 */
#if BUILD == COM1
         && _UNITS[i].UNKNOWN_13 != F404B_IN_TOWER_SET)           /* byte +0x13: com1:0x4DD92, jne 0x4DD97 */
#else
         && _UNITS[i].in_tower != F404B_IN_TOWER_SET)             /* 131:0x4DD86 131:0x4DD97 */
#endif
            continue;
        row_map = _UNITS[i].wy;                                   /* 131:0x4DD9C */
        if (row_map < view_y)                                     /* 131:0x4DDB0 */
            continue;
        if (view_y + F404B_GRID_ROWS <= row_map)                  /* 131:0x4DDBB */
            continue;
        col_map = _UNITS[i].wx;                                   /* 131:0x4DDC9 */
        if (col_map >= view_x                                     /* 131:0x4DDDC */
         && view_x + F404B_GRID_COLS > col_map) {                 /* 131:0x4DDE7 */
            occupant = g_964C_cell_entity[row_map - view_y][col_map - view_x]; /* 131:0x4DDF5 */
            if (occupant != F404B_NONE) {                         /* 131:0x4DE13 */
                if (_UNITS[i].Draw_Priority > _UNITS[occupant].Draw_Priority)       /* 131:0x4DE19 131:0x4DE3A */
                    g_964C_cell_entity[row_map - view_y][col_map - view_x] = i; /* 131:0x4DE3C */
            } else if (_UNITS[i].Draw_Priority > 0) {                /* 131:0x4DE59 131:0x4DE6A */
                g_964C_cell_entity[row_map - view_y][col_map - view_x] = i;   /* 131:0x4DE6C */
            } else if (_UNITS[i].Draw_Priority == 0                  /* 131:0x4DE89 131:0x4DE9A */
                    && g_9442 == F404B_9442_NONE) {               /* 131:0x4DE9C */
                g_964C_cell_entity[row_map - view_y][col_map - view_x] = i;   /* 131:0x4DEA3 */
            }
        } else {
            col_map += F404B_WORLD_WIDTH;                         /* 131:0x4DEC1 */
            if (col_map < view_x)                                 /* 131:0x4DEC5 */
                continue;
            if (view_x + F404B_GRID_COLS <= col_map)              /* 131:0x4DED0 */
                continue;
            occupant = g_964C_cell_entity[row_map - view_y][col_map - view_x]; /* 131:0x4DEDE */
            if (occupant != F404B_NONE) {                         /* 131:0x4DEFC */
                if (_UNITS[i].Draw_Priority > _UNITS[occupant].Draw_Priority)       /* 131:0x4DF02 131:0x4DF23 */
                    g_964C_cell_entity[row_map - view_y][col_map - view_x] = i; /* 131:0x4DF25 */
            } else if (_UNITS[i].Draw_Priority > 0) {                /* 131:0x4DF42 131:0x4DF53 */
                g_964C_cell_entity[row_map - view_y][col_map - view_x] = i;   /* 131:0x4DF55 */
            } else if (_UNITS[i].Draw_Priority == 0                  /* 131:0x4DF72 131:0x4DF83 */
                    && g_9442 == F404B_9442_NONE) {               /* 131:0x4DF85 */
                g_964C_cell_entity[row_map - view_y][col_map - view_x] = i;   /* 131:0x4DF8C */
            }
        }
    }

    for (i = 0; i < num_cities; i++) {                                /* 131:0x4DFB1 131:0x4E0FD 131:0x4E0FC */
        if (_CITIES[i].wp != plane                                /* 131:0x4DFB6 131:0x4DFCB */
         && _CITIES[i].wp != F404B_CITY_WP_UNKNOWN_2)             /* 131:0x4DFCD 131:0x4DFDF */
            continue;
        if (g_9CB0_map[_CITIES[i].wp * F404B_MAP_9CB0_PLANE_BYTES /* 131:0x4DFE4 */
                       + _CITIES[i].wy * F404B_WORLD_WIDTH + _CITIES[i].wx]
            == F404B_MAP_9CB0_EMPTY)                              /* 131:0x4E030 131:0x4E034 */
            continue;
        row_map = _CITIES[i].wy;                                  /* 131:0x4E039 */
        if (row_map < view_y)                                     /* 131:0x4E04E */
            continue;
        if (view_y + F404B_GRID_ROWS <= row_map)                  /* 131:0x4E059 */
            continue;
        in_view = 0;                                              /* 131:0x4E067 */
        row_map = _CITIES[i].wy - view_y;                         /* 131:0x4E06C */
        col_map = _CITIES[i].wx;                                  /* 131:0x4E084 */
        if (col_map >= view_x                                     /* 131:0x4E099 */
         && view_x + F404B_GRID_COLS > col_map) {                 /* 131:0x4E0A1 */
            col_map -= view_x;                                    /* 131:0x4E0AC */
            in_view = F404B_IN_VIEW;                              /* 131:0x4E0B2 */
        } else {
            col_map += F404B_WORLD_WIDTH;                         /* 131:0x4E0B9 */
            if (col_map >= view_x                                 /* 131:0x4E0BD */
             && view_x + F404B_GRID_COLS > col_map) {             /* 131:0x4E0C5 */
                col_map -= view_x;                                /* 131:0x4E0D0 */
                in_view = F404B_IN_VIEW;                          /* 131:0x4E0D6 */
            }
        }
        if (in_view == F404B_IN_VIEW)                             /* 131:0x4E0DB */
            g_964C_cell_entity[row_map][col_map] = i + F404B_ENTITY_CITY_BASE; /* 131:0x4E0E1 */
    }
}

/* ================= City_Square_Units  far 01D8:002A = 0x4533A ================= */
void City_Square_Units(int16_t city, int16_t *count, int16_t *units)
{
    int16_t n;
    int16_t i;

    n = 0;                                                        /* 131:0x4533F */
    for (i = 0;                                                   /* 131:0x45341 */
         i < g_BD92 && n < F404B_STACK_MAX;                       /* 131:0x453E4 131:0x453EA */
         i++) {                                                   /* 131:0x453E3 */
        if (_CITIES[city].wp == _UNITS[i].wp                      /* 131:0x45346 131:0x45368 */
         && _CITIES[city].wx == _UNITS[i].wx                      /* 131:0x4536A 131:0x4538B */
         && _CITIES[city].wy == _UNITS[i].wy                      /* 131:0x4538D 131:0x453AF */
         && _UNITS[i].owner_idx == _CITIES[city].UNKNOWN_12) {    /* 131:0x453B1 131:0x453D5 */
            units[n] = i;                                         /* 131:0x453D7 */
            n++;                                                  /* 131:0x453E2 */
        }
    }
    *count = n;                                                   /* 131:0x453F2 */
}

/* ================= Popup_Fields  0x5F637 (push cs; near call) ================= */
void Popup_Fields(int16_t with_rows)
{
    int16_t left;   /* bp-2 */
    int16_t i;      /* si */
    int16_t top;    /* di */

    for (i = 0; i < F404B_STACK_MAX; i++)                         /* 131:0x5F63F 131:0x5F652 131:0x5F651 */
        g_popup_row_fields[i] = F404B_FIELD_NONE;                 /* 131:0x5F643 */
    g_popup_box_field = F404B_FIELD_NONE;                         /* 131:0x5F657 */
    if (with_rows == F404B_POPUP_WITH_ROWS) {                     /* 131:0x5F65D */
        left = g_popup_left + g_popup_row_inset_x;                /* 131:0x5F663 */
        top = g_popup_top + g_popup_row_inset_y;                  /* 131:0x5F66D */
        for (i = 0; i < g_popup_count; i++) {                     /* 131:0x5F676 131:0x5F6AB 131:0x5F6AA */
            g_popup_row_fields[i] = FUN_1DCC9(left, top,          /* 131:0x5F67A 131:0x5F693  0120:4C69 */
                left + F404B_POPUP_ROW_FIELD_W, top + F404B_POPUP_ROW_FIELD_H,
                F404B_UNKNOWN_1DCC9_49E7, F404B_UNKNOWN_1DCC9_FFFF);
            top += F404B_POPUP_ROW_H;                             /* 131:0x5F6A7 */
        }
        g_popup_box_field = FUN_1DCC9(g_popup_left, g_popup_top,  /* 131:0x5F6B1 131:0x5F6CF */
            g_popup_left + F404B_POPUP_BOX_FIELD_W, g_popup_bottom + F404B_POPUP_BOX_FIELD_PAD,
            F404B_UNKNOWN_1DCC9_49E7, F404B_UNKNOWN_1DCC9_FFFF);
    }
    g_popup_field_C010 = FUN_1DCC9(0, 0, F404B_C010_FIELD_RIGHT,  /* 131:0x5F6DA 131:0x5F6F0 */
        F404B_C010_FIELD_BOTTOM, F404B_UNKNOWN_1DCC9_4A0A, F404B_UNKNOWN_1DCC9_FFFF);
}

/* ================= Unit_Stack_Popup  far 0278:0020 = 0x5EC80 ================= */
int16_t Unit_Stack_Popup(int16_t unit, int16_t with_rows, int16_t anchor_x, int16_t anchor_y)
{
    int16_t dead_c;        /* bp-0xC, never read */
    int16_t dead_a;        /* bp-0xA, never read */
    int16_t chosen;        /* bp-0x8 */
    int16_t no_redraw;     /* bp-0x6, first read uninitialised (0x5EF2D) */
    int16_t dead_4;        /* bp-0x4, never read */
    int16_t field;         /* bp-0x2 */
    int16_t i;             /* si */
    int16_t leave;         /* di */

    FUN_3A663();                                                  /* 131:0x5EC88  01A0:00BB */
    FUN_138DC(g_9756);                                            /* 131:0x5EC8D 131:0x5EC91  00F0:07BC */
    FUN_0F818();                                                  /* 131:0x5EC97  00A8:0038 */
    FUN_1278A();                                                  /* 131:0x5EC9C  00E0:001A */
    FUN_127E3();                                                  /* 131:0x5ECA1  00E0:0073 */
    FUN_1291A();                                                  /* 131:0x5ECA6  00E0:01AA */
    chosen = F404B_NONE;                                          /* 131:0x5ECAB */
    g_popup_unit = unit;                                          /* 131:0x5ECB0 */
    FUN_181FC(F404B_UNKNOWN_181FC_1, F404B_UNKNOWN_181FC_EE);     /* 131:0x5ECB6 131:0x5ECBE  0118:006C */
    g_BFBC = FUN_07AD2(F404B_UNKNOWN_07AD2_100);                  /* 131:0x5ECC5 131:0x5ECC9  0040:0032 */
    g_BFBA = FUN_07B09(F404B_UNKNOWN_07B09_100);                  /* 131:0x5ECD2 131:0x5ECD6  0040:0069 */
    g_popup_units = FUN_07B09(F404B_STACK_LIST_BYTES);            /* 131:0x5ECDF 131:0x5ECE3 */
    g_popup_row_fields = FUN_07B09(F404B_STACK_LIST_BYTES);       /* 131:0x5ECEC 131:0x5ECF0 */
    g_popup_owner = _UNITS[g_popup_unit].owner_idx;               /* 131:0x5ECF9 */
    g_popup_count = 0;                                            /* 131:0x5ED0E */
    for (i = 0;                                                   /* 131:0x5ED14 */
         i < g_BD92 && g_popup_count < F404B_STACK_MAX;           /* 131:0x5EDE6 131:0x5EDEC */
         i++) {                                                   /* 131:0x5EDE5 */
        if (_UNITS[i].owner_idx != _UNITS[g_popup_unit].owner_idx) /* 131:0x5ED19 131:0x5ED3B */
            continue;
        if (_UNITS[i].wp != _UNITS[g_popup_unit].wp               /* 131:0x5ED40 131:0x5ED62 */
#if BUILD == COM1
         && _UNITS[i].UNKNOWN_13 != F404B_IN_TOWER_SET)           /* byte +0x13: com1:0x5ED70, jne 0x5ED75 */
#else
         && _UNITS[i].in_tower != F404B_IN_TOWER_SET)             /* 131:0x5ED64 131:0x5ED75 */
#endif
            continue;
        if (_UNITS[i].wx != _UNITS[g_popup_unit].wx)              /* 131:0x5ED77 131:0x5ED97 */
            continue;
        if (_UNITS[i].wy != _UNITS[g_popup_unit].wy)              /* 131:0x5ED99 131:0x5EDBB */
            continue;
        if (g_popup_owner != g_BD8C                               /* 131:0x5EDBD */
         && FUN_51E69(i) == F404B_51E69_EXCLUDE)                  /* 131:0x5EDC6 131:0x5EDC7 131:0x5EDCD  0238:0052 */
            continue;
        g_popup_units[g_popup_count] = i;                         /* 131:0x5EDD4 */
        g_popup_count++;                                          /* 131:0x5EDE1 */
    }
    g_popup_left = F404B_POPUP_LEFT;                              /* 131:0x5EDF6 */
    g_popup_top = F404B_POPUP_TOP_INIT;                           /* 131:0x5EDFC */
    g_popup_row_inset_x = F404B_POPUP_ROW_INSET_X;                /* 131:0x5EE02 */
    g_popup_row_inset_y = F404B_POPUP_ROW_INSET_Y;                /* 131:0x5EE08 */
    g_popup_bottom = g_popup_count * F404B_POPUP_ROW_H + g_popup_row_inset_y; /* 131:0x5EE0E */
    g_popup_top = F404B_POPUP_CENTRE_Y - g_popup_bottom / 2;      /* 131:0x5EE20 */
    g_popup_bottom = g_popup_top + g_popup_bottom;                /* 131:0x5EE31 */
    dead_a = FUN_07D1E(g_998E, F404B_UNKNOWN_07D1E_1);            /* 131:0x5EE3B 131:0x5EE43  0040:027E */
    FUN_1278A();                                                  /* 131:0x5EE4D */
    Popup_Draw_5EF82();                                           /* 131:0x5EE52 131:0x5EE54  supplied, opaque */
    FUN_D1167(g_popup_left, g_popup_top,                          /* 131:0x5EE57 131:0x5EE85  04A8:0066 */
              g_popup_left + F404B_POPUP_W, g_popup_bottom + F404B_POPUP_BOTTOM_PAD,
              anchor_x, anchor_y,
              anchor_x + F404B_POPUP_ANCHOR_W, anchor_y + F404B_POPUP_ANCHOR_H,
              F404B_UNKNOWN_D1167_1);
    FUN_22515();                                                  /* 131:0x5EE8D  0120:94B5 */
    FUN_224B9(F404B_POPUP_CB_OFF, F404B_POPUP_CB_SEG, F404B_UNKNOWN_224B9_1); /* 131:0x5EE92 131:0x5EE9E  0120:9459 */
    FUN_1FC82(F404B_UNKNOWN_1FC82_1);                             /* 131:0x5EEA6 131:0x5EEAA  0120:6C22 */
    FUN_1A147();                                                  /* 131:0x5EEB0  0120:10E7 */
    FUN_7B537();                                                  /* 131:0x5EEB5  0340:006B */
    leave = 0;                                                    /* 131:0x5EEBA */
    while (leave == 0) {                                          /* 131:0x5EF51 (entered by 0x5EEBC) */
        FUN_07246();                                              /* 131:0x5EEBF  0010:0006 */
        FUN_1E9D3();                                              /* 131:0x5EEC4  0120:5973 */
        Popup_Fields(with_rows);                                  /* 131:0x5EEC9 131:0x5EECE */
        dead_c = FUN_1DF57(F404B_UNKNOWN_1DF57_49E6);             /* 131:0x5EED2 131:0x5EED6  0120:4EF7 */
        field = FUN_1FC38();                                      /* 131:0x5EEDF  0120:6BD8 */
        dead_4 = FUN_1BDB9();                                     /* 131:0x5EEE7  0120:2D59 */
        if (field == g_popup_field_C010)                          /* 131:0x5EEEF */
            leave = F404B_LEAVE_C010_FIELD;                       /* 131:0x5EEF8 */
        for (i = 0; i < g_popup_count; i++) {                     /* 131:0x5EEFB 131:0x5EF23 131:0x5EF22 */
            if (g_popup_row_fields[i] == field) {                 /* 131:0x5EEFF */
                chosen = g_popup_units[i];                        /* 131:0x5EF10 */
                leave = F404B_LEAVE_ROW;                          /* 131:0x5EF1F */
            }
        }
        if (leave == 0 && no_redraw == 0) {                       /* 131:0x5EF29 131:0x5EF2D */
            FUN_1295D();                                          /* 131:0x5EF33  00E0:01ED */
            Popup_Draw_5EF82();                                   /* 131:0x5EF38 131:0x5EF3A */
            PageFlip_FX();                                        /* 131:0x5EF3D  0008:0503 */
            FUN_0726C(F404B_UNKNOWN_0726C_1);                     /* 131:0x5EF42 131:0x5EF46  0010:002C */
        }
        no_redraw = 0;                                            /* 131:0x5EF4C */
    }
    g_9C8E = F404B_9C8E_POPUP_EXIT;                               /* 131:0x5EF58 */
    FUN_22515();                                                  /* 131:0x5EF5E */
    FUN_0B2A7();                                                  /* 131:0x5EF63  0070:0217 */
    FUN_1E9D3();                                                  /* 131:0x5EF68 */
    FUN_1A147();                                                  /* 131:0x5EF6D */
    FUN_3A631();                                                  /* 131:0x5EF72  01A0:00B1 */
    return chosen;                                                /* 131:0x5EF77 */
}

/* ================= picker out-value helpers 0x50DE8..0x50F0A ================= */
void Pick_Clear(void)                                             /* 0x50DE8 */
{
    g_pick_index = F404B_NONE;                                    /* 131:0x50DEB */
    g_pick_map_y = F404B_NONE;                                    /* 131:0x50DF1 */
    g_pick_map_plane = F404B_NONE;                                /* 131:0x50DF7 */
}
void Pick_Set_50DFF(int16_t index)                                /* modes 1 */
{
    g_pick_index = index;                                         /* 131:0x50E02 */
    g_pick_map_y = F404B_NONE;                                    /* 131:0x50E08 */
    g_pick_map_plane = F404B_NONE;                                /* 131:0x50E0E */
}
void Pick_Set_50E16(int16_t index)                                /* modes 5, 6 */
{
    g_pick_index = index;                                         /* 131:0x50E19 */
    g_pick_map_y = F404B_NONE;                                    /* 131:0x50E1F */
    g_pick_map_plane = F404B_NONE;                                /* 131:0x50E25 */
}
void Pick_Set_50E2D(int16_t index)                                /* mode 3 */
{
    g_pick_index = index;                                         /* 131:0x50E30 */
    g_pick_map_y = F404B_NONE;                                    /* 131:0x50E36 */
    g_pick_map_plane = F404B_NONE;                                /* 131:0x50E3C */
}
void Pick_Set_50E44(int16_t index)                                /* mode 7 */
{
    g_pick_index = index;                                         /* 131:0x50E47 */
    g_pick_map_y = F404B_NONE;                                    /* 131:0x50E4D */
    g_pick_map_plane = F404B_NONE;                                /* 131:0x50E53 */
}
int16_t Pick_Map_Square(int16_t col, int16_t row)                 /* 0x50E5B, mode 4 */
{
    int16_t ok;

    ok = 0;                                                       /* 131:0x50E66 */
    g_pick_cell_col = col;                                        /* 131:0x50E68 */
    g_pick_cell_row = row;                                        /* 131:0x50E6C */
    if (g_pick_cell_col == F404B_GRID_COL_FIRST) g_pick_cell_col++; /* 131:0x50E70 */
    if (g_pick_cell_col == F404B_GRID_COL_LAST)  g_pick_cell_col--; /* 131:0x50E7B */
    if (g_pick_cell_row == F404B_GRID_ROW_FIRST) g_pick_cell_row++; /* 131:0x50E86 */
    if (g_pick_cell_row == F404B_GRID_ROW_LAST)  g_pick_cell_row--; /* 131:0x50E91 */
    g_pick_index = g_view_x + col;                                /* 131:0x50E9C */
    if (g_pick_index >= F404B_WORLD_WIDTH)                        /* 131:0x50EA4 */
        g_pick_index -= F404B_WORLD_WIDTH;                        /* 131:0x50EAB */
    g_pick_map_y = g_view_y + row;                                /* 131:0x50EB4 */
    g_pick_map_plane = g_view_plane;                              /* 131:0x50EBC */
    if (g_9CB0_map[g_pick_map_plane * F404B_MAP_9CB0_PLANE_BYTES  /* 131:0x50EC2 */
                   + g_pick_map_y * F404B_WORLD_WIDTH + g_pick_index]
        == F404B_MAP_9CB0_EMPTY                                   /* 131:0x50EDE 131:0x50EE2 */
     && g_C13E != F404B_C13E_UNKNOWN_0A) {                        /* 131:0x50EE4 */
        g_pick_index = F404B_NONE;                                /* 131:0x50EEB */
        g_pick_map_y = F404B_NONE;                                /* 131:0x50EF1 */
        g_pick_map_plane = F404B_NONE;                            /* 131:0x50EF7 */
    } else {
        ok = 1;                                                   /* 131:0x50EFF */
    }
    return ok;                                                    /* 131:0x50F02 */
}

/* ================= Overland_Target_Picker  far 0230:0020 = 0x50200 ================= */
int16_t Overland_Target_Picker(int16_t mode, int16_t *out_index, int16_t *out_map_y,
                               int16_t *out_map_plane, int16_t *out_screen_x,
                               int16_t *out_screen_y, char *title)
{
    int16_t city_units[F404B_STACK_MAX];   /* bp-0x28 */
    int16_t city_unit_count;               /* bp-0x16 */
    int16_t dead_14, dead_12, dead_10;     /* never read */
    int16_t result;                        /* bp-0x0E */
    int16_t redrawn;                       /* bp-0x0C, first read uninitialised (0x509F5) */
    int16_t screen_y;                      /* bp-0x0A */
    int16_t screen_x;                      /* bp-0x08 */
    int16_t dead_6;                        /* bp-0x06, never read */
    int16_t field;                         /* bp-0x04 */
    int16_t done;                          /* bp-0x02 */
    int16_t entity;                        /* si */
    int16_t admitted;                      /* di */
#if BUILD == CP160
    /* CP 1.60 reuses [bp-6] and [bp-0x10] (dead_6, dead_10) for two key fields, and adds the
       buffer [bp-0x50] and the saved g_999C, pushed below the frame at 160:0x50225. Every
       other 131 address in this routine is also the CP 1.60 address (byte-identical outside
       the F789 clusters, F404b.target-picker.evidence.md *CP 1.60*). */
    int8_t  view_buf[F404B_VIEW_BUF_BYTES]; /* bp-0x50 */
    int16_t saved_999C;
#endif

    g_9C8E = F404B_9C8E_PICKER_ENTRY;                             /* 131:0x50208 */
    g_C13E = g_9F1C[g_BD8C].UNKNOWN_00;                           /* 131:0x5020E */
#if BUILD == MOM131 || BUILD == COM1
    g_C170 = 0;                                                   /* 131:0x5021F */
    g_C172 = 0;                                                   /* 131:0x50225 */
#else
    saved_999C = g_999C;                                          /* 160:0x5021F xor ax,ax; 0x50221 xchg; push 0x50225 */
    g_999C = 0;                                                   /* 160:0x50221; 0x50226..0x5022A nop */
#endif
    g_pick_mode = mode;                                           /* 131:0x5022B */
    result = F404B_RESULT_DEFAULT;                                /* 131:0x50231 */
    g_pick_index = F404B_NONE;                                    /* 131:0x50236 */
    g_pick_map_y = F404B_NONE;                                    /* 131:0x5023C */
    g_pick_map_plane = F404B_NONE;                                /* 131:0x50242 */
    g_C144 = 0;                                                   /* 131:0x50248 */
    g_C142 = 1;                                                   /* 131:0x5024E */
    g_C140 = g_view_plane;                                        /* 131:0x50254 */
    FUN_4D9D7();                                                  /* 131:0x5025A  0218:002A */
    FUN_0C62F(F404B_UNKNOWN_0C62F_0);                             /* 131:0x5025F 131:0x50262  0088:00EF */
    FUN_22515();                                                  /* 131:0x50268 */
    FUN_224B9(F404B_REDRAW_CB_OFF, F404B_REDRAW_CB_SEG, F404B_UNKNOWN_224B9_1); /* 131:0x5026D 131:0x50279 */
    Pick_Alloc_50CC9();                                           /* 131:0x50282 131:0x50283 */
    Pick_Title_50CFA(g_pick_mode, title);                         /* 131:0x50286 131:0x5028F */
    FUN_4E310();                                                  /* 131:0x50294  0218:0057 */
    Build_Cell_Entities(g_view_x, g_view_y, g_view_plane);        /* 131:0x50299 131:0x502A5  0218:0048 */
    Pick_Redraw_50F0A();                                          /* 131:0x502AE 131:0x502AF  supplied, opaque */
    FUN_D24E0();                                                  /* 131:0x502B2  04B0:0020 */
    FUN_4A5FE();                                                  /* 131:0x502B7  0200:002A */
    FUN_1A147();                                                  /* 131:0x502BC */
    FUN_7B57E();                                                  /* 131:0x502C1  0340:0075 */
    FUN_1FC82(F404B_UNKNOWN_1FC82_4);                             /* 131:0x502C6 131:0x502CA */
    done = F404B_DONE_NO;                                         /* 131:0x502D0 */
    while (done == F404B_DONE_NO) {                               /* 131:0x50A14 (entered by 0x502D5) */
        FUN_07246();                                              /* 131:0x502D8 */
        FUN_1E9D3();                                              /* 131:0x502DD */
        Pick_Fields_50AB2();                                      /* 131:0x502E3 131:0x502E4 */
#if BUILD == MOM131 || BUILD == COM1
        dead_10 = F404B_FIELD_NONE;                               /* 131:0x502E7 */
        dead_12 = F404B_FIELD_NONE;                               /* 131:0x502EC */
        dead_14 = F404B_FIELD_NONE;                               /* 131:0x502F1 */
        field = FUN_1FC38();                                      /* 131:0x502F6 */
        dead_6 = FUN_1BDB9();                                     /* 131:0x502FE */

        if (field == g_pick_cancel_field) {                       /* 131:0x50306 */
#else
        /* 160:0x502E7 jmp 0x506FA; the block returns by jmp 0x502F6 at 0x50720 */
        dead_6 = FUN_1DF57(F404B_KEY_STRING_84AA);                /* 160:0x506FD 0120:4EF7; store 0x50703 */
        dead_10 = FUN_1DF57(F404B_KEY_STRING_854D);               /* 160:0x50709; store 0x5070F */
        FUN_43FE0(view_buf, F404B_43FE0_ARG_UNKNOWN_FFFF);        /* 160:0x50719 01C8:004D (overlay 57 slot 9), opaque */
        field = FUN_1FC38();                                      /* 160:0x502F6 */

        if (field == dead_6 || field == dead_10                   /* 160:0x502FE je 0x5030F, 0x50303 je 0x5030F */
         || field == g_pick_cancel_field) {                       /* 160:0x50309 */
#endif
            FUN_071FF();                                          /* 131:0x5030F  0008:093F */
            result = F404B_RESULT_CANCEL;                         /* 131:0x50314 */
            done = F404B_DONE_CANCEL;                             /* 131:0x50319 */
        }
        if (field == g_C072) {                                    /* 131:0x5031E */
            FUN_071FF();                                          /* 131:0x50327 */
#if BUILD == COM1
            /* push imm16 forms; the byte store follows the four pushes */
            *(uint8_t *)&g_999C = 0;                              /* com1:0x50337 */
            FUN_45BD4(0, &g_view_x, &g_view_y, &g_view_plane);    /* com1:0x5032C 0x50335 0x5033C  01D8:0075, opaque */
#else
            FUN_45BD4(g_BD8C, &g_view_x, &g_view_y, &g_view_plane); /* 131:0x5032C 131:0x5033C  01D8:0075, opaque */
#endif
            FUN_D24E0();                                          /* 131:0x50344 */
            FUN_4A5FE();                                          /* 131:0x50349 */
            FUN_22515();                                          /* 131:0x5034E */
            FUN_224B9(F404B_REDRAW_CB_OFF, F404B_REDRAW_CB_SEG, F404B_UNKNOWN_224B9_1); /* 131:0x50353 131:0x5035F */
            Pick_Redraw_50F0A();                                  /* 131:0x50368 131:0x50369 */
        }

        if (field == g_pick_map_field) {                          /* 131:0x5036C */
            admitted = 0;                                         /* 131:0x50378 */
            if (g_pick_mode == F404B_PICK_UNKNOWN_7) {            /* 131:0x5037A */
                entity = FUN_457A2((g_view_x + g_grid_col) % F404B_WORLD_WIDTH, /* 131:0x50381 131:0x503A1  01D8:0052 */
                                   (g_view_y + g_grid_row) % F404B_WORLD_HEIGHT,
                                   g_view_plane);
                if (entity != F404B_NONE)                         /* 131:0x503AB */
                    entity += F404B_ENTITY_UNKNOWN7_BASE;         /* 131:0x503B0 */
            } else {
                entity = g_964C_cell_entity[g_grid_row][g_grid_col]; /* 131:0x503B6 */
            }
            if (entity != F404B_NONE) {                           /* 131:0x503CC */
                FUN_071FF();                                      /* 131:0x503D4 */
                entity = abs(entity);                          /* 131:0x503D9 131:0x503DA */
                if (g_pick_mode == F404B_PICK_MAP_SQUARE) {       /* 131:0x503E2 */
                    done = Pick_Map_Square(g_grid_col, g_grid_row); /* 131:0x503E9 131:0x503F3 */
                } else {
                    if (entity < F404B_ENTITY_CITY_BASE) {        /* 131:0x503FE */
                        if (_UNITS[entity].owner_idx == g_BD8C) { /* 131:0x50404 131:0x50419 */
                            if (g_pick_mode == DOS_PICK_OWN_UNIT_STACK    /* 131:0x5041B */
                             || g_pick_mode == F404B_PICK_OWN_UNIT_DIRECT   /* 131:0x50422 */
                             || g_pick_mode == F404B_PICK_MAP_SQUARE)       /* 131:0x50429 dead */
                                admitted = F404B_ADMITTED;        /* 131:0x50430 */
                        } else {
                            if (g_pick_mode == F404B_PICK_OTHER_UNIT_DIRECT /* 131:0x50435 */
                             || g_pick_mode == F404B_PICK_OTHER_UNIT_STACK  /* 131:0x5043C */
                             || g_pick_mode == F404B_PICK_MAP_SQUARE)       /* 131:0x50443 dead */
                                admitted = F404B_ADMITTED;        /* 131:0x5044A */
                        }
                    } else if (entity < F404B_ENTITY_UNKNOWN7_BASE) { /* 131:0x50450 */
                        entity -= F404B_ENTITY_CITY_BASE;         /* 131:0x50459 */
                        switch (g_pick_mode) {                    /* 131:0x50460  table 0x50AA4 */
                        case DOS_PICK_OWN_UNIT_STACK:
                        case F404B_PICK_OWN_UNIT_DIRECT:
                            if (_CITIES[entity].UNKNOWN_12 == g_BD8C) {          /* 131:0x504AE 131:0x504C4 */
                                City_Square_Units(entity, &city_unit_count, city_units); /* 131:0x504C6 131:0x504CF */
                                if (city_unit_count > 0) {        /* 131:0x504D7 */
                                    entity = city_units[0];       /* 131:0x504DD */
                                    admitted = F404B_ADMITTED;    /* 131:0x504E0 */
                                }
                            }
                            break;
                        case F404B_PICK_OTHER_UNIT_STACK:
                        case F404B_PICK_OTHER_UNIT_DIRECT:
                            if (_CITIES[entity].UNKNOWN_12 != g_BD8C) {          /* 131:0x504E5 131:0x504FB */
                                City_Square_Units(entity, &city_unit_count, city_units); /* 131:0x504FD 131:0x50506 */
                                if (city_unit_count > 0) {        /* 131:0x5050E */
                                    entity = city_units[0];       /* 131:0x50514 */
                                    admitted = F404B_ADMITTED;    /* 131:0x50517 */
                                }
                            }
                            break;
                        case F404B_PICK_OWN_CITY:
                            if (_CITIES[entity].UNKNOWN_12 == g_BD8C)            /* 131:0x50473 131:0x50489 */
                                admitted = F404B_ADMITTED;        /* 131:0x5048B */
                            break;
                        case F404B_PICK_OTHER_CITY:
                            if (_CITIES[entity].UNKNOWN_12 != g_BD8C)            /* 131:0x50491 131:0x504A7 */
                                admitted = F404B_ADMITTED;        /* 131:0x504A9 */
                            break;
                        default:                                  /* table[4] and > 6: 0x5051C */
                            break;
                        }
                    } else if (g_pick_mode == F404B_PICK_UNKNOWN_7) { /* 131:0x5051E */
                        entity -= F404B_ENTITY_UNKNOWN7_BASE;     /* 131:0x50525 */
                        admitted = F404B_ADMITTED;                /* 131:0x5052C */
                    }

                    if (admitted == F404B_ADMITTED) {             /* 131:0x5052F */
                        g_pick_cell_col = g_grid_col;             /* 131:0x50537 */
                        g_pick_cell_row = g_grid_row;             /* 131:0x5053D */
                        if (g_pick_cell_col == F404B_GRID_COL_FIRST) g_pick_cell_col++; /* 131:0x50543 */
                        if (g_pick_cell_col == F404B_GRID_COL_LAST)  g_pick_cell_col--; /* 131:0x5054E */
                        if (g_pick_cell_row == F404B_GRID_ROW_FIRST) g_pick_cell_row++; /* 131:0x50559 */
                        if (g_pick_cell_row == F404B_GRID_ROW_LAST)  g_pick_cell_row--; /* 131:0x50564 */
                        switch (g_pick_mode) {                    /* 131:0x5056F  table 0x50A94 */
                        case DOS_PICK_OWN_UNIT_STACK:
                            screen_x = g_grid_col * F404B_GRID_CELL_W;                  /* 131:0x505A4 */
                            screen_y = g_grid_row * F404B_GRID_CELL_H + F404B_GRID_TOP; /* 131:0x505AF */
                            g_pick_index = Unit_Stack_Popup(entity, F404B_POPUP_WITH_ROWS,
                                                            screen_x, screen_y);        /* 131:0x505BD 131:0x505C8 */
                            if (g_pick_index != F404B_NONE) {     /* 131:0x505D3 */
                                done = F404B_DONE_PICKED;         /* 131:0x505DA */
                            } else {
                                FUN_1A147();                      /* 131:0x505E1 */
                                Pick_Clear();                     /* 131:0x505E7 131:0x505E8 */
                                Pick_Alloc_50CC9();               /* 131:0x505EC 131:0x505ED */
                                Pick_Title_50CFA(g_pick_mode, title); /* 131:0x505F0 131:0x505F9 */
                                FUN_224B9(F404B_REDRAW_CB_OFF, F404B_REDRAW_CB_SEG, F404B_UNKNOWN_224B9_1); /* 131:0x505FE 131:0x5060A */
                                Pick_Redraw_50F0A();              /* 131:0x50613 131:0x50614 */
                                FUN_1A147();                      /* 131:0x50617 */
                                FUN_7B57E();                      /* 131:0x5061C */
                                FUN_D24E0();                      /* 131:0x50621 */
                                FUN_4A5FE();                      /* 131:0x50626 */
                                redrawn = F404B_REDRAWN;          /* 131:0x5062B */
                            }
                            break;
                        case F404B_PICK_OWN_UNIT_DIRECT:
                            Pick_Set_50DFF(entity);               /* 131:0x50633 131:0x50636 */
                            done = F404B_DONE_PICKED;             /* 131:0x50591 via 0x506D8 */
                            break;
                        case F404B_PICK_OTHER_UNIT_STACK:
                            screen_x = g_grid_col * F404B_GRID_CELL_W;                  /* 131:0x5063C */
                            screen_y = g_grid_row * F404B_GRID_CELL_H + F404B_GRID_TOP; /* 131:0x50647 */
                            g_pick_index = Unit_Stack_Popup(entity, F404B_POPUP_WITH_ROWS,
                                                            screen_x, screen_y);        /* 131:0x50655 131:0x50660 */
                            if (g_pick_index != F404B_NONE) {     /* 131:0x5066B */
                                done = F404B_DONE_PICKED;         /* 131:0x50672 */
                            } else {
                                FUN_1A147();                      /* 131:0x50679 */
                                Pick_Clear();                     /* 131:0x5067F 131:0x50680 */
                                Pick_Alloc_50CC9();               /* 131:0x50684 131:0x50685 */
                                Pick_Title_50CFA(g_pick_mode, title); /* 131:0x50688 131:0x50691 */
                                FUN_224B9(F404B_REDRAW_CB_OFF, F404B_REDRAW_CB_SEG, F404B_UNKNOWN_224B9_1); /* 131:0x50696 131:0x506A2 */
                                Pick_Redraw_50F0A();              /* 131:0x506AB 131:0x506AC */
                                FUN_D24E0();                      /* 131:0x506AF */
                                FUN_4A5FE();                      /* 131:0x506B4 */
                                FUN_1A147();                      /* 131:0x506B9 */
                                FUN_7B57E();                      /* 131:0x506BE */
                                redrawn = F404B_REDRAWN;          /* 131:0x506C3 */
                            }
                            break;
                        case F404B_PICK_OTHER_UNIT_DIRECT:
                            Pick_Set_50E2D(entity);               /* 131:0x506CA 131:0x506CD */
                            done = F404B_DONE_PICKED;             /* 131:0x50591 via 0x506D8 */
                            break;
                        case F404B_PICK_MAP_SQUARE:               /* unreachable, ledger row 17 */
                            Pick_Map_Square(g_grid_col, g_grid_row); /* 131:0x50582 131:0x5058C */
                            done = F404B_DONE_PICKED;             /* 131:0x50591 */
                            break;
                        case F404B_PICK_OWN_CITY:
                        case F404B_PICK_OTHER_CITY:               /* 6 enters by 0x505A2 */
                            Pick_Set_50E16(entity);               /* 131:0x50599 131:0x5059C */
                            done = F404B_DONE_PICKED;             /* 131:0x50591 via 0x506D8 */
                            break;
                        case F404B_PICK_UNKNOWN_7:
                            Pick_Set_50E44(entity);               /* 131:0x506D2 131:0x506D5 */
                            done = F404B_DONE_PICKED;             /* 131:0x50591 via 0x506D8 */
                            break;
                        }
                    }
                }
            } else if (g_pick_mode == F404B_PICK_MAP_SQUARE) {    /* 131:0x506DE */
                done = Pick_Map_Square(g_grid_col, g_grid_row);   /* 131:0x506E5 131:0x506EF */
            }
        }

#if BUILD == MOM131 || BUILD == COM1                                               /* 160: jmp 0x5077E at 0x506F7 */
        if (abs(field) == g_pick_field_973E) {                 /* 131:0x506F7 131:0x506FA 131:0x50700 */
            FUN_071FF();                                          /* 131:0x50706 */
            FUN_4E61C(&screen_x, &screen_y,                       /* 131:0x5070B 131:0x5072F  0220:002A, opaque */
                      (g_view_x + F404B_GRID_HALF_COLS) % F404B_WORLD_WIDTH,
                      g_view_y + F404B_GRID_HALF_ROWS,
                      F404B_UNKNOWN_4E61C_3A, F404B_UNKNOWN_4E61C_1E);
            g_974C = g_9744 + screen_x;                           /* 131:0x50737 */
            g_974A = g_9742 + screen_y;                           /* 131:0x50740 */
            FUN_4D970();                                          /* 131:0x50749  0218:0025, opaque */
            FUN_4E4C0(&g_view_x, &g_view_y, g_974C, g_974A, g_view_plane); /* 131:0x5074E 131:0x50762  0220:0020, opaque */
            FUN_4A5FE();                                          /* 131:0x5076A */
            Pick_Redraw_50F0A();                                  /* 131:0x50770 131:0x50771 */
            FUN_D24E0();                                          /* 131:0x50774 */
            redrawn = F404B_REDRAWN;                              /* 131:0x50779 */
        }
#endif

        if (-g_pick_map_field == field) {                         /* 131:0x5077E; else jmp 131:0x50788 ->0x509EF  160:0x50788 ->0x509E1 */
            entity = g_964C_cell_entity[g_grid_row][g_grid_col];  /* 131:0x5078B */
            if (entity == F404B_NONE) {                           /* 131:0x507A1; jmp 131:0x507A6 ->0x509D6  160:0x507A6 ->0x509E1 */
#if BUILD == MOM131 || BUILD == COM1
                g_974C += g_grid_col - F404B_GRID_HALF_COLS;      /* 131:0x509D6 */
                g_974A += g_grid_row - F404B_GRID_HALF_ROWS;      /* 131:0x509E0 */
                FUN_4D970();                                      /* 131:0x509EA */
#else
                FUN_43B20(field, view_buf);                       /* 160:0x509E8 01C8:0048 (overlay 57 slot 8), opaque; 0x509D6..0x509E0 nop */
#endif
            } else {
                FUN_071FF();                                      /* 131:0x507A9 */
                entity = abs(entity);                          /* 131:0x507AE 131:0x507AF */
                if (entity < F404B_ENTITY_CITY_BASE) {            /* 131:0x507B7 */
                    if (_UNITS[entity].owner_idx == g_BD8C) {     /* 131:0x507C0 131:0x507D5 */
                        if (g_pick_mode == DOS_PICK_OWN_UNIT_STACK        /* 131:0x507DA */
                         || g_pick_mode == F404B_PICK_OWN_UNIT_DIRECT) {    /* 131:0x507E1 */
                            screen_x = g_grid_col * F404B_GRID_CELL_W;                  /* 131:0x507E8 */
                            screen_y = g_grid_row * F404B_GRID_CELL_H + F404B_GRID_TOP; /* 131:0x507F3 */
                            FUN_1A147();                          /* 131:0x50801 */
                            Unit_Stack_Popup(entity, F404B_POPUP_VIEW_ONLY, screen_x, screen_y); /* 131:0x50806 131:0x50810 */
                            FUN_224B9(F404B_REDRAW_CB_OFF, F404B_REDRAW_CB_SEG, F404B_UNKNOWN_224B9_1); /* 131:0x50818 131:0x50824 */
                            Pick_Alloc_50CC9();                   /* 131:0x5082D 131:0x5082E */
                            Pick_Title_50CFA(g_pick_mode, title); /* 131:0x50831 131:0x5083A */
                            Pick_Redraw_50F0A();                  /* 131:0x50840 131:0x50841 */
                            FUN_D24E0();                          /* 131:0x50844 */
                            FUN_4A5FE();                          /* 131:0x50849 */
                            FUN_1A147();                          /* 131:0x5084E */
                            FUN_7B57E();                          /* 131:0x50853 */
                            redrawn = F404B_REDRAWN;              /* 131:0x50858 */
                        }
                    } else if (g_pick_mode == F404B_PICK_OTHER_UNIT_STACK   /* 131:0x50860 */
                            || g_pick_mode == F404B_PICK_OTHER_UNIT_DIRECT) { /* 131:0x50867 */
                        screen_x = g_grid_col * F404B_GRID_CELL_W;                      /* 131:0x5086E */
                        screen_y = g_grid_row * F404B_GRID_CELL_H + F404B_GRID_TOP;     /* 131:0x50879 */
                        FUN_1A147();                              /* 131:0x50887 */
                        Unit_Stack_Popup(entity, F404B_POPUP_VIEW_ONLY, screen_x, screen_y); /* 131:0x5088C 131:0x50896 */
                        FUN_224B9(F404B_REDRAW_CB_OFF, F404B_REDRAW_CB_SEG, F404B_UNKNOWN_224B9_1); /* 131:0x5089E 131:0x508AA */
                        Pick_Alloc_50CC9();                       /* 131:0x508B3 131:0x508B4 */
                        Pick_Title_50CFA(g_pick_mode, title);     /* 131:0x508B7 131:0x508C0 */
                        Pick_Redraw_50F0A();                      /* 131:0x508C6 131:0x508C7 */
                        FUN_D24E0();                              /* 131:0x508CA */
                        FUN_4A5FE();                              /* 131:0x508CF */
                        FUN_1A147();                              /* 131:0x508D4 */
                        FUN_7B57E();                              /* 131:0x508D9 */
                        redrawn = F404B_REDRAWN;                  /* 131:0x508DE */
                    }
                } else if (entity < F404B_ENTITY_UNKNOWN7_BASE) { /* 131:0x508E6 */
                    admitted = 0;                                 /* 131:0x508EF */
                    entity -= F404B_ENTITY_CITY_BASE;             /* 131:0x508F1 */
                    switch (g_pick_mode) {                        /* 131:0x508F8  table 0x50A86 */
                    case DOS_PICK_OWN_UNIT_STACK:
                    case F404B_PICK_OWN_UNIT_DIRECT:
                        if (_CITIES[entity].UNKNOWN_12 == g_BD8C) /* 131:0x50942 131:0x50958 */
                            admitted = F404B_ADMITTED;            /* 131:0x5095A */
                        break;
                    case F404B_PICK_OTHER_UNIT_STACK:
                    case F404B_PICK_OTHER_UNIT_DIRECT:
                        if (_CITIES[entity].UNKNOWN_12 != g_BD8C) /* 131:0x5095F 131:0x50975 */
                            admitted = F404B_ADMITTED;            /* 131:0x50977 */
                        break;
                    case F404B_PICK_OWN_CITY:
                        if (_CITIES[entity].UNKNOWN_12 == g_BD8C) /* 131:0x50908 131:0x5091E */
                            admitted = F404B_ADMITTED;            /* 131:0x50920 */
                        break;
                    case F404B_PICK_OTHER_CITY:
                        if (_CITIES[entity].UNKNOWN_12 != g_BD8C) /* 131:0x50925 131:0x5093B */
                            admitted = F404B_ADMITTED;            /* 131:0x5093D */
                        break;
                    default:                                      /* 0x5097C */
                        break;
                    }
                    if (admitted == F404B_ADMITTED) {             /* 131:0x5097C */
                        g_9644 = entity;                          /* 131:0x50981 */
                        FUN_1A147();                              /* 131:0x50985 */
                        FUN_3D460();                              /* 131:0x5098A  01B8:0020, opaque */
                        FUN_224B9(F404B_REDRAW_CB_OFF, F404B_REDRAW_CB_SEG, F404B_UNKNOWN_224B9_1); /* 131:0x5098F 131:0x5099B */
                        Pick_Alloc_50CC9();                       /* 131:0x509A4 131:0x509A5 */
                        Pick_Title_50CFA(g_pick_mode, title);     /* 131:0x509A8 131:0x509B1 */
                        Pick_Redraw_50F0A();                      /* 131:0x509B7 131:0x509B8 */
                        FUN_D24E0();                              /* 131:0x509BB */
                        FUN_4A5FE();                              /* 131:0x509C0 */
                        FUN_1A147();                              /* 131:0x509C5 */
                        FUN_7B57E();                              /* 131:0x509CA */
                        redrawn = F404B_REDRAWN;                  /* 131:0x509CF */
                    }
                }
            }
        }
#if BUILD == CP160
        else {
            FUN_43B20(field, view_buf);                           /* 160:0x509E8, entered from 0x50788 */
        }
#endif

        if (done == F404B_DONE_NO && redrawn == 0) {              /* 131:0x509EF 131:0x509F5 */
            Pick_Map_Redraw_50B84();                              /* 131:0x509FC 131:0x509FD */
            PageFlip_FX();                                        /* 131:0x50A00 */
            FUN_0726C(F404B_UNKNOWN_0726C_1);                     /* 131:0x50A05 131:0x50A09 */
        }
        redrawn = 0;                                              /* 131:0x50A0F */
    }

    FUN_181FC(F404B_UNKNOWN_181FC_1, F404B_UNKNOWN_181FC_EE);     /* 131:0x50A1D 131:0x50A25 */
    FUN_1A147();                                                  /* 131:0x50A2C */
    FUN_22515();                                                  /* 131:0x50A31 */
    FUN_1E9D3();                                                  /* 131:0x50A36 */
#if BUILD == MOM131 || BUILD == COM1
    FUN_0B2A7();                                                  /* 131:0x50A3B */
#else
    g_999C = saved_999C;                                          /* pop 160:0x50A3B; 0x50A3F nop */
#endif
    FUN_D24E0();                                                  /* 131:0x50A40 */
    *out_index = g_pick_index;                                    /* 131:0x50A45 */
    *out_map_y = g_pick_map_y;                                    /* 131:0x50A4D */
    *out_map_plane = g_pick_map_plane;                            /* 131:0x50A55 */
    *out_screen_x = g_pick_cell_col * F404B_GRID_CELL_W;          /* 131:0x50A5D */
    *out_screen_y = g_pick_cell_row * F404B_GRID_CELL_H + F404B_GRID_TOP; /* 131:0x50A6A */
    return result;                                                /* 131:0x50A7A */
}


/* ========================================================================
 * F405 -- MoM 1.31 spellbook lists: the list builder 0x90C20 (seg 117, far 03A8:0020) and its
 * realm variant 0x90D4E, the section tally 0x90DA1, the overland/research book builder 0x90E8B
 * (far 03A8:002F), the cost ratio 0x91158, the combat book builder 0x9122D (far 03A8:0034), and
 * the page builders 0x92D88 and 0x92F8D. The overland book (mode 0) is built from 0xB0748 in
 * seg 134, whose pick 0xB0F84 stores in player +0x52 before calling the overland cast routine
 * 0xB29D4 (the F404 section above); the combat book (mode 1) from 0x83312 in 0x831CB.
 * Source-shaped C, not standalone compilable. Only MoM 1.31 was examined, so each annotation
 * carries only its 131 field. The record structs are this section's byte-exact views of the
 * F398 layouts (s_F405_*), used as explicit casts of the canonical pointers and kept apart from
 * the F404 section's s_UNIT and s_SPELL_DATA; abs is reconstructed in the F404b section (0x02CC8).
 * Findings, ledgers and open questions: F405.spell-eligibility.evidence.md.
 * ======================================================================== */

/* ---- counts, bounds and arithmetic quantities ---- */
#define NUM_MAGIC_REALMS          6      /* raw 6:    131:0x90D40, 131:0x90F57 */
#define SPELLS_PER_REALM          40     /* raw 0x28: 131:0x90C36, 131:0x90D37 */
#define PERCENT                   100    /* raw 0x64: 131:0x90F28, 131:0x90F70, 131:0x91196 */
#define PLAYER_IDX_0              0      /* literal player row 0 (DGROUP 0x9ECA) */
#define CASTER_PLAYER_BASE        20     /* raw 0x14: 131:0x91291 (cmp 0x13/jle), 131:0x91306, 131:0x91525 (add 0xFFEC) */
#define COMBAT_BOOK_PER_PAGE      6      /* raw 6: 131:0x916FA, 131:0x9179F, 131:0x917AF */
#define BOOK_EXTRA_PAGES          3      /* raw 3: 131:0x91029, 131:0x91098, 131:0x917A8 */
#define BOOK_PER_PAGE_UNKNOWN_4   4      /* raw 4: 131:0x910A6, 131:0x92F16; the mode-2 callers' page size,
                                            screen not identified */
#define WIZ_LIST_34_3C_LEN        4      /* raw 4: 131:0x910E6, 131:0x91135, 131:0x910F4, 131:0x91143 */
#define BOOK_PAGES_PER_SPREAD     2      /* raw 2: 131:0x92E63, 131:0x930E6 (odd page = right page) */
#define BOOK_PAGE_BACKSTEP        2      /* raw add 0xFFFE: 131:0x917CF */
#define COST_CAP_RATIO_CAP_ZERO   999    /* raw 0x3E7: 131:0x91218; returned when the cap is 0 */
#define COMBAT_CAP_25C_MULTIPLIER 10L    /* raw 0x0A: 131:0x912B5, 131:0x912D9 */
#define BOOK_LIST_ALLOC_UNKNOWN_0D 0x0D  /* raw 0x0D: 131:0x90E96, 131:0x91244 */
#define BU_UNKNOWN_0B_BIAS        0x10   /* raw add 0xFFF0: 131:0x91338 */

/* ---- 0x90C20 list modes ---- */
#define BOOK_LIST_OVERLAND        0      /* raw 0: 131:0x90C44 */
#define BOOK_LIST_COMBAT          1      /* raw 1: 131:0x90C48 */
#define BOOK_LIST_NONZERO_STATUS  2      /* raw 2: 131:0x90C4D; screen not identified */

/* ---- admission code (di) ---- */
#define ADMIT_NONE                0      /* raw 0: 131:0x90C32 */
#define ADMIT_AS_POSITIVE         1      /* raw 1: 131:0x90C94, 131:0x90CD5, 131:0x90CFE */
#define ADMIT_AS_NEGATIVE         2      /* raw 2: 131:0x90D03 */

/* ---- 0x92D88 section key ---- */
#define BOOK_SECTION_ANY          (-1)   /* raw 0xFFFF: 131:0x92DED, 131:0x92E21; passed at 131:0x910F0, 131:0x9113F */

/* ---- player spells_list status (+0x264, signed byte) ---- */
#define SLS_NONE                  0      /* raw 0: 131:0x90CE5 (cmp 0 / jle) */
#define SLS_UNKNOWN_2             2      /* raw 2: 131:0x90C63, 131:0x90CA4, 131:0x90CF7.
                                            ReMoM orientation and the task premise read it as "known";
                                            no writer of the byte is in evidence. */

/* ---- SPELLDAT +0x18 Eligibility (signed byte) ---- */
#define ELIG_COMBAT_ONLY_MAX      (-1)   /* raw 0xFF: 131:0x90C78 (cmp byte,0xFF / jle).
                                            Values <= -1: excluded by mode 0, admitted by mode 1 and 0x90D4E */
#define ELIG_OVERLAND_ONLY        1      /* raw 1: 131:0x90CB9, 131:0x90D7E.
                                            Admitted by mode 0, excluded by mode 1 and 0x90D4E */
#define ELIG_UNKNOWN_5            5      /* raw 5: 131:0x90C8D, 131:0x90CCE.
                                            Excluded by modes 0 and 1; admitted by mode 2 and 0x90D4E */

/* ---- SPELLDAT +0x15 type ---- */
#define SPELL_TYPE_SUMMON         0      /* raw 0: 131:0x91558, 131:0x9165B */

/* ---- SPELLDAT +0x16 book category (0x90DA1 table 0x90E7F; 0x92F8D keys).
 *      Title string lengths (next string start minus this one) fit
 *      Special/Summoning/Enchantment/City/Unit/Combat; the strings were not extracted. */
#define SBC_UNKNOWN_0 0   /* title 0x5D57, 15 bytes */
#define SBC_UNKNOWN_1 1   /* title 0x5D4D, 10 bytes */
#define SBC_UNKNOWN_2 2   /* title 0x5D72, 12 bytes */
#define SBC_UNKNOWN_3 3   /* title 0x5D66, 12 bytes */
#define SBC_UNKNOWN_4 4   /* title 0x5D7E, 12 bytes */
#define SBC_UNKNOWN_5 5   /* title 0x5D8A, 14 bytes */

/* ---- SPELLDAT +0x17 realm; from record blocks 1-40, 41-80, ...; 0x92F8D emits them
 *      in the order 5,2,4,3,0,1 with titles of 7,6,6,5,7 bytes (Arcane, Chaos, Death, Life, Nature) */
#define REALM_NATURE  0
#define REALM_SORCERY 1
#define REALM_CHAOS   2
#define REALM_LIFE    3
#define REALM_DEATH   4
#define REALM_ARCANE  5

/* ---- other categorical values ---- */
#define UNKNOWN_BDBA_1            1      /* raw 1: 131:0x90DA5, 131:0x92DBE, 131:0x92E71, 131:0x92F94 */
#define UNKNOWN_C520_6            6      /* raw 6: 131:0x9155F, 131:0x915D7, 131:0x91662, 131:0x916DA */
#define BU_UNKNOWN_18_6000        0x6000 /* raw 0x6000: 131:0x9131D */
#define DS_TBL_UNKNOWN_1B4_08     0x08   /* raw 8:     131:0x9158F, 131:0x91692 */
#define DS_TBL_UNKNOWN_1BA_0800   0x0800 /* raw 0x800: 131:0x915BF, 131:0x916C2 */
#define spl_Cracks_Call           11     /* raw 0x0B: 131:0x915D1, 131:0x916D4 */

/* ---- fixed DGROUP table indexed by SPELLDAT +0x20 (near, stride 0x24) ---- */
#define DS_TBL_UNKNOWN_1B4        0x1B4  /* raw [bx+0x1B4]: 131:0x9158F, 131:0x91692 */
#define DS_TBL_UNKNOWN_1BA        0x1BA  /* raw [bx+0x1BA]: 131:0x915BF, 131:0x916C2 */
#define DS_TBL_UNKNOWN_STRIDE     0x24   /* raw 0x24: 131:0x91588, 131:0x915B8 */
#define DS_TBL_1B4_BYTE(ut)  (*(uint8_t  *)(DS_TBL_UNKNOWN_1B4 + DS_TBL_UNKNOWN_STRIDE * (ut)))
#define DS_TBL_1BA_WORD(ut)  (*(uint16_t *)(DS_TBL_UNKNOWN_1BA + DS_TBL_UNKNOWN_STRIDE * (ut)))

/* ---- fixed DGROUP strings ---- */
#define DS_STR_5D1C  ((char *)0x5D1C)    /* 1 byte: empty title */
#define DS_STR_5D1D  ((char *)0x5D1D)
#define DS_STR_5D26  ((char *)0x5D26)
#define DS_STR_5D4D  ((char *)0x5D4D)
#define DS_STR_5D57  ((char *)0x5D57)
#define DS_STR_5D66  ((char *)0x5D66)
#define DS_STR_5D72  ((char *)0x5D72)
#define DS_STR_5D7E  ((char *)0x5D7E)
#define DS_STR_5D8A  ((char *)0x5D8A)
#define DS_STR_5D98  ((char *)0x5D98)
#define DS_STR_5D9F  ((char *)0x5D9F)
#define DS_STR_5DA5  ((char *)0x5DA5)
#define DS_STR_5DAB  ((char *)0x5DAB)
#define DS_STR_5DB0  ((char *)0x5DB0)
#define DS_STR_5DB7  ((char *)0x5DB7)

/* ---- records (byte-exact) ---- */
#pragma pack(push, 1)
struct s_F405_SPELL_DATA {                       /* [0x912C] far, stride 0x24 (131:0x9154D) */
    char     name[0x13];                    /* +0x00 */
    int8_t   unk_13, unk_14;                /* +0x13 */
    int8_t   type;                          /* +0x15 */
    int8_t   spell_book_category;           /* +0x16 */
    int8_t   magic_realm;                   /* +0x17 */
    int8_t   Eligibility;                   /* +0x18 */
    int8_t   unk_19;                        /* +0x19 */
    int16_t  casting_cost;                  /* +0x1A */
    int16_t  unk_1C, unk_1E;                /* +0x1C */
    int16_t  unit_type;                     /* +0x20 (summons) */
    int8_t   unk_22[2];                     /* +0x22 */
};
struct s_F405_BATTLE_UNIT {                      /* [0x922A] far, stride 0x6E (131:0x912F2) */
    uint8_t  pad_00[0x0B];                  /* +0x00 */
    int8_t   unk_0B;                        /* +0x0B (cbw, 131:0x91337) */
    uint8_t  pad_0C[0x0C];                  /* +0x0C */
    uint16_t unk_18;                        /* +0x18 (131:0x9131D) */
    uint8_t  pad_1A[0x16];                  /* +0x1A */
    int16_t  unit_idx;                      /* +0x30 (131:0x9136F) */
    uint8_t  pad_32[0x03];                  /* +0x32 */
    int8_t   owner_idx;                     /* +0x35 (cbw, 131:0x91464) */
    uint8_t  pad_36[0x0A];                  /* +0x36 */
    uint8_t  mana;                          /* +0x40 (zero-extended, 131:0x912FD) */
    int8_t   unk_41;                        /* +0x41 (signed jg, 131:0x91429) */
    uint8_t  pad_42[0x2C];                  /* +0x42 .. +0x6D */
};
struct s_F405_UNIT {                             /* [0x9EC2] far, stride 0x20 (shl 5, 131:0x91375) */
    uint8_t  pad_00[5];
    uint8_t  unk_05;                        /* +5 (zero-extended, 131:0x9137D) */
    int8_t   unk_06;                        /* +6 (cbw, 131:0x9144F) */
    uint8_t  pad_07[0x19];                  /* +7 .. +0x1F */
};
struct s_F405_TBL_9232 {                         /* [0x9232] far, stride 0x0C (131:0x91391) */
    uint8_t  pad_00[7];
    int8_t   spell[4];                      /* +7 + si (131:0x9139E, cbw 131:0x913C3) */
    uint8_t  pad_0B;
};
struct s_F405_TBL_9136 {                         /* [0x9136] far, stride 0x32 (131:0x9147D) */
    uint8_t  pad_00[0x2B];
    uint8_t  spell;                         /* +0x2B (zero-extended, 131:0x91488) */
    uint8_t  pad_2C[6];
};
/* player +0x86 rows: stride 0x1C (131:0x91471), word 0 read at
 * DGROUP -0x60B0 = 0x9F50 = 0x9ECA + 0x86 (131:0x91479). Row count not
 * established, so the area is raw bytes and read through an accessor.     */
#define WIZ_ROW_86_OFFSET         0x86
#define WIZ_ROW_86_STRIDE         0x1C
#define WIZ_ROW_86_W0(p, n) \
    (*(int16_t *)((uint8_t *)(p) + WIZ_ROW_86_OFFSET + WIZ_ROW_86_STRIDE * (n)))
struct s_F405_WIZARD {                           /* DGROUP 0x9ECA, stride 0x4C8 (131:0x9116D) */
    uint8_t  pad_000[0x26];                 /* +0x000 */
    int16_t  unk_26;                        /* +0x026 (0x9EF0) */
    uint8_t  pad_028[0x03];
    int8_t   unk_2B;                        /* +0x02B (0x9EF5) */
    uint8_t  pad_02C[0x08];
    int16_t  unk_34[4];                     /* +0x034 (0x9EFE, 131:0x910C1) */
    int16_t  unk_3C[4];                     /* +0x03C (0x9F06, 131:0x91110) */
    uint8_t  pad_044[0x08];
    int16_t  unk_4C;                        /* +0x04C (0x9F16) */
    uint8_t  pad_04E[0x04];
    int16_t  casting_spell;                 /* +0x052 (0x9F1C): written 0xB0F84 (0xB0FA0); read 0xB29D4 (0xB2A03) */
    int16_t  unk_54;                        /* +0x054 */
    int16_t  unk_56;                        /* +0x056 (0x9F20) */
    uint8_t  pad_058[0x2E];
    uint8_t  area_86[0x25C - 0x86];         /* +0x086 rows, see WIZ_ROW_86_W0 */
    int16_t  unk_25C;                       /* +0x25C (0xA126) */
    uint8_t  pad_25E[0x06];
    int8_t   spells_list[NUM_MAGIC_REALMS * SPELLS_PER_REALM]; /* +0x264 (0xA12E) .. +0x353 */
    uint8_t  pad_354[0x4C8 - 0x354];        /* .. +0x4C7 */
};
struct s_F405_BOOK_PAGE {                        /* stride 0x1E (131:0x9102F) 131:0x91035 */
    char     title[0x10];                   /* +0x00 */
    int16_t  spell[6];                      /* +0x10 raw list entries, sign kept (0x92F60) */
    int8_t   spell_count;                   /* +0x1C (0x92E54, 0x92F80) */
    uint8_t  unk_1D;
};
#pragma pack(pop)
_Static_assert(sizeof(struct s_F405_SPELL_DATA)  == 0x24,  "SPELLDAT stride");
_Static_assert(sizeof(struct s_F405_BATTLE_UNIT) == 0x6E,  "battle-unit stride");
_Static_assert(sizeof(struct s_F405_UNIT)        == 0x20,  "_UNITS stride");
_Static_assert(sizeof(struct s_F405_TBL_9232)    == 0x0C,  "[0x9232] stride");
_Static_assert(sizeof(struct s_F405_TBL_9136)    == 0x32,  "[0x9136] stride");
_Static_assert(sizeof(struct s_F405_WIZARD)      == 0x4C8, "player stride");
_Static_assert(sizeof(struct s_F405_BOOK_PAGE)   == 0x1E,  "book page stride");

/* ---- globals ---- */
extern BATTLE_UNIT far *_battle_units;       /* [0x922A] */
extern struct s_F405_TBL_9232    far *g_9232;             /* [0x9232] */
extern struct s_F405_TBL_9136    far *g_9136;             /* [0x9136] */
extern struct s_F405_WIZARD      _players[6];             /* 0x9ECA */
extern int16_t far *g_book_list;                     /* [0xC910]:[0xC912] */
extern int16_t  g_book_list_count;                   /* [0xC926] */
extern int16_t  g_count_C916, g_count_C918, g_count_C91A,
                g_count_C91C, g_count_C91E, g_count_C920;
extern int16_t  g_book_page_count;                   /* [0xC914] */
extern int16_t  g_UNKNOWN_C924;                      /* [0xC924]: 0x92D88 writes a within-page slot;
                                                        0xB0748 writes and reads a page index */
extern int16_t  g_cast_cap;                          /* [0xC90A] */
extern int16_t *g_realm_values;                      /* [0xC90C] near */
extern int16_t  g_C90E;
extern struct s_F405_BOOK_PAGE *g_book_pages;             /* [0xC8FA] near */
extern struct s_F405_BOOK_PAGE *g_D144;                   /* [0xD144] */
extern int16_t  g_998E, g_BDBA, g_C520, g_9448, g_944C;

char   *strcpy(char *, const char *);                /* 0x06637 (verified) */
void    FUN_07AAB(void);  void Mark_Block(int16_t);  void Release_Block(int16_t);
int16_t FUN_07D1E(int16_t, int16_t);  int16_t FUN_07E1C(int16_t, int16_t);
void far *FUN_07F20(int16_t);  void *FUN_07AD2(int16_t);  void *FUN_07B09(int16_t);
int16_t FUN_84EAD(int16_t);  void FUN_95E3B(void);
void    FUN_96F84(int16_t *, int16_t *, int16_t *, int16_t);
int16_t FUN_972A8(int16_t, int16_t);  int16_t FUN_966A2(int16_t);
int16_t FUN_9801A(int16_t);  int16_t FUN_9807C(int16_t, int16_t, int16_t);
int16_t FUN_BDED6(int16_t);

/* ================= 0x90C20 (seg 117 stub+0x20) ================= */
void Build_Spell_List(int16_t mode, int16_t far *list)
{
    int16_t realm;      /* cx */
    int16_t slot;       /* si */
    int16_t admit;      /* di */
    int16_t spell_idx;  /* [bp-2] */

    for (realm = 0; realm < NUM_MAGIC_REALMS; realm++)                  /* 131:0x90C28 */
    {
        for (slot = 0; slot < SPELLS_PER_REALM; slot++)                  /* 131:0x90C2D */
        {
            admit = ADMIT_NONE;                                          /* 131:0x90C32 */
            spell_idx = realm * SPELLS_PER_REALM + slot + 1;             /* 131:0x90C34 */
            switch (mode)                                                /* 131:0x90C41 */
            {
            case BOOK_LIST_OVERLAND:
                if (_players[PLAYER_IDX_0].spells_list[realm * SPELLS_PER_REALM + slot]
                        == SLS_UNKNOWN_2                                 /* 131:0x90C58 */
                 && ((struct s_F405_SPELL_DATA far *)_SPELL_DATA)[spell_idx].Eligibility
                        > ELIG_COMBAT_ONLY_MAX                           /* 131:0x90C6A */
                 && ((struct s_F405_SPELL_DATA far *)_SPELL_DATA)[spell_idx].Eligibility
                        != ELIG_UNKNOWN_5)                               /* 131:0x90C7F */
                {
                    admit = ADMIT_AS_POSITIVE;                           /* 131:0x90C94 */
                }
                break;                                                   /* 131:0x90C97 */
            case BOOK_LIST_COMBAT:
                if (_players[PLAYER_IDX_0].spells_list[realm * SPELLS_PER_REALM + slot]
                        == SLS_UNKNOWN_2                                 /* 131:0x90C99 */
                 && ((struct s_F405_SPELL_DATA far *)_SPELL_DATA)[spell_idx].Eligibility
                        != ELIG_OVERLAND_ONLY                            /* 131:0x90CAB */
                 && ((struct s_F405_SPELL_DATA far *)_SPELL_DATA)[spell_idx].Eligibility
                        != ELIG_UNKNOWN_5)                               /* 131:0x90CC0 */
                {
                    admit = ADMIT_AS_POSITIVE;                           /* 131:0x90CD5 */
                }
                break;                                                   /* 131:0x90CD8 */
            case BOOK_LIST_NONZERO_STATUS:
                if (_players[PLAYER_IDX_0].spells_list[realm * SPELLS_PER_REALM + slot]
                        > SLS_NONE)                                      /* 131:0x90CDA */
                {
                    if (_players[PLAYER_IDX_0].spells_list[realm * SPELLS_PER_REALM + slot]
                            == SLS_UNKNOWN_2)                            /* 131:0x90CEC */
                    {
                        admit = ADMIT_AS_POSITIVE;                       /* 131:0x90CFE */
                    }
                    else
                    {
                        admit = ADMIT_AS_NEGATIVE;                       /* 131:0x90D03 */
                    }
                }
                break;                                                   /* 131:0x90D06 */
            }
            if (admit > ADMIT_NONE)                                      /* 131:0x90D08 */
            {
                if (admit == ADMIT_AS_POSITIVE)                          /* 131:0x90D0C */
                {
                    list[g_book_list_count] = spell_idx;                 /* 131:0x90D11 */
                }
                else
                {
                    list[g_book_list_count] = -spell_idx;                /* 131:0x90D20 */
                }
                g_book_list_count++;                                     /* 131:0x90D32 */
            }
        }                                                                /* 131:0x90D36 */
    }                                                                    /* 131:0x90D3F */
}

/* ================= 0x90D4E (seg 117 stub+0x25) ================= */
void Build_Realm_Spell_List(int16_t far *list, int16_t realm)
{
    int16_t realm_copy;   /* [bp-2] */
    int16_t unused_4;     /* [bp-4], written only */
    int16_t slot;         /* cx */
    int16_t spell_idx;    /* si */

    realm_copy = realm;                                                  /* 131:0x90D55 */
    for (slot = 0; slot < SPELLS_PER_REALM; slot++)                      /* 131:0x90D5B */
    {
        unused_4 = 0;                                                    /* 131:0x90D5F */
        spell_idx = realm_copy * SPELLS_PER_REALM + slot + 1;            /* 131:0x90D64 */
        if (((struct s_F405_SPELL_DATA far *)_SPELL_DATA)[spell_idx].Eligibility != ELIG_OVERLAND_ONLY) /* 131:0x90D71 */
        {
            list[g_book_list_count] = spell_idx;                         /* 131:0x90D85 */
            g_book_list_count++;                                         /* 131:0x90D92 */
        }
    }                                                                    /* 131:0x90D96 */
}

/* ================= 0x90DA1 (seg 117 stub+0x2A) ================= */
void Tally_Book_Sections(void)
{
    int16_t i;   /* si */

    if (g_BDBA == UNKNOWN_BDBA_1)                                        /* 131:0x90DA5 */
    {
        for (i = 0; i < g_book_list_count; i++)                          /* 131:0x90DAC */
        {
            switch (((struct s_F405_SPELL_DATA far *)_SPELL_DATA)[abs(g_book_list[i])].spell_book_category) /* 131:0x90DB0 131:0x90DD8 131:0x90DBD */
            {
            case SBC_UNKNOWN_0: g_count_C91E++; break;                   /* 131:0x90DE7 */
            case SBC_UNKNOWN_1: g_count_C920++; break;                   /* 131:0x90DE1 */
            case SBC_UNKNOWN_2: g_count_C918++; break;                   /* 131:0x90DF3 */
            case SBC_UNKNOWN_3: g_count_C91C++; break;                   /* 131:0x90DED */
            case SBC_UNKNOWN_4: g_count_C91A++; break;                   /* 131:0x90DF9 */
            case SBC_UNKNOWN_5: g_count_C916++; break;                   /* 131:0x90DFF */
            }
        }                                                                /* 131:0x90E07 */
    }
    else
    {
        for (i = 0; i < g_book_list_count; i++)                          /* 131:0x90E10 */
        {
            switch (((struct s_F405_SPELL_DATA far *)_SPELL_DATA)[abs(g_book_list[i])].magic_realm)   /* 131:0x90E14 131:0x90E3C 131:0x90E21 */
            {
            case REALM_NATURE:  g_count_C91A++; break;                   /* 131:0x90E5D */
            case REALM_SORCERY: g_count_C916++; break;                   /* 131:0x90E63 */
            case REALM_CHAOS:   g_count_C91E++; break;                   /* 131:0x90E4B */
            case REALM_LIFE:    g_count_C918++; break;                   /* 131:0x90E57 */
            case REALM_DEATH:   g_count_C91C++; break;                   /* 131:0x90E51 */
            case REALM_ARCANE:  g_count_C920++; break;                   /* 131:0x90E45 */
            }
        }                                                                /* 131:0x90E69 */
    }
}

/* forward declarations for the page builders below */
void Book_Add_Section(int16_t count, int16_t key, char *title, int16_t per_page);
void Book_Build_Pages(int16_t per_page);

/* ================= 0x90E8B (seg 117 stub+0x2F) ================= */
void Build_Spellbook_Pages(int16_t mode, int16_t per_page)
{
    int16_t v2;        /* [bp-2] */
    int16_t v4;        /* [bp-4]; later the page total */
    int16_t j;         /* [bp-6]; later the skipped count */
    int16_t extra;     /* [bp-8] */
    int16_t si;

    g_book_list = (int16_t far *)FUN_07F20(FUN_07D1E(g_998E, BOOK_LIST_ALLOC_UNKNOWN_0D)); /* 131:0x90E96 131:0x90E9E 131:0x90EA6 */
    g_realm_values = (int16_t *)FUN_07AD2(NUM_MAGIC_REALMS * sizeof(int16_t)); /* raw 0x0C; 131:0x90EB3 131:0x90EB7 */
    g_count_C91C = 0;                                                    /* 131:0x90EC0 */
    g_count_C91E = 0;                                                    /* 131:0x90EC6 */
    g_count_C920 = 0;                                                    /* 131:0x90ECC */
    g_count_C918 = 0;                                                    /* 131:0x90ED2 */
    g_count_C91A = 0;                                                    /* 131:0x90ED8 */
    g_count_C916 = 0;                                                    /* 131:0x90EDE */
    g_book_list_count = 0;                                               /* 131:0x90EE4 */
    g_book_page_count = 0;                                               /* 131:0x90EEA */
    FUN_95E3B();                                                         /* 131:0x90EF0 */
    FUN_96F84(&v4, &v4, &v2, 0);                                         /* 131:0x90EF5 131:0x90F04 */
    for (si = 0; si < NUM_MAGIC_REALMS; si++)                            /* 131:0x90F0C */
    {
        v4 = FUN_972A8(PLAYER_IDX_0, si * SPELLS_PER_REALM + 1);         /* 131:0x90F10 131:0x90F1C */
        g_realm_values[si] = v2 + (int16_t)(((long)v4 * (long)v2) / PERCENT); /* 131:0x90F26 131:0x90F39 131:0x90F40 */
    }                                                                    /* 131:0x90F56 */
    _players[PLAYER_IDX_0].unk_56 = FUN_9801A(PLAYER_IDX_0);             /* 131:0x90F5C 131:0x90F5F */
    g_C90E = (_players[PLAYER_IDX_0].unk_2B * _players[PLAYER_IDX_0].unk_26) / PERCENT
             - FUN_966A2(PLAYER_IDX_0);                                  /* 131:0x90F68 131:0x90F7A */
    extra = FUN_BDED6(PLAYER_IDX_0);                                     /* 131:0x90F87 131:0x90F8A */
    if (g_C90E + _players[PLAYER_IDX_0].unk_25C
            > _players[PLAYER_IDX_0].unk_56 + extra)                     /* 131:0x90F93 */
    {
        g_cast_cap = _players[PLAYER_IDX_0].unk_56 + extra;              /* 131:0x90FA5 */
    }
    else if (g_C90E + _players[PLAYER_IDX_0].unk_25C > 0)                /* 131:0x90FB0 */
    {
        g_cast_cap = g_C90E + _players[PLAYER_IDX_0].unk_25C;           /* 131:0x90FB9 */
    }
    else
    {
        g_cast_cap = 0;                                                  /* 131:0x90FC5 */
    }
    Build_Spell_List(mode, g_book_list);                                 /* 131:0x90FCB 131:0x90FD7 */
    Tally_Book_Sections();                                               /* 131:0x90FDD 131:0x90FDE */
    v4  = (g_count_C91C + per_page - 1) / per_page;                      /* 131:0x90FE1 */
    v4 += (g_count_C91E + per_page - 1) / per_page;                      /* 131:0x90FED */
    v4 += (g_count_C920 + per_page - 1) / per_page;                      /* 131:0x90FF9 */
    v4 += (g_count_C918 + per_page - 1) / per_page;                      /* 131:0x91005 */
    v4 += (g_count_C91A + per_page - 1) / per_page;                      /* 131:0x91011 */
    v4 += (g_count_C916 + per_page - 1) / per_page;                      /* 131:0x9101D */
    g_book_pages = (struct s_F405_BOOK_PAGE *)FUN_07B09((v4 + BOOK_EXTRA_PAGES)
                       * sizeof(struct s_F405_BOOK_PAGE));   /* raw 0x1E; 131:0x91029 */
    for (si = 0; v4 + BOOK_EXTRA_PAGES > si; si++)                       /* 131:0x9103E */
    {
        g_book_pages[si].spell_count = 0;                                /* 131:0x91042 */
        strcpy(g_book_pages[si].title, DS_STR_5D1C);                     /* 131:0x91053 131:0x91065 */
        for (j = 0; j < per_page; j++)                                   /* 131:0x9106C */
        {
            g_book_pages[si].spell[j] = 0;                               /* 131:0x91073 */
        }                                                                /* 131:0x9108C */
    }                                                                    /* 131:0x91094 */
    Book_Build_Pages(per_page);                                          /* 131:0x9109F 131:0x910A2 */
    if (per_page == BOOK_PER_PAGE_UNKNOWN_4)                             /* 131:0x910A6 */
    {
        g_9448 = g_book_page_count;                                      /* 131:0x910AE */
        j = 0;                                                           /* 131:0x910B4 */
        for (si = 0; si < WIZ_LIST_34_3C_LEN; si++)                      /* 131:0x910B9 */
        {
            if (_players[PLAYER_IDX_0].unk_34[si] > 0)                   /* 131:0x910BD */
            {
                g_book_list[si - j] = _players[PLAYER_IDX_0].unk_34[si]; /* 131:0x910C8 */
            }
            else
            {
                j++;                                                     /* 131:0x910E2 */
            }
        }                                                                /* 131:0x910E5 */
        Book_Add_Section(WIZ_LIST_34_3C_LEN - j, BOOK_SECTION_ANY, DS_STR_5D1D, per_page); /* 131:0x910EB 131:0x910FD */
        j = 0;                                                           /* 131:0x91103 */
        for (si = 0; si < WIZ_LIST_34_3C_LEN; si++)                      /* 131:0x91108 */
        {
            if (_players[PLAYER_IDX_0].unk_3C[si] > 0)                   /* 131:0x9110C */
            {
                g_book_list[si - j] = _players[PLAYER_IDX_0].unk_3C[si]; /* 131:0x91117 */
            }
            else
            {
                j++;                                                     /* 131:0x91131 */
            }
        }                                                                /* 131:0x91134 */
        Book_Add_Section(WIZ_LIST_34_3C_LEN - j, BOOK_SECTION_ANY, DS_STR_5D26, per_page); /* 131:0x9113A 131:0x9114C */
    }
}

/* ================= 0x91158 (seg 117 stub+0x39) ================= */
int16_t Spell_Cost_Over_Cap(int16_t player_idx, int16_t spell_idx)
{
    int16_t cost;     /* [bp-2]: 0x9807C result */
    int16_t income;   /* [bp-4] */
    int16_t cap;      /* di */

    _players[player_idx].unk_56 = FUN_9801A(player_idx);                 /* 131:0x91163 131:0x91164 */
    income = (_players[player_idx].unk_2B * _players[player_idx].unk_26) / PERCENT
             - FUN_966A2(player_idx);                                    /* 131:0x91179 131:0x9119E */
    if (income + _players[player_idx].unk_25C > _players[player_idx].unk_56) /* 131:0x911AA 131:0x911C9 */
    {
        cap = _players[player_idx].unk_56;                               /* 131:0x911CB */
    }
    else if (income + _players[player_idx].unk_25C > 0)                  /* 131:0x911DA */
    {
        cap = income + _players[player_idx].unk_25C;                     /* 131:0x911EC */
    }
    else
    {
        cap = 0;                                                         /* 131:0x91200 */
    }
    cost = FUN_9807C(player_idx, spell_idx, 0);                          /* 131:0x91202 131:0x91209 */
    if (cap == 0)                                                        /* 131:0x91214 */
    {
        return COST_CAP_RATIO_CAP_ZERO;                                  /* 131:0x91218 */
    }
    return cost / cap;                                                   /* 131:0x9121F */
}

/* ================= 0x9122D (seg 117 stub+0x34) ================= */
int16_t Build_Combat_Spellbook(int16_t caster_idx)
{
    int16_t ratio_d;    /* di in the cap block */
    int16_t n;          /* di: _UNITS +5 row / +6 row / page total */
    int16_t found;      /* [bp-8] */
    int16_t j;          /* [bp-6]; [bp-2] in the page loop */
    int16_t item_spell; /* [bp-0xA] */
    int16_t any;        /* [bp-4] */
    int16_t si;

    FUN_07AAB();                                                         /* 131:0x91235 */
    Mark_Block(g_998E);                                                  /* 131:0x9123A 131:0x9123E */
    g_book_list = (int16_t far *)FUN_07F20(FUN_07E1C(g_998E, BOOK_LIST_ALLOC_UNKNOWN_0D)); /* 131:0x91244 131:0x9124C 131:0x91254 */
    g_count_C91C = 0;                                                    /* 131:0x91261 */
    g_count_C91E = 0;                                                    /* 131:0x91267 */
    g_count_C920 = 0;                                                    /* 131:0x9126D */
    g_count_C918 = 0;                                                    /* 131:0x91273 */
    g_count_C91A = 0;                                                    /* 131:0x91279 */
    g_count_C916 = 0;                                                    /* 131:0x9127F */
    g_book_list_count = 0;                                               /* 131:0x91285 */
    g_book_page_count = 0;                                               /* 131:0x9128B */

    if (caster_idx >= CASTER_PLAYER_BASE)                                /* 131:0x91291 */
    {
        ratio_d = FUN_84EAD(PLAYER_IDX_0);                               /* 131:0x91297 131:0x9129A */
        g_cast_cap = _players[PLAYER_IDX_0].unk_4C;                      /* 131:0x912A2 */
        if ((int16_t)((COMBAT_CAP_25C_MULTIPLIER * _players[PLAYER_IDX_0].unk_25C)
                      / (long)ratio_d) < g_cast_cap)                     /* 131:0x912A8 131:0x912CA 131:0x912BA 131:0x912C1 */
        {
            g_cast_cap = (int16_t)((COMBAT_CAP_25C_MULTIPLIER
                          * _players[PLAYER_IDX_0].unk_25C) / (long)ratio_d); /* 131:0x912CC 131:0x912DE 131:0x912E5 */
        }
    }
    else
    {
        g_cast_cap = ((struct s_F405_BATTLE_UNIT far *)_battle_units)[caster_idx].mana;                      /* 131:0x912EF */
    }

    if (caster_idx < CASTER_PLAYER_BASE)                                 /* 131:0x91306 */
    {
        if (((struct s_F405_BATTLE_UNIT far *)_battle_units)[caster_idx].unk_18 & BU_UNKNOWN_18_6000)        /* 131:0x9130F */
        {
            Build_Realm_Spell_List(g_book_list,
                ((struct s_F405_BATTLE_UNIT far *)_battle_units)[caster_idx].unk_0B - BU_UNKNOWN_0B_BIAS);   /* 131:0x91325 131:0x91345 */
        }
        else
        {
            Build_Spell_List(BOOK_LIST_COMBAT, g_book_list);             /* 131:0x9134E 131:0x9135B */
            n = ((struct s_F405_UNIT far *)_UNITS)[((struct s_F405_BATTLE_UNIT far *)_battle_units)[caster_idx].unit_idx].unk_05;        /* 131:0x91361 */
            for (si = 0; si < 4; si++)                                   /* 131:0x91385 */
            {
                found = 0;                                               /* 131:0x9138A */
                if (!(g_9232[n].spell[si] > 0))                          /* 131:0x9138F */
                {
                    break;                                               /* 131:0x913A5 */
                }
                for (j = 0; j < g_book_list_count; j++)                  /* 131:0x913A9 */
                {
                    if (g_9232[n].spell[si] == g_book_list[j])           /* 131:0x913B0 */
                    {
                        found = 1;                                       /* 131:0x913D4 */
                    }
                }                                                        /* 131:0x913D9 */
                if (found == 0)                                          /* 131:0x913E5 */
                {
                    g_book_list[g_book_list_count] = g_9232[n].spell[si]; /* 131:0x913EB */
                    g_book_list_count++;                                 /* 131:0x9140E */
                }
            }                                                            /* 131:0x91412 */
            if (((struct s_F405_BATTLE_UNIT far *)_battle_units)[caster_idx].unk_41 > 0)                     /* 131:0x9141B */
            {
                n = ((struct s_F405_UNIT far *)_UNITS)[((struct s_F405_BATTLE_UNIT far *)_battle_units)[caster_idx].unit_idx].unk_06;    /* 131:0x91433 */
                item_spell = g_9136[WIZ_ROW_86_W0(
                                 &_players[((struct s_F405_BATTLE_UNIT far *)_battle_units)[caster_idx].owner_idx], n)]
                             .spell;                                     /* 131:0x91456 */
                if (item_spell > 0)                                      /* 131:0x91491 */
                {
                    found = 0;                                           /* 131:0x91497 */
                    for (j = 0; j < g_book_list_count; j++)              /* 131:0x9149C */
                    {
                        if (g_book_list[j] == item_spell)                /* 131:0x914A3 131:0x914B4 */
                        {
                            found = 1;                                   /* 131:0x914B6 */
                        }
                    }                                                    /* 131:0x914BB */
                    if (found == 0)                                      /* 131:0x914C7 */
                    {
                        g_book_list[g_book_list_count] = item_spell;     /* 131:0x914CD */
                        g_book_list_count++;                             /* 131:0x914DE */
                    }
                }
            }
        }
    }
    else
    {
        Build_Spell_List(BOOK_LIST_COMBAT, g_book_list);                 /* 131:0x914E4 131:0x914F1 */
    }

    any = 0;                                                             /* 131:0x914F7 */
    if (caster_idx >= CASTER_PLAYER_BASE)                                /* 131:0x914FC */
    {
        for (si = 0; si < g_book_list_count; si++)                       /* 131:0x91505 */
        {
            if (FUN_9807C(caster_idx - CASTER_PLAYER_BASE,
                         abs(g_book_list[si]), 1) > g_cast_cap)          /* 131:0x9150A 131:0x9151B 131:0x91529 */
            {
                continue;                                                /* 131:0x91537 */
            }
            if (((struct s_F405_SPELL_DATA far *)_SPELL_DATA)[abs(g_book_list[si])].type == SPELL_TYPE_SUMMON /* 131:0x9153A 131:0x91547 */
             && g_C520 == UNKNOWN_C520_6                                 /* 131:0x9155F */
             && !(DS_TBL_1B4_BYTE(((struct s_F405_SPELL_DATA far *)_SPELL_DATA)[abs(g_book_list[si])].unit_type)
                  & DS_TBL_UNKNOWN_1B4_08)                               /* 131:0x91566 131:0x91573 */
             && !(DS_TBL_1BA_WORD(((struct s_F405_SPELL_DATA far *)_SPELL_DATA)[abs(g_book_list[si])].unit_type)
                  & DS_TBL_UNKNOWN_1BA_0800))                            /* 131:0x91596 131:0x915A3 */
            {
                continue;                                                /* 131:0x915C5 */
            }
            if (g_book_list[si] != spl_Cracks_Call                       /* 131:0x915C7 */
             || g_C520 != UNKNOWN_C520_6)                                /* 131:0x915D7 */
            {
                any = 1;                                                 /* 131:0x915DE */
            }
        }                                                                /* 131:0x915E3 */
    }
    else if (((struct s_F405_BATTLE_UNIT far *)_battle_units)[caster_idx].unk_41 > 0)                        /* 131:0x915F0 131:0x91603 */
    {
        any = 1;                                                         /* 131:0x91605 */
    }
    else
    {
        for (si = 0; si < g_book_list_count; si++)                       /* 131:0x9160D */
        {
            if (((struct s_F405_SPELL_DATA far *)_SPELL_DATA)[abs(g_book_list[si])].casting_cost > g_cast_cap) /* 131:0x91612 131:0x91638 131:0x9161F */
            {
                continue;                                                /* 131:0x9163A */
            }
            if (((struct s_F405_SPELL_DATA far *)_SPELL_DATA)[abs(g_book_list[si])].type == SPELL_TYPE_SUMMON /* 131:0x9163D 131:0x9164A */
             && g_C520 == UNKNOWN_C520_6                                 /* 131:0x91662 */
             && !(DS_TBL_1B4_BYTE(((struct s_F405_SPELL_DATA far *)_SPELL_DATA)[abs(g_book_list[si])].unit_type)
                  & DS_TBL_UNKNOWN_1B4_08)                               /* 131:0x91669 131:0x91676 */
             && !(DS_TBL_1BA_WORD(((struct s_F405_SPELL_DATA far *)_SPELL_DATA)[abs(g_book_list[si])].unit_type)
                  & DS_TBL_UNKNOWN_1BA_0800))                            /* 131:0x91699 131:0x916A6 */
            {
                continue;                                                /* 131:0x916C8 */
            }
            if (g_book_list[si] != spl_Cracks_Call                       /* 131:0x916CA */
             || g_C520 != UNKNOWN_C520_6)                                /* 131:0x916DA */
            {
                any = 1;                                                 /* 131:0x916E1 */
            }
        }                                                                /* 131:0x916E6 */
    }

    Tally_Book_Sections();                                               /* 131:0x916F0 131:0x916F1 */
    n  = (g_count_C91C + COMBAT_BOOK_PER_PAGE - 1) / COMBAT_BOOK_PER_PAGE; /* 131:0x916F4 */
    n += (g_count_C91E + COMBAT_BOOK_PER_PAGE - 1) / COMBAT_BOOK_PER_PAGE; /* 131:0x91702 */
    n += (g_count_C920 + COMBAT_BOOK_PER_PAGE - 1) / COMBAT_BOOK_PER_PAGE; /* 131:0x91710 */
    n += (g_count_C918 + COMBAT_BOOK_PER_PAGE - 1) / COMBAT_BOOK_PER_PAGE; /* 131:0x9171E */
    n += (g_count_C91A + COMBAT_BOOK_PER_PAGE - 1) / COMBAT_BOOK_PER_PAGE; /* 131:0x9172C */
    n += (g_count_C916 + COMBAT_BOOK_PER_PAGE - 1) / COMBAT_BOOK_PER_PAGE; /* 131:0x9173A */
    g_book_pages = g_D144;                                               /* 131:0x91748 */
    for (si = 0; n + BOOK_EXTRA_PAGES > si; si++)                        /* 131:0x9174E */
    {
        g_book_pages[si].spell_count = 0;                                /* 131:0x91752 */
        strcpy(g_book_pages[si].title, DS_STR_5D1C);                     /* 131:0x91763 131:0x91775 */
        for (j = 0; j < COMBAT_BOOK_PER_PAGE; j++)                       /* 131:0x9177C */
        {
            g_book_pages[si].spell[j] = 0;                               /* 131:0x91783 */
        }                                                                /* 131:0x9179C */
    }                                                                    /* 131:0x917A5 */
    Book_Build_Pages(COMBAT_BOOK_PER_PAGE);                              /* 131:0x917AF 131:0x917B5 */
    Release_Block(g_998E);                                               /* 131:0x917B9 131:0x917BD */
    if (g_944C > g_book_page_count)                                      /* 131:0x917C3 */
    {
        g_944C = g_book_page_count - BOOK_PAGE_BACKSTEP;                 /* 131:0x917CC */
    }
    return any;                                                          /* 131:0x917D5 */
}

/* ================= 0x92D88 (seg 117 stub+0x57) ================= */
void Book_Add_Section(int16_t count, int16_t key, char *title, int16_t per_page)
{
    int16_t i;       /* [bp-2]  index into g_book_list */
    int16_t slot;    /* [bp-4]  entries on the current page */
    int16_t match;   /* [bp-6] */

    slot = 0;                                                            /* 131:0x92D93 */
    strcpy(g_book_pages[g_book_page_count].title, title);                /* 131:0x92D98 131:0x92DAA */
    for (i = 0; count > 0; i++)                                          /* 131:0x92DB1 */
    {
        match = 0;                                                       /* 131:0x92DB9 */
        if (g_BDBA == UNKNOWN_BDBA_1)                                    /* 131:0x92DBE */
        {
            if (((struct s_F405_SPELL_DATA far *)_SPELL_DATA)[abs(g_book_list[i])].spell_book_category == key /* 131:0x92DC5 131:0x92DEB 131:0x92DD3 */
             || key == BOOK_SECTION_ANY)                                 /* 131:0x92DED */
            {
                match = 1;                                               /* 131:0x92DF2 */
            }
        }
        else
        {
            if (((struct s_F405_SPELL_DATA far *)_SPELL_DATA)[abs(g_book_list[i])].magic_realm == key /* 131:0x92DF9 131:0x92E1F 131:0x92E07 */
             || key == BOOK_SECTION_ANY)                                 /* 131:0x92E21 */
            {
                match = 1;                                               /* 131:0x92E26 */
            }
        }
        if (match == 1)                                                  /* 131:0x92E2B */
        {
            slot++;                                                      /* 131:0x92E34 */
            if (slot == per_page + 1)                                    /* 131:0x92E37 */
            {
                g_book_pages[g_book_page_count].spell_count = per_page;  /* 131:0x92E43 */
                slot = 1;                                                /* 131:0x92E57 */
                g_book_page_count++;                                     /* 131:0x92E5C */
                if (g_book_page_count % BOOK_PAGES_PER_SPREAD == 1)      /* 131:0x92E60 */
                {
                    if (g_BDBA == UNKNOWN_BDBA_1)                        /* 131:0x92E71 */
                    {
                        if (((struct s_F405_SPELL_DATA far *)_SPELL_DATA)[g_book_pages[g_book_page_count - 1].spell[0]]
                                .spell_book_category != key)             /* 131:0x92E78 131:0x92E9C */
                        {
                            strcpy(g_book_pages[g_book_page_count].title, title); /* 131:0x92E9E 131:0x92EB0 */
                        }
                    }
                    else
                    {
                        if (((struct s_F405_SPELL_DATA far *)_SPELL_DATA)[g_book_pages[g_book_page_count - 1].spell[0]]
                                .magic_realm != key)                     /* 131:0x92EB9 131:0x92EDD */
                        {
                            strcpy(g_book_pages[g_book_page_count].title, title); /* 131:0x92EDF 131:0x92EF1 */
                        }
                    }
                }
                else
                {
                    strcpy(g_book_pages[g_book_page_count].title, title); /* 131:0x92EFA 131:0x92F0C */
                }
            }
            count--;                                                     /* 131:0x92F13 */
            if (per_page != BOOK_PER_PAGE_UNKNOWN_4                      /* 131:0x92F16 */
             && abs(g_book_list[i]) == _players[PLAYER_IDX_0].casting_spell) /* 131:0x92F1C 131:0x92F34 131:0x92F2A */
            {
                g_UNKNOWN_C924 = slot;          /* within-page slot, not a page; 131:0x92F36 */
            }
            g_book_pages[g_book_page_count].spell[slot - 1] = g_book_list[i]; /* 131:0x92F3C */
        }
    }                                                                    /* 131:0x92F63 */
    g_book_pages[g_book_page_count].spell_count = slot;                  /* 131:0x92F6F */
    g_book_page_count++;                                                 /* 131:0x92F83 */
}

/* ================= 0x92F8D (seg 117 stub+0x5C) ================= */
void Book_Build_Pages(int16_t per_page)
{
    if (g_BDBA == UNKNOWN_BDBA_1)                                        /* 131:0x92F94 */
    {
        if (g_count_C920 > 0)                                            /* 131:0x92F9E */
            Book_Add_Section(g_count_C920, SBC_UNKNOWN_1, DS_STR_5D4D, per_page); /* 131:0x92FA5 131:0x92FB3 */
        if (g_count_C91E > 0)                                            /* 131:0x92FB9 */
            Book_Add_Section(g_count_C91E, SBC_UNKNOWN_0, DS_STR_5D57, per_page); /* 131:0x92FC0 131:0x92FCD */
        if (g_count_C91C > 0)                                            /* 131:0x92FD3 */
            Book_Add_Section(g_count_C91C, SBC_UNKNOWN_3, DS_STR_5D66, per_page); /* 131:0x92FDA 131:0x92FE8 */
        if (g_count_C918 > 0)                                            /* 131:0x92FEE */
            Book_Add_Section(g_count_C918, SBC_UNKNOWN_2, DS_STR_5D72, per_page); /* 131:0x92FF5 131:0x93003 */
        if (g_count_C91A > 0)                                            /* 131:0x93009 */
            Book_Add_Section(g_count_C91A, SBC_UNKNOWN_4, DS_STR_5D7E, per_page); /* 131:0x93010 131:0x9301E */
        if (g_count_C916 > 0)                                            /* 131:0x93024 */
            Book_Add_Section(g_count_C916, SBC_UNKNOWN_5, DS_STR_5D8A, per_page); /* 131:0x9302B 131:0x93039 */
    }
    else
    {
        if (g_count_C920 > 0)                                            /* 131:0x93042 */
            Book_Add_Section(g_count_C920, REALM_ARCANE, DS_STR_5D98, per_page);  /* 131:0x93049 131:0x93057 */
        if (g_count_C91E > 0)                                            /* 131:0x9305D */
            Book_Add_Section(g_count_C91E, REALM_CHAOS, DS_STR_5D9F, per_page);   /* 131:0x93064 131:0x93072 */
        if (g_count_C91C > 0)                                            /* 131:0x93078 */
            Book_Add_Section(g_count_C91C, REALM_DEATH, DS_STR_5DA5, per_page);   /* 131:0x9307F 131:0x9308D */
        if (g_count_C918 > 0)                                            /* 131:0x93093 */
            Book_Add_Section(g_count_C918, REALM_LIFE, DS_STR_5DAB, per_page);    /* 131:0x9309A 131:0x930A8 */
        if (g_count_C91A > 0)                                            /* 131:0x930AE */
            Book_Add_Section(g_count_C91A, REALM_NATURE, DS_STR_5DB0, per_page);  /* 131:0x930B5 131:0x930C2 */
        if (g_count_C916 > 0)                                            /* 131:0x930C8 */
            Book_Add_Section(g_count_C916, REALM_SORCERY, DS_STR_5DB7, per_page); /* 131:0x930CF 131:0x930DD */
    }
    if (g_book_page_count % BOOK_PAGES_PER_SPREAD == 1)                  /* 131:0x930E3 */
    {
        g_book_pages[g_book_page_count].spell_count = 0;                 /* 131:0x930F1 */
        g_book_page_count++;                                             /* 131:0x93103 */
    }
}

/* ================= F578: MoM 1.31 wizard retort reader and writer =================
 * Source-shaped C, not a host program. Evidence: F578.retort-writers.evidence.md.
 * u8/u16 truncate to the named width; s8/s16 reinterpret that width as signed.
 * D8/D16(a) are live DS:u16(a) byte/little-endian-word lvalues;
 * S8/S16(a) are the corresponding SS lvalues; F8(segment,a) is a far byte.
 * Lxx = S16(BP-0xxx), Bxx = S8(BP-0xxx), Axx = S16(BP+0xxx).
 * near(xx) = u16(BP-0xxx), without an implied SS segment.
 * M16(a,b) is the low word of signed 16-bit multiplication.
 * P() = M16(D16(F578_DS_UNKNOWN_C254),0x04C8);
 * AP() = M16(A06,0x04C8); X(k) = u16(D16(F578_DS_UNKNOWN_C25A)+k);
 * Y(k) = u16(D16(F578_DS_UNKNOWN_C258)+k); Q() = D16(0xBFBC).
 * These are textual access expressions, not cached values or additional calls.
 * n/d/cp carry SI/DI values; UNKNOWN temporaries carry expression intermediates.
 * Calls use ordinary argument order, evaluated right-to-left as pushed. Callee
 * effects and AX results are opaque. The source carries SI/DI across calls under
 * their preservation convention; this packet does not verify each callee's ABI.
 * Argument slots remain addressable SS memory, including after aliased writes.
 * Return convention is unknown; void below makes no assertion about AX residue.
 * DS and SS accesses are distinct. No pointer nonaliasing or capacity is assumed.
 * Only 1.31 is reconstructed here; no other-build equivalence is claimed.
 */

#define F578_TEXT_SPACE 0x3646
#define F578_DISPLAY_UNKNOWN_2B5 0x02B5
#define F578_DISPLAY_UNKNOWN_2B6 0x02B6
#define F578_DISPLAY_UNKNOWN_2C1 0x02C1
#define F578_DISPLAY_UNKNOWN_2C2 0x02C2
#define F578_DISPLAY_UNKNOWN_2C3 0x02C3
#define F578_DISPLAY_UNKNOWN_2C4 0x02C4
#define F578_DISPLAY_UNKNOWN_2BD 0x02BD
#define F578_DISPLAY_UNKNOWN_2BB 0x02BB
#define F578_DISPLAY_UNKNOWN_2B7 0x02B7
#define F578_DISPLAY_UNKNOWN_2BC 0x02BC
#define F578_DISPLAY_UNKNOWN_2B8 0x02B8
#define F578_DISPLAY_UNKNOWN_2C5 0x02C5
#define F578_DISPLAY_UNKNOWN_2C6 0x02C6
#define F578_DISPLAY_UNKNOWN_2BE 0x02BE
#define F578_DISPLAY_UNKNOWN_2BF 0x02BF
#define F578_DISPLAY_UNKNOWN_2BA 0x02BA
#define F578_DISPLAY_UNKNOWN_2C0 0x02C0
#define F578_DISPLAY_UNKNOWN_2B9 0x02B9
#define F578_DS_UNKNOWN_C254 0xC254
#define F578_DS_UNKNOWN_BD8C 0xBD8C
#define F578_DS_UNKNOWN_956E 0x956E
#define F578_DS_UNKNOWN_958E 0x958E
#define F578_DS_UNKNOWN_9ECB 0x9ECB
#define F578_DS_UNKNOWN_BC06 0xBC06
#define F578_DS_UNKNOWN_BC10 0xBC10
#define F578_DS_UNKNOWN_BC1A 0xBC1A
#define F578_DS_UNKNOWN_BC24 0xBC24
#define F578_DS_UNKNOWN_A01C 0xA01C
#define F578_TEXT_RELATIONS 0x3648
#define F578_DS_UNKNOWN_35A4 0x35A4
#define F578_DISPLAY_UNKNOWN_10F 0x010F
#define F578_DS_UNKNOWN_BC08 0xBC08
#define F578_DS_UNKNOWN_BC0A 0xBC0A
#define F578_DS_UNKNOWN_BC0C 0xBC0C
#define F578_DS_UNKNOWN_BC0E 0xBC0E
#define F578_TEXT_TREATIES 0x3653
#define F578_DS_UNKNOWN_35BA 0x35BA
#define F578_DS_UNKNOWN_A022 0xA022
#define F578_DISPLAY_UNKNOWN_319 0x0319
#define F578_DISPLAY_UNKNOWN_31A 0x031A
#define F578_DS_UNKNOWN_BC12 0xBC12
#define F578_DS_UNKNOWN_BC14 0xBC14
#define F578_DS_UNKNOWN_BC16 0xBC16
#define F578_DS_UNKNOWN_BC18 0xBC18
#define F578_TEXT_PERSONALITY 0x365D
#define F578_DS_UNKNOWN_1FBC 0x1FBC
#define F578_DS_UNKNOWN_9EE2 0x9EE2
#define F578_DISPLAY_UNKNOWN_30E 0x030E
#define F578_DS_UNKNOWN_BC1C 0xBC1C
#define F578_DS_UNKNOWN_BC1E 0xBC1E
#define F578_DS_UNKNOWN_BC20 0xBC20
#define F578_DS_UNKNOWN_BC22 0xBC22
#define F578_TEXT_OBJECTIVE 0x366A
#define F578_DS_UNKNOWN_1FD4 0x1FD4
#define F578_DS_UNKNOWN_9EE4 0x9EE4
#define F578_DISPLAY_UNKNOWN_314 0x0314
#define F578_DS_UNKNOWN_BC26 0xBC26
#define F578_DS_UNKNOWN_BC28 0xBC28
#define F578_DS_UNKNOWN_BC2A 0xBC2A
#define F578_DS_UNKNOWN_BC2C 0xBC2C
#define F578_DS_UNKNOWN_A220 0xA220
#define F578_DS_UNKNOWN_A126 0xA126
#define F578_TEXT_GP 0x3675
#define F578_TEXT_MP 0x3678
#define F578_DS_UNKNOWN_C25C 0xC25C
#define F578_DS_UNKNOWN_C25A 0xC25A
#define F578_DS_UNKNOWN_C256 0xC256
#define F578_DS_UNKNOWN_BBC0 0xBBC0
#define F578_DISPLAY_UNKNOWN_2FD 0x02FD
#define F578_TEXT_FAME 0x367B
#define F578_DS_UNKNOWN_BBCA 0xBBCA
#define F578_DS_UNKNOWN_BBD4 0xBBD4
#define F578_DS_UNKNOWN_BBDE 0xBBDE
#define F578_DS_UNKNOWN_BBE8 0xBBE8
#define F578_DS_UNKNOWN_BBF2 0xBBF2
#define F578_DS_UNKNOWN_BBFC 0xBBFC
#define F578_TEXT_EMPTY 0x35C8
#define F578_DS_UNKNOWN_9F2E 0x9F2E
#define F578_DS_UNKNOWN_130 0x0130
#define F578_TEXT_AND 0x3680
#define F578_TEXT_COMMA 0x3684
#define F578_DS_UNKNOWN_BBCC 0xBBCC
#define F578_DS_UNKNOWN_BBCE 0xBBCE
#define F578_DS_UNKNOWN_BBD0 0xBBD0
#define F578_DS_UNKNOWN_BBD2 0xBBD2
#define F578_TEXT_PERIOD 0x3686
#define F578_TEXT_HEROES 0x3688
#define F578_DS_UNKNOWN_9F40 0x9F40
#define F578_DS_UNKNOWN_9F42 0x9F42
#define F578_TEXT_THE 0x368F
#define F578_DS_UNKNOWN_19C 0x019C
#define F578_DS_UNKNOWN_C258 0xC258
#define F578_DS_UNKNOWN_9F24 0x9F24
#define F578_DS_UNKNOWN_9F2C 0x9F2C
#define F578_DS_UNKNOWN_9F2A 0x9F2A
#define F578_DS_UNKNOWN_9EEE 0x9EEE

/* 131:0x56E4C Compiler-only frame/register setup: [131:0x56E4C,131:0x56E54). UNKNOWN result convention; no explicit result assignment. */
void UNKNOWN_56E4C(void)
{
    UNKNOWN_6637(near(0x1E), F578_TEXT_SPACE);                 /* 131:0x56E5C */

    L54 = F578_DISPLAY_UNKNOWN_2B5;                                    /* 131:0x56E63 */
    L52 = F578_DISPLAY_UNKNOWN_2B6;                                    /* 131:0x56E68 */
    L50 = F578_DISPLAY_UNKNOWN_2C1;                                    /* 131:0x56E6D */
    L4E = F578_DISPLAY_UNKNOWN_2C2;                                    /* 131:0x56E72 */
    L4C = F578_DISPLAY_UNKNOWN_2C3;                                    /* 131:0x56E77 */
    L4A = F578_DISPLAY_UNKNOWN_2C4;                                    /* 131:0x56E7C */
    L48 = F578_DISPLAY_UNKNOWN_2BD;                                    /* 131:0x56E81 */
    L46 = F578_DISPLAY_UNKNOWN_2BB;                                    /* 131:0x56E86 */
    L44 = F578_DISPLAY_UNKNOWN_2B7;                                    /* 131:0x56E8B */
    L42 = F578_DISPLAY_UNKNOWN_2BC;                                    /* 131:0x56E90 */
    L40 = F578_DISPLAY_UNKNOWN_2B8;                                    /* 131:0x56E95 */
    L3E = F578_DISPLAY_UNKNOWN_2C5;                                    /* 131:0x56E9A */
    L3C = F578_DISPLAY_UNKNOWN_2C6;                                    /* 131:0x56E9F */
    L3A = F578_DISPLAY_UNKNOWN_2BE;                                    /* 131:0x56EA4 */
    L38 = F578_DISPLAY_UNKNOWN_2BF;                                    /* 131:0x56EA9 */
    L36 = F578_DISPLAY_UNKNOWN_2BA;                                    /* 131:0x56EAE */
    L34 = F578_DISPLAY_UNKNOWN_2C0;                                    /* 131:0x56EB3 */
    L32 = F578_DISPLAY_UNKNOWN_2B9;                                    /* 131:0x56EB8 */

    if (D16(F578_DS_UNKNOWN_C254) != D16(F578_DS_UNKNOWN_BD8C))                  /* 131:0x56EBD; CMP 131:0x56EC0; JE skip 131:0x56EC4 */
        UNKNOWN_D1503();                             /* 131:0x56EC6 */

    UNKNOWN_1278A();                                 /* 131:0x56ECB */
    UNKNOWN_13913(X(0), Y(0), D16(F578_DS_UNKNOWN_956E));           /* 131:0x56EDC */
    UNKNOWN_13913(X(0x0B), Y(0x0B), D16(F578_DS_UNKNOWN_958E));     /* 131:0x56EF6 */
    UNKNOWN_C62F(0xEA);                              /* 131:0x56F02 */

    B12 = 0x96;                                     /* 131:0x56F08 */
    for (L02 = 1;                                   /* 131:0x56F0C; initial JMP 131:0x56F11 */
         s16(L02) < 6;                              /* CMP 131:0x56F25; JL 131:0x56F29 */
         L02 = u16(L02 + 1))                         /* 131:0x56F22 */
    {
        D8(near(0x12) + L02) = u8(B02 + 0xB1);        /* read 131:0x56F13; ADD8 131:0x56F16; write 131:0x56F20 */
    }

    UNKNOWN_C6BD(4, near(0x12));                     /* 131:0x56F33 */
    UNKNOWN_C54E(4, 0x0F, 0, 0);                     /* 131:0x56F48 */
    UNKNOWN_CA11(X(0x72), Y(0x0B), u16(P()+F578_DS_UNKNOWN_9ECB));  /* 131:0x56F6A */

    D16(F578_DS_UNKNOWN_BC06) = 0xFFFF;                            /* 131:0x56F72 */
    D16(F578_DS_UNKNOWN_BC10) = 0xFFFF;                            /* 131:0x56F78 */
    D16(F578_DS_UNKNOWN_BC1A) = 0xFFFF;                            /* 131:0x56F7E */
    D16(F578_DS_UNKNOWN_BC24) = 0xFFFF;                            /* 131:0x56F84 */

    if (D16(F578_DS_UNKNOWN_C254) != D16(F578_DS_UNKNOWN_BD8C))                  /* CMP 131:0x56F8D; JNE enter 131:0x56F91; JMP skip 131:0x56F93 */
    {
        L14 = u16((s8(D8(P()+D16(F578_DS_UNKNOWN_BD8C)+F578_DS_UNKNOWN_A01C))
                     + 0x64) / 0x14);               /* read 131:0x56FA4; CBW 131:0x56FA8; ADD 131:0x56FA9; signed IDIV 131:0x56FB0; store 131:0x56FB2 */
        /* Division truncates toward zero. Its numerator is -28..227. */

        UNKNOWN_C54E(1, 0x0F, 0, 0);                 /* 131:0x56FC3 */
        UNKNOWN_6637(Q(), F578_TEXT_RELATIONS);                   /* 131:0x56FD3 */
        UNKNOWN_65FE(Q(), near(0x1E));               /* 131:0x56FE2 */
        UNKNOWN_65FE(Q(), D16(F578_DS_UNKNOWN_35A4+u16(L14<<1)));  /* 131:0x56FF6 */
        UNKNOWN_CC63(X(0x3B), Y(0x19), Q());         /* 131:0x5700F */

        D16(F578_DS_UNKNOWN_BC06) = F578_DISPLAY_UNKNOWN_10F;                        /* 131:0x57017 */
        D16(F578_DS_UNKNOWN_BC08) = X(0x3B);                       /* 131:0x57023 */
        D16(F578_DS_UNKNOWN_BC0A) = Y(0x19);                       /* 131:0x5702C */
        D16(F578_DS_UNKNOWN_BC0C) = X(0x9F);                       /* 131:0x57035 */
        D16(F578_DS_UNKNOWN_BC0E) = Y(0x20);                       /* 131:0x5703E */

        UNKNOWN_6637(Q(), F578_TEXT_TREATIES);                   /* 131:0x57049 */
        UNKNOWN_65FE(Q(), near(0x1E));               /* 131:0x57058 */
        UNKNOWN_65FE(
            Q(),
            D16(F578_DS_UNKNOWN_35BA +
                u16(u16(s8(D8(P()+D16(F578_DS_UNKNOWN_BD8C)+F578_DS_UNKNOWN_A022))) << 1)));
                                                     /* byte read 131:0x5706D; CBW 131:0x57071; SHL 131:0x57072; call 131:0x5707E */
        UNKNOWN_CC63(X(0x3B), Y(0x21), Q());         /* 131:0x57097 */

        D16(F578_DS_UNKNOWN_BC10) = 0xFFFF;                        /* 131:0x5709F */
        if (D8(P()+D16(F578_DS_UNKNOWN_BD8C)+F578_DS_UNKNOWN_A022) == 1)         /* CMP 131:0x570B3; JNE 131:0x570B8 */
            D16(F578_DS_UNKNOWN_BC10) = F578_DISPLAY_UNKNOWN_319;                    /* 131:0x570BA */
        if (D8(P()+D16(F578_DS_UNKNOWN_BD8C)+F578_DS_UNKNOWN_A022) == 2)         /* CMP 131:0x570CE; JNE 131:0x570D3 */
            D16(F578_DS_UNKNOWN_BC10) = F578_DISPLAY_UNKNOWN_31A;                    /* 131:0x570D5 */

        D16(F578_DS_UNKNOWN_BC12) = X(0x3B);                       /* 131:0x570E1 */
        D16(F578_DS_UNKNOWN_BC14) = Y(0x21);                       /* 131:0x570EA */
        D16(F578_DS_UNKNOWN_BC16) = X(0x9F);                       /* 131:0x570F3 */
        D16(F578_DS_UNKNOWN_BC18) = Y(0x28);                       /* 131:0x570FC */

        UNKNOWN_6637(Q(), F578_TEXT_PERSONALITY);                   /* 131:0x57107 */
        UNKNOWN_65FE(Q(), near(0x1E));               /* 131:0x57116 */
        UNKNOWN_65FE(Q(), D16(F578_DS_UNKNOWN_1FBC +
                               u16(D16(P()+F578_DS_UNKNOWN_9EE2)<<1)));
                                                     /* reads 131:0x57127, 131:0x5712D; call 131:0x57135 */
        UNKNOWN_CC63(X(0x3B), Y(0x29), Q());         /* 131:0x5714E */

        D16(F578_DS_UNKNOWN_BC1A) = u16(D16(P()+F578_DS_UNKNOWN_9EE2)+F578_DISPLAY_UNKNOWN_30E);  /* read 131:0x57160; write 131:0x57167 */
        D16(F578_DS_UNKNOWN_BC1C) = X(0x3B);                       /* 131:0x57170 */
        D16(F578_DS_UNKNOWN_BC1E) = Y(0x29);                       /* 131:0x57179 */
        D16(F578_DS_UNKNOWN_BC20) = X(0x9F);                       /* 131:0x57182 */
        D16(F578_DS_UNKNOWN_BC22) = Y(0x30);                       /* 131:0x5718B */

        UNKNOWN_6637(Q(), F578_TEXT_OBJECTIVE);                   /* 131:0x57196 */
        UNKNOWN_65FE(Q(), near(0x1E));               /* 131:0x571A5 */
        UNKNOWN_65FE(Q(), D16(F578_DS_UNKNOWN_1FD4 +
                               u16(D16(P()+F578_DS_UNKNOWN_9EE4)<<1)));
                                                     /* reads 131:0x571B6, 131:0x571BC; call 131:0x571C4 */
        UNKNOWN_CC63(X(0x3B), Y(0x31), Q());         /* 131:0x571DD */

        D16(F578_DS_UNKNOWN_BC24) = u16(D16(P()+F578_DS_UNKNOWN_9EE4)+F578_DISPLAY_UNKNOWN_314);  /* read 131:0x571EF; write 131:0x571F6 */
        D16(F578_DS_UNKNOWN_BC26) = X(0x3B);                       /* 131:0x571FF */
        D16(F578_DS_UNKNOWN_BC28) = Y(0x31);                       /* 131:0x57208 */
        D16(F578_DS_UNKNOWN_BC2A) = X(0x9F);                       /* 131:0x57211 */
        D16(F578_DS_UNKNOWN_BC2C) = Y(0x38);                       /* 131:0x5721A */
    }

    UNKNOWN_C54E(1, 0x0F, 0, 0);                     /* 131:0x5722B */
    UNKNOWN_CA4C(X(0x1F), Y(0x4B), D16(P()+F578_DS_UNKNOWN_A220)); /* 131:0x5724F */
    UNKNOWN_CA4C(X(0x9F), Y(0x4B), D16(P()+F578_DS_UNKNOWN_A126)); /* 131:0x57273 */
    UNKNOWN_C54E(0, 0x0F, 0, 0);                     /* 131:0x57288 */
    UNKNOWN_CC63(X(0x22), Y(0x4B), F578_TEXT_GP);          /* 131:0x572A2 */
    UNKNOWN_CC63(X(0xA2), Y(0x4B), F578_TEXT_MP);          /* 131:0x572BC */

    L02 = u16(s16(u16(D16(F578_DS_UNKNOWN_C25C)<<3)) / 2);         /* read 131:0x572C4; SHL16 131:0x572C9; CWD/SUB/SAR 131:0x572CB, 131:0x572CC, 131:0x572CE; store 131:0x572D0 */
    /* The wrapped shifted word is even; signed /2 exactly preserves this native CWD/SUB/SAR sequence, including negative values. */
    L06 = u16(D16(F578_DS_UNKNOWN_C25A) + u16(0x5A-L02));          /* 131:0x572D3, 131:0x572D6, 131:0x572D9, 131:0x572DD; store 131:0x572DF */

    for (L02 = 0;                                   /* 131:0x572E2; JMP 131:0x572E7 */
         s16(L02) < s16(D16(F578_DS_UNKNOWN_C25C));               /* CMP 131:0x57318; JL 131:0x5731C */
         L02 = u16(L02+1))                           /* 131:0x57312 */
    {
        UNKNOWN_13913(u16(L06+u16(L02<<3)),
                      Y(0x42),
                      D16(D16(F578_DS_UNKNOWN_C256)+u16(L02<<1)));
                                                     /* read 131:0x572F4; call 131:0x5730A */
    }

    D16(F578_DS_UNKNOWN_BBC0) = 0xFFFF;                            /* 131:0x5731E */
    L0C = UNKNOWN_9744E(D16(F578_DS_UNKNOWN_C254));                /* call 131:0x57328; store 131:0x5732E */
    if (s16(L0C) > 0)                               /* CMP 131:0x57331; JLE 131:0x57335 */
    {
        D16(F578_DS_UNKNOWN_BBC0) = F578_DISPLAY_UNKNOWN_2FD;                        /* 131:0x57337 */
        UNKNOWN_C54E(2, 0x0F, 0, 0);                 /* 131:0x5734B */
        UNKNOWN_CA4C(X(0x4F), Y(0x60), L0C);        /* 131:0x57364 */
        UNKNOWN_CC63(X(0x55), Y(0x60), F578_TEXT_FAME);     /* 131:0x5737E */
    }

    D16(F578_DS_UNKNOWN_BBCA) = 0xFFFF;                            /* 131:0x57386 */
    D16(F578_DS_UNKNOWN_BBD4) = 0xFFFF;                            /* 131:0x5738C */
    D16(F578_DS_UNKNOWN_BBDE) = 0xFFFF;                            /* 131:0x57392 */
    D16(F578_DS_UNKNOWN_BBE8) = 0xFFFF;                            /* 131:0x57398 */
    D16(F578_DS_UNKNOWN_BBF2) = 0xFFFF;                            /* 131:0x5739E */
    D16(F578_DS_UNKNOWN_BBFC) = 0xFFFF;                            /* 131:0x573A4 */
    UNKNOWN_6637(Q(), F578_TEXT_EMPTY);                      /* 131:0x573B2 */

    n = 0;                                          /* SI, 131:0x573B9 */
    L0A = u16(P()+F578_DS_UNKNOWN_9F2E);                          /* 131:0x573BB, 131:0x573C1, 131:0x573C3; store 131:0x573C6 */
    for (L02 = 0;                                   /* 131:0x573C9; JMP 131:0x573CE */
         s16(L02) < 0x12;                            /* CMP 131:0x573E5; JL 131:0x573E9 */
         L02 = u16(L02+1))                           /* 131:0x573E2 */
    {
        if (D8(L0A+L02) == 1)                       /* CMP 131:0x573D6; JNE 131:0x573D9 */
        {
            S8(BP+n-0x30) = B02;                    /* read 131:0x573DB; write 131:0x573DE */
            n = u16(n+1);                           /* 131:0x573E1 */
        }
    }

    if (s16(n) > 0)                                 /* OR 131:0x573EB; JG 131:0x573ED; JMP skip 131:0x573EF */
    {
        UNKNOWN_C62F(0xEA);                          /* 131:0x573F6 */
        UNKNOWN_C54E(1, 0x0F, 0, 0);                 /* 131:0x5740A */
        UNKNOWN_C662(1);                            /* 131:0x57416 */
        UNKNOWN_6637(Q(), F578_TEXT_EMPTY);                  /* 131:0x57424 */

        L1A = X(0x0D);                              /* 131:0x57431 */
        d = L1A;                                    /* DI, 131:0x57434 */
        L16 = Y(0x6F);                              /* 131:0x5743D */
        if (s16(n) > 5)                             /* CMP 131:0x57440; JLE 131:0x57443 */
            L16 = u16(L16+0xFFFE);                  /* 131:0x57445, 131:0x57448; store 131:0x5744B */
        L04 = 0;                                    /* 131:0x5744E */

        for (L02 = 0;                               /* 131:0x57453; JMP 131:0x57458 */
             s16(L02) < s16(n);                     /* CMP 131:0x57577; JGE exit 131:0x5757A; JMP body 131:0x5757C */
             L02 = u16(L02+1))                       /* 131:0x57574 */
        {
            UNKNOWN_6637(
                Q(),
                D16(F578_DS_UNKNOWN_130 +
                    u16(u16(s8(D8(near(0x30)+L02)))<<1)));
                                                     /* DS byte 131:0x57463; CBW 131:0x57465; SHL 131:0x57466; call 131:0x57472 */

            if (u16(L02+1) != n)                    /* 131:0x57479, 131:0x5747C; CMP 131:0x5747D; JE 131:0x5747F */
            {
                if (u16(L02+2) == n)                /* 131:0x57481, 131:0x57484; CMP 131:0x57487; JNE 131:0x57489 */
                {
                    UNKNOWN_65FE(Q(), near(0x1E));  /* 131:0x57493 */
                    UNKNOWN_sep = F578_TEXT_AND;            /* 131:0x5749A; JMP join 131:0x5749D */
                }
                else
                    UNKNOWN_sep = F578_TEXT_COMMA;            /* 131:0x5749F */

                UNKNOWN_65FE(Q(), UNKNOWN_sep);      /* 131:0x574A7 */
                UNKNOWN_65FE(Q(), near(0x1E));       /* 131:0x574B6 */
            }

            L18 = UNKNOWN_E26A(Q());                /* call 131:0x574C1; store 131:0x574C7 */
            if (s16(u16(d+L18)) > s16(u16(L1A+0x9B)))
                                                     /* 131:0x574CA, 131:0x574CC, 131:0x574CF, 131:0x574D2; CMP 131:0x574D6; JLE 131:0x574D8 */
            {
                d = L1A;                            /* 131:0x574DA */
                L16 = u16(L16+7);                   /* 131:0x574DD */
            }

            UNKNOWN_CC63(d, L16, Q());              /* 131:0x574E9 */

            D16(F578_DS_UNKNOWN_BBCC+M16(L02,10)) = d;             /* 131:0x574FB */
            D16(F578_DS_UNKNOWN_BBCE+M16(L02,10)) = L16;           /* 131:0x5750C */
            D16(F578_DS_UNKNOWN_BBD0+M16(L02,10)) = u16(d+L18);   /* 131:0x5751F */
            D16(F578_DS_UNKNOWN_BBD2+M16(L02,10)) = u16(L16+5);   /* 131:0x57533 */
            D16(F578_DS_UNKNOWN_BBCA+M16(L02,10)) =
                D16(near(0x54) +
                    u16(u16(s8(D8(near(0x30)+L02)))<<1));
                                                     /* DS byte 131:0x5753F; CBW 131:0x57541; SHL 131:0x57542; DS word 131:0x5754B; write 131:0x57559 */
            d = u16(d+L18+1);                       /* 131:0x5755D, 131:0x5755F, 131:0x57562, 131:0x57563 */
            UNKNOWN_6637(Q(), F578_TEXT_EMPTY);              /* 131:0x5756D */
        }

        UNKNOWN_CC63(d, L16, F578_TEXT_PERIOD);                /* 131:0x57587 */
    }

    UNKNOWN_C54E(2, 0x0F, 0, 0);                     /* 131:0x5759D */
    UNKNOWN_CC63(X(0x4A), Y(0x83), F578_TEXT_HEROES);          /* 131:0x575B7 */
    UNKNOWN_C54E(1, 0x0F, 0, 0);                     /* 131:0x575CD */

    n = 0;                                          /* SI, 131:0x575D5 */
    for (L02 = 0;                                   /* 131:0x575D7; JMP 131:0x575DC */
         s16(L02) < 6;                              /* CMP 131:0x576BC; JGE exit 131:0x576C0; JMP body 131:0x576C2 */
         L02 = u16(L02+1))                           /* 131:0x576B9 */
    {
        L08 = D16(P()+M16(L02,0x1C)+F578_DS_UNKNOWN_9F40);        /* read 131:0x575F3; store 131:0x575F7 */
        if (s16(L08) <= -1)                         /* CMP 131:0x575FA; JG pass 131:0x575FE */
            continue;                               /* JMP 131:0x57600 */

        if (F8(D16((DS_UNITS + 2)),
               D16(DS_UNITS)+u16(L08<<5)+3) == 0xFF) /* LES 131:0x5760A; CMP 131:0x57610; JNE pass 131:0x57615 */
            continue;                               /* JMP 131:0x57617 */

        UNKNOWN_6637(Q(), u16(P()+M16(L02,0x1C)+F578_DS_UNKNOWN_9F42));
                                                     /* 131:0x57637 */
        UNKNOWN_65FE(Q(), near(0x1E));               /* 131:0x57646 */
        UNKNOWN_65FE(Q(), F578_TEXT_THE);                   /* 131:0x57655 */
        UNKNOWN_65FE(Q(), near(0x1E));               /* 131:0x57664 */

        UNKNOWN_65FE(
            Q(),
            D16(F578_DS_UNKNOWN_19C +
                M16(F8(D16((DS_UNITS + 2)),
                       D16(DS_UNITS)+u16(L08<<5)+5), 0x24)));
                                                     /* LES 131:0x57672; byte 131:0x57678; zero-extend 131:0x5767C; IMUL 131:0x57681; call 131:0x5768D */
        UNKNOWN_CC63(X(0x0D),
                     u16(D16(F578_DS_UNKNOWN_C258)+u16(n<<3)+0x8E),
                     Q());                           /* 131:0x576B0 */
        n = u16(n+1);                               /* 131:0x576B8 */
    }
    /* Compiler-only epilogue [131:0x576C5,131:0x576CB); RETF 131:0x576CA. */
}


/* 131:0x6334B Arguments: UNKNOWN_A06, UNKNOWN_A08, UNKNOWN_A0A, UNKNOWN_A0C, UNKNOWN_A0E. Compiler-only prologue [131:0x6334B,131:0x63353). UNKNOWN result convention. */
void UNKNOWN_6334B(/* five raw 16-bit stack argument slots */)
{
    cp = A0C;                                       /* SI, 131:0x63353 */
    L16 = 1;                                        /* 131:0x63356 */
    L14 = 8;                                        /* 131:0x6335B */
    L12 = 6;                                        /* 131:0x63360 */
    L10 = 0x0D;                                     /* 131:0x63365 */
    L0E = 5;                                        /* 131:0x6336A */
    D16(cp) = 0;                                    /* 131:0x6336F */
    L18 = 0;                                        /* 131:0x63373 */

    for (L04 = 0;                                   /* 131:0x63378; JMP 131:0x6337D */
         s16(L04) < s16(A0A) && L18 == 0;            /* CMP 131:0x635B4; JGE 131:0x635B7; CMP 131:0x635B9; JNE 131:0x635BD; JMP body 131:0x635BF */
         L04 = u16(L04+1))                           /* 131:0x635AE */
    {
        L08 = 0;                                    /* 131:0x63380 */
        L06 = u16(AP()+F578_DS_UNKNOWN_9F2E);                     /* 131:0x63385, 131:0x6338B, 131:0x6338D; store 131:0x63390 */

        for (d = 0;                                 /* DI, 131:0x63393; JMP 131:0x63395 */
             s16(d) < 0x12;                         /* CMP 131:0x633A5; JL 131:0x633A8 */
             d = u16(d+1))                           /* 131:0x633A4 */
        {
            if (D8(L06+d) == 1)                     /* CMP 131:0x6339C; JNE 131:0x6339F */
                L08 = u16(L08+1);                   /* 131:0x633A1 */
        }

        L0A = UNKNOWN_FFA8(0x64);                   /* call 131:0x633AE; store 131:0x633B4 */
        L0C = 0;                                    /* 131:0x633B7 */
        for (d = 0;                                 /* DI, 131:0x633BC; JMP 131:0x633BE */
             s16(d) < 5;                            /* CMP 131:0x633D8; JL 131:0x633DB */
             d = u16(d+1))                           /* 131:0x633D7 */
        {
            L0C = u16(L0C+D16(AP()+u16(d<<1)+F578_DS_UNKNOWN_9F24));
                                                     /* read 131:0x633D0; RMW 131:0x633D4 */
        }

        if (s16(L08) > 5                            /* CMP 131:0x633DD; JLE 131:0x633E1 */
            && s16(L0C) > 0x0C)                     /* CMP 131:0x633E3; JLE 131:0x633E7 */
            L18 = 0xFFFF;                            /* 131:0x633E9 */

        if (L18 != 0)                               /* CMP 131:0x633EE; JE pass 131:0x633F2 */
            continue;                               /* JMP 131:0x633F4; still executes L04++ */

        if (s16(L08) > 5)                           /* CMP 131:0x633F7; JLE 131:0x633FB */
            L0A = 0;                                /* 131:0x633FD */
        if (s16(L0C) > 0x0C)                        /* CMP 131:0x63402; JLE 131:0x63406 */
            L0A = 0x64;                             /* 131:0x63408 */

        if (s16(L0A) < 0x4B)                        /* CMP 131:0x6340D; JGE else 131:0x63411 */
        {
            L1E = UNKNOWN_635C8(A08);               /* arg 131:0x63413; PUSH CS 131:0x63417; near CALL 131:0x63418; far-call frame; store 131:0x6341C */
            L1A = 1;                                /* 131:0x6341F */

            if (L1E == 3                            /* CMP 131:0x63424; JNE 131:0x63428 */
                && s16(D16(AP()+F578_DS_UNKNOWN_9F2C)) > 0)       /* CMP 131:0x63434; JLE 131:0x63439 */
                L1A = 0;                            /* 131:0x6343B */
            if (L1E == 4                            /* CMP 131:0x63440; JNE 131:0x63444 */
                && s16(D16(AP()+F578_DS_UNKNOWN_9F2A)) > 0)       /* CMP 131:0x63450; JLE 131:0x63455 */
                L1A = 0;                            /* 131:0x63457 */

            if (L1A == 1)                           /* CMP 131:0x6345C; JNE 131:0x63460 */
            {
                UNKNOWN_A3B11(A06, L1E);            /* 131:0x63468 */
                D16(A0E+u16(D16(cp)<<1)) = L1E;     /* count 131:0x6346F; base 131:0x63473; value 131:0x63478; write 131:0x6347B */
                D16(cp) = u16(D16(cp)+1);            /* reread 131:0x6347D; write 131:0x63480 */
            }
            /* JMP to outer increment: 131:0x63482. */
        }
        else
        {
            for (L1C = 0;                           /* 131:0x63485; JMP 131:0x6348A */
                 s16(L1C) < 0x64;                   /* CMP 131:0x635A5; JGE exit 131:0x635A9; JMP body 131:0x635AB */
                 L1C = u16(L1C+1))                  /* 131:0x635A2 */
            {
                L02 = u16(UNKNOWN_FFA8(0x12)-1);    /* call 131:0x63491; DEC16 131:0x63497; store 131:0x63498 */

                if (D8(L06+L02) != 0)              /* CMP 131:0x634A1; JE pass 131:0x634A4 */
                    continue;                       /* JMP 131:0x634A6 */

                L1A = 0;                            /* 131:0x634A9 */
                for (d = 0;                         /* DI, 131:0x634AE; JMP 131:0x634B0 */
                     s16(d) < 5 && L1A == 0;        /* CMP 131:0x634C8; JGE 131:0x634CB; CMP 131:0x634CD; JE body 131:0x634D1 */
                     d = u16(d+1))                   /* 131:0x634C7 */
                {
                    if (D16(near(0x16)+u16(d<<1)) == L02)
                                                     /* DS read 131:0x634BB; CMP 131:0x634BD; JNE 131:0x634C0 */
                        L1A = 1;                    /* 131:0x634C2 */
                }

                if (L02 == 9)                       /* CMP 131:0x634D3; JNE 131:0x634D7 */
                    L1A = 0;                        /* 131:0x634D9 */

                if (L1A == 1)                       /* CMP 131:0x634DE; JNE else 131:0x634E2 */
                {
                    if (L04 == 0                    /* CMP 131:0x634E4; JNE 131:0x634E8 */
                        && A0A == 2)                /* CMP 131:0x634EA; JNE 131:0x634EE */
                    {
                        D8(L06+L02) = 1;            /* 131:0x634F6 */
                        L1C = 0x03E8;                /* 131:0x634F9 */
                        D16(A0E+u16(D16(cp)<<1)) = u16(L02+0x64);
                                                     /* count 131:0x634FE; base 131:0x63502; value 131:0x63507; ADD 131:0x6350A; write 131:0x6350D */
                        D16(cp) = 1;                /* 131:0x6350F */
                        L18 = 0xFFFF;                /* 131:0x63513 */
                    }
                    /* JMP attempt increment: 131:0x63518. */
                }
                else
                {
                    L1A = 1;                        /* 131:0x6351B */
                    if (L02 == 9)                   /* CMP 131:0x63520; JNE 131:0x63524 */
                        L1A = 0;                    /* 131:0x63526 */

                    if (L02 == 5                    /* CMP 131:0x6352B; JNE 131:0x6352F */
                        && s16(D16(AP()+F578_DS_UNKNOWN_9F2A)) > 0)
                                                     /* CMP 131:0x6353B; JLE 131:0x63540 */
                        L1A = 0;                    /* 131:0x63542 */

                    if (L02 == 6                    /* CMP 131:0x63547; JNE 131:0x6354B */
                        && s16(D16(AP()+F578_DS_UNKNOWN_9F2C)) > 0)
                                                     /* CMP 131:0x63557; JLE 131:0x6355C */
                        L1A = 0;                    /* 131:0x6355E */

                    if (L1A == 1)                   /* CMP 131:0x63563; JNE 131:0x63567 */
                    {
                        D8(L06+L02) = 1;            /* 131:0x6356F */
                        D16(A0E+u16(D16(cp)<<1)) = u16(L02+0x64);
                                                     /* count 131:0x63572; base 131:0x63576; value 131:0x6357B; ADD 131:0x6357E; write 131:0x63581 */
                        D16(cp) = u16(D16(cp)+1);    /* reread 131:0x63583; write 131:0x63586 */

                        if (L02 == 0x0D)            /* CMP 131:0x63588; JNE 131:0x6358C */
                        {
                            UNKNOWN_a = u16(AP()+F578_DS_UNKNOWN_9EEE);
                                                     /* 131:0x6358E, 131:0x63594, 131:0x63596 */
                            D16(UNKNOWN_a) = u16(D16(UNKNOWN_a)+0x0A);
                                                     /* RMW 131:0x63598 */
                        }
                        L1C = 0x03E8;                /* 131:0x6359D */
                    }
                }
            }
        }
    }
    /* Compiler-only epilogue [131:0x635C2,131:0x635C8); RETF 131:0x635C7. */
}

/* ================= F505: conditional retort writer caller fragment =================
 * Source-shaped C-like pseudocode, not compiled. MoM 1.31 only.
 * Evidence: F505.retort-caller.evidence.md. Opaque continuation at 0x62E70.
 * SSW(d) reads live SS:[BP+d]; SSW_SET writes it. DSW/DSW_SET read/write live
 * DS words. ESB/ESW and their SET forms read/write the supplied far record and
 * offset. All address sums, word arithmetic and stores wrap to 16 bits, bytes
 * to 8 bits. S8/S16/U16 reinterpret those widths; low8/low16 truncate.
 * REC(si) performs one fresh LES from DS:UNKNOWN_REC_POINTER_OFFSET_WORD,
 * then adds low16(S16(si)*0x18) to its offset without segment normalization.
 * FAR(seg,off) keeps that exact pair. Frame slots are addressable; temporaries
 * hold instruction values. DS writes may alias the frame; no cached slots.
 * CALL_* are the named raw far operands; CALL_CS_6334B is PUSH CS + near CALL.
 * Calls retain opaque effects, with the native calling convention for held SI
 * and frame access. Argument staging below is in push order; ABI stack traffic
 * is specified by the evidence inventory. Native register residue not read by
 * this fragment or its shown calls is not assigned semantic meaning.
 */
#define UNKNOWN_REC_POINTER_OFFSET_WORD  0x9CC0 /* DS word; 131:0x62C04 */
#define UNKNOWN_REC_POINTER_SEGMENT_WORD 0x9CC2 /* DS word; 131:0x62C4A */
#define UNKNOWN_REC_WORD_0A              0x000A /* ES record offset; 131:0x62C0A */
#define UNKNOWN_REC_WORD_0C              0x000C /* ES record offset; 131:0x62C1E */
#define UNKNOWN_REC_BYTE_0E              0x000E /* ES record offset; 131:0x62C32 */
#define UNKNOWN_REC_BYTE_0F              0x000F /* address passed; 131:0x62C47 */
#define UNKNOWN_REC_BYTE_10              0x0010 /* ES record offset; 131:0x62C6A */
#define UNKNOWN_REC_WORD_12              0x0012 /* ES record offset; 131:0x62C9C */
#define UNKNOWN_DS_BASE_9F24             0x9F24 /* DS offset; 131:0x62C84 */
#define UNKNOWN_CS_DISPATCH_TABLE_100E   0x100E /* CS offset; 131:0x62CE3 */
#define UNKNOWN_OUTPUT_UNSET_WORD      0xFFFF
#define UNKNOWN_APPEND_CALL_WORD_04B0    0x04B0 /* literal argument; 131:0x62D81 */

fragment_62BF2:
    /* Prologue establishes bp, reserves 0x20 bytes, saves si and di. */
    si = SSW(+8);                                      /* 131:0x62BF2–0x62BFA */

    SSW_SET(-4, ESW(REC(si), UNKNOWN_REC_WORD_0A));    /* 131:0x62BFD–0x62C0E */
    SSW_SET(-6, ESW(REC(si), UNKNOWN_REC_WORD_0C));    /* 131:0x62C11–0x62C22 */
    SSW_SET(-8, S16(S8(ESB(REC(si),
                              UNKNOWN_REC_BYTE_0E)))); /* 131:0x62C25–0x62C37 */

    off = low16(S16(si) * 0x18
              + DSW(UNKNOWN_REC_POINTER_OFFSET_WORD)
              + UNKNOWN_REC_BYTE_0F);                 /* 131:0x62C3A–0x62C47 */
    seg = DSW(UNKNOWN_REC_POINTER_SEGMENT_WORD);       /* 131:0x62C4A */
    r = CALL_B0_04D4(0, FAR(seg, off));                /* 131:0x62C4E–0x62C57 */
    SSW_SET(-0x0A, r);                                 /* 131:0x62C5A */

    SSW_SET(-0x0C, S16(S8(ESB(REC(si),
                                  UNKNOWN_REC_BYTE_10))));
                                                        /* 131:0x62C5D–0x62C6F */
    SSW_SET(-2, 0);                                    /* 131:0x62C72 */

initial_test:
    if (S16(SSW(-2)) >= S16(SSW(-0x0C)))
        goto initial_done;                              /* 131:0x62C77, 131:0x62CB7–0x62CBD */

    /* The zero argument is staged first, then the base, then the ES word. */
    a3 = 0;                                            /* 131:0x62C79–0x62C7B */
    a2 = low16(S16(SSW(+6)) * 0x04C8
             + UNKNOWN_DS_BASE_9F24);                 /* 131:0x62C7C–0x62C87 */
    a1 = ESW(REC(si),
             low16(UNKNOWN_REC_WORD_12 + 2 * SSW(-2)));
                                                        /* 131:0x62C88–0x62C9C */
    r = CALL_398_006B(a1, a2, a3);                    /* 131:0x62CA0–0x62CA5 */
    DSW_SET(low16(SSW(+0x0A) + 2 * SSW(-2)), r);       /* 131:0x62CA8–0x62CB2 */
    SSW_SET(-2, low16(SSW(-2) + 1));                   /* 131:0x62CB4 */
    goto initial_test;                                  /* 131:0x62CB7–0x62CBD */

initial_done:
    DSW_SET(SSW(+0x14), 0);                            /* 131:0x62CBF–0x62CC2 */
    DSW_SET(SSW(+0x0C), UNKNOWN_OUTPUT_UNSET_WORD);                       /* 131:0x62CC6–0x62CC9 */

    if (S16(SSW(-8)) <= 0) goto continuation_62E70;    /* 131:0x62CCD–0x62CD3 */
    if (U16(SSW(-8)) > 6) goto continuation_62E70;     /* 131:0x62CD6–0x62CDE */

    /* CS table at UNKNOWN_CS_DISPATCH_TABLE_100E.
       Reachable indices 1–4 -> 0x62CE8; 5 -> 0x62D11;
       6 -> 0x62DC1. Index 0 has an entry but fails the first guard. */
    switch (SSW(-8)) {                                 /* 131:0x62CE1–0x62CE3, 131:0x62F2E */

    case 1: case 2: case 3: case 4:
        a2 = SSW(-8);                                  /* 131:0x62CE8 */
        a1 = SSW(+6);                                  /* 131:0x62CEB */
        r = CALL_400_002F(a1, a2);                    /* 131:0x62CEE–0x62CF4 */
        DSW_SET(SSW(+0x0C), r);                        /* 131:0x62CF5–0x62CF8 */
        if (S16(DSW(SSW(+0x0C))) < 1) {                /* 131:0x62CFA–0x62D00 */
            SSW_SET(-8, 0);                            /* 131:0x62D02 */
            DSW_SET(SSW(+0x0C), UNKNOWN_OUTPUT_UNSET_WORD);               /* 131:0x62D07–0x62D0A */
        }
        goto continuation_62E70;                       /* 131:0x62D0E */

    case 5:
        a5 = SSW(+0x16); a4 = SSW(+0x14);              /* 131:0x62D11–0x62D14 */
        a3 = 1; a2 = si; a1 = SSW(+6);                 /* 131:0x62D17–0x62D1C */
        CALL_CS_6334B(a1, a2, a3, a4, a5);            /* 131:0x62D1F–0x62D24 */
        if (S16(DSW(SSW(+0x14))) >= 1)
            goto continuation_62E70;                   /* 131:0x62D27–0x62D2F */

        if (S8(ESB(REC(si), UNKNOWN_REC_BYTE_10)) < 3) {
                                                        /* 131:0x62D32–0x62D44 */
            t = low8(ESB(REC(si), UNKNOWN_REC_BYTE_10) + 1);
                                                        /* 131:0x62D46–0x62D59 */
            ESB_SET(REC(si), UNKNOWN_REC_BYTE_10, t);  /* 131:0x62D5A–0x62D68 */
            SSW_SET(-0x0C,
                S16(S8(ESB(REC(si), UNKNOWN_REC_BYTE_10))));
                                                        /* 131:0x62D6C–0x62D7E */

            a3 = UNKNOWN_APPEND_CALL_WORD_04B0;        /* 131:0x62D81–0x62D84 */
            a2 = low16(S16(SSW(+6)) * 0x04C8
                     + UNKNOWN_DS_BASE_9F24);         /* 131:0x62D85–0x62D90 */
            a1 = 0;                                    /* 131:0x62D91–0x62D93 */
            r = CALL_398_006B(a1, a2, a3);            /* 131:0x62D94–0x62D99 */
            DSW_SET(low16(SSW(+0x0A)
                       + 2 * low16(SSW(-0x0C) - 1)), r);
                                                        /* 131:0x62D9C–0x62DA7 */
        } else {
            rec = REC(si);  /* one LES for the read-modify-write */
            ESW_SET(rec, UNKNOWN_REC_WORD_0C,
                low16(ESW(rec, UNKNOWN_REC_WORD_0C) + 0x03E8));
                                                        /* 131:0x62DAB–0x62DB8 */
        }
        goto continuation_62E70;                       /* 131:0x62DA9, 131:0x62DBE */

    case 6:
        a5 = SSW(+0x16); a4 = SSW(+0x14);              /* 131:0x62DC1–0x62DC4 */
        a3 = 2; a2 = si; a1 = SSW(+6);                 /* 131:0x62DC7–0x62DCC */
        CALL_CS_6334B(a1, a2, a3, a4, a5);            /* 131:0x62DCF–0x62DD4 */
        if (S16(DSW(SSW(+0x14))) >= 1)
            goto continuation_62E70;                   /* 131:0x62DD7–0x62DDF */

        if (S8(ESB(REC(si), UNKNOWN_REC_BYTE_10)) < 3) {
                                                        /* 131:0x62DE2–0x62DF4 */
            t = low8(ESB(REC(si), UNKNOWN_REC_BYTE_10) + 1);
                                                        /* 131:0x62DF6–0x62E09 */
            ESB_SET(REC(si), UNKNOWN_REC_BYTE_10, t);  /* 131:0x62E0A–0x62E18 */
            SSW_SET(-0x0C,
                S16(S8(ESB(REC(si), UNKNOWN_REC_BYTE_10))));
                                                        /* 131:0x62E1C–0x62E2E */

            a3 = UNKNOWN_APPEND_CALL_WORD_04B0;        /* 131:0x62E31–0x62E34 */
            a2 = low16(S16(SSW(+6)) * 0x04C8
                     + UNKNOWN_DS_BASE_9F24);         /* 131:0x62E35–0x62E40 */
            a1 = 0;                                    /* 131:0x62E41–0x62E43 */
            r = CALL_398_006B(a1, a2, a3);            /* 131:0x62E44–0x62E49 */
            DSW_SET(low16(SSW(+0x0A)
                       + 2 * low16(SSW(-0x0C) - 1)), r);
                                                        /* 131:0x62E4C–0x62E57 */
        } else {
            rec = REC(si);  /* one LES for the read-modify-write */
            ESW_SET(rec, UNKNOWN_REC_WORD_0C,
                low16(ESW(rec, UNKNOWN_REC_WORD_0C) + 0x03E8));
                                                        /* 131:0x62E5B–0x62E68 */
        }
        goto continuation_62E70;                       /* 131:0x62E59, 131:0x62E6E */
    }

continuation_62E70:
    /* Transfer beyond the supplied fragment; no return is inferred. */

/* ===========================================================================
 * F778 -- MoM 1.31 and CP 1.60 Lycanthropy routine [0xAD83C,0xADA97) (far 0420:006B, overlay 132
 * slot 15), called from case DI == 0xAD of the overland cast routine 0xB29D4 (131:0xB4107..0xB4116).
 * MoM 1.31: Method B merge, body adopted from the revised Claude derivation and checked against
 * the revised GPT derivation, which agree on every test, call path and store. CP 1.60: F448.5
 * diff pass; only the calls around the animation and the routine's first and last calls differ,
 * and every test and store stands. CoM 1: F449.5g diff pass; its bytes are CP 1.60's, at the same
 * addresses, except [0xADA71,0xADA7E), which adds two stores after XP, and 0xADA8C, a pop with
 * no push (com1: annotations). Ledgers, provenance and conditions:
 * F778.in-place-conversions.evidence.md. Opaque far calls are written
 * FUN_<resolved target>(operands in PUSH ORDER): the first operand listed is pushed first,
 * the reverse of cdecl parameter order. SI and DI surviving the callees is a condition on the
 * trace (evidence file, *Conditions*).
 * ======================================================================== */
#if (BUILD == MOM131 || BUILD == CP160 || BUILD == COM1)
#define F778_SPELL_LYCANTHROPY        0xAD   /* SPELLDAT record 173 'Lycanthropy'; 0xE1330 table entry 31 */
#define F778_PLAYER_IDX_PICKER_PATH   0      /* player index that calls the picker 0x50200 (0xAD856) */
#define F778_UNITS_TYPE_UNKNOWN_23    0x23   /* unsigned bound on _UNITS.type (0xAD8A2) */
#define F778_UA_UNKNOWN_0001          0x0001 /* unit_types.Abilities bit (0xAD8F4, also 0xA4F82); set in rows 0xA8, 0xAE */
#define F778_UM_UNKNOWN_04            0x04   /* _UNITS.mutations; set by outcome DI==2 at 0xA4EE4 */
#define F778_UM_UNKNOWN_08            0x08   /* _UNITS.mutations; set by outcome DI==0 at 0xA4EAC */
#define F778_UM_UNKNOWN_10            0x10   /* _UNITS.mutations; set by outcome DI==1 at 0xA4ED0 */
#define F778_UM_UNKNOWN_20            0x20   /* _UNITS.mutations; set at 0x735A3, 0x7366F, 0x9C341, 0xAB75F, 0xB374F */
#define F778_PICK_RESULT_ADMIT        1      /* SI value that continues to the tests and stores; 0xE1708
                                                returns it only after *[bp+0xC] = index (0xE1ADE) */
#define F778_PICKER_ARG_UNKNOWN_0     0      /* last-pushed operand of 0x50200 */
#define F778_E1330_ARG_DISPATCH       0      /* last-pushed operand: 0 = table dispatch (gate 0xE133E) */
#define F778_DS_STR_LYCANTHROPY       0x68D2 /* "Lycanthropy" */
#define F778_DS_STR_MESSAGE           0x68A0 /* "message" */
#define F778_DS_BUF_C7FC              0xC7FC
#define F778_MSG_ARG_UNKNOWN_0        0
#define F778_MSG_ARG_UNKNOWN_1        1
#define F778_MSG_ARG_UNKNOWN_96       0x96
#define F778_MSG_REFUSE_UNKNOWN_3E    0x3E   /* type < F778_UNITS_TYPE_UNKNOWN_23 */
#define F778_MSG_REFUSE_UNKNOWN_3F    0x3F   /* Abilities & F778_UA_UNKNOWN_0001 */
#define F778_MSG_REFUSE_UNKNOWN_40    0x40   /* mutations & 0x3C */
#if BUILD == COM1
#define F778_UE_HIGH_KEEP_COM1        0xD66F /* and word es:[bx+0x1A],0xD66F com1:0xADA71: clears high-word bits 0x2990,
                                                enchantments 0x00100000 Flame Blade, 0x00800000 Holy Weapon,
                                                0x01000000 Heroism, 0x08000000 Orihalcon, 0x20000000 Holy Armor
                                                (CoM 1 table 0x2D13E names) */
#define F778_UM_KEEP_COM1             0xFC   /* and byte es:[bx+0x17],0xFC com1:0xADA77: clears the weapon-quality
                                                bits 0x03 (unitcalc.c UM_WEAPON_QUALITY_MASK) */
#endif
#if BUILD == CP160 || BUILD == COM1
#define F778_BDB8_UNKNOWN_1           1      /* cmp word [0xBDB8],1 160:0xAD9A7; also tested by other spell
                                                routines in both builds (e.g. 0xB2D4E) */
extern int16_t g_BDB8;                       /* DS:0xBDB8, UNKNOWN; no direct store in CP 1.60 (1.31: 0xA07FA) */
#endif

/* g_998E: DS:0x998E, declared above. */

int16_t Cast_Lycanthropy(int16_t player_idx /* [bp+6] -> DI */)
{
    int16_t unit_idx;                         /* [bp-2] */
    int16_t pick_4, pick_6, pick_8, pick_A;   /* [bp-4]..[bp-0xA], passed to 0x50200, unread here */
    int16_t accepted;                         /* [bp-0xC] */
    int16_t result;                           /* SI */

    FUN_4A5D0();                                                          /* 131:0xAD847 0200:0020  160:= */
#if BUILD == MOM131
    FUN_07CC2(g_998E);                                                    /* 131:0xAD850 0040:0222 */
#endif                                                                    /* 160: 0xAD84C..0xAD855 is nop */

    if (player_idx == F778_PLAYER_IDX_PICKER_PATH)                        /* 131:0xAD856  160:= */
    {
        result   = F778_PICK_RESULT_ADMIT;                                /* 131:0xAD85D  160:= */
        accepted = 0;                                                     /* 131:0xAD860  160:= */
        while (result == F778_PICK_RESULT_ADMIT && accepted == 0)         /* 131:0xAD975 131:0xAD97A  160:= */
        {
            result = FUN_50200((char *)F778_DS_STR_LYCANTHROPY, &pick_A, &pick_8, &pick_6,
                               &pick_4, &unit_idx, F778_PICKER_ARG_UNKNOWN_0); /* 131:0xAD883 0230:0020, push order  160:= */
            if (result != F778_PICK_RESULT_ADMIT)                         /* 131:0xAD88D  160:= */
            {
                continue;
            }
            if (_UNITS[unit_idx].type < F778_UNITS_TYPE_UNKNOWN_23)       /* 131:0xAD8A2 unsigned, jae  160:= */
            {
                FUN_B16B3();                                              /* 131:0xAD8A9 0430:0039  160:= */
                FUN_08C3F(F778_MSG_ARG_UNKNOWN_96, F778_MSG_ARG_UNKNOWN_1, F778_MSG_REFUSE_UNKNOWN_3E,
                          (char *)F778_DS_BUF_C7FC, F778_MSG_ARG_UNKNOWN_0,
                          (char *)F778_DS_STR_MESSAGE);                   /* 131:0xAD8C5 0050:09FF, push order  160:= */
                FUN_CF636((char *)F778_DS_BUF_C7FC);                      /* 131:0xAD8D1 04A8:002F  160:= */
                continue;                                                 /* 131:0xAD8D7  160:= */
            }
            if (unit_types[(uint8_t)_UNITS[unit_idx].type].Abilities
                & F778_UA_UNKNOWN_0001)                                   /* 131:0xAD8F4  160:= */
            {
                FUN_B16B3();                                              /* 131:0xAD8FC 0430:0039  160:= */
                FUN_08C3F(F778_MSG_ARG_UNKNOWN_96, F778_MSG_ARG_UNKNOWN_1, F778_MSG_REFUSE_UNKNOWN_3F,
                          (char *)F778_DS_BUF_C7FC, F778_MSG_ARG_UNKNOWN_0,
                          (char *)F778_DS_STR_MESSAGE);                   /* 131:0xAD918 0050:09FF, push order  160:= */
                FUN_CF636((char *)F778_DS_BUF_C7FC);                      /* 131:0xAD924 04A8:002F  160:= */
                continue;                                                 /* 131:0xAD92A  160:= */
            }
            if (_UNITS[unit_idx].mutations
                & (F778_UM_UNKNOWN_04 | F778_UM_UNKNOWN_08
                   | F778_UM_UNKNOWN_10 | F778_UM_UNKNOWN_20))            /* 131:0xAD939 raw 0x3C  160:= */
            {
                FUN_B16B3();                                              /* 131:0xAD940 0430:0039  160:= */
                FUN_08C3F(F778_MSG_ARG_UNKNOWN_96, F778_MSG_ARG_UNKNOWN_1, F778_MSG_REFUSE_UNKNOWN_40,
                          (char *)F778_DS_BUF_C7FC, F778_MSG_ARG_UNKNOWN_0,
                          (char *)F778_DS_STR_MESSAGE);                   /* 131:0xAD95C 0050:09FF, push order  160:= */
                FUN_CF636((char *)F778_DS_BUF_C7FC);                      /* 131:0xAD968 04A8:002F  160:= */
                continue;                                                 /* 131:0xAD96E  160:= */
            }
            accepted = 1;                                                 /* 131:0xAD970  160:= */
        }
    }
    else
    {
        /* table entry 31 -> 0xE15EC -> 0xE1708, push order (0,0,1,0,1,&unit_idx,0,0,player) */
        result = FUN_E1330(player_idx, F778_SPELL_LYCANTHROPY, &unit_idx,
                           F778_E1330_ARG_DISPATCH);                      /* 131:0xAD991 04E0:00ED, push order  160:= */
    }

    if (result == F778_PICK_RESULT_ADMIT)                                 /* 131:0xAD99B  160:= */
    {
#if BUILD == MOM131
        if (player_idx == F778_PLAYER_IDX_PICKER_PATH                     /* 131:0xAD9A3 */
         || FUN_6D9A2((int16_t)(int8_t)_UNITS[unit_idx].wp,
                      (int16_t)(int8_t)_UNITS[unit_idx].wy,
                      (int16_t)(int8_t)_UNITS[unit_idx].wx) != 0)         /* 131:0xAD9DF 02E0:0025, push order; 131:0xAD9E7 */
#else
        /* One LES (160:0xAD9BB) serves the three coordinate reads. */
        if (player_idx == F778_PLAYER_IDX_PICKER_PATH                     /* 160:0xAD9A3, je 0xAD9A5 ->0xAD9DF */
         || (g_BDB8 == F778_BDB8_UNKNOWN_1                                /* 160:0xAD9A7, else jmp 0xADA44 at 0xAD9AE */
             && FUN_6D9A2((int16_t)(int8_t)_UNITS[unit_idx].wp,
                          (int16_t)(int8_t)_UNITS[unit_idx].wy,
                          (int16_t)(int8_t)_UNITS[unit_idx].wx) != 0))    /* 160:0xAD9D2 02E0:0025, push order; 160:0xAD9DA */
#endif
        {
#if BUILD == CP160 || BUILD == COM1
            FUN_4A5D0();                                                  /* 131:—  160:0xAD9DF 0200:0020 */
#endif
            FUN_B1D29(F778_SPELL_LYCANTHROPY);                            /* 131:0xAD9EF 0430:0052  160:= */
            FUN_B1A03(F778_SPELL_LYCANTHROPY);                            /* 131:0xAD9F9 0430:004D  160:= */
            FUN_B1D9F((int16_t)(int8_t)_UNITS[unit_idx].wp,
                      (int16_t)(int8_t)_UNITS[unit_idx].wy,
                      (int16_t)(int8_t)_UNITS[unit_idx].wx);              /* 131:0xADA37 0430:0057, push order  160:= */
            FUN_B16B3();                                                  /* 131:0xADA3F 0430:0039  160:= */
        }
        _UNITS[unit_idx].type =
            (uint8_t)_SPELL_DATA[F778_SPELL_LYCANTHROPY].field_20;        /* 131:0xADA48 131:0xADA5A (0xA8 shipped)  160:=  com1:0xADA48, 0xADA5A */
        _UNITS[unit_idx].XP    = 0;                                       /* 131:0xADA6B  160:=  com1:0xADA6B */
#if BUILD == COM1
        /* ES:BX is still the _UNITS record from com1:0xADA65; 0xADA7C..0xADA7D nop */
        *((uint16_t *)&_UNITS[unit_idx].enchantments + 1) &= F778_UE_HIGH_KEEP_COM1; /* word +0x1A, com1:0xADA71 */
        _UNITS[unit_idx].mutations &= F778_UM_KEEP_COM1;                  /* com1:0xADA77 */
        _UNITS[unit_idx].Level = 0;                                       /* com1:0xADA7E, same ES:BX, no reload */
#else
        _UNITS[unit_idx].Level = 0;                                       /* 131:0xADA7E  160:= */
#endif
    }
#if BUILD == MOM131
    FUN_07CF0(g_998E);                                                    /* 131:0xADA87 0040:0250 */
#else
    FUN_4A5D0();                                                          /* 160:0xADA87 0200:0020; 0xADA83..0xADA86 nop  com1:0xADA87 */
#endif
#if BUILD == COM1
    /* com1:0xADA8C pop cx with no matching push (1.31's push [0x998E] at 0xADA83 is nop): the
       epilogue's pops are shifted by one word. CX takes the saved DI, DI the saved SI and SI the
       local [bp-0xC]; mov sp,bp then restores SP, so the return address is intact. The caller
       0xB29D4 returns from com1:0xB4110 with DI = its own SI rather than 0xAD (its next reads of
       DI: com1:0xB4119, 0xB4130, and the tail's 0xB20D5). */
#endif
    return result;                                                        /* 131:0xADA8D  160:=  com1:0xADA8D */
}
#endif
