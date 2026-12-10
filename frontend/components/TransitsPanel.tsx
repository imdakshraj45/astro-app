"use client";

import NorthIndianChart from "@/components/NorthIndianChart";
import type { ChartData, DivChart } from "@/lib/types";

export default function TransitsPanel({ data }: { data: ChartData }) {
  const t = data.transits;
  if (!t) {
    return (
      <div className="card">
        <h2>Transits (Gochar)</h2>
        <p style={{ color: "var(--muted)" }}>
          Transit data not available — regenerate the chart to fetch current planetary positions.
        </p>
      </div>
    );
  }

  // Build a pseudo divisional chart: transit planets placed in the natal Lagna frame.
  const transitChart: DivChart = {
    chart: "Gochar",
    label: "Transits",
    description: "Current planets over the natal chart",
    narrative: "",
    ascendant_sign: data.ascendant.sign,
    ascendant_sign_index: data.ascendant.sign_index,
    planets: t.planets.map((p) => ({
      name: p.name,
      sign: p.sign,
      sign_index: p.sign_index,
      house: p.house_from_lagna,
      degree: p.degree_in_sign,
      retrograde: p.retrograde,
    })),
  };

  const ss = t.sade_sati;
  const pn = t.panchanga_now;

  return (
    <>
      {pn && (
        <div className="card">
          <h2>Today&apos;s Panchanga</h2>
          <div className="summary-grid">
            <PItem k="Tithi" v={pn.tithi} />
            <PItem k="Paksha" v={pn.paksha} />
            <PItem k="Vara (day)" v={`${pn.vara} (${pn.vara_lord})`} />
            <PItem k="Nakshatra" v={`${pn.nakshatra} (${pn.nakshatra_lord})`} />
            <PItem k="Yoga" v={pn.yoga} />
            <PItem k="Karana" v={pn.karana} />
          </div>
          <p className="legend-note">
            The almanac for right now (UTC) — useful for choosing auspicious timing (muhurta).
          </p>
        </div>
      )}

      <div className={`card sade-sati ${ss.active ? "active" : ""}`}>
        <h2>Sade Sati (Saturn&apos;s 7½-year cycle)</h2>
        <div className="ss-status">
          {ss.active ? (
            <>
              <span className="ss-badge on">ACTIVE NOW</span>
              <span>{ss.phase}</span>
            </>
          ) : (
            <>
              <span className="ss-badge off">Not running</span>
              <span>
                Natal Moon in <strong>{ss.moon_sign}</strong> — next phase shown below.
              </span>
            </>
          )}
        </div>
        <p className="legend-note" style={{ marginTop: 8 }}>
          Sade Sati runs while Saturn transits the 12th, 1st and 2nd signs from your natal Moon
          ({ss.moon_sign}) — roughly 7½ years per cycle, returning every ~29.5 years. The peak
          (Saturn over your Moon) is considered the most testing; it rewards discipline and
          patience.
        </p>
        <div className="table-scroll">
          <table className="planets">
            <thead>
              <tr>
                <th>Phase</th><th>Saturn in</th><th>From</th><th>To</th><th></th>
              </tr>
            </thead>
            <tbody>
              {ss.segments.map((s, i) => (
                <tr key={i} className={s.current ? "ss-current-row" : ""}>
                  <td>{s.phase}</td>
                  <td>{s.saturn_sign}</td>
                  <td>{s.start}</td>
                  <td>{s.end}</td>
                  <td>{s.current && <span className="badge">current</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card">
        <h2>Transit Chart (Gochar over natal Lagna)</h2>
        <p className="legend-note" style={{ marginTop: 0 }}>
          Planetary positions as of {t.datetime_utc.slice(0, 10)} (UTC), placed in your natal
          houses — house 1 is your natal ascendant ({data.ascendant.sign}). Compare with your D1
          chart to read current influences.
        </p>
        <div className="transit-grid">
          <NorthIndianChart data={transitChart} />
          <div className="table-scroll">
            <table className="planets">
              <thead>
                <tr>
                  <th>Planet</th><th>Sign</th><th>Deg</th><th>Nakshatra</th><th>R</th>
                  <th>House (Lagna)</th><th>House (Moon)</th>
                </tr>
              </thead>
              <tbody>
                {t.planets.map((p) => (
                  <tr key={p.name}>
                    <td>{p.name}</td>
                    <td>{p.sign}</td>
                    <td>{p.degree_in_sign.toFixed(1)}°</td>
                    <td>{p.nakshatra}</td>
                    <td>{p.retrograde ? "℞" : ""}</td>
                    <td>H{p.house_from_lagna}</td>
                    <td>H{p.house_from_moon}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <p className="legend-note">
          <strong>House (Lagna)</strong> = where the transit planet falls counted from your natal
          ascendant. <strong>House (Moon)</strong> = counted from your natal Moon (classical
          gochar). Benefics (Jupiter, Venus) transiting 1, 5, 9, 11 and malefics in 3, 6, 11 are
          traditionally favourable.
        </p>
      </div>

      <DoshasCard data={data} />
    </>
  );
}

function PItem({ k, v }: { k: string; v: string }) {
  return (
    <div className="summary-item">
      <div className="k">{k}</div>
      <div className="v">{v}</div>
    </div>
  );
}

function DoshasCard({ data }: { data: ChartData }) {
  const doshas = data.analysis?.doshas;
  if (!doshas) return null;
  const present = doshas.filter((d) => d.present);
  const absent = doshas.filter((d) => !d.present);
  return (
    <div className="card">
      <h2>Dosha Analysis</h2>
      {present.length === 0 && (
        <p style={{ color: "#8affc1", fontWeight: 600 }}>
          ✓ No major doshas detected — Manglik, Kaal Sarp, Grahan, Guru Chandal and Vish yoga are
          all clear.
        </p>
      )}
      {present.map((d) => (
        <div className="dosha-item present" key={d.name}>
          <div className="dosha-head">
            <span className="dosha-name">{d.name}</span>
            <span className="dosha-flag on">present</span>
          </div>
          {d.factors.length > 0 && (
            <div className="dosha-factors">{d.factors.join(" · ")}</div>
          )}
          <p className="dosha-desc">{d.description}</p>
        </div>
      ))}
      {absent.length > 0 && (
        <div className="dosha-clear">
          {absent.map((d) => (
            <span className="dosha-flag off" key={d.name}>
              ✓ {d.name.replace(/ Dosha| \(.*\)/g, "")} clear
            </span>
          ))}
        </div>
      )}
      <p className="legend-note">
        Doshas are classical affliction patterns — their real impact depends on the whole chart
        (dignities, aspects, dashas). Ask the AI Astrologer for personalised mitigation.
      </p>
    </div>
  );
}
