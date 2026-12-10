"use client";

import type { KPPlanet } from "@/lib/types";

// Circular KP chart: Placidus cusps over the sidereal zodiac with its sign and
// nakshatra rings. The ascendant sits at 9 o'clock (the eastern horizon) and the
// zodiac runs counter-clockwise, as on a conventional horoscope wheel.

const SIGNS = [
  "Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo",
  "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces",
];

const NAKSHATRAS = [
  "Ashwini", "Bharani", "Krittika", "Rohini", "Mrigashira", "Ardra",
  "Punarvasu", "Pushya", "Ashlesha", "Magha", "Purva Phalguni", "Uttara Phalguni",
  "Hasta", "Chitra", "Swati", "Vishakha", "Anuradha", "Jyeshtha",
  "Mula", "Purva Ashadha", "Uttara Ashadha", "Shravana", "Dhanishta", "Shatabhisha",
  "Purva Bhadrapada", "Uttara Bhadrapada", "Revati",
];

// Short forms that fit a 13°20' segment of the ring; the full name shows on hover.
const NAK_SHORT = [
  "Ashw", "Bhar", "Krit", "Rohi", "Mrig", "Ardr", "Puna", "Push", "Ashl",
  "Magh", "PPha", "UPha", "Hast", "Chit", "Swat", "Vish", "Anur", "Jyes",
  "Mool", "PAsh", "UAsh", "Shra", "Dhan", "Shat", "PBha", "UBha", "Reva",
];

const ABBR: Record<string, string> = {
  Sun: "Su", Moon: "Mo", Mars: "Ma", Mercury: "Me", Jupiter: "Ju",
  Venus: "Ve", Saturn: "Sa", Rahu: "Ra", Ketu: "Ke",
};

const C = 200; // centre of the 400×400 viewBox
const R_OUT = 196; // outer rim
const R_NAK = 174; // nakshatra ring: R_NAK..R_OUT
const R_SIGN = 146; // sign ring: R_SIGN..R_NAK
const R_HOUSE = 38; // house numbers
const R_HUB = 24;
const LANES = [128, 104, 80, 56]; // planet label radii, outermost first
const MIN_GAP = 24; // px between two labels sharing a lane
const NAK_SPAN = 360 / 27;

const COL = {
  rim: "#3a3360",
  nakFill: "#17142e",
  signFill: ["#1d1838", "#241d44"],
  disk: "#14112a",
  houseFill: "rgba(124, 92, 255, 0.08)",
  cusp: "#f59e0b",
  asc: "#7ee2a0",
  sign: "#9b8cff",
  signNum: "#ffd98a",
  nak: "#9a92c4",
  houseNum: "#e8e2ff",
  planet: "#ffd98a",
  degree: "#e8e2ff",
};

const norm = (x: number) => ((x % 360) + 360) % 360;
const f = (n: number) => n.toFixed(2);

function dms(deg: number) {
  const d = Math.floor(deg);
  const m = Math.floor((deg - d) * 60);
  const s = Math.floor(((deg - d) * 60 - m) * 60);
  return `${d}°${String(m).padStart(2, "0")}'${String(s).padStart(2, "0")}"`;
}

/** Give each planet a label lane so nearby planets stack inward instead of overlapping. */
function assignLanes(planets: KPPlanet[]): Map<string, number> {
  const lanes = new Map<string, number>();
  const placed: { lon: number; lane: number }[] = [];
  for (const p of [...planets].sort((a, b) => a.longitude - b.longitude)) {
    let best = 0;
    let bestGap = -Infinity;
    for (let lane = 0; lane < LANES.length; lane++) {
      const r = LANES[lane];
      const gaps = placed
        .filter((q) => q.lane === lane)
        .map((q) => {
          const sep = Math.min(norm(q.lon - p.longitude), norm(p.longitude - q.lon));
          return 2 * r * Math.sin((sep * Math.PI) / 360); // chord length
        });
      const gap = gaps.length ? Math.min(...gaps) : Infinity;
      if (gap >= MIN_GAP) {
        best = lane;
        break;
      }
      if (gap > bestGap) {
        best = lane;
        bestGap = gap;
      }
    }
    lanes.set(p.name, best);
    placed.push({ lon: p.longitude, lane: best });
  }
  return lanes;
}

