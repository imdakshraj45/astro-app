"use client";

import { useState } from "react";
import { fetchMatch } from "@/lib/api";
import type { BirthInput, MatchResult } from "@/lib/types";

const EMPTY: BirthInput = { date: "", time: "", place: "" };

export default function MatchingPanel({ input }: { input: BirthInput | null }) {
  const [boy, setBoy] = useState<BirthInput>(input ?? EMPTY);
  const [girl, setGirl] = useState<BirthInput>(EMPTY);
  const [result, setResult] = useState<MatchResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      setResult(await fetchMatch(boy, girl));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <div className="card">
        <h2>Kundli Milan — Ashtakoota Matching (36 Gunas)</h2>
        <p className="legend-note" style={{ marginTop: 0 }}>
          Classical marriage compatibility from both partners&apos; Moon signs and nakshatras:
          eight kootas totalling 36 points. 18+ is traditionally acceptable. Person 1 is prefilled
          from the chart you generated.
        </p>
        <form onSubmit={onSubmit} className="match-form">
          <PersonFields title="Person 1 (Boy)" value={boy} onChange={setBoy} />
          <PersonFields title="Person 2 (Girl)" value={girl} onChange={setGirl} />
          <button type="submit" disabled={loading || !girl.date || !girl.time || !girl.place}>
            {loading ? "Matching…" : "Match Kundlis"}
          </button>
        </form>
        {error && <div className="error-banner" style={{ marginTop: 12 }}>{error}</div>}
      </div>

      {result && <MatchResultCard result={result} />}
    </>
  );
}

function PersonFields({
  title,
  value,
  onChange,
}: {
  title: string;
  value: BirthInput;
  onChange: (v: BirthInput) => void;
}) {
  return (
    <fieldset className="match-person">
      <legend>{title}</legend>
      <label>
        Date of birth
        <input
          type="date"
          value={value.date}
          onChange={(e) => onChange({ ...value, date: e.target.value })}
          required
        />
      </label>
      <label>
        Time of birth
        <input
          type="time"
          value={value.time}
          onChange={(e) => onChange({ ...value, time: e.target.value })}
          required
        />
      </label>
      <label>
        Place of birth
        <input
          type="text"
          placeholder="City, Country"
          value={value.place}
          onChange={(e) => onChange({ ...value, place: e.target.value })}
          required
        />
      </label>
    </fieldset>
  );
}

function MatchResultCard({ result }: { result: MatchResult }) {
  const pct = (result.total / result.max_total) * 100;
  const tone = result.total >= 25 ? "good" : result.total >= 18 ? "ok" : "bad";
  return (
    <div className="card">
      <h2>Match Result</h2>

      <div className={`match-score ${tone}`}>
        <div className="match-total">
          {result.total}
          <span className="match-max">/ {result.max_total}</span>
        </div>
        <div className="match-meter">
          <div className="match-meter-fill" style={{ width: `${pct}%` }} />
        </div>
        <p className="match-verdict">{result.verdict}</p>
      </div>

      <div className="match-summaries">
        <div>
          <strong>Boy:</strong> Moon in {result.boy_summary.moon_sign} ·{" "}
          {result.boy_summary.nakshatra} · Asc {result.boy_summary.ascendant}
        </div>
        <div>
          <strong>Girl:</strong> Moon in {result.girl_summary.moon_sign} ·{" "}
          {result.girl_summary.nakshatra} · Asc {result.girl_summary.ascendant}
        </div>
      </div>

      <div className="table-scroll">
        <table className="planets">
          <thead>
            <tr>
              <th>Koota</th><th>Area</th><th>Boy</th><th>Girl</th><th>Points</th><th>Max</th>
            </tr>
          </thead>
          <tbody>
            {result.kootas.map((k) => (
              <tr key={k.koota}>
                <td><strong>{k.koota}</strong></td>
                <td style={{ color: "var(--muted)", fontSize: 12 }}>{k.area}</td>
                <td>{k.boy}</td>
                <td>{k.girl}</td>
                <td className={k.points === 0 ? "koota-zero" : k.points === k.max ? "koota-full" : ""}>
                  {k.points}
                </td>
                <td>{k.max}</td>
              </tr>
            ))}
            <tr className="av-total-row">
              <td colSpan={4}><strong>Total</strong></td>
              <td><strong>{result.total}</strong></td>
              <td><strong>{result.max_total}</strong></td>
            </tr>
          </tbody>
        </table>
      </div>

      <div className={`dosha-item ${result.manglik.boy !== result.manglik.girl ? "present" : ""}`} style={{ marginTop: 14 }}>
        <div className="dosha-head">
          <span className="dosha-name">Mangal Dosha Check</span>
          <span className="dosha-flag off">
            Boy: {result.manglik.boy ? "Manglik" : "Non-Manglik"} · Girl:{" "}
            {result.manglik.girl ? "Manglik" : "Non-Manglik"}
          </span>
        </div>
        <p className="dosha-desc">{result.manglik.note}</p>
      </div>

      <p className="legend-note">
        Nadi (8) and Bhakoot (7) carry the most weight — a zero there is traditionally treated as
        a strong caution even with a high total. Guna Milan is one lens; full chart matching
        (dashas, D9, seventh houses) gives the deeper picture.
      </p>
    </div>
  );
}
