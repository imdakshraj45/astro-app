"""FastAPI application exposing chart computation and LLM prediction endpoints."""
from __future__ import annotations

import pytz
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from .astro.geo import search_places
from .astro.kp import ruling_planets_now
from .astro.service import build_full_chart, build_match
from .llm import generate_prediction

load_dotenv()

app = FastAPI(title="Vedic Astrology API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


class BirthDetails(BaseModel):
    date: str = Field(..., description="Birth date YYYY-MM-DD", examples=["1990-05-15"])
    time: str = Field(..., description="Birth time HH:MM (24h)", examples=["14:30"])
    place: str = Field(..., description="Birth place", examples=["Mumbai, India"])


class PredictionRequest(BirthDetails):
    question: str | None = Field(None, description="Optional specific question")


class MatchRequest(BaseModel):
    boy: BirthDetails
    girl: BirthDetails


@app.get("/health")
def health() -> dict:
    return {"status": "ok"}


@app.get("/api/places")
def places(q: str) -> dict:
    """Autocomplete suggestions for place of birth."""
    try:
        return {"results": search_places(q)}
    except Exception:  # noqa: BLE001
        return {"results": []}


@app.post("/api/chart")
def chart(details: BirthDetails) -> dict:
    try:
        return build_full_chart(details.date, details.time, details.place)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:  # noqa: BLE001
        raise HTTPException(status_code=500, detail=f"Calculation error: {e}")


@app.get("/api/kp/ruling-planets")
def kp_ruling_planets(
    lat: float = Query(..., ge=-90, le=90),
    lon: float = Query(..., ge=-180, le=180),
    tz: str = Query(..., description="IANA timezone, e.g. Asia/Kolkata"),
) -> dict:
    """KP ruling planets for the current moment at a place (re-cast at the time of judgement)."""
    try:
        return ruling_planets_now(lat, lon, tz)
    except pytz.UnknownTimeZoneError:
        raise HTTPException(status_code=400, detail=f"Unknown timezone: {tz}")
    except Exception as e:  # noqa: BLE001
        raise HTTPException(status_code=500, detail=f"Calculation error: {e}")


@app.post("/api/match")
def match(req: MatchRequest) -> dict:
    try:
        return build_match(
            (req.boy.date, req.boy.time, req.boy.place),
            (req.girl.date, req.girl.time, req.girl.place),
        )
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:  # noqa: BLE001
        raise HTTPException(status_code=500, detail=f"Matching error: {e}")


@app.post("/api/predict")
def predict(req: PredictionRequest) -> dict:
    try:
        chart_data = build_full_chart(req.date, req.time, req.place)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

    try:
        reading = generate_prediction(chart_data, req.question)
    except KeyError as e:
        key = str(e).strip("'")
        raise HTTPException(
            status_code=500,
            detail=(
                f"LLM not configured: environment variable {key} is missing. "
                "Set your provider and API key in backend/.env "
                "(LLM_PROVIDER + the matching *_API_KEY / GITHUB_TOKEN), then restart the backend."
            ),
        )
    except Exception as e:  # noqa: BLE001
        raise HTTPException(status_code=502, detail=f"LLM error: {e}")

    return {"chart": chart_data, "reading": reading}
