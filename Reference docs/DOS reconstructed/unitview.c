/* ===========================================================================================
 * unitview.c -- MoM 1.31 unit statistics window: the stat rows and their icon drawers.
 *
 * F475 -- the stat rows [0x531E4,0x5342A) of the routine at 0x52AB9 (overlay 72, body
 * 0x52040..0x54649), the row drawers 0x539B1 and 0x53B82, and the icon helpers 0x544B9 and
 * 0x544FB. These are the only reads of the Gold_* / Grey_* battle-unit bytes (+0x64..+0x6C)
 * that are not read-modify-write updates. Only MoM 1.31 was examined, so each annotation
 * carries only its 131 field. Not standalone compilable C. Findings, the census, open
 * questions and ledgers: F475.gold-grey.evidence.md.
 * =========================================================================================== */

#include <stdint.h>

typedef struct s_BATTLE_UNIT {        /* stride 0x6E (F398); only the fields read here are named */
    int8_t  melee;                    /* +0x00 */
    int8_t  ranged;                   /* +0x01 */
    int8_t  ranged_type;              /* +0x02 */
    int8_t  _03[2];
    int8_t  defense;                  /* +0x05 */
    int8_t  resist;                   /* +0x06 */
    int8_t  _07[9];
    int8_t  hits;                     /* +0x10 */
    int8_t  _11[0x16];
    int8_t  Weapon_Plus1;             /* +0x27 */
    int8_t  _28[0x11];
    int8_t  front_figure_damage;      /* +0x39 */
    int8_t  _3A[0x2A];
    int8_t  Gold_Melee;               /* +0x64 */
    int8_t  Gold_Ranged;              /* +0x65 */
    int8_t  Gold_Defense;             /* +0x66 */
    int8_t  Gold_Resist;              /* +0x67 */
    int8_t  Gold_Hits;                /* +0x68 */
    int8_t  Grey_Melee;               /* +0x69 */
    int8_t  Grey_Ranged;              /* +0x6A */
    int8_t  Grey_Defense;             /* +0x6B */
    int8_t  Grey_Resist;              /* +0x6C */
    int8_t  _6D;                      /* +0x6D, not read */
} BATTLE_UNIT;                        /* every read here is cbw-extended */

extern BATTLE_UNIT far *g_view_unit;  /* DS:0x9226/0x9228; set only at 0xD57FB/0xD57FF */
extern int16_t g_C1E8;                /* x origin; = the routine's [bp+6], stored at 0x52AC7 */
extern int16_t g_C1E6;                /* y origin; = the routine's [bp+8], stored at 0x52ACD */
extern uint16_t g_97DA[];             /* DS:0x97DA picture words, [bx-0x6826] (0x53A4C) */
extern uint16_t g_97BC[];             /* DS:0x97BC picture words, [bx-0x6844] (0x53A41); the
                                         table the Gold_* count selects */

/* Resident far routines, not reconstructed (evidence, *Callees*). */
void far Print_0088_0723(int16_t x, int16_t y, int16_t ds_string);        /* file 0x0CC63 */
void far Draw_Picture_00F0_07F3(int16_t x, int16_t y, uint16_t picture);   /* file 0x13913 */
void far Rect_Effect_0070_080D(int16_t x1, int16_t y1, int16_t x2, int16_t y2,
                               int16_t mode);                            /* file 0x0B89D */

#define RAT_NONE                        (-1)  /* raw 0xFF; cmp es:[bx+2],0xFF at 0x53281 */
#define RANGED_TYPE_GROUP_DIVISOR        10   /* raw 0x0A; 0x53294 */
#define RANGED_TYPE_GROUP_UNKNOWN_1       1   /* 0x5329A */
#define RANGED_TYPE_GROUP_UNKNOWN_2       2   /* 0x532AE */
#define RANGED_TYPE_GROUP_UNKNOWN_3       3   /* 0x532C2 */

