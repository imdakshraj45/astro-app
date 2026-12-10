"use client";

import { useMemo, useState } from "react";
import NorthIndianChart, { HouseHighlight } from "@/components/NorthIndianChart";
import type { ChartData, DashaPeriod } from "@/lib/types";

// Graha Drishti: houses aspected counting from the planet's own house.
const ASPECTS: Record<string, number[]> = {
  Sun: [7],
  Moon: [7],
  Mars: [4, 7, 8],
  Mercury: [7],
  Jupiter: [5, 7, 9],
  Venus: [7],
  Saturn: [3, 7, 10],
  Rahu: [5, 7, 9],
  Ketu: [5, 7, 9],
};

const LEVEL_LABELS = ["Mahadasha", "Antardasha", "Pratyantar", "Sookshma", "Prana"];

const SIGNS = [
  "Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo",
  "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces",
];

interface Selection {
  key: string; // unique id of the clicked period
  lords: string[]; // chain of dasha lords from maha down to clicked level
}

export default function LiveCharts({ data }: { data: ChartData }) {
  const chartKeys = Object.keys(data.divisional_charts);
  const [chartKey, setChartKey] = useState(chartKeys.includes("D1") ? "D1" : chartKeys[0]);
  const [maxDepth, setMaxDepth] = useState(5);
  const [selected, setSelected] = useState<Selection | null>(null);
  const [rashiPinned, setRashiPinned] = useState(false);
  const [rashiHover, setRashiHover] = useState(false);
  const showRashi = rashiPinned || rashiHover;

  const dc = data.divisional_charts[chartKey];

  const { highlights, details } = useMemo(() => {
    const houseSet = new Set<number>();
    const aspectMap = new Map<number, string[]>();
    const details: { lord: string; house: number | null; aspects: number[] }[] = [];

    for (const lord of selected?.lords ?? []) {
      const p = dc?.planets.find((pl) => pl.name === lord);
      if (!p) {
        details.push({ lord, house: null, aspects: [] });
        continue;
      }
      houseSet.add(p.house);
      const asp = (ASPECTS[lord] ?? [7]).map((off) => ((p.house - 1 + off - 1) % 12) + 1);
      for (const h of asp) {
        aspectMap.set(h, [...(aspectMap.get(h) ?? []), lord]);
      }
      details.push({ lord, house: p.house, aspects: asp });
    }

    const highlights: Record<number, HouseHighlight> = {};
    for (let h = 1; h <= 12; h++) {
      const inHouse = houseSet.has(h);
      const aspected = aspectMap.has(h);
      if (inHouse && aspected) highlights[h] = "both";
      else if (inHouse) highlights[h] = "house";
      else if (aspected) highlights[h] = "aspect";
    }
    return { highlights, details };
  }, [selected, dc]);

  const now = Date.now();

  function toggleSelect(key: string, lords: string[]) {
    setSelected((cur) => (cur?.key === key ? null : { key, lords }));
  }

  return (
    <div className="card">
      <h2 style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        Live Charts
        <span
          className="rashi-pop-anchor"
          onMouseEnter={() => setRashiHover(true)}
          onMouseLeave={() => setRashiHover(false)}
        >
          <button
            type="button"
            className="info-icon"
            aria-label="Show rashi numbers"
            aria-expanded={showRashi}
            title="Hover to preview · click to pin"
            onClick={() => setRashiPinned((p) => !p)}
          >
            &#9432;
          </button>
          {showRashi && (
            <div className={`rashi-pop ${rashiPinned ? "pinned" : ""}`} role="tooltip">
              <div className="rashi-pop-head">
                <strong>Rashi (Sign) Numbers</strong>
                {rashiPinned && (
                  <button
                    className="modal-close"
                    aria-label="Close"
                    onClick={() => setRashiPinned(false)}
                  >
                    ×
                  </button>
                )}
              </div>
              <div className="sign-legend">
                {SIGNS.map((name, i) => (
                  <div className="sign-legend-item" key={name}>
                    <span className="sign-num">{i + 1}</span>
                    <span>{name}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </span>
      </h2>
      <p className="legend-note" style={{ marginTop: 0 }}>
        Click any dasha period on the left. The houses occupied by its lord(s) and the houses
        they aspect (drishti) are highlighted on the chart.
      </p>

      <div className="live-controls">
        <label className="live-control">
          Chart
          <select value={chartKey} onChange={(e) => setChartKey(e.target.value)}>
            {chartKeys.map((k) => (
              <option key={k} value={k}>
                {k} · {data.divisional_charts[k].label}
              </option>
            ))}
          </select>
        </label>
        <label className="live-control">
          Dasha levels
          <select value={maxDepth} onChange={(e) => setMaxDepth(Number(e.target.value))}>
            {[2, 3, 4, 5].map((n) => (
              <option key={n} value={n}>
                Up to level {n} ({LEVEL_LABELS[n - 1]})
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="live-legend">
        <span className="live-legend-item">
          <span className="lc-swatch lc-house" /> Dasha lord in house
        </span>
        <span className="live-legend-item">
          <span className="lc-swatch lc-aspect" /> Influenced by aspect (drishti)
        </span>
        <span className="live-legend-item">
          <span className="lc-swatch lc-both" /> In house + aspected
        </span>
      </div>

      <div className="live-grid">
        <div className="live-dasha">
          <h3>Vimshottari Dasha</h3>
          {data.vimshottari_dasha.map((d, i) => (
            <LiveDashaNode
              key={i}
              node={d}
              depth={0}
              lords={[]}
              maxDepth={maxDepth}
              selected={selected}
              onSelect={toggleSelect}
              now={now}
            />
          ))}
        </div>

        <div className="live-chart-side">
          {dc ? (
            <NorthIndianChart data={dc} light highlights={highlights} />
          ) : (
            <p style={{ color: "var(--muted)" }}>Chart not available.</p>
          )}
          {selected && details.length > 0 && (
            <div className="live-details">
              <h3>Table of Influence — {selected.lords.join(" › ")}</h3>
              <div className="table-scroll">
                <table className="planets">
                  <thead>
                    <tr>
                      <th>Dasha Lord</th>
                      <th>In House</th>
                      <th>In House Rashi</th>
                      <th>Drishti</th>
                      <th>Influenced Houses</th>
                      <th>Influenced House Rashi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {details.map((d) => {
                      // Rashi occupying a house = ascendant sign + offset (whole-sign).
                      const rashi = (h: number) =>
                        SIGNS[(dc.ascendant_sign_index + h - 1) % 12];
                      return (
                        <tr key={d.lord}>
                          <td><strong>{d.lord}</strong></td>
                          <td>
                            {d.house ? (
                              <span className="ld-house">H{d.house}</span>
                            ) : (
                              <span style={{ color: "var(--muted)" }}>not in {chartKey}</span>
                            )}
                          </td>
                          <td>{d.house ? rashi(d.house) : "—"}</td>
                          <td>{(ASPECTS[d.lord] ?? [7]).map((o) => `${o}th`).join(", ")}</td>
                          <td>
                            {d.aspects.length
                              ? d.aspects.map((h, i) => (
                                  <span key={h}>
                                    {i > 0 && ", "}
                                    <span className="ld-aspect">H{h}</span>
                                  </span>
                                ))
                              : "—"}
                          </td>
                          <td>
                            {d.aspects.length
                              ? d.aspects.map((h) => rashi(h)).join(", ")
                              : "—"}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
          {!selected && (
            <p className="legend-note">Select a dasha period to highlight the chart.</p>
          )}
        </div>
      </div>

      <div className="live-aspect-ref">
        <h3>Aspects / Drishti Reference</h3>
        <div className="table-scroll">
          <table className="planets">
            <thead>
              <tr>
                <th>Planet</th>
                <th>Aspects (from own house)</th>
              </tr>
            </thead>
            <tbody>
              {Object.entries(ASPECTS).map(([planet, offs]) => (
                <tr key={planet}>
                  <td>{planet}</td>
                  <td>{offs.map((o) => `${o}th`).join(", ")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="legend-note">
          Example: if <strong>Rahu is in the 2nd house</strong> — 5th aspect → 6th house, 7th
          aspect → 8th house, 9th aspect → 10th house. So Rahu influences the 6th, 8th and 10th
          houses.
        </p>
      </div>
    </div>
  );
}

function fmt(iso: string) {
  return iso.slice(0, 10);
}

function LiveDashaNode({
  node,
  depth,
  lords,
  maxDepth,
  selected,
  onSelect,
  now,
}: {
  node: DashaPeriod;
  depth: number;
  lords: string[];
  maxDepth: number;
  selected: Selection | null;
  onSelect: (key: string, lords: string[]) => void;
  now: number;
}) {
  // Period containing today's date is marked "current" and auto-expanded.
  const isCurrent = now >= Date.parse(node.start) && now < Date.parse(node.end);
  const [open, setOpen] = useState(isCurrent);
  const key = `${depth}:${node.lord}:${node.start}`;
  const chain = [...lords, node.lord];
  const hasSub = !!node.sub && node.sub.length > 0 && depth + 1 < maxDepth;
  const isSelected = selected?.key === key;

  return (
    <div className="ldasha-node">
      <div className={`ldasha-head ${isSelected ? "selected" : ""}`}>
        <button
          className="ldasha-caret"
          aria-label={hasSub ? (open ? "Collapse" : "Expand") : "No sub-periods"}
          disabled={!hasSub}
          onClick={() => setOpen((o) => !o)}
        >
          {hasSub ? (open ? "▾" : "▸") : "·"}
        </button>
        <button
          className="ldasha-select"
          onClick={() => onSelect(key, chain)}
          title={`Highlight ${chain.join(" › ")}`}
        >
          <span className="ldasha-lord">{chain.join("–")}</span>
          <span className="dasha-tag">{LEVEL_LABELS[depth]}</span>
          {isCurrent && <span className="badge">current</span>}
          <span className="ldasha-dates">
            {fmt(node.start)} → {fmt(node.end)}
          </span>
        </button>
      </div>
      {open && hasSub && (
        <div className="ldasha-children">
          {node.sub!.map((child, j) => (
            <LiveDashaNode
              key={j}
              node={child}
              depth={depth + 1}
              lords={chain}
              maxDepth={maxDepth}
              selected={selected}
              onSelect={onSelect}
              now={now}
            />
          ))}
        </div>
      )}
    </div>
  );
}
