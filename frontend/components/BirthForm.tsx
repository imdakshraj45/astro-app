"use client";

import { useEffect, useRef, useState } from "react";
import type { BirthInput } from "@/lib/types";
import { searchPlaces, type PlaceSuggestion } from "@/lib/api";

export default function BirthForm({
  onSubmit,
  loading,
}: {
  onSubmit: (input: BirthInput) => void;
  loading: boolean;
}) {
  const [date, setDate] = useState("1990-05-15");
  const [time, setTime] = useState("14:30");
  const [place, setPlace] = useState("Mumbai, India");

  const [suggestions, setSuggestions] = useState<PlaceSuggestion[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [searching, setSearching] = useState(false);
  // When user picks a suggestion we skip the next debounced search.
  const skipNextSearch = useRef(false);
  const boxRef = useRef<HTMLDivElement>(null);

  // Debounced place search (starts at 3+ characters).
  useEffect(() => {
    if (skipNextSearch.current) {
      skipNextSearch.current = false;
      return;
    }
    if (place.trim().length < 3) {
      setSuggestions([]);
      return;
    }
    setSearching(true);
    const handle = setTimeout(async () => {
      const results = await searchPlaces(place);
      setSuggestions(results);
      setShowSuggestions(true);
      setSearching(false);
    }, 350);
    return () => clearTimeout(handle);
  }, [place]);

  // Close dropdown on outside click.
  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) {
        setShowSuggestions(false);
      }
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  function pickSuggestion(s: PlaceSuggestion) {
    skipNextSearch.current = true;
    setPlace(s.label);
    setShowSuggestions(false);
    setSuggestions([]);
  }

  return (
    <form
      className="card form"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit({ date, time, place });
      }}
    >
      <h2>Birth Details</h2>
      <label>
        Date of Birth
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
      </label>
      <label>
        Time of Birth
        <input type="time" value={time} onChange={(e) => setTime(e.target.value)} required />
      </label>
      <label>
        Place of Birth
        <div className="autocomplete" ref={boxRef}>
          <input
            type="text"
            value={place}
            onChange={(e) => setPlace(e.target.value)}
            onFocus={() => suggestions.length > 0 && setShowSuggestions(true)}
            placeholder="Type at least 3 letters…"
            autoComplete="off"
            required
          />
          {showSuggestions && (suggestions.length > 0 || searching) && (
            <ul className="suggestions-list">
              {searching && <li className="suggestion muted">Searching…</li>}
              {suggestions.map((s, i) => (
                <li
                  key={i}
                  className="suggestion"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    pickSuggestion(s);
                  }}
                >
                  {s.label}
                </li>
              ))}
            </ul>
          )}
        </div>
      </label>
      <button type="submit" disabled={loading}>
        {loading ? "Calculating…" : "Generate Charts"}
      </button>
    </form>
  );
}
