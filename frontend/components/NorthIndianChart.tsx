"use client";

import type { DivChart } from "@/lib/types";

export type HouseHighlight = "house" | "aspect" | "both";

// Planet abbreviations
const ABBR: Record<string, string> = {
  Sun: "Su", Moon: "Mo", Mars: "Ma", Mercury: "Me", Jupiter: "Ju",
  Venus: "Ve", Saturn: "Sa", Rahu: "Ra", Ketu: "Ke", Ascendant: "Asc",
};

// North Indian chart: houses are fixed diamonds; sign number rotates.
// House label centers for a 400x400 viewBox.
const HOUSE_CENTERS: [number, number][] = [
  [200, 88],   // 1
  [105, 52],   // 2
  [52, 105],   // 3
  [88, 200],   // 4
  [52, 300],   // 5
  [105, 348],  // 6
  [200, 312],  // 7
  [295, 348],  // 8
  [348, 300],  // 9
  [312, 200],  // 10
  [348, 105],  // 11
  [295, 52],   // 12
];

// House polygons (same order as HOUSE_CENTERS) for fill/highlighting.
const HOUSE_POLYGONS: string[] = [
  "200,2 300,100 200,200 100,100",   // 1  top diamond
  "2,2 200,2 100,100",               // 2  top-left upper triangle
  "2,2 100,100 2,200",               // 3  top-left lower triangle
  "2,200 100,100 200,200 100,300",   // 4  left diamond
  "2,200 100,300 2,398",             // 5  bottom-left upper triangle
  "2,398 100,300 200,398",           // 6  bottom-left lower triangle
  "200,200 100,300 200,398 300,300", // 7  bottom diamond
  "200,398 300,300 398,398",         // 8  bottom-right lower triangle
  "398,398 300,300 398,200",         // 9  bottom-right upper triangle
  "200,200 300,300 398,200 300,100", // 10 right diamond
  "398,200 300,100 398,2",           // 11 top-right lower triangle
  "398,2 200,2 300,100",             // 12 top-right upper triangle
];

const HIGHLIGHT_FILL: Record<HouseHighlight, string> = {
  house: "#7ee2a0",   // green: dasha lord placed here
  aspect: "#ffd479",  // amber: influenced by aspect
  both: "#7ee2a0",    // green fill + amber border (see stroke below)
};

export default function NorthIndianChart({
  data,
  light = false,
  highlights,
  houseSigns,
  showPlanetSign = false,
}: {
  data: DivChart;
  light?: boolean;
  highlights?: Record<number, HouseHighlight>;
  /** Sign number (1-12) for each house, in house order. Defaults to whole signs from the ascendant. */
  houseSigns?: number[];
  /** Label each planet with its own sign number, e.g. "Ju(11)" — for charts whose houses are not whole signs. */
  showPlanetSign?: boolean;
}) {
  // Group planets by house (1-12)
  const byHouse: Record<number, { label: string; deg: number; retro: boolean; sign: number }[]> = {};
  for (const p of data.planets) {
    (byHouse[p.house] ||= []).push({
      label: ABBR[p.name] ?? p.name.slice(0, 2),
      deg: p.degree,
      retro: p.retrograde,
      sign: p.sign_index + 1,
    });
  }

  // Sign number in each house (house 1 = ascendant sign)
  const ascSign = data.ascendant_sign_index; // 0-11
  const signInHouse = (house: number) =>
    houseSigns?.[house - 1] ?? ((ascSign + house - 1) % 12) + 1;

  // Contrast palette: light mode uses a white chart with dark text.
  const c = light
    ? {
        line: "#4c3a99",
        sign: "#6d28d9",
        planet: "#1e1b4b",
        degree: "#52525b",
      }
    : {
        line: "#7c5cff",
        sign: "#9b8cff",
        planet: "#ffd98a",
        degree: "#e8e2ff",
      };

  return (
    <svg viewBox="0 0 400 400" className="chart-svg" role="img" aria-label={`${data.chart} chart`}>
      {light && <rect x="2" y="2" width="396" height="396" fill="#ffffff" />}

      {/* House fills (highlights) */}
      {HOUSE_POLYGONS.map((pts, i) => {
        const hl = highlights?.[i + 1];
        if (!hl) return null;
        return (
          <polygon
            key={`fill-${i}`}
            points={pts}
            fill={HIGHLIGHT_FILL[hl]}
            stroke={hl === "both" ? "#f59e0b" : "none"}
            strokeWidth={hl === "both" ? 6 : 0}
            opacity={light ? 1 : 0.35}
          />
        );
      })}

      <rect x="2" y="2" width="396" height="396" fill="none" stroke={c.line} strokeWidth="2" />
      {/* Diagonals */}
      <line x1="2" y1="2" x2="398" y2="398" stroke={c.line} strokeWidth="1.5" />
      <line x1="398" y1="2" x2="2" y2="398" stroke={c.line} strokeWidth="1.5" />
      {/* Inner diamond */}
      <polygon points="200,2 398,200 200,398 2,200" fill="none" stroke={c.line} strokeWidth="1.5" />

      {HOUSE_CENTERS.map(([cx, cy], i) => {
        const house = i + 1;
        const planets = byHouse[house] || [];
        // Two columns when crowded so stacked planets don't overlap.
        const cols = planets.length > 3 ? 2 : 1;
        const rows = Math.ceil(planets.length / cols);
        const lineH = 27;
        const colOff = 27;
        const startY = cy - ((rows - 1) * lineH) / 2;
        return (
          <g key={house}>
            <text x={cx} y={cy - 40} textAnchor="middle" fontSize="12" fill={c.sign} fontWeight="600">
              {signInHouse(house)}
            </text>
            {planets.map((p, j) => {
              const px = cx + (cols === 2 ? (j % 2 === 0 ? -colOff : colOff) : 0);
              const py = startY + Math.floor(j / cols) * lineH;
              return (
                <text
                  key={j}
                  x={px}
                  y={py}
                  textAnchor="middle"
                  fontSize="15"
                  fontWeight="700"
                  fill={c.planet}
                >
                  {p.label}
                  {showPlanetSign && (
                    <tspan fontSize="10" fontWeight="600" fill={c.sign}>
                      ({p.sign})
                    </tspan>
                  )}
                  <tspan x={px} dy="12" fontSize="10.5" fontWeight="500" fill={c.degree}>
                    {Math.floor(p.deg)}°{p.retro ? " ℞" : ""}
                  </tspan>
                </text>
              );
            })}
          </g>
        );
      })}
    </svg>
  );
}