#define STAT_ICONS_PER_ROW                15  /* raw 0x0F; 0x53216 */
#define STAT_ICONS_PER_ROW_MODE_0         10  /* raw 0x0A; 0x5321F */
#define STAT_VIEW_MODE_0                  0   /* routine argument [bp+0xA] (di), 0x5321B */

#define STAT_LABEL_X                    0x08  /* 0x531F5 */
#define STAT_ICONS_X                    0x31  /* 0x53254 */
#define STAT_ROW_Y_MELEE                0x2F  /* 0x531EB */
#define STAT_ROW_Y_RANGED               0x3A  /* 0x53267 */
#define STAT_ROW_Y_DEFENSE              0x44  /* 0x53320 */
#define STAT_ROW_Y_RESIST               0x4F  /* 0x5337B */
#define STAT_ROW_Y_HITS                 0x5A  /* 0x533D6 */

#define DS_STR_UNKNOWN_3448           0x3448  /* melee row label; text not read */
#define DS_STR_UNKNOWN_344E           0x344E  /* ranged row label */
#define DS_STR_UNKNOWN_3454           0x3454  /* defense row label */
#define DS_STR_UNKNOWN_345A           0x345A  /* resist row label */
#define DS_STR_UNKNOWN_3461           0x3461  /* hits row label */

/* indices into g_97DA[] / g_97BC[]; picture content not established */
#define STAT_ICON_UNKNOWN_0     0     /* 0x544EC, 0x544F4 */
#define STAT_ICON_UNKNOWN_1     1     /* 0x5452A */
#define STAT_ICON_UNKNOWN_2     2     /* 0x544E0 */
#define STAT_ICON_UNKNOWN_3     3     /* 0x544DA */
#define STAT_ICON_UNKNOWN_4     4     /* 0x544E6 */
#define STAT_ICON_UNKNOWN_5     5     /* 0x5453C */
#define STAT_ICON_UNKNOWN_6     6     /* 0x54536 */
#define STAT_ICON_UNKNOWN_7     7     /* 0x54530 */
#define STAT_ICON_UNKNOWN_8     8     /* 0x54524 */
#define STAT_ICON_DEFENSE_ROW   9     /* 0x53357 */
#define STAT_ICON_HITS_ROW      10    /* raw 0x0A; 0x5340D */
#define STAT_ICON_RESIST_ROW    14    /* raw 0x0E; 0x533B2 */

#define WEAPON_PLUS1_UNKNOWN_2  2     /* 0x544C9 */
#define WEAPON_PLUS1_UNKNOWN_3  3     /* 0x544CE */
#define WEAPON_PLUS1_UNKNOWN_4  4     /* 0x544D3 */

/* ranged_type case keys: the 17-word table at 0x54547 */
#define RAT_UNKNOWN_0A  0x0A
#define RAT_UNKNOWN_0B  0x0B
#define RAT_UNKNOWN_15  0x15
#define RAT_UNKNOWN_16  0x16
#define RAT_UNKNOWN_1E  0x1E
#define RAT_UNKNOWN_1F  0x1F
#define RAT_UNKNOWN_20  0x20
#define RAT_UNKNOWN_21  0x21
#define RAT_UNKNOWN_22  0x22
#define RAT_UNKNOWN_23  0x23
#define RAT_UNKNOWN_24  0x24
#define RAT_UNKNOWN_25  0x25
#define RAT_UNKNOWN_26  0x26
#define RAT_UNKNOWN_64  0x64
#define RAT_UNKNOWN_65  0x65
#define RAT_UNKNOWN_66  0x66
#define RAT_UNKNOWN_67  0x67

