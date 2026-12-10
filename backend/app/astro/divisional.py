"""Divisional (Varga) chart calculations D1 through D60.

Each function maps a sidereal longitude (0-360) to a divisional sign index (0-11)
using classical Parashari rules.
"""
from __future__ import annotations

from .constants import SIGNS
from .ephemeris import BirthChart, PlanetPosition


def _base(lon: float) -> tuple[int, float]:
    """Return (sign_index 0-11, degree_in_sign 0-30)."""
    sign = int(lon // 30) % 12
    return sign, lon - sign * 30


def d1(lon: float) -> int:
    return _base(lon)[0]


def d2_hora(lon: float) -> int:
    """Hora: odd signs -> first 15° Leo(Sun) else Cancer(Moon); reversed for even."""
    sign, deg = _base(lon)
    odd = sign % 2 == 0  # Aries(0) is odd sign
    first_half = deg < 15
    if odd:
        return 4 if first_half else 3  # Leo / Cancer
    return 3 if first_half else 4      # Cancer / Leo


def d3_drekkana(lon: float) -> int:
    sign, deg = _base(lon)
    part = int(deg // 10)  # 0,1,2
    return (sign + part * 4) % 12


def d4_chaturthamsa(lon: float) -> int:
    sign, deg = _base(lon)
    part = int(deg // 7.5)  # 0..3
    return (sign + part * 3) % 12


def d7_saptamsa(lon: float) -> int:
    sign, deg = _base(lon)
    part = int(deg // (30 / 7))
    start = sign if sign % 2 == 0 else (sign + 6) % 12
    return (start + part) % 12


def d9_navamsa(lon: float) -> int:
    sign, deg = _base(lon)
    part = int(deg // (30 / 9))  # 0..8
    return (_nav_start(sign) + part) % 12


def _nav_start(sign: int) -> int:
    # movable signs start from same sign; fixed from 9th; dual from 5th (classical)
    mode = sign % 3
    if mode == 0:      # movable
        return sign
    elif mode == 1:    # fixed
        return (sign + 8) % 12
    else:              # dual
        return (sign + 4) % 12


def d10_dasamsa(lon: float) -> int:
    sign, deg = _base(lon)
    part = int(deg // 3)  # 0..9
    start = sign if sign % 2 == 0 else (sign + 8) % 12
    return (start + part) % 12


def d12_dwadasamsa(lon: float) -> int:
    sign, deg = _base(lon)
    part = int(deg // 2.5)  # 0..11
    return (sign + part) % 12


def d16(lon: float) -> int:
    return _generic_even_odd(lon, 16, movable_start=0, fixed_start=4, dual_start=8)


def d20(lon: float) -> int:
    return _generic_even_odd(lon, 20, movable_start=0, fixed_start=8, dual_start=4)


def d24(lon: float) -> int:
    sign, deg = _base(lon)
    part = int(deg // (30 / 24))
    start = 4 if sign % 2 == 0 else 3  # Leo for odd, Cancer for even
    return (start + part) % 12


def d27_bhamsa(lon: float) -> int:
    sign, deg = _base(lon)
    part = int(deg // (30 / 27))
    # start based on element of the sign
    element_start = [0, 3, 6, 9][sign % 4]
    return (element_start + part) % 12


def d30_trimsamsa(lon: float) -> int:
    sign, deg = _base(lon)
    odd = sign % 2 == 0
    if odd:
        bounds = [(5, 0), (10, 10), (18, 8), (25, 2), (30, 6)]  # Mars,Sat,Jup,Merc,Ven
    else:
        bounds = [(5, 1), (12, 5), (20, 11), (25, 9), (30, 7)]
    for limit, sidx in bounds:
        if deg < limit:
            return sidx
    return bounds[-1][1]


def d40(lon: float) -> int:
    sign, deg = _base(lon)
    part = int(deg // (30 / 40))
    start = 0 if sign % 2 == 0 else 6  # Aries for odd, Libra for even
    return (start + part) % 12


def d45(lon: float) -> int:
    sign, deg = _base(lon)
    part = int(deg // (30 / 45))
    mode = sign % 3
    start = {0: 0, 1: 4, 2: 8}[mode]  # movable Aries, fixed Leo, dual Sagittarius
    return (start + part) % 12


def d60_shashtiamsa(lon: float) -> int:
    sign, deg = _base(lon)
    part = int(deg // 0.5)  # 0..59
    return (sign + part) % 12


def _generic_even_odd(lon: float, divisions: int, movable_start: int, fixed_start: int, dual_start: int) -> int:
    sign, deg = _base(lon)
    part = int(deg // (30 / divisions))
    mode = sign % 3
    start = {0: movable_start, 1: fixed_start, 2: dual_start}[mode]
    return (start + part) % 12


# Registry mapping chart key -> function
VARGA_FUNCS = {
    "D1": d1,
    "D2": d2_hora,
    "D3": d3_drekkana,
    "D4": d4_chaturthamsa,
    "D7": d7_saptamsa,
    "D9": d9_navamsa,
    "D10": d10_dasamsa,
    "D12": d12_dwadasamsa,
    "D16": d16,
    "D20": d20,
    "D24": d24,
    "D27": d27_bhamsa,
    "D30": d30_trimsamsa,
    "D40": d40,
    "D45": d45,
    "D60": d60_shashtiamsa,
}

# Number of divisions per chart (used to compute the degree within the varga sign).
DIVISIONS = {
    "D1": 1, "D2": 2, "D3": 3, "D4": 4, "D7": 7, "D9": 9, "D10": 10,
    "D12": 12, "D16": 16, "D20": 20, "D24": 24, "D27": 27, "D30": 30,
    "D40": 40, "D45": 45, "D60": 60,
}


def _varga_degree(lon: float, divisions: int) -> float:
    """Degree (0-30) of a planet within its divisional sign.

    Progress through the current division mapped onto 0-30. For D1 this equals
    the normal degree in sign.
    """
    deg = lon % 30.0
    span = 30.0 / divisions
    frac = (deg % span) / span
    return frac * 30.0


def compute_divisional_chart(chart: BirthChart, key: str) -> dict:
    """Return a divisional chart: ascendant sign + each planet's sign in that varga."""
    func = VARGA_FUNCS[key]
    divisions = DIVISIONS[key]
    asc_div_sign = func(chart.ascendant)

    planets_out = []
    for p in chart.planets:
        div_sign = func(p.longitude)
        house = ((div_sign - asc_div_sign) % 12) + 1
        planets_out.append({
            "name": p.name,
            "sign": SIGNS[div_sign],
            "sign_index": div_sign,
            "house": house,
            "degree": round(_varga_degree(p.longitude, divisions), 2),
            "retrograde": p.retrograde,
        })

    return {
        "chart": key,
        "ascendant_sign": SIGNS[asc_div_sign],
        "ascendant_sign_index": asc_div_sign,
        "planets": planets_out,
    }
