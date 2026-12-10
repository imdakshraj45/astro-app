"""Kundli Milan: Ashtakoota (36-guna) compatibility matching between two charts."""
from __future__ import annotations

from .constants import NAKSHATRAS, NATURAL_ENEMIES, NATURAL_FRIENDS, SIGN_LORDS, SIGNS
from .ephemeris import BirthChart

# --- Varna (1 pt): spiritual compatibility, by Moon sign element ---
_VARNA = {  # sign index -> varna rank (higher = "senior")
    3: 4, 7: 4, 11: 4,   # water: Brahmin
    0: 3, 4: 3, 8: 3,    # fire: Kshatriya
    1: 2, 5: 2, 9: 2,    # earth: Vaishya
    2: 1, 6: 1, 10: 1,   # air: Shudra
}
_VARNA_NAMES = {4: "Brahmin", 3: "Kshatriya", 2: "Vaishya", 1: "Shudra"}

# --- Vashya (2 pts): dominance/affinity groups by Moon sign ---
_VASHYA_GROUP = {
    0: "Chatushpada", 1: "Chatushpada", 8: "Chatushpada", 9: "Chatushpada",
    2: "Manav", 5: "Manav", 6: "Manav", 10: "Manav",
    3: "Jalachar", 11: "Jalachar",
    4: "Vanachar",
    7: "Keet",
}
_VASHYA_POINTS = {
    "Chatushpada": {"Chatushpada": 2, "Manav": 1, "Jalachar": 1, "Vanachar": 0, "Keet": 1},
    "Manav": {"Chatushpada": 1, "Manav": 2, "Jalachar": 0.5, "Vanachar": 0, "Keet": 1},
    "Jalachar": {"Chatushpada": 1, "Manav": 0.5, "Jalachar": 2, "Vanachar": 0, "Keet": 1},
    "Vanachar": {"Chatushpada": 0, "Manav": 0, "Jalachar": 0, "Vanachar": 2, "Keet": 0},
    "Keet": {"Chatushpada": 1, "Manav": 1, "Jalachar": 1, "Vanachar": 0, "Keet": 2},
}

# --- Yoni (4 pts): instinctive compatibility, animal per nakshatra ---
_YONI_OF_NAK = [
    "Horse", "Elephant", "Sheep", "Serpent", "Serpent", "Dog",
    "Cat", "Sheep", "Cat", "Rat", "Rat", "Cow",
    "Buffalo", "Tiger", "Buffalo", "Tiger", "Deer", "Deer",
    "Dog", "Monkey", "Mongoose", "Monkey", "Lion", "Horse",
    "Lion", "Cow", "Elephant",
]
_YONI_ORDER = ["Horse", "Elephant", "Sheep", "Serpent", "Dog", "Cat", "Rat",
               "Cow", "Buffalo", "Tiger", "Deer", "Monkey", "Lion", "Mongoose"]
_YONI_MATRIX = [
    # Hor Ele She Ser Dog Cat Rat Cow Buf Tig Dee Mon Lio Mon(goose)
    [4, 2, 2, 3, 2, 2, 2, 1, 0, 1, 1, 3, 1, 2],  # Horse
    [2, 4, 3, 3, 2, 2, 2, 2, 3, 1, 2, 3, 0, 2],  # Elephant
    [2, 3, 4, 2, 1, 2, 1, 3, 3, 1, 2, 0, 3, 3],  # Sheep
    [3, 3, 2, 4, 2, 1, 1, 1, 1, 2, 2, 2, 2, 0],  # Serpent
    [2, 2, 1, 2, 4, 2, 1, 2, 2, 1, 0, 2, 1, 2],  # Dog
    [2, 2, 2, 1, 2, 4, 0, 2, 2, 1, 3, 3, 2, 2],  # Cat
    [2, 2, 1, 1, 1, 0, 4, 2, 2, 2, 2, 2, 2, 2],  # Rat
    [1, 2, 3, 1, 2, 2, 2, 4, 3, 0, 3, 2, 1, 2],  # Cow
    [0, 3, 3, 1, 2, 2, 2, 3, 4, 1, 2, 2, 2, 1],  # Buffalo
    [1, 1, 1, 2, 1, 1, 2, 0, 1, 4, 1, 1, 2, 1],  # Tiger
    [1, 2, 2, 2, 0, 3, 2, 3, 2, 1, 4, 2, 2, 2],  # Deer
    [3, 3, 0, 2, 2, 3, 2, 2, 2, 1, 2, 4, 2, 2],  # Monkey
    [1, 0, 3, 2, 1, 2, 2, 1, 2, 2, 2, 2, 4, 2],  # Lion
    [2, 2, 3, 0, 2, 2, 2, 2, 1, 1, 2, 2, 2, 4],  # Mongoose
]