#define ICON_STEP_X             10    /* 0x53A7E */
#define ICON_GROUP              5     /* 0x53A84 */
#define ICON_GROUP_GAP          2     /* 0x53A8E */
#define SECOND_ROW_DX           3     /* 0x53A9A */
#define SECOND_ROW_DY           2     /* 0x53AA2 */
#define ICON_WIDTH_MINUS_1      8     /* 0x53A6E */
#define ICON_HEIGHT_MINUS_1     7     /* 0x53A68 */
#define RECT_EFFECT_UNKNOWN_3   3     /* fifth argument of 0x70:0x80D; 0x53A61 */

void far Weapon_Icon_Index_544B9(int16_t weapon_plus1, int16_t *icon);
void far Ranged_Icon_Index_544FB(int16_t ranged_type, int16_t *icon);
int16_t far Draw_Stat_Icon_Row_539B1(int16_t x, int16_t y, int16_t icon, int16_t value,
                                     int16_t per_row, int16_t gold, int16_t grey);
int16_t far Draw_Hits_Icon_Row_53B82(int16_t x, int16_t y, int16_t icon, int16_t hits,
                                     int16_t damage, int16_t per_row, int16_t gold);

/* ---- [0x531E4,0x5342A) of the routine at 0x52AB9 --------------------------------------------
 * In scope: mode = di = argument [bp+0xA] (0x52AC1); col = si, 4 when mode == 0 (0x52C46) and 0
 * otherwise (0x52BF1); icon = [bp-6]; per_row = [bp-0x28]. Reached when [bp-0x18] is 1 or 2
 * (0x52CE7..0x52CFE). */
static void Unit_Stats_Window_Stat_Rows(int16_t mode, int16_t col)
{
    int16_t icon;
    int16_t per_row;

    Print_0088_0723(col + g_C1E8 + STAT_LABEL_X, g_C1E6 + STAT_ROW_Y_MELEE,
                    DS_STR_UNKNOWN_3448);            /* 131:0x531E4, call 131:0x531F9 */
    Weapon_Icon_Index_544B9(g_view_unit->Weapon_Plus1, &icon);         /* 131:0x53201, call 131:0x53211 */
    per_row = STAT_ICONS_PER_ROW;                                      /* 131:0x53216 */
    if (mode == STAT_VIEW_MODE_0)                                      /* 131:0x5321B */
        per_row = STAT_ICONS_PER_ROW_MODE_0;                           /* 131:0x5321F */
    Draw_Stat_Icon_Row_539B1(col + g_C1E8 + STAT_ICONS_X, g_C1E6 + STAT_ROW_Y_MELEE,
                             icon, g_view_unit->melee, per_row,
                             g_view_unit->Gold_Melee,                  /* 131:0x53232 */
                             g_view_unit->Grey_Melee);   /* 131:0x53228, call 131:0x5325A */

    Print_0088_0723(col + g_C1E8 + STAT_LABEL_X, g_C1E6 + STAT_ROW_Y_RANGED,
                    DS_STR_UNKNOWN_344E);            /* 131:0x53260, call 131:0x53275 */
    if (g_view_unit->ranged_type != RAT_NONE) {                        /* 131:0x5327D */
        if (   g_view_unit->ranged_type / RANGED_TYPE_GROUP_DIVISOR
                   == RANGED_TYPE_GROUP_UNKNOWN_1    /* 131:0x5328B, je 131:0x5329D */
            || g_view_unit->ranged_type / RANGED_TYPE_GROUP_DIVISOR
                   == RANGED_TYPE_GROUP_UNKNOWN_2    /* 131:0x5329F, je 131:0x532B1 */
            || g_view_unit->ranged_type / RANGED_TYPE_GROUP_DIVISOR
                   == RANGED_TYPE_GROUP_UNKNOWN_3) { /* 131:0x532B3, jne 131:0x532C5 */
            Ranged_Icon_Index_544FB(g_view_unit->ranged_type, &icon);  /* 131:0x532C7, call 131:0x532D7 */
            Draw_Stat_Icon_Row_539B1(col + g_C1E8 + STAT_ICONS_X, g_C1E6 + STAT_ROW_Y_RANGED,
                                     icon, g_view_unit->ranged, per_row,
                                     g_view_unit->Gold_Ranged,         /* 131:0x532EA */
                                     g_view_unit->Grey_Ranged);  /* 131:0x532E0, call 131:0x53313 */
        }
    }

    Print_0088_0723(col + g_C1E8 + STAT_LABEL_X, g_C1E6 + STAT_ROW_Y_DEFENSE,
                    DS_STR_UNKNOWN_3454);            /* 131:0x53319, call 131:0x5332E */
    Draw_Stat_Icon_Row_539B1(col + g_C1E8 + STAT_ICONS_X, g_C1E6 + STAT_ROW_Y_DEFENSE,
                             STAT_ICON_DEFENSE_ROW, g_view_unit->defense, per_row,
                             g_view_unit->Gold_Defense,                /* 131:0x53344 */
                             g_view_unit->Grey_Defense); /* 131:0x5333A, call 131:0x5336E */

    Print_0088_0723(col + g_C1E8 + STAT_LABEL_X, g_C1E6 + STAT_ROW_Y_RESIST,
                    DS_STR_UNKNOWN_345A);            /* 131:0x53374, call 131:0x53389 */
    Draw_Stat_Icon_Row_539B1(col + g_C1E8 + STAT_ICONS_X, g_C1E6 + STAT_ROW_Y_RESIST,
                             STAT_ICON_RESIST_ROW, g_view_unit->resist, per_row,
                             g_view_unit->Gold_Resist,                 /* 131:0x5339F */
                             g_view_unit->Grey_Resist);  /* 131:0x53395, call 131:0x533C9 */

    Print_0088_0723(col + g_C1E8 + STAT_LABEL_X, g_C1E6 + STAT_ROW_Y_HITS,
                    DS_STR_UNKNOWN_3461);            /* 131:0x533CF, call 131:0x533E4 */
    Draw_Hits_Icon_Row_53B82(col + g_C1E8 + STAT_ICONS_X, g_C1E6 + STAT_ROW_Y_HITS,
                             STAT_ICON_HITS_ROW, g_view_unit->hits,
                             g_view_unit->front_figure_damage, per_row,
                             g_view_unit->Gold_Hits);                  /* 131:0x533F0 */
                                                                       /* call 131:0x53424 */
}

