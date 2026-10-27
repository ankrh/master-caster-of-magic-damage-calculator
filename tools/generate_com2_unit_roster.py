"""
Generate a Markdown roster of all CoM2 units with full stats and abilities,
including spell abilities and caster numbers.
"""
import json

COM2_INPUT = "CoM2 units.json"
OUTPUT = "CoM2 unit roster.md"

# The independent thrown and breath channels the engine stores per unit.
CHANNELS = (("thrown", "Thrown"), ("fire_breath", "Fire"), ("lightning_breath", "Lightning"))


def abilities_str(u):
    """The record's own ability tokens, in its order, `Name=value` shown as `Name value`.

    Each token already holds the roster JSON's display spelling, so this transcribes it instead
    of translating it through a second table here.
    """
    parts = []
    for a in u.get("abilities", []):
        name, _, value = a.partition("=")
        if name == "Spellcaster":
            # "Healingx1" -> "Spell: Healing x1"
            spell, x, charges = value.rpartition("x")
            parts.append(f"Spell: {spell} x{charges}" if x and charges.isdigit() else f"Spell: {value}")
        else:
            parts.append(f"{name} {value}" if value else name)

    # Non-standard base block chance; calculator rosters store a delta above 30%.
    to_block = u.get("to_block")
    if to_block is not None:
        parts.append(f"Block {30 + to_block}%")

    return ", ".join(parts)


def fmt(val):
    return str(val) if val else "-"


def ranged_str(u):
    """Render the Ranged cell from the record's own token.

    `ranged_type` already holds the display spelling -- `tools/ranged_types.py` writes it for the
    modern rosters and `parse_tweaker_unit_data.py` for the DOS ones -- so this transcribes it
    instead of translating it through a second table here.
    """
    v = u.get("ranged", 0)
    if not v:
        return "-"
    t = u.get("ranged_type")
    if not t:
        raise ValueError(
            f"{u.get('name', u.get('ini_name', '?'))}: ranged={v} with no ranged_type. "
            "A record stating a ranged attack states its projectile class too."
        )
    return f"{v} ({t})"


def ammo_str(u):
    if not u.get("ranged", 0):
        return "-"
    v = u.get("ammo", 0)
    return str(v) if v else "-"


def breath_str(u):
    parts = [f"{u[k]} ({label})" for k, label in CHANNELS if u.get(k)]
    return ", ".join(parts) if parts else "-"


def tohit_str(u):
    v = u.get("to_hit", 0)
    return f"+{v}%" if v else "-"


HEADER = (
    "| Unit                           | Fig | Mel | Def | Res |  HP | ToHit "
    "| Ranged             | Ammo | Breath/Thrown    | Abilities |"
)
DIVIDER = (
    "|--------------------------------|-----|-----|-----|-----|-----|-------"
    "|--------------------|------|-----------------|-----------|"
)


def unit_row(u):
    name = u.get("name", u.get("ini_name", "?"))
    fig = fmt(u.get("figures", 0))
    mel = fmt(u.get("melee", 0))
    dfn = fmt(u.get("defense", 0))
    res = fmt(u.get("resist", 0))
    hp = fmt(u.get("hp", 0))
    th = tohit_str(u)
    rng = ranged_str(u)
    ammo = ammo_str(u)
    bth = breath_str(u)
    ab = abilities_str(u)

    return (
        f"| {name:<30} "
        f"| {fig:>3} "
        f"| {mel:>3} "
        f"| {dfn:>3} "
        f"| {res:>3} "
        f"| {hp:>3} "
        f"| {th:>5} "
        f"| {rng:<18} "
        f"| {ammo:>4} "
        f"| {bth:<15} "
        f"| {ab} |"
    )


def section(title, units):
    lines = [f"## {title}", "", HEADER, DIVIDER]
    for u in units:
        lines.append(unit_row(u))
    lines.append("")
    return "\n".join(lines)


def sort_key(u):
    if u.get("sort_order") is not None:
        return u["sort_order"]
    return u.get("cost", 0)


def main():
    com2_units_raw = json.load(open(COM2_INPUT, encoding="utf-8"))
    com2_units = list(com2_units_raw.values())

    def get_cat(cat):
        return sorted([u for u in com2_units if u.get("category") == cat], key=sort_key)

    lines = [
        "# CoM2 Unit Roster",
        "",
    ]

    # Heroes
    heroes = get_cat("Heroes")
    if heroes:
        lines.append(section("Heroes - NOTE: Incomplete data", heroes))

    # General (ships, catapult)
    general = get_cat("General")
    if general:
        lines.append(section("General", general))

    # Race categories
    RACE_CATEGORIES = [
        "Barbarian", "Gnoll", "Halfling", "High Elf", "High Men",
        "Klackon", "Lizardman", "Nomad", "Orc",
        "Beastmen", "Dark Elf", "Draconian", "Dwarf", "Troll",
    ]
    for cat in RACE_CATEGORIES:
        units = get_cat(cat)
        if units:
            lines.append(section(cat, units))

    # Summoned creatures
    SUMMON_CATEGORIES = [
        ("Life Creatures",    "Summoned — Life"),
        ("Death Creatures",   "Summoned — Death"),
        ("Chaos Creatures",   "Summoned — Chaos"),
        ("Nature Creatures",  "Summoned — Nature"),
        ("Sorcery Creatures", "Summoned — Sorcery"),
        ("Arcane Creatures",  "Summoned — Arcane"),
    ]
    for cat, title in SUMMON_CATEGORIES:
        units = get_cat(cat)
        if units:
            lines.append(section(title, units))

    out = "\n".join(lines)
    with open(OUTPUT, "w", encoding="utf-8") as f:
        f.write(out)
    print(f"Written to {OUTPUT}")


if __name__ == "__main__":
    main()
