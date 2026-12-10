"use client";

import { useState, useEffect } from "react";
import BirthForm from "@/components/BirthForm";
import NorthIndianChart from "@/components/NorthIndianChart";
import LiveCharts from "@/components/LiveCharts";
import TransitsPanel from "@/components/TransitsPanel";
import NakshatraCard from "@/components/NakshatraCard";
import MatchingPanel from "@/components/MatchingPanel";
import ChatPanel from "@/components/ChatPanel";
import KPPanel from "@/components/KPPanel";
import { fetchChart } from "@/lib/api";
import type { BirthInput, ChartData } from "@/lib/types";

type TabKey =
  | "overview"
  | "planets"
  | "charts"
  | "live"
  | "houses"
  | "strength"
  | "dasha"
  | "transits"
  | "kp"
  | "match"
  | "ai";

const TABS: { key: TabKey; label: string; icon: string }[] = [
  { key: "overview", label: "Overview", icon: "✦" },
  { key: "planets", label: "Planets", icon: "☉" },
  { key: "charts", label: "Charts", icon: "▦" },
  { key: "live", label: "Live Charts", icon: "◉" },
  { key: "houses", label: "Houses", icon: "⌂" },
  { key: "strength", label: "Strength", icon: "≡" },
  { key: "dasha", label: "Dasha", icon: "◷" },
  { key: "transits", label: "Transits", icon: "⇄" },
  { key: "kp", label: "KP", icon: "◈" },
  { key: "match", label: "Matching", icon: "⚭" },
  { key: "ai", label: "AI Astrologer", icon: "✧" },
];

export default function Home() {
  const [input, setInput] = useState<BirthInput | null>(null);
  const [data, setData] = useState<ChartData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<TabKey>("overview");

  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
  }, []);

  async function handleSubmit(inp: BirthInput) {
    setLoading(true);
    setError(null);
    setData(null);
    try {
      const chart = await fetchChart(inp);
      setData(chart);
      setInput(inp);
      setTab("overview");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="container">
      <header className="app-header">
        <h1>✦ Vedic Astrology AI ✦</h1>
        <p>Sidereal (Lahiri) charts D1–D60, Vimshottari Dasha, deep analysis &amp; AI predictions</p>
      </header>

      <div className="grid">
        <aside className="sidebar">
          <BirthForm onSubmit={handleSubmit} loading={loading} />
          {data && <ChartSummary data={data} />}
        </aside>

        <main>
          {error && <div className="error-banner">{error}</div>}

          {!data && !error && (
            <div className="card empty-state">
              <div className="empty-emoji">✦</div>
              <p>
                Enter your <strong>Date, Time &amp; Place of birth</strong> to compute your full
                Vedic chart set (D1–D60), dashas, deep analysis and AI-powered predictions.
              </p>
            </div>
          )}

          {data && (
            <>
              <nav className="tabbar" role="tablist">
                {TABS.map((t) => (
                  <button
                    key={t.key}
                    role="tab"
                    aria-selected={tab === t.key}
                    className={`tab ${tab === t.key ? "active" : ""}`}
                    onClick={() => setTab(t.key)}
                  >
                    <span className="tab-icon">{t.icon}</span>
                    <span className="tab-label">{t.label}</span>
                  </button>
                ))}
              </nav>

              <div className="tab-panel">
                {tab === "overview" && (
                  <>
                    <HighlightCards data={data} />
                    <PanchangaCard data={data} />
                    <YogasCard data={data} />
                    <RemediesCard data={data} />
                  </>
                )}
                {tab === "planets" && (
                  <>
                    <PlanetTable data={data} />
                    <DignityCard data={data} />
                    <NakshatraCard data={data} />
                  </>
                )}
                {tab === "charts" && (
                  <>
                    <SignLegend />
                    <DivisionalCharts data={data} />
                  </>
                )}
                {tab === "live" && <LiveCharts data={data} />}
                {tab === "houses" && (
                  <>
                    <HousesCard data={data} />
                    <AspectsCard data={data} />
                  </>
                )}
                {tab === "strength" && <AshtakavargaCard data={data} />}
                {tab === "dasha" && <DashaPanel data={data} />}
                {tab === "transits" && <TransitsPanel data={data} />}
                {tab === "kp" && <KPPanel data={data} />}
                {tab === "match" && <MatchingPanel input={input} />}
                {tab === "ai" && input && <ChatPanel input={input} />}
              </div>
            </>
          )}
        </main>
      </div>
    </div>
  );
}

