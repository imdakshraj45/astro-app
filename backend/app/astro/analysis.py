"""Deep Vedic analysis: dignities, panchanga, yogas, aspects, bhavas, ashtakavarga."""
from __future__ import annotations

from datetime import datetime
from typing import Optional

from .constants import (
    COMBUSTION_ORB,
    DEBILITATION,
    EXALTATION,
    HOUSE_SIGNIFICATIONS,
    KARANA_FIXED,
    KARANA_MOVABLE,
    MOOLATRIKONA,
    NATURAL_BENEFICS,
    NATURAL_ENEMIES,
    NATURAL_FRIENDS,
    NATURAL_KARAKAS,
    NATURAL_MALEFICS,
    OWN_SIGNS,
    PANCHANGA_YOGAS,
    SIGN_LORDS,
    SIGNS,
    SPECIAL_ASPECTS,
    TITHI_NAMES,
    WEEKDAY_LORDS,
    WEEKDAY_NAMES,
)
from .ephemeris import BirthChart, PlanetPosition, _nakshatra_from_longitude

# Planets that receive dignity/relationship analysis (nodes handled lightly).
_DIGNITY_PLANETS = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn"]


def _angular_sep(a: float, b: float) -> float:
    d = abs(a - b) % 360.0
    return min(d, 360.0 - d)


# ---------------------------------------------------------------------------
# 1. Planetary dignity & state (avastha-lite)
# ---------------------------------------------------------------------------

def _relationship(planet: str, sign_index: int) -> str:
    """Return dignity/relationship of planet in a sign."""
    if planet in EXALTATION and EXALTATION[planet][0] == sign_index:
        return "Exalted"
    if planet in DEBILITATION and DEBILITATION[planet][0] == sign_index:
        return "Debilitated"
    if planet in MOOLATRIKONA and MOOLATRIKONA[planet][0] == sign_index:
        return "Moolatrikona"
    if sign_index in OWN_SIGNS.get(planet, []):
        return "Own Sign"
    lord = SIGN_LORDS[sign_index]
    if lord == planet:
        return "Own Sign"
    if lord in NATURAL_FRIENDS.get(planet, set()):
        return "Friendly Sign"
    if lord in NATURAL_ENEMIES.get(planet, set()):
        return "Enemy Sign"
    return "Neutral Sign"


def analyze_dignities(chart: BirthChart) -> list[dict]:
    sun = next(p for p in chart.planets if p.name == "Sun")
    out: list[dict] = []
    for p in chart.planets:
        rel = _relationship(p.name, p.sign_index)
        combust = False
        if p.name in COMBUSTION_ORB:
            combust = _angular_sep(p.longitude, sun.longitude) <= COMBUSTION_ORB[p.name]
        nature = "Benefic" if p.name in NATURAL_BENEFICS else "Malefic"
        # Mercury/Moon nature is contextual, but keep the natural classification.
        out.append(
            {
                "planet": p.name,
                "sign": p.sign,
                "house": p.house,
                "degree": round(p.degree_in_sign, 2),
                "dignity": rel,
                "retrograde": p.retrograde,
                "combust": combust,
                "nature": nature,
                "karaka": NATURAL_KARAKAS.get(p.name, ""),
            }
        )
    return out


# ---------------------------------------------------------------------------
# 2. Panchanga (five limbs of the day)
# ---------------------------------------------------------------------------

def compute_panchanga(chart: BirthChart, local_dt: datetime) -> dict:
    sun = next(p for p in chart.planets if p.name == "Sun")
    moon = next(p for p in chart.planets if p.name == "Moon")
    return panchanga_from_longitudes(sun.longitude, moon.longitude, local_dt)