/* ---- 0x539B1: one row of icons for melee, ranged, defense or resist -------------------------
 * The last `gold` of the `value + grey` positions use g_97BC, and the last `grey` get the
 * rectangle effect. No store leaves the frame. */
int16_t far Draw_Stat_Icon_Row_539B1(int16_t x, int16_t y, int16_t icon, int16_t value,
                                     int16_t per_row, int16_t gold, int16_t grey)
{
    int16_t count, second, xx, yy, i;

    count = value + grey;                                              /* 131:0x539B9 */
    if (count < 1)                                                     /* 131:0x539C2 */
        return 0;                                                      /* 131:0x539C8 */
    if (per_row * 2 < count) {                                         /* 131:0x539CD */
        if (per_row * 2 < value) {                                     /* 131:0x539D7 */
            count = per_row * 2;                                       /* 131:0x539E1 */
            grey = 0;                                                  /* 131:0x539E9 */
        } else {
            grey = per_row * 2 - value;                                /* 131:0x539F0 */
            count = value + grey;                                      /* 131:0x539FB */
        }
    }
    gold = count - gold;       /* first position drawn from g_97BC        131:0x53A04 */
    grey = count - grey;       /* first position given the effect         131:0x53A0D */
    xx = x;                                                            /* 131:0x53A16 */
    yy = y;                                                            /* 131:0x53A19 */
    if (count > per_row) {                                             /* 131:0x53A1F */
        second = count - per_row;                                      /* 131:0x53A2A */
        for (i = 0; i < per_row; i++) {                /* 131:0x53A33, test 0x53A92 */
            Draw_Picture_00F0_07F3(xx, yy,
                (i >= gold) ? g_97BC[icon] : g_97DA[icon]);            /* 131:0x53A37, call 131:0x53A54 */
            if (i >= grey)                                             /* 131:0x53A5C */
                Rect_Effect_0070_080D(xx, yy, xx + ICON_WIDTH_MINUS_1, yy + ICON_HEIGHT_MINUS_1,
                                      RECT_EFFECT_UNKNOWN_3);          /* 131:0x53A61, call 131:0x53A76 */
            xx += ICON_STEP_X;                                         /* 131:0x53A7E */
            if ((i + 1) % ICON_GROUP == 0)                             /* 131:0x53A81 */
                xx += ICON_GROUP_GAP;                                  /* 131:0x53A8E */
        }
        xx = x + SECOND_ROW_DX;                                        /* 131:0x53A97 */
        yy = y + SECOND_ROW_DY;                                        /* 131:0x53A9F */
        for (i = 0; i < second; i++) {                 /* 131:0x53AA8, test 0x53B11 */
            Draw_Picture_00F0_07F3(xx, yy,
                (i + per_row >= gold) ? g_97BC[icon] : g_97DA[icon]);  /* 131:0x53AAC, call 131:0x53ACE */
            if (i + per_row >= grey)                                   /* 131:0x53AD6 */
                Rect_Effect_0070_080D(xx, yy, xx + ICON_WIDTH_MINUS_1, yy + ICON_HEIGHT_MINUS_1,
                                      RECT_EFFECT_UNKNOWN_3);          /* 131:0x53AE0, call 131:0x53AF5 */
            xx += ICON_STEP_X;                                         /* 131:0x53AFD */
            if ((i + 1) % ICON_GROUP == 0)                             /* 131:0x53B00 */
                xx += ICON_GROUP_GAP;                                  /* 131:0x53B0D */
        }
    } else {
        for (i = 0; i < count; i++) {                  /* 131:0x53B18, test 0x53B77 */
            Draw_Picture_00F0_07F3(xx, yy,
                (i >= gold) ? g_97BC[icon] : g_97DA[icon]);            /* 131:0x53B1C, call 131:0x53B39 */
            if (i >= grey)                                             /* 131:0x53B41 */
                Rect_Effect_0070_080D(xx, yy, xx + ICON_WIDTH_MINUS_1, yy + ICON_HEIGHT_MINUS_1,
                                      RECT_EFFECT_UNKNOWN_3);          /* 131:0x53B46, call 131:0x53B5B */
            xx += ICON_STEP_X;                                         /* 131:0x53B63 */
            if ((i + 1) % ICON_GROUP == 0)                             /* 131:0x53B66 */
                xx += ICON_GROUP_GAP;                                  /* 131:0x53B73 */
        }
    }
    /* AX is not set on these paths; E1 discards the result.  epilogue 131:0x53B7C */
}