function HighlightCards({ data }: { data: ChartData }) {
  const a = data.analysis;
  const strongest =
    a?.ashtakavarga?.sarvashtakavarga?.slice().sort((x, y) => y.bindus - x.bindus)[0];
  return (
    <div className="highlight-grid">
      <div className="highlight">
        <div className="hl-label">Ascendant</div>
        <div className="hl-value">{data.ascendant.sign}</div>
        <div className="hl-sub">Lord: {data.ascendant.lord}</div>
      </div>
      <div className="highlight">
        <div className="hl-label">Moon Sign</div>
        <div className="hl-value">
          {data.planets.find((p) => p.name === "Moon")?.sign ?? "—"}
        </div>
        <div className="hl-sub">
          {data.planets.find((p) => p.name === "Moon")?.nakshatra ?? ""}
        </div>
      </div>
      <div className="highlight">
        <div className="hl-label">Current Dasha</div>
        <div className="hl-value">{data.current_dasha.maha ?? "—"}</div>
        <div className="hl-sub">
          {data.current_dasha.antar ?? "—"} › {data.current_dasha.pratyantar ?? "—"} › {data.current_dasha.sookshma ?? "—"} › {data.current_dasha.prana ?? "—"}
        </div>
      </div>
      <div className="highlight">
        <div className="hl-label">Detected Yogas</div>
        <div className="hl-value">{a?.yogas?.length ?? 0}</div>
        <div className="hl-sub">{strongest ? `Strongest sign: ${strongest.sign}` : ""}</div>
      </div>
    </div>
  );
}


function ChartSummary({ data }: { data: ChartData }) {
  return (
    <div className="card">
      <h2>Summary</h2>
      <div className="summary-grid">
        <Item k="Ascendant" v={`${data.ascendant.sign} (${data.ascendant.lord})`} />
        <Item k="Timezone" v={data.location.timezone} />
        <Item k="Latitude" v={data.location.latitude.toFixed(3)} />
        <Item k="Longitude" v={data.location.longitude.toFixed(3)} />
        <Item k="Current Maha" v={data.current_dasha.maha || "—"} />
        <Item k="Current Antar" v={data.current_dasha.antar || "—"} />
        <Item k="Current Pratyantar" v={data.current_dasha.pratyantar || "—"} />
        <Item k="Current Sookshma" v={data.current_dasha.sookshma || "—"} />
        <Item k="Current Prana" v={data.current_dasha.prana || "—"} />
      </div>
      <p style={{ color: "var(--muted)", fontSize: 12, marginTop: 12 }}>
        {data.location.address}
      </p>
    </div>
  );
}

function Item({ k, v }: { k: string; v: string }) {
  return (
    <div className="summary-item">
      <div className="k">{k}</div>
      <div className="v">{v}</div>
    </div>
  );
}

// Rasi (zodiac sign) numbers shown in the corner of every house box.
const SIGN_NUMBERS: [number, string][] = [
  [1, "Aries (Mesha)"],
  [2, "Taurus (Vrishabha)"],
  [3, "Gemini (Mithuna)"],
  [4, "Cancer (Karka)"],
  [5, "Leo (Simha)"],
  [6, "Virgo (Kanya)"],
  [7, "Libra (Tula)"],
  [8, "Scorpio (Vrishchika)"],
  [9, "Sagittarius (Dhanu)"],
  [10, "Capricorn (Makara)"],
  [11, "Aquarius (Kumbha)"],
  [12, "Pisces (Meena)"],
];