export default function KPWheelChart({
  ascendant,
  cusps,
  planets,
}: {
  ascendant: number;
  /** Longitudes of cusps 1-12. */
  cusps: number[];
  planets: KPPlanet[];
}) {
  const theta = (lon: number) => (norm(180 + lon - ascendant) * Math.PI) / 180;
  const xy = (lon: number, r: number): [number, number] => {
    const t = theta(lon);
    return [C + r * Math.cos(t), C - r * Math.sin(t)];
  };
  // Rotation that lays text along the ring while keeping it upright.
  const tangent = (lon: number) => {
    const d = norm(180 + lon - ascendant);
    return d > 180 ? 270 - d : 90 - d;
  };
  // Annular sector from lon a to lon b (counter-clockwise) between radii r1 < r2.
  const sector = (r1: number, r2: number, a: number, b: number) => {
    const large = norm(b - a) > 180 ? 1 : 0;
    const [ax, ay] = xy(a, r2);
    const [bx, by] = xy(b, r2);
    const [cx, cy] = xy(b, r1);
    const [dx, dy] = xy(a, r1);
    return `M${f(ax)} ${f(ay)} A${r2} ${r2} 0 ${large} 0 ${f(bx)} ${f(by)} L${f(cx)} ${f(cy)} A${r1} ${r1} 0 ${large} 1 ${f(dx)} ${f(dy)} Z`;
  };
  const radial = (lon: number, r1: number, r2: number) => {
    const [x1, y1] = xy(lon, r1);
    const [x2, y2] = xy(lon, r2);
    return { x1: f(x1), y1: f(y1), x2: f(x2), y2: f(y2) };
  };

  const lanes = assignLanes(planets);
  const rNakText = (R_NAK + R_OUT) / 2;
  const rSignText = (R_SIGN + R_NAK) / 2;

  return (
    <svg viewBox="0 0 400 400" className="chart-svg" role="img" aria-label="KP bhava chalit wheel chart">
      {/* Rings */}
      <circle cx={C} cy={C} r={R_OUT} fill={COL.nakFill} stroke={COL.rim} strokeWidth="1.5" />
      {SIGNS.map((_, i) => (
        <path key={`sf${i}`} d={sector(R_SIGN, R_NAK, i * 30, i * 30 + 30)} fill={COL.signFill[i % 2]} />
      ))}
      <circle cx={C} cy={C} r={R_NAK} fill="none" stroke={COL.rim} />
      <circle cx={C} cy={C} r={R_SIGN} fill={COL.disk} stroke={COL.rim} />

      {/* Alternate houses shaded so unequal Placidus houses are easy to follow */}
      {cusps.map((c, i) =>
        i % 2 === 1 ? (
          <path key={`hf${i}`} d={sector(R_HUB, R_SIGN, c, cusps[(i + 1) % 12])} fill={COL.houseFill} />
        ) : null
      )}

      {/* Nakshatra ring */}
      {NAKSHATRAS.map((name, k) => {
        const mid = (k + 0.5) * NAK_SPAN;
        const [tx, ty] = xy(mid, rNakText);
        return (
          <g key={`n${k}`}>
            <title>{`${k + 1}. ${name}`}</title>
            <path d={sector(R_NAK, R_OUT, k * NAK_SPAN, (k + 1) * NAK_SPAN)} fill="transparent" />
            <line {...radial(k * NAK_SPAN, R_NAK, R_OUT)} stroke={COL.rim} />
            <text
              x={f(tx)}
              y={f(ty)}
              transform={`rotate(${f(tangent(mid))} ${f(tx)} ${f(ty)})`}
              textAnchor="middle"
              dominantBaseline="central"
              fontSize="9"
              fill={COL.nak}
            >
              {NAK_SHORT[k]}
            </text>
          </g>
        );
      })}

      {/* Sign ring */}
      {SIGNS.map((name, i) => {
        const mid = i * 30 + 15;
        const [tx, ty] = xy(mid, rSignText);
        return (
          <g key={`s${i}`}>
            <line {...radial(i * 30, R_SIGN, R_NAK)} stroke={COL.rim} strokeWidth="1.2" />
            <text
              x={f(tx)}
              y={f(ty)}
              transform={`rotate(${f(tangent(mid))} ${f(tx)} ${f(ty)})`}
              textAnchor="middle"
              dominantBaseline="central"
              fontSize="10"
              fontWeight="600"
              fill={COL.sign}
              stroke={COL.signFill[i % 2]}
              strokeWidth="3"
              paintOrder="stroke"
            >
              <tspan fill={COL.signNum}>{i + 1}</tspan> {name}
            </text>
          </g>
        );
      })}

      {/* Cusps: the 1st (ascendant) in green, the angles (4, 7, 10) heavier */}
      {cusps.map((c, i) => {
        const house = i + 1;
        const angular = house === 4 || house === 7 || house === 10;
        return (
          <line
            key={`c${i}`}
            {...radial(c, R_HUB, R_NAK)}
            stroke={house === 1 ? COL.asc : COL.cusp}
            strokeWidth={house === 1 ? 2.4 : angular ? 1.6 : 1}
            opacity={house === 1 || angular ? 1 : 0.75}
          />
        );
      })}

      {/* House numbers, midway between consecutive cusps */}
      {cusps.map((c, i) => {
        const mid = c + norm(cusps[(i + 1) % 12] - c) / 2;
        const [tx, ty] = xy(mid, R_HOUSE);
        return (
          <text
            key={`hn${i}`}
            x={f(tx)}
            y={f(ty)}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize="10"
            fontWeight="700"
            fill={COL.houseNum}
          >
            {i + 1}
          </text>
        );
      })}
      <circle cx={C} cy={C} r={R_HUB} fill={COL.disk} stroke={COL.rim} />

      {/* Planets: a dot at the exact longitude, label on its lane */}
      {planets.map((p) => {
        const [dx, dy] = xy(p.longitude, R_SIGN - 4);
        const [lx, ly] = xy(p.longitude, LANES[lanes.get(p.name) ?? 0]);
        return (
          <g key={p.name}>
            <title>
              {`${p.name}${p.retrograde ? " (retrograde)" : ""} — ${dms(p.degree_in_sign)} ${p.sign}, ${p.nakshatra}, house ${p.house}`}
            </title>
            <circle cx={f(dx)} cy={f(dy)} r="2.6" fill={COL.planet} />
            <text
              x={f(lx)}
              y={f(ly - 1)}
              textAnchor="middle"
              fontSize="12"
              fontWeight="700"
              fill={COL.planet}
              stroke={COL.disk}
              strokeWidth="3"
              paintOrder="stroke"
            >
              {ABBR[p.name] ?? p.name.slice(0, 2)}
            </text>
            <text
              x={f(lx)}
              y={f(ly + 9)}
              textAnchor="middle"
              fontSize="8.5"
              fill={COL.degree}
              stroke={COL.disk}
              strokeWidth="2.5"
              paintOrder="stroke"
            >
              {Math.floor(p.degree_in_sign)}°{p.retrograde ? "℞" : ""}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