/* ---- 0x53B82: the hits row. Gold_Hits selects the picture table; front_figure_damage, not a
 * Grey_ byte, decides the effect. ------------------------------------------------------------ */
int16_t far Draw_Hits_Icon_Row_53B82(int16_t x, int16_t y, int16_t icon, int16_t hits,
                                     int16_t damage, int16_t per_row, int16_t gold)
{
    int16_t first, second, undamaged, xx, yy, i;

    gold = hits - gold;                     /* before the clamp       131:0x53B8A */
    if (hits < 1)                                                      /* 131:0x53B93 */
        return 0;                                                      /* 131:0x53B99 */
    if (per_row * 2 < hits)                                            /* 131:0x53B9E */
        hits = per_row * 2;                                            /* 131:0x53BA8 */
    xx = x;                                                            /* 131:0x53BB0 */
    yy = y;                                                            /* 131:0x53BB3 */
    if (hits > per_row) {                                              /* 131:0x53BB9 */
        first = per_row;                                               /* 131:0x53BC4 */
        second = hits - per_row;                                       /* 131:0x53BCA */
        if (damage < second) {                                         /* 131:0x53BD3 */
            for (i = 0; i < per_row; i++) {            /* 131:0x53BDE, test 0x53C1B */
                Draw_Picture_00F0_07F3(xx, yy,
                    (i >= gold) ? g_97BC[icon] : g_97DA[icon]);        /* 131:0x53BE2, call 131:0x53BFF */
                xx += ICON_STEP_X;                                     /* 131:0x53C07 */
                if ((i + 1) % ICON_GROUP == 0)                         /* 131:0x53C0A */
                    xx += ICON_GROUP_GAP;                              /* 131:0x53C17 */
            }
            xx = x + SECOND_ROW_DX;                                    /* 131:0x53C20 */
            yy = y + SECOND_ROW_DY;                                    /* 131:0x53C28 */
            undamaged = second - damage;                               /* 131:0x53C31 */
            for (i = 0; i < second; i++) {             /* 131:0x53C3A, test 0x53C9E */
                Draw_Picture_00F0_07F3(xx, yy,
                    (gold - per_row > i) ? g_97DA[icon] : g_97BC[icon]); /* 131:0x53C3E, call 131:0x53C60 */
                if (i >= undamaged)                                    /* 131:0x53C68 */
                    Rect_Effect_0070_080D(xx, yy, xx + ICON_WIDTH_MINUS_1,
                                          yy + ICON_HEIGHT_MINUS_1,
                                          RECT_EFFECT_UNKNOWN_3);      /* 131:0x53C6D, call 131:0x53C82 */
                xx += ICON_STEP_X;                                     /* 131:0x53C8A */
                if ((i + 1) % ICON_GROUP == 0)                         /* 131:0x53C8D */
                    xx += ICON_GROUP_GAP;                              /* 131:0x53C9A */
            }
        } else {
            for (i = 0; i < second; i++) {             /* 131:0x53CA6, test 0x53D05 */
                Draw_Picture_00F0_07F3(xx, yy,
                    (gold - per_row > i) ? g_97DA[icon] : g_97BC[icon]); /* 131:0x53CAA, call 131:0x53CCC */
                Rect_Effect_0070_080D(xx, yy, xx + ICON_WIDTH_MINUS_1, yy + ICON_HEIGHT_MINUS_1,
                                      RECT_EFFECT_UNKNOWN_3);          /* 131:0x53CD4, call 131:0x53CE9 */
                xx += ICON_STEP_X;                                     /* 131:0x53CF1 */
                if ((i + 1) % ICON_GROUP == 0)                         /* 131:0x53CF4 */
                    xx += ICON_GROUP_GAP;                              /* 131:0x53D01 */
            }
            xx = x + SECOND_ROW_DX;                                    /* 131:0x53D0A */
            yy = y + SECOND_ROW_DY;                                    /* 131:0x53D12 */
            undamaged = first - (damage - second);                     /* 131:0x53D1B */
            for (i = 0; i < first; i++) {              /* 131:0x53D29, test 0x53D88 */
                Draw_Picture_00F0_07F3(xx, yy,
                    (i >= gold) ? g_97BC[icon] : g_97DA[icon]);        /* 131:0x53D2D, call 131:0x53D4A */
                if (i >= undamaged)                                    /* 131:0x53D52 */
                    Rect_Effect_0070_080D(xx, yy, xx + ICON_WIDTH_MINUS_1,
                                          yy + ICON_HEIGHT_MINUS_1,
                                          RECT_EFFECT_UNKNOWN_3);      /* 131:0x53D57, call 131:0x53D6C */
                xx += ICON_STEP_X;                                     /* 131:0x53D74 */
                if ((i + 1) % ICON_GROUP == 0)                         /* 131:0x53D77 */
                    xx += ICON_GROUP_GAP;                              /* 131:0x53D84 */
            }
        }
    } else {
        undamaged = hits - damage;                                     /* 131:0x53D8F */
        for (i = 0; i < hits; i++) {                   /* 131:0x53D98, test 0x53DF7 */
            Draw_Picture_00F0_07F3(xx, yy,
                (i >= gold) ? g_97BC[icon] : g_97DA[icon]);            /* 131:0x53D9C, call 131:0x53DB9 */
            if (i >= undamaged)                                        /* 131:0x53DC1 */
                Rect_Effect_0070_080D(xx, yy, xx + ICON_WIDTH_MINUS_1, yy + ICON_HEIGHT_MINUS_1,
                                      RECT_EFFECT_UNKNOWN_3);          /* 131:0x53DC6, call 131:0x53DDB */
            xx += ICON_STEP_X;                                         /* 131:0x53DE3 */
            if ((i + 1) % ICON_GROUP == 0)                             /* 131:0x53DE6 */
                xx += ICON_GROUP_GAP;                                  /* 131:0x53DF3 */
        }
    }
    /* AX is not set on these paths.  epilogue 131:0x53DFC */
}

