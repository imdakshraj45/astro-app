"""Krishnamurti Paddhati (KP): Placidus cusps, sub lords, significators and ruling planets.

KP differs from the rest of the app (Lahiri ayanamsa, whole-sign houses):

* Krishnamurti ayanamsa and the true lunar node.
* Placidus house cusps. A planet belongs to the house whose cusp it has passed
  and whose next cusp it has not reached — the cusp is the *start* of the bhava.
* Each nakshatra (13°20') is divided among the nine Vimshottari lords in
  proportion to their dasha years, beginning with the nakshatra lord: the
  "sub". Each sub is divided again the same way: the "sub-sub".
* A house is owned by the lord of the sign on its cusp, so a planet can own
  several houses — or none, when its signs hold no cusp.
* Significators are read through star (nakshatra) lords, and ruling planets
  are taken from the moment of judgement.
"""
from __future__ import annotations

from datetime import date, datetime, timedelta, timezone

import pytz
import swisseph as swe

from .analysis import panchanga_from_longitudes
from .constants import (
    NAKSHATRAS,
    SIGN_LORDS,
    SIGNS,
    VIMSHOTTARI_ORDER,
    VIMSHOTTARI_YEARS,
    WEEKDAY_LORDS,
    WEEKDAY_NAMES,
)
from .dasha import DashaPeriod, period_years, vimshottari_from_moon
from .ephemeris import _to_julian_day_utc, sidereal

KP_PLANETS = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn", "Rahu", "Ketu"]

_BODIES = {
    "Sun": swe.SUN,
    "Moon": swe.MOON,
    "Mars": swe.MARS,
    "Mercury": swe.MERCURY,
    "Jupiter": swe.JUPITER,
    "Venus": swe.VENUS,
    "Saturn": swe.SATURN,
    "Rahu": swe.TRUE_NODE,
}
_FLAGS = swe.FLG_SWIEPH | swe.FLG_SIDEREAL | swe.FLG_SPEED
_NAK_SPAN = 360.0 / 27.0
_KP_MODE = swe.SIDM_KRISHNAMURTI


# ---------------------------------------------------------------------------
# Sub lords
# ---------------------------------------------------------------------------

def _split(lord: str, offset: float, span: float) -> tuple[str, float, float]:
    """Divide `span` among the nine Vimshottari lords, beginning with `lord`, in proportion
    to their dasha years. Return (lord whose part contains `offset`, part start, part length)."""
    first = VIMSHOTTARI_ORDER.index(lord)
    start = 0.0
    for i in range(8):
        current = VIMSHOTTARI_ORDER[(first + i) % 9]
        length = span * VIMSHOTTARI_YEARS[current] / 120.0
        if offset < start + length:
            return current, start, length
        start += length
    return VIMSHOTTARI_ORDER[(first + 8) % 9], start, span - start