def panchanga_from_longitudes(sun_lon: float, moon_lon: float, local_dt: datetime) -> dict:
    """Panchanga from sidereal Sun/Moon longitudes (shared by the Lahiri and KP charts)."""
    diff = (moon_lon - sun_lon) % 360.0

    # Tithi: 12° increments.
    tithi_idx = int(diff // 12.0)
    tithi = TITHI_NAMES[tithi_idx % 30]
    paksha = "Shukla (waxing)" if tithi_idx < 15 else "Krishna (waning)"

    # Karana: half-tithi (6°). 60 karanas per lunar month.
    karana_idx = int(diff // 6.0)
    if karana_idx == 0:
        karana = KARANA_FIXED[3]  # Kimstughna
    elif karana_idx >= 57:
        karana = KARANA_FIXED[(karana_idx - 57)]  # Shakuni, Chatushpada, Naga
    else:
        karana = KARANA_MOVABLE[(karana_idx - 1) % 7]

    # Nithya Yoga: (Sun + Moon) longitude / 13°20'.
    yoga_sum = (sun_lon + moon_lon) % 360.0
    yoga_idx = int(yoga_sum // (360.0 / 27.0)) % 27
    yoga = PANCHANGA_YOGAS[yoga_idx]

    # Vara (weekday) — Python weekday(): Monday=0.
    wd = local_dt.weekday()
    vara = WEEKDAY_NAMES[wd]
    vara_lord = WEEKDAY_LORDS[wd]

    nakshatra, _, _, nakshatra_lord = _nakshatra_from_longitude(moon_lon)

    return {
        "tithi": tithi,
        "paksha": paksha,
        "vara": vara,
        "vara_lord": vara_lord,
        "nakshatra": nakshatra,
        "nakshatra_lord": nakshatra_lord,
        "yoga": yoga,
        "karana": karana,
    }


# ---------------------------------------------------------------------------
# 3. Aspects (Drishti)
# ---------------------------------------------------------------------------

def compute_aspects(chart: BirthChart) -> list[dict]:
    """Which planet aspects which house (whole-sign graha drishti)."""
    results: list[dict] = []
    for p in chart.planets:
        houses = set()
        # 7th aspect (opposite) for all.
        houses.add(((p.house - 1 + 6) % 12) + 1)
        for extra in SPECIAL_ASPECTS.get(p.name, []):
            houses.add(((p.house - 1 + extra - 1) % 12) + 1)
        results.append(
            {
                "planet": p.name,
                "from_house": p.house,
                "aspects_houses": sorted(houses),
            }
        )
    return results


# ---------------------------------------------------------------------------
# 4. Bhava (house) analysis — house lords and their placement
# ---------------------------------------------------------------------------

def analyze_houses(chart: BirthChart) -> list[dict]:
    asc = chart.ascendant_sign_index
    planet_by_house: dict[int, list[str]] = {}
    for p in chart.planets:
        planet_by_house.setdefault(p.house, []).append(p.name)

    planet_house = {p.name: p.house for p in chart.planets}

    out: list[dict] = []
    for h in range(1, 13):
        sign_idx = (asc + h - 1) % 12
        lord = SIGN_LORDS[sign_idx]
        out.append(
            {
                "house": h,
                "sign": SIGNS[sign_idx],
                "lord": lord,
                "lord_placed_in_house": planet_house.get(lord),
                "occupants": planet_by_house.get(h, []),
                "significations": HOUSE_SIGNIFICATIONS[h],
            }
        )
    return out


# ---------------------------------------------------------------------------
# 5. Yogas (planetary combinations)
# ---------------------------------------------------------------------------

_KENDRAS = {1, 4, 7, 10}
_TRIKONAS = {1, 5, 9}


def detect_yogas(chart: BirthChart) -> list[dict]:
    yogas: list[dict] = []
    by_name = {p.name: p for p in chart.planets}
    asc = chart.ascendant_sign_index

    def dignity(p: PlanetPosition) -> str:
        return _relationship(p.name, p.sign_index)

    # --- Pancha Mahapurusha Yogas: Mars/Mercury/Jupiter/Venus/Saturn in own/exalt in a kendra.
    mahapurusha = {
        "Mars": "Ruchaka", "Mercury": "Bhadra", "Jupiter": "Hamsa",
        "Venus": "Malavya", "Saturn": "Sasa",
    }
    for planet, yname in mahapurusha.items():
        p = by_name[planet]
        if p.house in _KENDRAS and dignity(p) in ("Own Sign", "Exalted", "Moolatrikona"):
            yogas.append({
                "name": f"{yname} Yoga (Pancha Mahapurusha)",
                "planets": [planet],
                "description": f"{planet} {dignity(p).lower()} in a kendra — confers leadership, strong character and success.",
            })

    # --- Gaja Kesari Yoga: Jupiter in kendra from Moon.
    moon = by_name["Moon"]
    jup = by_name["Jupiter"]
    rel_house = ((jup.sign_index - moon.sign_index) % 12) + 1
    if rel_house in _KENDRAS:
        yogas.append({
            "name": "Gaja Kesari Yoga",
            "planets": ["Jupiter", "Moon"],
            "description": "Jupiter in a kendra from the Moon — grants intelligence, respect, fame and prosperity.",
        })

    # --- Budha-Aditya Yoga: Sun + Mercury in same sign.
    sun = by_name["Sun"]
    mer = by_name["Mercury"]
    if sun.sign_index == mer.sign_index:
        yogas.append({
            "name": "Budha-Aditya Yoga",
            "planets": ["Sun", "Mercury"],
            "description": "Sun and Mercury conjunct — sharp intellect, communication skills and administrative ability.",
        })

    # --- Chandra-Mangala Yoga: Moon + Mars conjunct.
    mars = by_name["Mars"]
    if moon.sign_index == mars.sign_index:
        yogas.append({
            "name": "Chandra-Mangala Yoga",
            "planets": ["Moon", "Mars"],
            "description": "Moon and Mars together — drive to earn wealth, entrepreneurial energy.",
        })

    # --- Neecha Bhanga: a debilitated planet whose debilitation is cancelled.
    for p in chart.planets:
        if dignity(p) == "Debilitated":
            deb_lord = SIGN_LORDS[p.sign_index]
            lord_planet = by_name.get(deb_lord)
            exalt_lord_sign = EXALTATION.get(p.name, (None,))[0]
            cancels = False
            # If dispositor is in a kendra from Lagna or Moon.
            if lord_planet and (lord_planet.house in _KENDRAS):
                cancels = True
            # If the lord of exaltation sign is in a kendra.
            if exalt_lord_sign is not None:
                exalt_lord = SIGN_LORDS[exalt_lord_sign]
                elp = by_name.get(exalt_lord)
                if elp and elp.house in _KENDRAS:
                    cancels = True
            if cancels:
                yogas.append({
                    "name": f"Neecha Bhanga Raja Yoga ({p.name})",
                    "planets": [p.name],
                    "description": f"{p.name}'s debilitation is cancelled — early struggles turn into notable rise and success.",
                })

    # --- Raja Yoga: a kendra lord and a trikona lord conjoin or exchange.
    kendra_lords = {SIGN_LORDS[(asc + h - 1) % 12] for h in _KENDRAS}
    trikona_lords = {SIGN_LORDS[(asc + h - 1) % 12] for h in _TRIKONAS}
    # Conjunction of a kendra lord with a trikona lord.
    for kl in kendra_lords:
        for tl in trikona_lords:
            if kl == tl:
                continue
            pk, pt = by_name.get(kl), by_name.get(tl)
            if pk and pt and pk.sign_index == pt.sign_index:
                yogas.append({
                    "name": "Raja Yoga (Kendra–Trikona)",
                    "planets": sorted({kl, tl}),
                    "description": f"Kendra lord {kl} conjoins trikona lord {tl} — power, authority and rise in status.",
                })

    # --- Dhana Yoga: lords of 2nd and 11th (wealth houses) conjoin.
    def house_lord(h: int) -> str:
        return SIGN_LORDS[(asc + h - 1) % 12]
    l2, l11 = house_lord(2), house_lord(11)
    p2, p11 = by_name.get(l2), by_name.get(l11)
    if p2 and p11 and l2 != l11 and p2.sign_index == p11.sign_index:
        yogas.append({
            "name": "Dhana Yoga (2nd–11th)",
            "planets": sorted({l2, l11}),
            "description": f"Wealth-house lords {l2} and {l11} conjoin — strong potential for accumulation of wealth.",
        })

    # --- Kemadruma Yoga (affliction): no planets in 2nd/12th from Moon and no kendra to Moon.
    moon_house_signs = {(moon.sign_index + off) % 12 for off in (1, 11)}  # 2nd and 12th from Moon
    occupied = {p.sign_index for p in chart.planets if p.name not in ("Moon", "Rahu", "Ketu", "Sun")}
    if not (moon_house_signs & occupied):
        yogas.append({
            "name": "Kemadruma Yoga (challenging)",
            "planets": ["Moon"],
            "description": "Moon is isolated (no planets flanking it) — can bring emotional ups and downs; mitigated by other strengths.",
        })

    return yogas


# ---------------------------------------------------------------------------
# 6. Ashtakavarga (Sarvashtakavarga totals per sign)
# ---------------------------------------------------------------------------

# Benefic bindu-giving houses (from each contributor) per planet, classical BAV tables.
_BAV = {
    "Sun":    {"Sun":[1,2,4,7,8,9,10,11],"Moon":[3,6,10,11],"Mars":[1,2,4,7,8,9,10,11],"Mercury":[3,5,6,9,10,11,12],"Jupiter":[5,6,9,11],"Venus":[6,7,12],"Saturn":[1,2,4,7,8,9,10,11],"Asc":[3,4,6,10,11,12]},
    "Moon":   {"Sun":[3,6,7,8,10,11],"Moon":[1,3,6,7,10,11],"Mars":[2,3,5,6,9,10,11],"Mercury":[1,3,4,5,7,8,10,11],"Jupiter":[1,4,7,8,10,11,12],"Venus":[3,4,5,7,9,10,11],"Saturn":[3,5,6,11],"Asc":[3,6,10,11]},
    "Mars":   {"Sun":[3,5,6,10,11],"Moon":[3,6,11],"Mars":[1,2,4,7,8,10,11],"Mercury":[3,5,6,11],"Jupiter":[6,10,11,12],"Venus":[6,8,11,12],"Saturn":[1,4,7,8,9,10,11],"Asc":[1,3,6,10,11]},
    "Mercury":{"Sun":[5,6,9,11,12],"Moon":[2,4,6,8,10,11],"Mars":[1,2,4,7,8,9,10,11],"Mercury":[1,3,5,6,9,10,11,12],"Jupiter":[6,8,11,12],"Venus":[1,2,3,4,5,8,9,11],"Saturn":[1,2,4,7,8,9,10,11],"Asc":[1,2,4,6,8,10,11]},
    "Jupiter":{"Sun":[1,2,3,4,7,8,9,10,11],"Moon":[2,5,7,9,11],"Mars":[1,2,4,7,8,10,11],"Mercury":[1,2,4,5,6,9,10,11],"Jupiter":[1,2,3,4,7,8,10,11],"Venus":[2,5,6,9,10,11],"Saturn":[3,5,6,12],"Asc":[1,2,4,5,6,7,9,10,11]},
    "Venus":  {"Sun":[8,11,12],"Moon":[1,2,3,4,5,8,9,11,12],"Mars":[3,4,6,9,11,12],"Mercury":[3,5,6,9,11],"Jupiter":[5,8,9,10,11],"Venus":[1,2,3,4,5,8,9,10,11],"Saturn":[3,4,5,8,9,10,11],"Asc":[1,2,3,4,5,8,9,11]},
    "Saturn": {"Sun":[1,2,4,7,8,10,11],"Moon":[3,6,11],"Mars":[3,5,6,10,11,12],"Mercury":[6,8,9,10,11,12],"Jupiter":[5,6,11,12],"Venus":[6,11,12],"Saturn":[3,5,6,11],"Asc":[1,3,4,6,10,11]},
}

_BAV_CONTRIBUTORS = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn", "Asc"]


def compute_ashtakavarga(chart: BirthChart) -> dict:
    """Compute Sarvashtakavarga (SAV) bindus per sign, plus each planet's BAV table."""
    sign_of = {p.name: p.sign_index for p in chart.planets}
    sign_of["Asc"] = chart.ascendant_sign_index

    sav = [0] * 12
    bav_totals: dict[str, int] = {}
    bav_grid: dict[str, list[int]] = {}
    for planet, table in _BAV.items():
        row = [0] * 12
        for contributor in _BAV_CONTRIBUTORS:
            base = sign_of.get(contributor)
            if base is None:
                continue
            for h in table.get(contributor, []):
                target_sign = (base + h - 1) % 12
                row[target_sign] += 1
        bav_grid[planet] = row
        bav_totals[planet] = sum(row)
        for i in range(12):
            sav[i] += row[i]

    sav_by_sign = [
        {"sign": SIGNS[i], "sign_index": i, "bindus": sav[i]} for i in range(12)
    ]
    return {
        "sarvashtakavarga": sav_by_sign,
        "total": sum(sav),
        "bhinna_totals": bav_totals,
        "bav_grid": bav_grid,
    }


# ---------------------------------------------------------------------------
# 7. Doshas (afflictions)
# ---------------------------------------------------------------------------

_MANGLIK_HOUSES = {1, 2, 4, 7, 8, 12}


def detect_doshas(chart: BirthChart) -> list[dict]:
    """Detect classical doshas: Manglik, Kaal Sarp, Grahan, Guru Chandal, Vish."""
    doshas: list[dict] = []
    by_name = {p.name: p for p in chart.planets}

    def house_from(ref_sign: int, planet: PlanetPosition) -> int:
        return (planet.sign_index - ref_sign) % 12 + 1

    # --- Manglik / Kuja dosha: Mars in 1,2,4,7,8,12 from Lagna, Moon or Venus
    mars = by_name["Mars"]
    views = []
    if house_from(chart.ascendant_sign_index, mars) in _MANGLIK_HOUSES:
        views.append(f"from Lagna (house {house_from(chart.ascendant_sign_index, mars)})")
    if house_from(by_name['Moon'].sign_index, mars) in _MANGLIK_HOUSES:
        views.append(f"from Moon (house {house_from(by_name['Moon'].sign_index, mars)})")
    if house_from(by_name['Venus'].sign_index, mars) in _MANGLIK_HOUSES:
        views.append(f"from Venus (house {house_from(by_name['Venus'].sign_index, mars)})")
    doshas.append({
        "name": "Manglik (Kuja) Dosha",
        "present": bool(views),
        "factors": views,
        "description": (
            "Mars placed in the 1st, 2nd, 4th, 7th, 8th or 12th house creates Manglik dosha, "
            "traditionally linked to friction in marriage. Often cancelled if both partners are "
            "Manglik, or if Mars is in own/exalted sign."
        ),
    })

    # --- Kaal Sarp dosha: all 7 classical planets on one side of the Rahu–Ketu axis
    rahu_lon = by_name["Rahu"].longitude
    ketu_lon = by_name["Ketu"].longitude
    classical = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn"]

    def _in_arc(lon: float, start: float, end: float) -> bool:
        return (lon - start) % 360.0 <= (end - start) % 360.0

    side_a = all(_in_arc(by_name[p].longitude, rahu_lon, ketu_lon) for p in classical)
    side_b = all(_in_arc(by_name[p].longitude, ketu_lon, rahu_lon) for p in classical)
    kaal_sarp = side_a or side_b
    doshas.append({
        "name": "Kaal Sarp Dosha",
        "present": kaal_sarp,
        "factors": ["All seven classical planets hemmed between Rahu and Ketu"] if kaal_sarp else [],
        "description": (
            "When all seven classical planets lie on one side of the Rahu–Ketu axis, the chart is "
            "said to carry Kaal Sarp dosha — periods of intense struggle followed by sudden rise. "
            "Its strength reduces when any planet closely conjoins a node or after the dasha of the nodes."
        ),
    })

    # --- Grahan (eclipse) dosha: Sun/Moon conjunct Rahu/Ketu (same sign)
    grahan_factors = []
    for lum in ("Sun", "Moon"):
        for node in ("Rahu", "Ketu"):
            if by_name[lum].sign_index == by_name[node].sign_index:
                grahan_factors.append(f"{lum} conjunct {node} in {by_name[lum].sign}")
    doshas.append({
        "name": "Grahan Dosha",
        "present": bool(grahan_factors),
        "factors": grahan_factors,
        "description": (
            "A luminary (Sun or Moon) conjunct an eclipse node (Rahu/Ketu) forms Grahan dosha — "
            "it can cloud confidence (Sun) or emotional peace (Moon). Strong Jupiter aspect mitigates it."
        ),
    })

    # --- Guru Chandal: Jupiter conjunct Rahu/Ketu
    gc_factors = [
        f"Jupiter conjunct {node} in {by_name['Jupiter'].sign}"
        for node in ("Rahu", "Ketu")
        if by_name["Jupiter"].sign_index == by_name[node].sign_index
    ]
    doshas.append({
        "name": "Guru Chandal Dosha",
        "present": bool(gc_factors),
        "factors": gc_factors,
        "description": (
            "Jupiter (wisdom) conjunct a node distorts judgement and ethics if afflicted, "
            "but can grant unconventional brilliance when Jupiter is dignified."
        ),
    })

    # --- Vish (Shani-Chandra) yoga: Saturn conjunct Moon
    vish = by_name["Saturn"].sign_index == by_name["Moon"].sign_index
    doshas.append({
        "name": "Vish Yoga (Shani–Chandra)",
        "present": vish,
        "factors": [f"Saturn conjunct Moon in {by_name['Moon'].sign}"] if vish else [],
        "description": (
            "Saturn conjunct the Moon can bring emotional heaviness, pessimism and delayed "
            "gratification — but also exceptional discipline and depth once matured."
        ),
    })

    return doshas


# ---------------------------------------------------------------------------
# Orchestrator
# ---------------------------------------------------------------------------

def build_analysis(chart: BirthChart, local_dt: Optional[datetime]) -> dict:
    return {
        "dignities": analyze_dignities(chart),
        "panchanga": compute_panchanga(chart, local_dt) if local_dt else None,
        "aspects": compute_aspects(chart),
        "houses": analyze_houses(chart),
        "yogas": detect_yogas(chart),
        "ashtakavarga": compute_ashtakavarga(chart),
        "doshas": detect_doshas(chart),
    }
