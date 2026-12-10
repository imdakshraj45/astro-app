"""Resolve place -> lat/lon and local birth time -> UTC."""
from __future__ import annotations

from datetime import datetime

import pytz
from geopy.geocoders import Nominatim
from timezonefinder import TimezoneFinder

_geolocator = Nominatim(user_agent="astro-app")
_tf = TimezoneFinder()


def geocode_place(place: str) -> tuple[float, float, str]:
    """Return (latitude, longitude, resolved_address)."""
    location = _geolocator.geocode(place, timeout=10)
    if location is None:
        raise ValueError(f"Could not geocode place: {place}")
    return location.latitude, location.longitude, location.address


def search_places(query: str, limit: int = 5) -> list[dict]:
    """Return a list of matching places for autocomplete suggestions."""
    if len(query.strip()) < 3:
        return []
    results = _geolocator.geocode(query, exactly_one=False, limit=limit, timeout=10)
    if not results:
        return []
    return [
        {
            "label": loc.address,
            "latitude": loc.latitude,
            "longitude": loc.longitude,
        }
        for loc in results
    ]


def local_to_utc(date_str: str, time_str: str, latitude: float, longitude: float) -> tuple[datetime, str]:
    """Convert local birth date/time at given coordinates to a naive UTC datetime.

    date_str: 'YYYY-MM-DD', time_str: 'HH:MM' (24h).
    Returns (utc_datetime_naive, tz_name).
    """
    tz_name = _tf.timezone_at(lat=latitude, lng=longitude)
    if tz_name is None:
        tz_name = "UTC"
    tz = pytz.timezone(tz_name)

    naive_local = datetime.strptime(f"{date_str} {time_str}", "%Y-%m-%d %H:%M")
    localized = tz.localize(naive_local)
    utc_dt = localized.astimezone(pytz.utc).replace(tzinfo=None)
    return utc_dt, tz_name
