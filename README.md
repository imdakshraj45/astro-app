# ✦ Vedic Astrology AI

A full-stack application that computes accurate **sidereal (Lahiri ayanamsa)** Vedic
astrology charts using the **Swiss Ephemeris**, generates all divisional charts
**D1–D60**, calculates a 3-level **Vimshottari Dasha** timeline, runs a **deep
classical analysis** (dignities, panchanga, yogas, aspects, bhavas, ashtakavarga),
and produces **AI-powered predictions** using a configurable LLM
(free local **Ollama**, or OpenAI / Anthropic Claude / GitHub Models).

You provide **Date of Birth, Time of Birth, and Place of Birth** — the app does the rest.

## Architecture

```
astro-app/
├── backend/            FastAPI + Swiss Ephemeris calculation engine
│   └── app/
│       ├── astro/      ephemeris, divisional charts, dasha, geocoding
│       ├── llm.py      multi-provider LLM prediction service
│       └── main.py     FastAPI endpoints
└── frontend/           Next.js (App Router, TypeScript) UI
    ├── app/            pages, layout, styles
    ├── components/     BirthForm, NorthIndianChart, ChatPanel
    └── lib/            API client + types
```

## What it computes

- **Planetary positions** (sidereal): sign, degree, house (whole-sign), nakshatra, pada, retrograde
- **Ascendant (Lagna)** and its lord
- **16 divisional charts**: D1, D2, D3, D4, D7, D9, D10, D12, D16, D20, D24, D27, D30, D40, D45, D60
- **Vimshottari Dasha (3 levels)**: Mahadasha → Antardasha → Pratyantardasha, with current-period detection
- **Deep analysis:**
  - **Dignities** — exalted / debilitated / moolatrikona / own / friendly / enemy / neutral, retrograde, combustion, benefic-malefic nature, karaka
  - **Panchanga** — tithi, paksha, vara (weekday) & lord, nakshatra, nithya yoga, karana
  - **Yogas** — Gaja Kesari, Pancha Mahapurusha, Budha-Aditya, Chandra-Mangala, Raja, Dhana, Neecha Bhanga, Kemadruma
  - **Aspects (Graha Drishti)** — including special aspects of Mars, Jupiter, Saturn
  - **Bhava (house) analysis** — each house's sign, lord, lord placement, occupants, significations
  - **Ashtakavarga** — Sarvashtakavarga bindus per sign + each planet's BAV total
- **KP (Krishnamurti Paddhati) tab** — KP details, Nirayana Bhava Chalit (KP wheel + North Indian
  chart on Placidus cusps), ruling planets (birth + casting time), planet & cusp tables with
  sign / star / sub / sub-sub lords, significators of planets and of houses (levels A–D), and a
  Mahadasha → Antar Dasha → Pratyantar Dasha drill-down
- **AI interpretation**: full readings and answers to specific questions, grounded in all the above

Place → coordinates via geocoding (Nominatim), and local birth time → UTC via timezone lookup.

## Prerequisites

- **Python 3.11–3.13** (3.13 recommended; 3.14 not yet supported by all deps)
- **Node.js 18+**
- An LLM — either **Ollama** (free, local, no key) or an API key for OpenAI / Anthropic / GitHub Models

---

# ▶ How to run the app (daily start)

Everything is already installed. Just start the **three servers**, each in its own terminal.

## Step 1 — Start the LLM (Ollama)

**Terminal 1:**

```bash
ollama serve
```

## Step 2 — Start the backend

**Terminal 2:**

```bash
cd astro-app/backend
source .venv/bin/activate
uvicorn app.main:app --reload --port 8000
```

## Step 3 — Start the frontend

**Terminal 3:**

```bash
cd astro-app/frontend
npm run dev
```

Open **http://localhost:3000**, enter your **Date / Time / Place of birth**, and generate the charts.

> **Keep all three terminals running** while you use the app. If a page shows no data,
> make sure the backend (8000), frontend (3000), and — for AI readings — Ollama (11434) are all up.

---

## First-time setup (only if not installed yet)

<details>
<summary>Expand — one-time install steps</summary>

**Ollama (free local LLM):**

```bash
brew install ollama
ollama pull llama3.2
```

**Backend:**

```bash
cd astro-app/backend
python3.13 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env      # configure LLM — see below
```

**Frontend:**

```bash
cd astro-app/frontend
npm install
cp .env.local.example .env.local   # BACKEND_URL defaults to http://localhost:8000
```

**LLM config (`backend/.env`)** — pick one provider:

| Option | `.env` settings |
|--------|-----------------|
| **Ollama** (free, local — default) | `LLM_PROVIDER=ollama`  ·  `OLLAMA_BASE_URL=http://localhost:11434/v1`  ·  `OLLAMA_MODEL=llama3.2` |
| **OpenAI** | `LLM_PROVIDER=openai`  ·  `OPENAI_API_KEY=...`  ·  `OPENAI_MODEL=gpt-4o` |
| **Anthropic** | `LLM_PROVIDER=anthropic`  ·  `ANTHROPIC_API_KEY=...`  ·  `ANTHROPIC_MODEL=claude-3-5-sonnet-20241022` |
| **GitHub Models** | `LLM_PROVIDER=github`  ·  `GITHUB_TOKEN=...`  ·  `GITHUB_MODEL=gpt-4o` |

After editing `.env`, the backend auto-reloads (it runs with `--reload`).

</details>

## (Optional) Quick test without the UI

```bash
curl -X POST http://localhost:8000/api/chart \
  -H "Content-Type: application/json" \
  -d '{"date":"1990-05-15","time":"14:30","place":"Mumbai, India"}'
```

---

## API endpoints

- `POST /api/chart` → `{ date, time, place }` → full computed chart + analysis bundle (no LLM)
- `POST /api/predict` → `{ date, time, place, question? }` → `{ chart, reading }` (uses the LLM)
- `GET /api/places?q=` → place autocomplete suggestions
- `GET /api/kp/ruling-planets?lat=&lon=&tz=` → KP ruling planets for the current moment at a place
- `GET /health`

## Notes on accuracy

- Uses **Lahiri (Chitrapaksha)** ayanamsa, the standard for Vedic astrology.
- Houses use the **whole-sign** system (house 1 = ascendant sign), as is common in Jyotish.
- Divisional charts follow classical **Parashari** rules.
- Rahu uses the **mean node**; Ketu = Rahu + 180°.
- Ashtakavarga uses the classical Bhinnashtakavarga benefic tables (SAV total = 337).
- The **KP tab** follows KP conventions instead: **Krishnamurti ayanamsa** (≈6′ less than Lahiri),
  **Placidus** cusps (Porphyry inside the polar circles, where Placidus is undefined), the **true
  node**, and a dasha computed from the KP Moon — so its positions and dasha dates differ slightly
  from the other tabs.

## Disclaimer

Astrology is offered here for reflection and guidance, not as deterministic prediction.
The AI interpretations are generated from the computed chart data and should be taken
as one perspective among many.

## RUNNING STEPS

Updated. The "How to run the app (daily start)" section now shows only the three start commands — no reinstalling:

Terminal 1 — ollama serve

Terminal 2 — cd astro-app/backend → source .venv/bin/activate → uvicorn app.main:app --reload --port 8000

cmd 1: cd backend
cmd 2: source .venv/bin/activate
cmd 3: uvicorn app.main:app --reload --port 8000

Terminal 3 — cd astro-app/frontend → npm run dev