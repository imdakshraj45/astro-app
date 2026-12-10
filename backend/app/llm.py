"""Multi-provider LLM service for astrology predictions and Q&A.

Supports OpenAI, Anthropic Claude, and GitHub Models (OpenAI-compatible endpoint).
Provider is selected via the LLM_PROVIDER env var.
"""
from __future__ import annotations

import json
import os

SYSTEM_PROMPT = (
    "You are an expert Vedic (Jyotish) astrologer trained on classical texts such as "
    "Brihat Parashara Hora Shastra, Phaladeepika, and Saravali. You are given precise, "
    "pre-computed sidereal (Lahiri ayanamsa) chart data: planetary positions, the ascendant, "
    "all divisional charts (D1-D60), nakshatras, and the Vimshottari dasha timeline.\n\n"
    "The data also contains a rich 'analysis' block:\n"
    "- 'dignities': each planet's dignity (exalted/debilitated/moolatrikona/own/friendly/enemy/"
    "neutral), retrograde, combustion, benefic/malefic nature, and karaka (significations).\n"
    "- 'panchanga': tithi, paksha, vara (weekday) & lord, nakshatra, nithya yoga, karana.\n"
    "- 'yogas': detected planetary combinations (e.g. Gaja Kesari, Pancha Mahapurusha, Raja, "
    "Dhana, Budha-Aditya, Neecha Bhanga, Kemadruma) with descriptions.\n"
    "- 'aspects': graha drishti — which houses each planet aspects.\n"
    "- 'houses': each bhava's sign, lord, where the lord is placed, occupants, significations.\n"
    "- 'ashtakavarga': Sarvashtakavarga bindus per sign (strength) and each planet's BAV total.\n"
    "- 'doshas': classical afflictions (Manglik, Kaal Sarp, Grahan, Guru Chandal, Vish yoga) "
    "with whether each is present and why.\n\n"
    "There is also a 'transits' block: current (gochar) planetary positions with houses counted "
    "from natal Lagna and Moon, plus the full Sade Sati timeline (Saturn's 7.5-year cycle over "
    "the natal Moon) with the currently running phase, if any.\n\n"
    "Rules:\n"
    "1. Base every statement on the provided chart data. Reference specific planets, signs, "
    "houses, nakshatras, dignities, yogas, ashtakavarga strength, and dashas.\n"
    "2. Give balanced, constructive guidance. Avoid fatalistic or fear-inducing predictions.\n"
    "3. When asked about a life area, identify the relevant house, its lord, and the divisional "
    "chart (e.g. D9 for marriage, D10 for career), then interpret using dignity and yogas.\n"
    "4. Tie timing to the current and upcoming dasha periods (Maha -> Antar -> Pratyantar).\n"
    "5. Cite the yogas and planetary dignities that justify each conclusion.\n"
    "6. Be clear, structured, and thorough. Use headings and bullet points.\n"
    "7. Add a short disclaimer that astrology is for guidance and reflection, not certainty."
)


def _build_user_message(chart: dict, question: str | None) -> str:
    parts = ["Here is the computed Vedic chart data."]

    # Plain-language, per-chart descriptions (planet -> sign, house, degree in
    # every divisional chart). Placed first so the model can reason directly
    # from clear sentences without having to parse the raw JSON.
    descriptions = chart.get("chart_descriptions")
    if descriptions:
        parts.append("\n## Chart descriptions (read these first)")
        for key, text in descriptions.items():
            parts.append(f"\n{text}")

    # The KP block (Krishnamurti ayanamsa, Placidus bhavas) is for the KP tab only; the
    # prompt above describes the Lahiri/whole-sign data, so keep the two systems apart.
    structured = {k: v for k, v in chart.items() if k != "kp"}
    parts += [
        "\n## Full structured data (JSON)",
        "```json",
        json.dumps(structured, indent=2, default=str),
        "```",
    ]
    if question:
        parts.append(f"\nUser question: {question}")
    else:
        parts.append(
            "\nProvide a comprehensive general reading: personality, career, wealth, "
            "relationships, health, and current dasha guidance."
        )
    return "\n".join(parts)


def _call_openai_compatible(base_url: str | None, api_key: str, model: str, system: str, user: str) -> str:
    from openai import OpenAI

    client = OpenAI(api_key=api_key, base_url=base_url) if base_url else OpenAI(api_key=api_key)
    resp = client.chat.completions.create(
        model=model,
        messages=[
            {"role": "system", "content": system},
            {"role": "user", "content": user},
        ],
        temperature=0.7,
    )
    return resp.choices[0].message.content or ""


def _call_anthropic(api_key: str, model: str, system: str, user: str) -> str:
    import anthropic

    client = anthropic.Anthropic(api_key=api_key)
    resp = client.messages.create(
        model=model,
        max_tokens=2048,
        system=system,
        messages=[{"role": "user", "content": user}],
    )
    return "".join(block.text for block in resp.content if block.type == "text")


def generate_prediction(chart: dict, question: str | None = None) -> str:
    provider = os.getenv("LLM_PROVIDER", "openai").lower()
    user_msg = _build_user_message(chart, question)

    if provider == "ollama":
        # Free, local, no API key. Ollama exposes an OpenAI-compatible endpoint.
        base_url = os.getenv("OLLAMA_BASE_URL", "http://localhost:11434/v1")
        model = os.getenv("OLLAMA_MODEL", "llama3.2")
        return _call_openai_compatible(base_url, "ollama", model, SYSTEM_PROMPT, user_msg)

    if provider == "anthropic":
        api_key = os.environ["ANTHROPIC_API_KEY"]
        model = os.getenv("ANTHROPIC_MODEL", "claude-3-5-sonnet-20241022")
        return _call_anthropic(api_key, model, SYSTEM_PROMPT, user_msg)

    if provider == "github":
        api_key = os.environ["GITHUB_TOKEN"]
        base_url = os.getenv("GITHUB_MODELS_BASE_URL", "https://models.inference.ai.azure.com")
        model = os.getenv("GITHUB_MODEL", "gpt-4o")
        return _call_openai_compatible(base_url, api_key, model, SYSTEM_PROMPT, user_msg)

    # default: openai
    api_key = os.environ["OPENAI_API_KEY"]
    model = os.getenv("OPENAI_MODEL", "gpt-4o")
    return _call_openai_compatible(None, api_key, model, SYSTEM_PROMPT, user_msg)