def kp_lords(lon: float) -> dict:
    """Sign lord, star (nakshatra) lord, sub lord and sub-sub lord of a sidereal longitude."""
    lon %= 360.0
    nak = int(lon // _NAK_SPAN) % 27
    star = VIMSHOTTARI_ORDER[nak % 9]
    offset = lon - nak * _NAK_SPAN
    sub, sub_start, sub_length = _split(star, offset, _NAK_SPAN)
    sub_sub, _, _ = _split(sub, offset - sub_start, sub_length)
    return {
        "sign_lord": SIGN_LORDS[int(lon // 30.0) % 12],
        "star_lord": star,
        "sub_lord": sub,
        "sub_sub_lord": sub_sub,
    }


def _point(lon: float) -> dict:
    """Position and KP lords of a planet or cusp."""
    lon %= 360.0
    sign_idx = int(lon // 30.0) % 12
    nak = int(lon // _NAK_SPAN) % 27
    return {
        "longitude": lon,
        "sign": SIGNS[sign_idx],
        "sign_index": sign_idx,
        "degree_in_sign": lon - sign_idx * 30.0,
        "nakshatra": NAKSHATRAS[nak],
        "nakshatra_pada": int((lon - nak * _NAK_SPAN) // (_NAK_SPAN / 4.0)) + 1,
        **kp_lords(lon),
    }


# ---------------------------------------------------------------------------
# Positions and houses
# ---------------------------------------------------------------------------

def _positions(jd: float) -> dict[str, tuple[float, float]]:
    """Sidereal longitude and daily speed of the nine KP planets (Ketu = true Rahu + 180°)."""
    out: dict[str, tuple[float, float]] = {}
    for name, body in _BODIES.items():
        values, _ = swe.calc_ut(jd, body, _FLAGS)
        out[name] = (values[0] % 360.0, values[3])
    rahu_lon, rahu_speed = out["Rahu"]
    out["Ketu"] = ((rahu_lon + 180.0) % 360.0, rahu_speed)
    return out


def _cusps(jd: float, lat: float, lon: float) -> tuple[list[float], str]:
    """Sidereal cusps of houses 1-12 (cusp 1 = ascendant) and the house system used."""
    try:
        cusps, _ = swe.houses_ex(jd, lat, lon, b"P", swe.FLG_SIDEREAL)
        system = "Placidus"
    except swe.Error:
        # Placidus is undefined inside the polar circles; Porphyry is the usual fallback.
        cusps, _ = swe.houses_ex(jd, lat, lon, b"O", swe.FLG_SIDEREAL)
        system = "Porphyry (Placidus is undefined at this latitude)"
    return [c % 360.0 for c in cusps[:12]], system


def _house_of(lon: float, cusps: list[float]) -> int:
    """KP bhava of a longitude: the house whose cusp it has passed and whose next cusp it has not."""
    for i in range(12):
        start, end = cusps[i], cusps[(i + 1) % 12]
        if (lon - start) % 360.0 < (end - start) % 360.0:
            return i + 1
    return 12  # unreachable: the arcs between consecutive cusps cover the whole circle


def _owners(cusps: list[float]) -> dict[int, str]:
    """House number -> lord of the sign on its cusp."""
    return {h: SIGN_LORDS[int(c // 30.0) % 12] for h, c in enumerate(cusps, start=1)}


# ---------------------------------------------------------------------------
# Significators
# ---------------------------------------------------------------------------

def _planet_significators(planets: dict[str, dict], owners: dict[int, str]) -> list[dict]:
    """Per planet, the four sources of its significations, strongest first: the house its
    star lord occupies, the house it occupies, the houses its star lord owns, the houses it owns."""
    owned = {p: [h for h in range(1, 13) if owners[h] == p] for p in KP_PLANETS}
    rows = []
    for name in KP_PLANETS:
        star = planets[name]["star_lord"]
        rows.append({
            "planet": name,
            "star_lord": star,
            "star_lord_position": planets[star]["house"],
            "own_position": planets[name]["house"],
            "star_lord_houses": owned[star],
            "own_houses": owned[name],
        })
    return rows


def _house_significators(planets: dict[str, dict], owners: dict[int, str]) -> list[dict]:
    """Per house, its four levels of significators, strongest first: (A) planets in the star
    of an occupant, (B) the occupants, (C) planets in the star of the owner, (D) the owner."""
    rows = []
    for house in range(1, 13):
        occupants = [p for p in KP_PLANETS if planets[p]["house"] == house]
        owner = owners[house]
        rows.append({
            "house": house,
            "occupant_star_planets": [p for p in KP_PLANETS if planets[p]["star_lord"] in occupants],
            "occupants": occupants,
            "owner_star_planets": [p for p in KP_PLANETS if planets[p]["star_lord"] == owner],
            "owner": owner,
        })
    return rows


# ---------------------------------------------------------------------------
# Sunrise, Vedic day and ruling planets
# ---------------------------------------------------------------------------

def _sun_event(day: date, lat: float, lon: float, tz, event: int) -> datetime | None:
    """Local time of sunrise or sunset (`event` = swe.CALC_RISE / swe.CALC_SET) on a local
    date, or None when the Sun does not rise or set that day (polar day / night)."""
    midnight = tz.localize(datetime(day.year, day.month, day.day))
    jd0 = _to_julian_day_utc(midnight.astimezone(pytz.utc).replace(tzinfo=None))
    res, tret = swe.rise_trans(jd0, swe.SUN, event, (lon, lat, 0.0))
    if res != 0:
        return None
    year, month, dd, hours = swe.revjul(tret[0])
    return (datetime(year, month, dd, tzinfo=timezone.utc) + timedelta(hours=hours)).astimezone(tz)


def _vedic_weekday(local_dt: datetime, sunrise: datetime | None) -> int:
    """Weekday (Monday=0) of the Vedic day, which runs from sunrise to sunrise."""
    if sunrise is not None and local_dt < sunrise:
        return (local_dt.weekday() - 1) % 7
    return local_dt.weekday()


def _ruling_lords(lon: float) -> dict:
    lords = kp_lords(lon)
    return {key: lords[key] for key in ("sign_lord", "star_lord", "sub_lord")}


@sidereal(_KP_MODE)
def ruling_planets_at(utc_dt: datetime, lat: float, lon: float, tz_name: str) -> dict:
    """KP ruling planets at a moment (naive UTC): lords of the rising degree and of the Moon,
    and the lord of the Vedic weekday."""
    tz = pytz.timezone(tz_name)
    jd = _to_julian_day_utc(utc_dt)
    cusps, _ = _cusps(jd, lat, lon)
    moon_lon = swe.calc_ut(jd, swe.MOON, _FLAGS)[0][0] % 360.0
    local = pytz.utc.localize(utc_dt).astimezone(tz)
    weekday = _vedic_weekday(local, _sun_event(local.date(), lat, lon, tz, swe.CALC_RISE))
    return {
        "datetime_local": local.replace(tzinfo=None).isoformat(timespec="seconds"),
        "timezone": tz_name,
        "lagna": _ruling_lords(cusps[0]),
        "moon": _ruling_lords(moon_lon),
        "weekday": WEEKDAY_NAMES[weekday],
        "day_lord": WEEKDAY_LORDS[weekday],
    }


def ruling_planets_now(lat: float, lon: float, tz_name: str) -> dict:
    """KP ruling planets for the current moment at a place."""
    return ruling_planets_at(datetime.now(timezone.utc).replace(tzinfo=None), lat, lon, tz_name)


# ---------------------------------------------------------------------------
# Bundle
# ---------------------------------------------------------------------------

def _iso_utc(dt: datetime) -> str:
    return dt.replace(microsecond=0).isoformat() + "Z"


def _serialize_dasha(periods: list[DashaPeriod]) -> list[dict]:
    out = []
    for p in periods:
        entry: dict = {
            "lord": p.lord,
            "start": _iso_utc(p.start),
            "end": _iso_utc(p.end),
            "years": period_years(p),
        }
        if p.sub:
            entry["sub"] = _serialize_dasha(p.sub)
        out.append(entry)
    return out


@sidereal(_KP_MODE)
def build_kp(utc_dt: datetime, lat: float, lon: float, tz_name: str, now_utc: datetime) -> dict:
    """Complete KP bundle for a birth moment. `utc_dt` and `now_utc` are naive UTC datetimes."""
    tz = pytz.timezone(tz_name)
    jd = _to_julian_day_utc(utc_dt)
    cusps, house_system = _cusps(jd, lat, lon)
    positions = _positions(jd)

    planets = {
        name: {
            "name": name,
            **_point(p_lon),
            "house": _house_of(p_lon, cusps),
            # Nodes are treated as always retrograde (the true node turns direct only briefly).
            "retrograde": speed < 0 or name in ("Rahu", "Ketu"),
        }
        for name, (p_lon, speed) in positions.items()
    }
    owners = _owners(cusps)

    local_birth = pytz.utc.localize(utc_dt).astimezone(tz)
    sunrise = _sun_event(local_birth.date(), lat, lon, tz, swe.CALC_RISE)
    sunset = _sun_event(local_birth.date(), lat, lon, tz, swe.CALC_SET)
    panchanga = panchanga_from_longitudes(
        positions["Sun"][0], positions["Moon"][0], local_birth.replace(tzinfo=None)
    )

    return {
        "settings": {
            "ayanamsa": "Krishnamurti (KP)",
            "ayanamsa_degrees": swe.get_ayanamsa_ut(jd),
            "house_system": house_system,
            "nodes": "True node",
        },
        "julian_day": jd,
        "details": {
            "weekday": WEEKDAY_NAMES[local_birth.weekday()],
            "vedic_weekday": WEEKDAY_NAMES[_vedic_weekday(local_birth, sunrise)],
            "sunrise": sunrise.strftime("%H:%M:%S") if sunrise else None,
            "sunset": sunset.strftime("%H:%M:%S") if sunset else None,
            "tithi": panchanga["tithi"],
            "paksha": panchanga["paksha"],
            "yoga": panchanga["yoga"],
            "karana": panchanga["karana"],
        },
        "ascendant": {"name": "Ascendant", **_point(cusps[0]), "house": 1, "retrograde": False},
        "planets": [planets[name] for name in KP_PLANETS],
        "cusps": [
            {"house": h, **_point(c), "occupants": [p for p in KP_PLANETS if planets[p]["house"] == h]}
            for h, c in enumerate(cusps, start=1)
        ],
        "planet_significators": _planet_significators(planets, owners),
        "house_significators": _house_significators(planets, owners),
        "ruling_planets": {
            "birth": ruling_planets_at(utc_dt, lat, lon, tz_name),
            "now": ruling_planets_at(now_utc, lat, lon, tz_name),
        },
        "dasha": _serialize_dasha(vimshottari_from_moon(positions["Moon"][0], utc_dt, levels=3)),
    }
