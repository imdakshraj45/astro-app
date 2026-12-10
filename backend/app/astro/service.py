"""High-level service that produces a complete chart bundle for the API/LLM."""
from __future__ import annotations

from dataclasses import asdict
from datetime import datetime, timezone

from .analysis import build_analysis
from .constants import DIVISIONAL_CHARTS, SIGN_LORDS
from .dasha import compute_vimshottari, find_current_dasha
from .divisional import compute_divisional_chart
from .ephemeris import BirthChart, compute_birth_chart
from .geo import geocode_place, local_to_utc
from .kp import build_kp
from .matching import compute_ashtakoota
from .transits import compute_transits


def _ordinal(n: int) -> str:
    """Return an ordinal string for a house number, e.g. 1 -> '1st'."""
    suffix = "th" if 11 <= (n % 100) <= 13 else {1: "st", 2: "nd", 3: "rd"}.get(n % 10, "th")
    return f"{n}{suffix}"


def _describe_d1(ascendant: dict, planets: list[dict]) -> str:
    """Build a plain-language description of the D1 (Rasi) chart for the LLM."""
    asc_deg = ascendant["longitude"] % 30
    lines = [
        "D1 (Rasi) — the main birth chart representing the physical self, body and overall life. "
        f"Ascendant (Lagna) is {ascendant['sign']} at {asc_deg:.2f}\u00b0, ruled by {ascendant['lord']}."
    ]
    for p in planets:
        retro = ", retrograde" if p["retrograde"] else ""
        lines.append(
            f"{p['name']} is in {p['sign']} in the {_ordinal(p['house'])} house "
            f"at {p['degree_in_sign']:.2f}\u00b0, in {p['nakshatra']} nakshatra "
            f"(pada {p['nakshatra_pada']}, ruled by {p['nakshatra_lord']}){retro}."
        )
    return " ".join(lines)


def _describe_varga(key: str, label: str, desc: str, dchart: dict) -> str:
    """Build a plain-language description of a divisional (varga) chart for the LLM."""
    parts = [
        f"{key} ({label}) — governs {desc.lower()}. "
        f"Ascendant is {dchart['ascendant_sign']}."
    ]
    for p in dchart["planets"]:
        retro = ", retrograde" if p.get("retrograde") else ""
        parts.append(
            f"{p['name']} is in {p['sign']} in the {_ordinal(p['house'])} house "
            f"at {p['degree']:.2f}\u00b0{retro}."
        )
    return " ".join(parts)


def build_full_chart(date_str: str, time_str: str, place: str) -> dict:
    """Produce the full computed astrology bundle from birth details."""
    latitude, longitude, address = geocode_place(place)
    utc_dt, tz_name = local_to_utc(date_str, time_str, latitude, longitude)

    chart: BirthChart = compute_birth_chart(utc_dt, latitude, longitude)

    # Local birth datetime (for panchanga weekday etc.)
    try:
        local_dt = datetime.strptime(f"{date_str} {time_str}", "%Y-%m-%d %H:%M")
    except ValueError:
        local_dt = None

    planets = [
        {
            "name": p.name,
            "longitude": round(p.longitude, 4),
            "sign": p.sign,
            "sign_index": p.sign_index,
            "degree_in_sign": round(p.degree_in_sign, 4),
            "nakshatra": p.nakshatra,
            "nakshatra_pada": p.nakshatra_pada,
            "nakshatra_lord": p.nakshatra_lord,
            "house": p.house,
            "retrograde": p.retrograde,
        }
        for p in chart.planets
    ]

    # Divisional charts D1..D60
    divisional = {key: compute_divisional_chart(chart, key) for key in DIVISIONAL_CHARTS}
    for key, (label, desc) in DIVISIONAL_CHARTS.items():
        divisional[key]["label"] = label
        divisional[key]["description"] = desc
        divisional[key]["narrative"] = _describe_varga(key, label, desc, divisional[key])

    # Dasha
    dashas = compute_vimshottari(chart, utc_dt)
    now = datetime.now(timezone.utc).replace(tzinfo=None)
    current = find_current_dasha(dashas, now)

    def _serialize_periods(periods: list) -> list[dict]:
        result = []
        for p in periods:
            entry = {"lord": p.lord, "start": p.start.isoformat(), "end": p.end.isoformat()}
            if p.sub:
                entry["sub"] = _serialize_periods(p.sub)
            result.append(entry)
        return result

    dasha_out = _serialize_periods(dashas)

    # Deep analysis: dignities, panchanga, yogas, aspects, bhavas, ashtakavarga
    analysis = build_analysis(chart, local_dt)

    ascendant_out = {
        "longitude": round(chart.ascendant, 4),
        "sign": chart.ascendant_sign,
        "sign_index": chart.ascendant_sign_index,
        "lord": SIGN_LORDS[chart.ascendant_sign_index],
    }

    # Plain-language descriptions of every chart so the LLM has ready-made,
    # unambiguous context (each planet's sign, house and degree in every varga).
    chart_descriptions = {"D1": _describe_d1(ascendant_out, planets)}
    for key in DIVISIONAL_CHARTS:
        if key == "D1":
            continue
        chart_descriptions[key] = divisional[key]["narrative"]

    return {
        "input": {"date": date_str, "time": time_str, "place": place},
        "location": {
            "latitude": round(latitude, 6),
            "longitude": round(longitude, 6),
            "address": address,
            "timezone": tz_name,
            "utc_datetime": utc_dt.isoformat(),
        },
        "ascendant": ascendant_out,
        "planets": planets,
        "divisional_charts": divisional,
        "chart_descriptions": chart_descriptions,
        "vimshottari_dasha": dasha_out,
        "current_dasha": current,
        "analysis": analysis,
        "transits": compute_transits(chart, now),
        # Krishnamurti Paddhati: its own ayanamsa, Placidus cusps and dasha (see astro/kp.py).
        "kp": build_kp(utc_dt, latitude, longitude, tz_name, now),
    }


def _chart_for(date_str: str, time_str: str, place: str) -> tuple[BirthChart, str]:
    latitude, longitude, address = geocode_place(place)
    utc_dt, _ = local_to_utc(date_str, time_str, latitude, longitude)
    return compute_birth_chart(utc_dt, latitude, longitude), address


def build_match(boy: tuple[str, str, str], girl: tuple[str, str, str]) -> dict:
    """Compute Ashtakoota (36-guna) compatibility between two birth charts."""
    boy_chart, boy_addr = _chart_for(*boy)
    girl_chart, girl_addr = _chart_for(*girl)
    result = compute_ashtakoota(boy_chart, girl_chart)

    def _summary(chart: BirthChart, addr: str) -> dict:
        moon = next(p for p in chart.planets if p.name == "Moon")
        return {
            "address": addr,
            "moon_sign": moon.sign,
            "nakshatra": moon.nakshatra,
            "ascendant": chart.ascendant_sign,
        }

    result["boy_summary"] = _summary(boy_chart, boy_addr)
    result["girl_summary"] = _summary(girl_chart, girl_addr)
    return result
