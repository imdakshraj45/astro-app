"""Gochar (transits): current sidereal positions and Sade Sati timeline."""
from __future__ import annotations

from datetime import datetime, timedelta, timezone

import swisseph as swe

from .constants import (
    KARANA_FIXED,
    KARANA_MOVABLE,
    PANCHANGA_YOGAS,
    SIGNS,
    TITHI_NAMES,
    WEEKDAY_LORDS,
    WEEKDAY_NAMES,
)
from .ephemeris import (
    BirthChart,
    _SWE_IDS,
    _nakshatra_from_longitude,
    _sign_from_longitude,
    _to_julian_day_utc,
    sidereal,
)

_FLAGS = swe.FLG_SWIEPH | swe.FLG_SIDEREAL | swe.FLG_SPEED


@sidereal(swe.SIDM_LAHIRI)
def _positions_at(dt_utc: datetime) -> list[dict]:
    """Sidereal positions of all 9 grahas at a given UTC time."""
    jd = _to_julian_day_utc(dt_utc)
    out: list[dict] = []
    for name, body in _SWE_IDS.items():
        values, _ = swe.calc_ut(jd, body, _FLAGS)
        lon = values[0] % 360.0
        out.append({"name": name, "longitude": lon, "retrograde": values[3] < 0})
    rahu = next(p for p in out if p["name"] == "Rahu")
    out.append({"name": "Ketu", "longitude": (rahu["longitude"] + 180.0) % 360.0, "retrograde": True})
    return out


@sidereal(swe.SIDM_LAHIRI)
def _saturn_sign_at(dt_utc: datetime) -> int:
    jd = _to_julian_day_utc(dt_utc)
    values, _ = swe.calc_ut(jd, swe.SATURN, _FLAGS)
    return int((values[0] % 360.0) // 30.0)


# Sade Sati phase by Saturn's sign counted from natal Moon sign.
_SS_PHASES = {-1: "Rising (1st phase — Saturn in 12th from Moon)",
              0: "Peak (2nd phase — Saturn over natal Moon)",
              1: "Setting (3rd phase — Saturn in 2nd from Moon)"}


def _ss_offset(saturn_sign: int, moon_sign: int) -> int | None:
    """Return -1/0/+1 if Saturn is in 12th/1st/2nd from Moon, else None."""
    diff = (saturn_sign - moon_sign) % 12
    if diff == 11:
        return -1
    if diff in (0, 1):
        return diff
    return None


def compute_sade_sati(chart: BirthChart, now_utc: datetime) -> dict:
    """Scan from birth to +100 years and list Sade Sati phase segments."""
    moon = next(p for p in chart.planets if p.name == "Moon")
    moon_sign = moon.sign_index

    start = datetime(now_utc.year - 60, 1, 1)
    end = datetime(now_utc.year + 40, 1, 1)
    step = timedelta(days=15)

    segments: list[dict] = []
    t = start
    prev_off: int | None = None
    seg_start: datetime | None = None
    while t <= end:
        off = _ss_offset(_saturn_sign_at(t), moon_sign)
        if off != prev_off:
            if prev_off is not None and seg_start is not None:
                segments.append({"offset": prev_off, "start": seg_start, "end": t})
            seg_start = t if off is not None else None
            prev_off = off
        t += step
    if prev_off is not None and seg_start is not None:
        segments.append({"offset": prev_off, "start": seg_start, "end": end})

    out_segments = []
    active_phase: str | None = None
    for seg in segments:
        s, e = seg["start"], seg["end"]
        current = s <= now_utc < e
        phase = _SS_PHASES[seg["offset"]]
        if current:
            active_phase = phase
        out_segments.append({
            "phase": phase,
            "saturn_sign": SIGNS[(moon_sign + seg["offset"]) % 12],
            "start": s.date().isoformat(),
            "end": e.date().isoformat(),
            "current": current,
        })

    return {
        "moon_sign": SIGNS[moon_sign],
        "active": active_phase is not None,
        "phase": active_phase,
        "segments": out_segments,
    }


def _panchanga_now(planets: list[dict], now_utc: datetime) -> dict:
    """Today's panchanga from current Sun/Moon longitudes (UTC-based weekday)."""
    sun = next(p for p in planets if p["name"] == "Sun")["longitude"]
    moon = next(p for p in planets if p["name"] == "Moon")["longitude"]
    diff = (moon - sun) % 360.0

    tithi_idx = int(diff // 12.0)
    karana_idx = int(diff // 6.0)
    if karana_idx == 0:
        karana = KARANA_FIXED[3]
    elif karana_idx >= 57:
        karana = KARANA_FIXED[karana_idx - 57]
    else:
        karana = KARANA_MOVABLE[(karana_idx - 1) % 7]
    yoga_idx = int(((sun + moon) % 360.0) // (360.0 / 27.0)) % 27
    nak, _, _, nak_lord = _nakshatra_from_longitude(moon)
    wd = now_utc.weekday()

    return {
        "tithi": TITHI_NAMES[tithi_idx % 30],
        "paksha": "Shukla (waxing)" if tithi_idx < 15 else "Krishna (waning)",
        "vara": WEEKDAY_NAMES[wd],
        "vara_lord": WEEKDAY_LORDS[wd],
        "nakshatra": nak,
        "nakshatra_lord": nak_lord,
        "yoga": PANCHANGA_YOGAS[yoga_idx],
        "karana": karana,
    }


def compute_transits(chart: BirthChart, now_utc: datetime) -> dict:
    """Current transit positions with houses counted from natal Lagna and Moon."""
    moon = next(p for p in chart.planets if p.name == "Moon")
    asc_sign = chart.ascendant_sign_index
    moon_sign = moon.sign_index

    planets = []
    for p in _positions_at(now_utc):
        sign, sign_idx, deg = _sign_from_longitude(p["longitude"])
        nak, _, pada, nak_lord = _nakshatra_from_longitude(p["longitude"])
        planets.append({
            "name": p["name"],
            "longitude": round(p["longitude"], 4),
            "sign": sign,
            "sign_index": sign_idx,
            "degree_in_sign": round(deg, 2),
            "nakshatra": nak,
            "nakshatra_pada": pada,
            "nakshatra_lord": nak_lord,
            "retrograde": p["retrograde"],
            "house_from_lagna": (sign_idx - asc_sign) % 12 + 1,
            "house_from_moon": (sign_idx - moon_sign) % 12 + 1,
        })

    return {
        "datetime_utc": now_utc.isoformat(),
        "planets": planets,
        "sade_sati": compute_sade_sati(chart, now_utc),
        "panchanga_now": _panchanga_now(planets, now_utc),
    }
