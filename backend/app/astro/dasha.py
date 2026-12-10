"""Vimshottari Dasha calculations based on Moon's nakshatra."""
from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime, timedelta

from .constants import VIMSHOTTARI_ORDER, VIMSHOTTARI_YEARS
from .ephemeris import BirthChart, get_moon_longitude

_YEAR_DAYS = 365.2425
_NAK_SPAN = 360.0 / 27.0


LEVEL_NAMES = ("maha", "antar", "pratyantar", "sookshma", "prana")


@dataclass
class DashaPeriod:
    lord: str
    start: datetime
    end: datetime
    level: str
    sub: list["DashaPeriod"] | None = None


def _moon_nakshatra_lord_and_balance(moon_lon: float) -> tuple[str, float]:
    """Return (starting maha-dasha lord, fraction of nakshatra already elapsed)."""
    nak_idx = int(moon_lon // _NAK_SPAN) % 27
    lord = VIMSHOTTARI_ORDER[nak_idx % 9]
    pos_in_nak = moon_lon - nak_idx * _NAK_SPAN
    elapsed_fraction = pos_in_nak / _NAK_SPAN
    return lord, elapsed_fraction


def _add_years(dt: datetime, years: float) -> datetime:
    return dt + timedelta(days=years * _YEAR_DAYS)


def period_years(period: DashaPeriod) -> float:
    """Length of a period in the dasha years used to lay it out (e.g. 0.3 for Sun–Sun)."""
    return (period.end - period.start).total_seconds() / 86400.0 / _YEAR_DAYS


def compute_vimshottari(chart: BirthChart, birth_dt_utc: datetime, num_maha: int = 9) -> list[DashaPeriod]:
    """Compute Maha dashas with 5 levels deep (Maha/Antar/Pratyantar/Sookshma/Prana)."""
    return vimshottari_from_moon(get_moon_longitude(chart), birth_dt_utc, num_maha=num_maha)


def vimshottari_from_moon(
    moon_lon: float,
    birth_dt_utc: datetime,
    num_maha: int = 9,
    levels: int = len(LEVEL_NAMES),
) -> list[DashaPeriod]:
    """Vimshottari periods from birth, `levels` deep (2 = maha + antar ... 5 = down to prana).

    The mahadasha of the Moon's nakshatra lord was already running at birth. It is laid
    out on its full-length timeline (beginning before birth) so that its antar/pratyantar
    periods land on their true dates, and is then clipped to start at birth — e.g. a
    Venus mahadasha with 10y balance opens in whichever antardasha is running at birth,
    not with a Venus antardasha squeezed into the balance.
    """
    start_lord, elapsed_fraction = _moon_nakshatra_lord_and_balance(moon_lon)
    start_idx = VIMSHOTTARI_ORDER.index(start_lord)

    cursor = _add_years(birth_dt_utc, -VIMSHOTTARI_YEARS[start_lord] * elapsed_fraction)
    periods: list[DashaPeriod] = []
    for i in range(num_maha):
        lord = VIMSHOTTARI_ORDER[(start_idx + i) % 9]
        years = VIMSHOTTARI_YEARS[lord]
        maha_end = _add_years(cursor, years)
        subs = _compute_sub_periods(lord, cursor, years, depth=1, max_depth=levels)
        periods.append(DashaPeriod(lord=lord, start=cursor, end=maha_end, level="maha", sub=subs or None))
        cursor = maha_end

    periods[0] = _clip_to_birth(periods[0], birth_dt_utc)
    return periods


def _clip_to_birth(period: DashaPeriod, birth: datetime) -> DashaPeriod:
    """Drop sub-periods that ended before birth and start the running ones at birth."""
    if period.start >= birth:
        return period
    subs = [_clip_to_birth(s, birth) for s in (period.sub or []) if s.end > birth]
    return DashaPeriod(lord=period.lord, start=birth, end=period.end, level=period.level, sub=subs or None)


def _compute_sub_periods(
    parent_lord: str,
    parent_start: datetime,
    parent_years: float,
    depth: int,
    max_depth: int = len(LEVEL_NAMES),
) -> list[DashaPeriod]:
    """Recursively compute sub-periods (depth 1=antar, 2=pratyantar, 3=sookshma, 4=prana) below `max_depth`."""
    if depth >= max_depth:
        return []

    subs: list[DashaPeriod] = []
    start_idx = VIMSHOTTARI_ORDER.index(parent_lord)
    cursor = parent_start
    for i in range(9):
        lord = VIMSHOTTARI_ORDER[(start_idx + i) % 9]
        sub_years = parent_years * VIMSHOTTARI_YEARS[lord] / 120.0
        sub_end = _add_years(cursor, sub_years)
        children = _compute_sub_periods(lord, cursor, sub_years, depth + 1, max_depth)
        subs.append(DashaPeriod(lord=lord, start=cursor, end=sub_end, level=LEVEL_NAMES[depth], sub=children or None))
        cursor = sub_end
    return subs


def find_current_dasha(periods: list[DashaPeriod], now: datetime) -> dict:
    """Return the currently running dasha at all 5 levels."""
    result = {level: None for level in LEVEL_NAMES}

    def _find(period_list: list[DashaPeriod]):
        for p in period_list:
            if p.start <= now < p.end:
                result[p.level] = p.lord
                if p.sub:
                    _find(p.sub)
                break

    for maha in periods:
        if maha.start <= now < maha.end:
            result["maha"] = maha.lord
            if maha.sub:
                _find(maha.sub)
            break

    return result
