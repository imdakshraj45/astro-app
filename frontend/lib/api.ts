import type { BirthInput, ChartData, KPRulingPlanets, MatchResult } from "./types";

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"
).replace(/\/+$/, "");

export interface PlaceSuggestion {
  label: string;
  latitude: number;
  longitude: number;
}

export async function searchPlaces(query: string): Promise<PlaceSuggestion[]> {
  if (query.trim().length < 3) return [];

  const res = await fetch(
    `${API_BASE_URL}/api/places?q=${encodeURIComponent(query)}`
  );

  if (!res.ok) return [];

  const data = await res.json();
  return data.results ?? [];
}

export async function fetchChart(input: BirthInput): Promise<ChartData> {
  const res = await fetch(`${API_BASE_URL}/api/chart`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || "Failed to compute chart");
  }

  return res.json();
}

export async function fetchPrediction(
  input: BirthInput,
  question?: string
): Promise<{ chart: ChartData; reading: string }> {
  const res = await fetch(`${API_BASE_URL}/api/predict`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...input, question }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || "Failed to get prediction");
  }

  return res.json();
}

export async function fetchRulingPlanets(
  latitude: number,
  longitude: number,
  timezone: string
): Promise<KPRulingPlanets> {
  const params = new URLSearchParams({
    lat: String(latitude),
    lon: String(longitude),
    tz: timezone,
  });

  const res = await fetch(
    `${API_BASE_URL}/api/kp/ruling-planets?${params}`
  );

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || "Failed to cast ruling planets");
  }

  return res.json();
}

export async function fetchMatch(
  boy: BirthInput,
  girl: BirthInput
): Promise<MatchResult> {
  const res = await fetch(`${API_BASE_URL}/api/match`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ boy, girl }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || "Failed to compute match");
  }

  return res.json();
}
