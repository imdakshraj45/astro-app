"""Core ephemeris calculations using Swiss Ephemeris (sidereal / Vedic)."""
from __future__ import annotations

import functools
import threading
from dataclasses import dataclass
from datetime import datetime
from typing import Optional

import swisseph as swe

from .constants import (
    NAKSHATRAS,
    NAKSHATRA_LORDS,
    SIGN_LORDS,
    SIGNS,
)

# Map planet names to Swiss Ephemeris body ids.
_SWE_IDS = {
    "Sun": swe.SUN,
    "Moon": swe.MOON,
    "Mars": swe.MARS,
    "Mercury": swe.MERCURY,
    "Jupiter": swe.JUPITER,
    "Venus": swe.VENUS,
    "Saturn": swe.SATURN,
    "Rahu": swe.MEAN_NODE,  # North node (mean)
}

# Swiss Ephemeris keeps the sidereal mode (ayanamsa) in process-global state and
# FastAPI serves requests from a thread pool. The Vedic charts use Lahiri while
# the KP charts use Krishnamurti, so every calculation that depends on the mode
# runs under this lock with its own mode set (see `sidereal`).
_SWE_LOCK = threading.RLock()
_active_mode: Optional[int] = None


def sidereal(mode: int):
    """Decorator: run the wrapped calculation with Swiss Ephemeris in sidereal `mode`."""

    def decorator(fn):
        @functools.wraps(fn)
        def wrapper(*args, **kwargs):
            global _active_mode
            with _SWE_LOCK:
                previous = _active_mode
                swe.set_sid_mode(mode, 0, 0)
                _active_mode = mode
                try:
                    return fn(*args, **kwargs)
                finally:
                    # Restore the caller's mode when one mode-bound calculation calls another.
                    if previous is not None and previous != mode:
                        swe.set_sid_mode(previous, 0, 0)
                    _active_mode = previous

        return wrapper

    return decorator


@dataclass
class PlanetPosition:
    name: str
    longitude: float          # sidereal ecliptic longitude 0-360
    sign: str
    sign_index: int           # 0-11
    degree_in_sign: float     # 0-30
    nakshatra: str
    nakshatra_index: int      # 0-26
    nakshatra_pada: int       # 1-4
    nakshatra_lord: str
    retrograde: bool
    house: Optional[int] = None


@dataclass
class BirthChart:
    julian_day: float
    ascendant: float          # sidereal longitude of Lagna
    ascendant_sign: str
    ascendant_sign_index: int
    houses: list[float]       # 12 house cusps (sidereal longitudes)
    planets: list[PlanetPosition]


def _to_julian_day_utc(dt_utc: datetime) -> float:
    hour = dt_utc.hour + dt_utc.minute / 60.0 + dt_utc.second / 3600.0
    return swe.julday(dt_utc.year, dt_utc.month, dt_utc.day, hour, swe.GREG_CAL)


def _nakshatra_from_longitude(lon: float) -> tuple[str, int, int, str]:
    """Return (nakshatra, index, pada, lord). Each nakshatra spans 13°20'."""
    span = 360.0 / 27.0  # 13.3333 deg
    idx = int(lon // span) % 27
    pos_in_nak = lon - idx * span
    pada = int(pos_in_nak // (span / 4.0)) + 1
    return NAKSHATRAS[idx], idx, pada, NAKSHATRA_LORDS[idx]


def _sign_from_longitude(lon: float) -> tuple[str, int, float]:
    idx = int(lon // 30.0) % 12
    return SIGNS[idx], idx, lon - idx * 30.0


@sidereal(swe.SIDM_LAHIRI)
def compute_birth_chart(dt_utc: datetime, latitude: float, longitude: float) -> BirthChart:
    """Compute the sidereal (Lahiri) birth chart.

    dt_utc must be timezone-naive UTC datetime.
    """
    jd = _to_julian_day_utc(dt_utc)

    flags = swe.FLG_SWIEPH | swe.FLG_SIDEREAL | swe.FLG_SPEED

    planets: list[PlanetPosition] = []
    for name, body in _SWE_IDS.items():
        values, _ = swe.calc_ut(jd, body, flags)
        lon = values[0] % 360.0
        speed = values[3]
        sign, sign_idx, deg = _sign_from_longitude(lon)
        nak, nak_idx, pada, nak_lord = _nakshatra_from_longitude(lon)
        planets.append(
            PlanetPosition(
                name=name,
                longitude=lon,
                sign=sign,
                sign_index=sign_idx,
                degree_in_sign=deg,
                nakshatra=nak,
                nakshatra_index=nak_idx,
                nakshatra_pada=pada,
                nakshatra_lord=nak_lord,
                retrograde=speed < 0,
            )
        )

    # Ketu = Rahu + 180
    rahu = next(p for p in planets if p.name == "Rahu")
    ketu_lon = (rahu.longitude + 180.0) % 360.0
    ks, ksi, kd = _sign_from_longitude(ketu_lon)
    kn, kni, kpada, kl = _nakshatra_from_longitude(ketu_lon)
    planets.append(
        PlanetPosition(
            name="Ketu",
            longitude=ketu_lon,
            sign=ks,
            sign_index=ksi,
            degree_in_sign=kd,
            nakshatra=kn,
            nakshatra_index=kni,
            nakshatra_pada=kpada,
            nakshatra_lord=kl,
            retrograde=True,
        )
    )

    # Houses (Whole sign is common in Vedic, but we compute Placidus cusps + ascendant).
    cusps, ascmc = swe.houses_ex(jd, latitude, longitude, b"P", flags)
    ascendant = ascmc[0] % 360.0
    asc_sign, asc_sign_idx, _ = _sign_from_longitude(ascendant)

    # Whole-sign house assignment: house 1 = ascendant sign.
    for p in planets:
        p.house = ((p.sign_index - asc_sign_idx) % 12) + 1

    # Whole-sign house cusps (start of each sign, beginning from ascendant sign)
    houses = [((asc_sign_idx + i) % 12) * 30.0 for i in range(12)]

    return BirthChart(
        julian_day=jd,
        ascendant=ascendant,
        ascendant_sign=asc_sign,
        ascendant_sign_index=asc_sign_idx,
        houses=houses,
        planets=planets,
    )


def get_moon_longitude(chart: BirthChart) -> float:
    return next(p.longitude for p in chart.planets if p.name == "Moon")


def sign_lord(sign_index: int) -> str:
    return SIGN_LORDS[sign_index % 12]