# --- Gana (6 pts): temperament, per nakshatra ---
_GANA_OF_NAK = [
    "Deva", "Manushya", "Rakshasa", "Manushya", "Deva", "Manushya",
    "Deva", "Deva", "Rakshasa", "Rakshasa", "Manushya", "Manushya",
    "Deva", "Rakshasa", "Deva", "Rakshasa", "Deva", "Rakshasa",
    "Rakshasa", "Manushya", "Manushya", "Deva", "Rakshasa", "Rakshasa",
    "Manushya", "Manushya", "Deva",
]

# --- Nadi (8 pts): health/progeny, per nakshatra (Adi, Madhya, Antya repeating) ---
_NADI_OF_NAK = [
    "Adi", "Madhya", "Antya", "Antya", "Madhya", "Adi",
    "Adi", "Madhya", "Antya", "Antya", "Madhya", "Adi",
    "Adi", "Madhya", "Antya", "Antya", "Madhya", "Adi",
    "Adi", "Madhya", "Antya", "Antya", "Madhya", "Adi",
    "Adi", "Madhya", "Antya",
]

_MANGLIK_HOUSES = {1, 2, 4, 7, 8, 12}


def _moon(chart: BirthChart):
    return next(p for p in chart.planets if p.name == "Moon")


def _tara_points(nak_a: int, nak_b: int) -> float:
    """Tara koota (3 pts): count nakshatras both ways; 3/5/7 remainders are bad."""
    def bad(frm: int, to: int) -> bool:
        count = (to - frm) % 27 + 1
        return count % 9 in (3, 5, 7)
    pts = 0.0
    if not bad(nak_a, nak_b):
        pts += 1.5
    if not bad(nak_b, nak_a):
        pts += 1.5
    return pts


def _graha_maitri_points(lord_a: str, lord_b: str) -> float:
    """Graha Maitri (5 pts): friendship of the two Moon-sign lords."""
    def rel(x: str, y: str) -> str:
        if x == y:
            return "friend"
        if y in NATURAL_FRIENDS.get(x, set()):
            return "friend"
        if y in NATURAL_ENEMIES.get(x, set()):
            return "enemy"
        return "neutral"
    r1, r2 = rel(lord_a, lord_b), rel(lord_b, lord_a)
    pair = {r1, r2}
    if pair == {"friend"}:
        return 5.0
    if pair == {"friend", "neutral"}:
        return 4.0
    if pair == {"neutral"}:
        return 3.0
    if pair == {"friend", "enemy"}:
        return 1.0
    if pair == {"neutral", "enemy"}:
        return 0.5
    return 0.0


def _gana_points(gana_a: str, gana_b: str) -> float:
    if gana_a == gana_b:
        return 6.0
    pair = {gana_a, gana_b}
    if pair == {"Deva", "Manushya"}:
        return 5.0
    if pair == {"Deva", "Rakshasa"}:
        return 1.0
    return 0.0  # Manushya + Rakshasa


def _bhakoot_points(sign_a: int, sign_b: int) -> float:
    """Bhakoot (7 pts): 0 for 2/12, 5/9 and 6/8 Moon-sign pairs."""
    d = (sign_b - sign_a) % 12 + 1
    return 0.0 if d in (2, 12, 5, 9, 6, 8) else 7.0


def _is_manglik(chart: BirthChart) -> bool:
    mars = next(p for p in chart.planets if p.name == "Mars")
    house = (mars.sign_index - chart.ascendant_sign_index) % 12 + 1
    return house in _MANGLIK_HOUSES