/* ---- 0x544B9: Weapon_Plus1 to icon index; *icon is a near pointer (DS:[si]) into the caller's
 * frame ------------------------------------------------------------------------------------- */
void far Weapon_Icon_Index_544B9(int16_t weapon_plus1, int16_t *icon)
{
    if (weapon_plus1 > 0) {                                            /* 131:0x544C0 */
        switch (weapon_plus1) {                                        /* 131:0x544C7 */
        case WEAPON_PLUS1_UNKNOWN_2: *icon = STAT_ICON_UNKNOWN_3; break; /* 131:0x544DA */
        case WEAPON_PLUS1_UNKNOWN_3: *icon = STAT_ICON_UNKNOWN_2; break; /* 131:0x544E0 */
        case WEAPON_PLUS1_UNKNOWN_4: *icon = STAT_ICON_UNKNOWN_4; break; /* 131:0x544E6 */
        default:                     *icon = STAT_ICON_UNKNOWN_0; break; /* 131:0x544EC */
        }
    } else {
        *icon = STAT_ICON_UNKNOWN_0;                                   /* 131:0x544F4 */
    }
}

/* ---- 0x544FB: ranged_type to icon index; a Borland table switch over 17 keys at 0x54547 with
 * targets at 0x54569 ------------------------------------------------------------------------ */