function SignLegend() {
  return (
    <div className="card">
      <h2>Chart Numbers (Rasi)</h2>
      <p className="legend-note" style={{ marginTop: 0 }}>
        The number in each house box of every chart (D1–D60) is the{" "}
        <strong>zodiac sign (rasi)</strong> occupying that house:
      </p>
      <div className="sign-legend">
        {SIGN_NUMBERS.map(([n, name]) => (
          <div className="sign-legend-item" key={n}>
            <span className="sign-num">{n}</span>
            <span>{name}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function PlanetTable({ data }: { data: ChartData }) {
  return (
    <div className="card">
      <h2>Planetary Positions</h2>
      <div className="table-scroll">
        <table className="planets">
          <thead>
            <tr>
              <th>Planet</th><th>Sign</th><th>Deg</th><th>House</th><th>Nakshatra</th><th>Pada</th><th>R</th>
            </tr>
          </thead>
          <tbody>
            {data.planets.map((p) => (
              <tr key={p.name}>
                <td>{p.name}</td>
                <td>{p.sign}</td>
                <td>{p.degree_in_sign.toFixed(2)}°</td>
                <td>{p.house}</td>
                <td>{p.nakshatra}</td>
                <td>{p.nakshatra_pada}</td>
                <td>{p.retrograde ? "℞" : ""}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="legend-note">
        <strong>R</strong> / <strong>℞</strong> = retrograde (planet appears to move backward).
        <strong> Deg</strong> = degree within the sign. <strong>House</strong> counted from the
        ascendant (Lagna).
      </p>
    </div>
  );
}

const DIGNITY_COLOR: Record<string, string> = {
  Exalted: "#8affc1",
  Moolatrikona: "#8affc1",
  "Own Sign": "#bfe08a",
  "Friendly Sign": "#e8e2ff",
  "Neutral Sign": "#c9c2e8",
  "Enemy Sign": "#ffcf8a",
  Debilitated: "#ff9bb0",
};

function PanchangaCard({ data }: { data: ChartData }) {
  const a = data.analysis;
  if (!a?.panchanga) return null;
  return (
    <div className="card">
      <h2>Panchanga (Birth Almanac)</h2>
      <div className="summary-grid">
        <Item k="Tithi" v={a.panchanga.tithi} />
        <Item k="Paksha" v={a.panchanga.paksha} />
        <Item k="Vara (day)" v={`${a.panchanga.vara} (${a.panchanga.vara_lord})`} />
        <Item k="Nakshatra" v={`${a.panchanga.nakshatra} (${a.panchanga.nakshatra_lord})`} />
        <Item k="Yoga" v={a.panchanga.yoga} />
        <Item k="Karana" v={a.panchanga.karana} />
      </div>
    </div>
  );
}

function DignityCard({ data }: { data: ChartData }) {
  const a = data.analysis;
  if (!a) return null;
  return (
    <div className="card">
      <h2>Planetary Strength &amp; Dignity</h2>
      <div className="table-scroll">
        <table className="planets">
          <thead>
            <tr>
              <th>Planet</th><th>Sign</th><th>House</th><th>Dignity</th><th>Nature</th><th>State</th><th>Signifies</th>
            </tr>
          </thead>
          <tbody>
            {a.dignities.map((d) => (
              <tr key={d.planet}>
                <td>{d.planet}</td>
                <td>{d.sign} {d.degree}°</td>
                <td>{d.house}</td>
                <td style={{ color: DIGNITY_COLOR[d.dignity] ?? "var(--text)", fontWeight: 600 }}>{d.dignity}</td>
                <td>{d.nature}</td>
                <td>
                  {[d.retrograde ? "℞ Retro" : "", d.combust ? "Combust" : ""].filter(Boolean).join(", ") || "—"}
                </td>
                <td style={{ color: "var(--muted)", fontSize: 12 }}>{d.karaka}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="legend-note">
        <strong>Exalted / Moolatrikona / Own</strong> = strong &amp; auspicious.{" "}
        <strong>Debilitated / Enemy</strong> = weak. <strong>Combust</strong> = too close to the
        Sun (weakened). <strong>℞</strong> = retrograde.
      </p>
    </div>
  );
}

function YogasCard({ data }: { data: ChartData }) {
  const a = data.analysis;
  if (!a) return null;
  return (
    <div className="card">
      <h2>Yogas (Planetary Combinations)</h2>
      {a.yogas.length === 0 ? (
        <p style={{ color: "var(--muted)" }}>No major classical yogas detected in this chart.</p>
      ) : (
        <div className="yoga-list">
          {a.yogas.map((y, i) => (
            <div className="yoga-item" key={i}>
              <div className="yoga-head">
                <span className="yoga-name">{y.name}</span>
                <span className="yoga-planets">{y.planets.join(", ")}</span>
              </div>
              <p className="yoga-desc">{y.description}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// Classical gemstone/remedy data per planet.
const PLANET_REMEDY: Record<string, { gem: string; metal: string; day: string; mantra: string }> = {
  Sun: { gem: "Ruby (Manikya)", metal: "Gold / copper", day: "Sunday", mantra: "Om Suryaya Namah" },
  Moon: { gem: "Pearl (Moti)", metal: "Silver", day: "Monday", mantra: "Om Chandraya Namah" },
  Mars: { gem: "Red Coral (Moonga)", metal: "Gold / copper", day: "Tuesday", mantra: "Om Mangalaya Namah" },
  Mercury: { gem: "Emerald (Panna)", metal: "Gold", day: "Wednesday", mantra: "Om Budhaya Namah" },
  Jupiter: { gem: "Yellow Sapphire (Pukhraj)", metal: "Gold", day: "Thursday", mantra: "Om Gurave Namah" },
  Venus: { gem: "Diamond / White Sapphire", metal: "Silver / platinum", day: "Friday", mantra: "Om Shukraya Namah" },
  Saturn: { gem: "Blue Sapphire (Neelam)", metal: "Iron / silver", day: "Saturday", mantra: "Om Shanaye Namah" },
  Rahu: { gem: "Hessonite (Gomed)", metal: "Silver", day: "Saturday", mantra: "Om Rahave Namah" },
  Ketu: { gem: "Cat's Eye (Lehsunia)", metal: "Silver", day: "Tuesday", mantra: "Om Ketave Namah" },
};

function RemediesCard({ data }: { data: ChartData }) {
  const lagnaLord = data.ascendant.lord;
  const ninthLord = data.analysis?.houses?.[8]?.lord;
  const dashaLord = data.current_dasha.maha;

  const rows = [
    { role: "Life Stone (Lagna lord)", planet: lagnaLord, note: "Generally safe to wear for life — strengthens self, health and direction." },
    ...(ninthLord && ninthLord !== lagnaLord
      ? [{ role: "Fortune Stone (9th lord)", planet: ninthLord, note: "Supports luck, dharma and long-term fortune." }]
      : []),
    ...(dashaLord && dashaLord !== lagnaLord && dashaLord !== ninthLord
      ? [{ role: "Dasha Stone (current Mahadasha lord)", planet: dashaLord, note: "Relevant only during this dasha — verify the planet is benefic for your lagna before wearing." }]
      : []),
  ].filter((r) => r.planet && PLANET_REMEDY[r.planet!]);

  if (rows.length === 0) return null;
  return (
    <div className="card">
      <h2>Gemstones &amp; Remedies</h2>
      <div className="table-scroll">
        <table className="planets">
          <thead>
            <tr>
              <th>Role</th><th>Planet</th><th>Gemstone</th><th>Metal</th><th>Day to wear</th><th>Mantra</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const rem = PLANET_REMEDY[r.planet!];
              return (
                <tr key={r.role}>
                  <td>{r.role}</td>
                  <td><strong>{r.planet}</strong></td>
                  <td>{rem.gem}</td>
                  <td>{rem.metal}</td>
                  <td>{rem.day}</td>
                  <td style={{ color: "var(--accent2)" }}>{rem.mantra}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="legend-note">
        Traditional guidance only: gemstones amplify the planet they represent, so a stone should
        only be worn for planets that are <strong>benefic for your ascendant</strong> — consult
        the Dignity table and the AI Astrologer before wearing. Mantras and charity on the
        planet&apos;s day are always safe remedies.
      </p>
    </div>
  );
}

function HousesCard({ data }: { data: ChartData }) {
  const a = data.analysis;
  if (!a) return null;
  return (
    <div className="card">
      <h2>Bhava (House) Analysis</h2>
      <div className="table-scroll">
        <table className="planets">
          <thead>
            <tr>
              <th>House</th><th>Sign</th><th>Lord</th><th>Lord in</th><th>Occupants</th><th>Signifies</th>
            </tr>
          </thead>
          <tbody>
            {a.houses.map((h) => (
              <tr key={h.house}>
                <td>{h.house}</td>
                <td>{h.sign}</td>
                <td>{h.lord}</td>
                <td>{h.lord_placed_in_house ? `H${h.lord_placed_in_house}` : "—"}</td>
                <td>{h.occupants.length ? h.occupants.join(", ") : "—"}</td>
                <td style={{ color: "var(--muted)", fontSize: 12 }}>{h.significations}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function AspectsCard({ data }: { data: ChartData }) {
  const a = data.analysis;
  if (!a) return null;
  return (
    <div className="card">
      <h2>Aspects (Graha Drishti)</h2>
      <div className="table-scroll">
        <table className="planets">
          <thead>
            <tr><th>Planet</th><th>From House</th><th>Aspects Houses</th></tr>
          </thead>
          <tbody>
            {a.aspects.map((asp) => (
              <tr key={asp.planet}>
                <td>{asp.planet}</td>
                <td>H{asp.from_house}</td>
                <td>{asp.aspects_houses.map((h) => `H${h}`).join(", ")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="legend-note">
        Every planet aspects the 7th house from itself. <strong>Mars</strong> also aspects the
        4th &amp; 8th, <strong>Jupiter</strong> the 5th &amp; 9th, <strong>Saturn</strong> the 3rd
        &amp; 10th.
      </p>
    </div>
  );
}

function AshtakavargaCard({ data }: { data: ChartData }) {
  const a = data.analysis;
  if (!a) return null;
  const maxBindu = Math.max(...a.ashtakavarga.sarvashtakavarga.map((s) => s.bindus), 1);
  return (
    <div className="card">
      <h2>Ashtakavarga (Sign Strength)</h2>
      <AshtakavargaTable data={data} />
      <p className="legend-note" style={{ marginTop: 0 }}>
        <strong>Sarvashtakavarga (SAV)</strong> shows the total benefic points — called{" "}
        <strong>bindus</strong> — that each of the 12 signs receives from all the planets. The
        signs share a fixed total of <strong>{a.ashtakavarga.total} bindus</strong> (average ≈ 28
        per sign). The number on the right of each bar is that sign&apos;s bindu count. More bindus
        = the sign gives stronger, more supportive results for planets placed there and for
        transits passing through it.
      </p>
      <div className="sav-colorkey">
        <span className="sav-key-item">
          <span className="sav-swatch" style={{ background: "#8affc1" }} />
          Strong (30+ bindus)
        </span>
        <span className="sav-key-item">
          <span className="sav-swatch" style={{ background: "#ffd98a" }} />
          Moderate (25–29 bindus)
        </span>
        <span className="sav-key-item">
          <span className="sav-swatch" style={{ background: "#ff9bb0" }} />
          Weak (below 25 bindus)
        </span>
      </div>
      <div className="sav-grid">
        <div className="sav-cell sav-head">
          <div className="sav-sign">Sign</div>
          <div className="sav-bar-head">Relative strength</div>
          <div className="sav-num">Bindus</div>
        </div>
        {a.ashtakavarga.sarvashtakavarga.map((s) => (
          <div className="sav-cell" key={s.sign_index}>
            <div className="sav-sign">{s.sign}</div>
            <div className="sav-bar-track">
              <div
                className="sav-bar"
                style={{
                  width: `${(s.bindus / maxBindu) * 100}%`,
                  background: s.bindus >= 30 ? "#8affc1" : s.bindus >= 25 ? "#ffd98a" : "#ff9bb0",
                }}
              />
            </div>
            <div className="sav-num">{s.bindus}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

const SIGN_SYMBOLS: [string, string][] = [
  ["Aries", "♈"], ["Taurus", "♉"], ["Gemini", "♊"], ["Cancer", "♋"],
  ["Leo", "♌"], ["Virgo", "♍"], ["Libra", "♎"], ["Scorpio", "♏"],
  ["Sagittarius", "♐"], ["Capricorn", "♑"], ["Aquarius", "♒"], ["Pisces", "♓"],
];

const PLANET_SYMBOLS: Record<string, string> = {
  Sun: "☉", Moon: "☽", Mars: "♂", Mercury: "☿", Jupiter: "♃", Venus: "♀", Saturn: "♄",
};

function AshtakavargaTable({ data }: { data: ChartData }) {
  const av = data.analysis?.ashtakavarga;
  if (!av?.bav_grid) return null;
  const planets = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn"].filter(
    (p) => av.bav_grid![p]
  );
  const sav = av.sarvashtakavarga;
  return (
    <div className="table-scroll" style={{ marginBottom: 16 }}>
      <table className="planets av-table">
        <thead>
          <tr>
            <th>Planet / Sign</th>
            {SIGN_SYMBOLS.map(([name, sym]) => (
              <th key={name} title={name}>
                {sym}
                <div className="av-sign-name">{name.slice(0, 3)}</div>
              </th>
            ))}
            <th>Total</th>
          </tr>
        </thead>
        <tbody>
          {planets.map((p) => (
            <tr key={p}>
              <td>
                {PLANET_SYMBOLS[p]} <strong>{p}</strong>
              </td>
              {av.bav_grid![p].map((b, i) => (
                <td key={i} className={`av-cell ${b >= 5 ? "hi" : b <= 3 ? "lo" : ""}`}>
                  {b}
                </td>
              ))}
              <td><strong>{av.bhinna_totals[p] ?? av.bav_grid![p].reduce((s, x) => s + x, 0)}</strong></td>
            </tr>
          ))}
          <tr className="av-total-row">
            <td><strong>Total (SAV)</strong></td>
            {sav.map((s) => (
              <td key={s.sign_index} className={`av-cell ${s.bindus >= 30 ? "hi" : s.bindus < 25 ? "lo" : ""}`}>
                <strong>{s.bindus}</strong>
              </td>
            ))}
            <td><strong>{av.total}</strong></td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

function DivisionalCharts({ data }: { data: ChartData }) {
  const [info, setInfo] = useState<{ title: string; text: string } | null>(null);
  return (
    <div className="card">
      <h2>Divisional Charts (D1–D60)</h2>
      <Legend />
      <div className="chart-grid">
        {Object.values(data.divisional_charts).map((dc) => (
          <div className="chart-box" key={dc.chart}>
            <h3>
              <span>
                {dc.chart} · {dc.label}
              </span>
              <button
                type="button"
                className="info-icon"
                aria-label={`View full details for ${dc.chart} ${dc.label}`}
                title="View full details"
                onClick={() =>
                  setInfo({
                    title: `${dc.chart} · ${dc.label}`,
                    text: data.chart_descriptions?.[dc.chart] ?? dc.narrative ?? dc.description,
                  })
                }
              >
                &#9432;
              </button>
            </h3>
            <div className="desc">{dc.description}</div>
            <NorthIndianChart data={dc} />
          </div>
        ))}
      </div>
      {info && (
        <ChartInfoModal title={info.title} text={info.text} onClose={() => setInfo(null)} />
      )}
    </div>
  );
}

function ChartInfoModal({
  title,
  text,
  onClose,
}: {
  title: string;
  text: string;
  onClose: () => void;
}) {
  const sentences = text.split(/(?<=\.)\s+/).filter(Boolean);
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-label={`${title} details`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <h3>{title} — full details</h3>
          <button className="modal-close" aria-label="Close" onClick={onClose}>
            ×
          </button>
        </div>
        <div className="modal-body">
          {sentences.map((s, i) => (
            <p key={i} className={i < 2 ? "modal-intro" : "modal-line"}>
              {s}
            </p>
          ))}
        </div>
      </div>
    </div>
  );
}

const PLANET_ABBR: [string, string][] = [
  ["Su", "Sun (Surya)"],
  ["Mo", "Moon (Chandra)"],
  ["Ma", "Mars (Mangal)"],
  ["Me", "Mercury (Budha)"],
  ["Ju", "Jupiter (Guru)"],
  ["Ve", "Venus (Shukra)"],
  ["Sa", "Saturn (Shani)"],
  ["Ra", "Rahu (North Node)"],
  ["Ke", "Ketu (South Node)"],
];

function Legend() {
  return (
    <div style={{ marginBottom: 16 }}>
      <div className="legend">
        {PLANET_ABBR.map(([a, full]) => (
          <span className="legend-item" key={a}>
            <span className="abbr">{a}</span>
            {full}
          </span>
        ))}
      </div>
      <p className="legend-note">
        The small number after each planet is its <strong>degree</strong> within that sign
        (e.g. <span style={{ color: "#ffd98a" }}>Ma</span> 24° = Mars at 24°). The symbol{" "}
        <strong>℞</strong> next to a planet means it is <strong>retrograde</strong> (appearing to
        move backward). The number in the corner of each house box is its{" "}
        <strong>sign (rasi) number</strong> (1 = Aries … 12 = Pisces).
      </p>
    </div>
  );
}

const LEVEL_LABELS = ["Mahadasha", "Antardasha", "Pratyantar", "Sookshma", "Prana"];
const LEVEL_KEYS: (keyof ChartData["current_dasha"])[] = ["maha", "antar", "pratyantar", "sookshma", "prana"];

function DashaPanel({ data }: { data: ChartData }) {
  const cur = data.current_dasha;
  return (
    <div className="card">
      <h2>Vimshottari Dasha (5 levels)</h2>
      <p className="legend-note" style={{ marginTop: 0 }}>
        Running now:{" "}
        <span className="dasha-current">
          {cur.maha ?? "—"}
          {cur.antar ? ` › ${cur.antar}` : ""}
          {cur.pratyantar ? ` › ${cur.pratyantar}` : ""}
          {cur.sookshma ? ` › ${cur.sookshma}` : ""}
          {cur.prana ? ` › ${cur.prana}` : ""}
        </span>
        . Click to expand each level.
      </p>
      <div className="dasha-tree">
        {data.vimshottari_dasha.map((d, i) => (
          <DashaNode key={i} node={d} depth={0} path="" cur={cur} />
        ))}
      </div>
    </div>
  );
}

function fmt(iso: string) {
  return iso.slice(0, 10);
}

function DashaNode({
  node,
  depth,
  path,
  cur,
}: {
  node: ChartData["vimshottari_dasha"][number];
  depth: number;
  path: string;
  cur: ChartData["current_dasha"];
}) {
  const label = path ? `${path}–${node.lord}` : node.lord;
  const isCurrent = cur[LEVEL_KEYS[depth]] === node.lord &&
    (depth === 0 || LEVEL_KEYS.slice(0, depth).every((k) => cur[k] !== null));
  const [open, setOpen] = useState(isCurrent);
  const hasSub = node.sub && node.sub.length > 0;
  const levelClass = depth === 0 ? "level-maha" : depth === 1 ? "level-antar" : "level-praty";

  return (
    <div className={`dasha-node ${levelClass} ${isCurrent ? "current" : ""}`}>
      {hasSub ? (
        <button className="dasha-head" onClick={() => setOpen((o) => !o)}>
          <span className="caret">{open ? "▾" : "▸"}</span>
          <span className="dasha-lord">{label}</span>
          <span className="dasha-tag">{LEVEL_LABELS[depth]}</span>
          <span className="dasha-dates">
            {fmt(node.start)} → {fmt(node.end)}
          </span>
          {isCurrent && <span className="badge">current</span>}
        </button>
      ) : (
        <div className="dasha-head static">
          <span className="dasha-lord">{label}</span>
          <span className="dasha-tag">{LEVEL_LABELS[depth]}</span>
          <span className="dasha-dates">
            {fmt(node.start)} → {fmt(node.end)}
          </span>
          {isCurrent && <span className="badge">current</span>}
        </div>
      )}
      {open && hasSub && (
        <div className="dasha-children">
          {node.sub!.map((child, j) => (
            <DashaNode key={j} node={child} depth={depth + 1} path={label} cur={cur} />
          ))}
        </div>
      )}
    </div>
  );
}