def compute_ashtakoota(boy: BirthChart, girl: BirthChart) -> dict:
    """Full 36-guna Ashtakoota match. 'boy'/'girl' follow the classical convention."""
    bm, gm = _moon(boy), _moon(girl)

    varna_b, varna_g = _VARNA[bm.sign_index], _VARNA[gm.sign_index]
    varna_pts = 1.0 if varna_b >= varna_g else 0.0

    vg_b, vg_g = _VASHYA_GROUP[bm.sign_index], _VASHYA_GROUP[gm.sign_index]
    vashya_pts = float(_VASHYA_POINTS[vg_b][vg_g])

    tara_pts = _tara_points(gm.nakshatra_index, bm.nakshatra_index)

    yoni_b = _YONI_OF_NAK[bm.nakshatra_index]
    yoni_g = _YONI_OF_NAK[gm.nakshatra_index]
    yoni_pts = float(_YONI_MATRIX[_YONI_ORDER.index(yoni_b)][_YONI_ORDER.index(yoni_g)])

    lord_b, lord_g = SIGN_LORDS[bm.sign_index], SIGN_LORDS[gm.sign_index]
    maitri_pts = _graha_maitri_points(lord_b, lord_g)

    gana_b, gana_g = _GANA_OF_NAK[bm.nakshatra_index], _GANA_OF_NAK[gm.nakshatra_index]
    gana_pts = _gana_points(gana_b, gana_g)

    bhakoot_pts = _bhakoot_points(gm.sign_index, bm.sign_index)

    nadi_b, nadi_g = _NADI_OF_NAK[bm.nakshatra_index], _NADI_OF_NAK[gm.nakshatra_index]
    nadi_pts = 0.0 if nadi_b == nadi_g else 8.0

    kootas = [
        {"koota": "Varna", "max": 1, "points": varna_pts, "area": "Spiritual compatibility / ego",
         "boy": _VARNA_NAMES[varna_b], "girl": _VARNA_NAMES[varna_g]},
        {"koota": "Vashya", "max": 2, "points": vashya_pts, "area": "Mutual attraction & influence",
         "boy": vg_b, "girl": vg_g},
        {"koota": "Tara", "max": 3, "points": tara_pts, "area": "Destiny & well-being",
         "boy": NAKSHATRAS[bm.nakshatra_index], "girl": NAKSHATRAS[gm.nakshatra_index]},
        {"koota": "Yoni", "max": 4, "points": yoni_pts, "area": "Physical / instinctive harmony",
         "boy": yoni_b, "girl": yoni_g},
        {"koota": "Graha Maitri", "max": 5, "points": maitri_pts, "area": "Mental & psychological bond",
         "boy": lord_b, "girl": lord_g},
        {"koota": "Gana", "max": 6, "points": gana_pts, "area": "Temperament match",
         "boy": gana_b, "girl": gana_g},
        {"koota": "Bhakoot", "max": 7, "points": bhakoot_pts, "area": "Prosperity & family growth",
         "boy": SIGNS[bm.sign_index], "girl": SIGNS[gm.sign_index]},
        {"koota": "Nadi", "max": 8, "points": nadi_pts, "area": "Health & progeny",
         "boy": nadi_b, "girl": nadi_g},
    ]
    total = sum(k["points"] for k in kootas)

    if total < 18:
        verdict = "Not recommended traditionally (below 18) — other chart factors should be very strong."
    elif total <= 24:
        verdict = "Acceptable match (18–24) — average compatibility, workable with understanding."
    elif total <= 32:
        verdict = "Very good match (25–32) — strong compatibility."
    else:
        verdict = "Excellent match (33–36) — rare and highly harmonious."

    manglik_b, manglik_g = _is_manglik(boy), _is_manglik(girl)
    if manglik_b == manglik_g:
        manglik_note = (
            "Both are Manglik — the dosha is traditionally considered cancelled between them."
            if manglik_b else "Neither is Manglik — no Mangal dosha issue."
        )
    else:
        who = "Boy" if manglik_b else "Girl"
        manglik_note = (
            f"{who} is Manglik while the other is not — traditionally examined further; "
            "cancellations apply if Mars is dignified or aspected by Jupiter."
        )

    return {
        "kootas": kootas,
        "total": total,
        "max_total": 36,
        "verdict": verdict,
        "manglik": {"boy": manglik_b, "girl": manglik_g, "note": manglik_note},
    }