void far Ranged_Icon_Index_544FB(int16_t ranged_type, int16_t *icon)
{
    switch (ranged_type) {   /* key search 131:0x54505, loop 131:0x54517, jmp cs:[bx+0x22] */
    case RAT_UNKNOWN_64:
        *icon = STAT_ICON_UNKNOWN_8; break;                            /* 131:0x54524 */
    case RAT_UNKNOWN_1E: case RAT_UNKNOWN_1F: case RAT_UNKNOWN_20: case RAT_UNKNOWN_21:
    case RAT_UNKNOWN_22: case RAT_UNKNOWN_23: case RAT_UNKNOWN_24: case RAT_UNKNOWN_25:
    case RAT_UNKNOWN_26:
        *icon = STAT_ICON_UNKNOWN_1; break;                            /* 131:0x5452A */
    case RAT_UNKNOWN_65: case RAT_UNKNOWN_66: case RAT_UNKNOWN_67:
        *icon = STAT_ICON_UNKNOWN_7; break;                            /* 131:0x54530 */
    case RAT_UNKNOWN_0A: case RAT_UNKNOWN_0B: case RAT_UNKNOWN_15: case RAT_UNKNOWN_16:
        *icon = STAT_ICON_UNKNOWN_6; break;                            /* 131:0x54536 */
    default:
        *icon = STAT_ICON_UNKNOWN_5; break;                            /* 131:0x5453C */
    }
}
