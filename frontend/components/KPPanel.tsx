"use client";

import { useState, type ReactNode } from "react";
import KPWheelChart from "@/components/KPWheelChart";
import NorthIndianChart from "@/components/NorthIndianChart";
import { fetchRulingPlanets } from "@/lib/api";
import type {
  ChartData,
  DivChart,
  KPDashaPeriod,
  KPData,
  KPPoint,
  KPRulingPlanets,
} from "@/lib/types";

const ABBR: Record<string, string> = {
  Sun: "Su", Moon: "Mo", Mars: "Ma", Mercury: "Me", Jupiter: "Ju",
  Venus: "Ve", Saturn: "Sa", Rahu: "Ra", Ketu: "Ke",
};

const SANSKRIT: Record<string, string> = {
  Sun: "Surya", Moon: "Chandra", Mars: "Mangal", Mercury: "Budha",
  Jupiter: "Guru", Venus: "Shukra", Saturn: "Shani",
};

const DASHA_ORDER = ["Ketu", "Venus", "Sun", "Moon", "Mars", "Rahu", "Jupiter", "Saturn", "Mercury"];

const SECTIONS: [string, string][] = [
  ["kp-details", "KP Details"],
  ["kp-chalit", "Bhava Chalit"],
  ["kp-ruling", "Ruling Planets"],
  ["kp-planets", "Planets"],
  ["kp-houses", "Houses"],
  ["kp-sig-planets", "Significators of Planets"],
  ["kp-sig-houses", "Significators of Houses"],
  ["kp-dasha", "Vimshottari Dasha"],
];

// ---------------------------------------------------------------------------
// Formatting
// ---------------------------------------------------------------------------

const pad = (n: number) => String(n).padStart(2, "0");

/** [degrees, minutes, seconds], seconds truncated as in printed KP tables. */
function splitDms(deg: number): [number, number, number] {
  const d = Math.floor(deg);
  const mf = (deg - d) * 60;
  const m = Math.floor(mf);
  return [d, m, Math.floor((mf - m) * 60)];
}

/** 289° 57' 14" */
function dms(deg: number) {
  const [d, m, s] = splitDms(deg);
  return `${d}° ${pad(m)}' ${pad(s)}"`;
}

/** 19° Capricorn 57' 14" */
function signLongitude(p: KPPoint) {
  const [d, m, s] = splitDms(p.degree_in_sign);
  return `${d}° ${p.sign} ${pad(m)}' ${pad(s)}"`;
}

/** Saturn (Sa) */
const withAbbr = (planet: string) => `${planet} (${ABBR[planet] ?? planet.slice(0, 2)})`;
const houseList = (houses: number[]) => (houses.length ? houses.join(", ") : "—");
const planetList = (planets: string[]) => (planets.length ? planets.join(", ") : "—");

/** 24° 34' N */
function geo(value: number, pos: string, neg: string) {
  const [d, m] = splitDms(Math.abs(value));
  return `${d}° ${pad(m)}' ${value >= 0 ? pos : neg}`;
}

/** "2026-11-26T13:06:44" → "26/11/2026 13:06:44" */
function fmtLocal(dt: string) {
  const [date, time] = dt.split("T");
  const [y, m, d] = date.split("-");
  return `${d}/${m}/${y} ${time}`;
}

// Dasha dates arrive as UTC instants; show them on the birth place's calendar.
const toDate = (iso: string) => new Date(/Z$|[+-]\d\d:\d\d$/.test(iso) ? iso : `${iso}Z`);

const formatters = new Map<string, Intl.DateTimeFormat>();
function calendar(tz: string) {
  let fmt = formatters.get(tz);
  if (!fmt) {
    const opts: Intl.DateTimeFormatOptions = { year: "numeric", month: "2-digit", day: "2-digit" };
    try {
      fmt = new Intl.DateTimeFormat("en-CA", { ...opts, timeZone: tz });
    } catch {
      fmt = new Intl.DateTimeFormat("en-CA", { ...opts, timeZone: "UTC" });
    }
    formatters.set(tz, fmt);
  }
  return fmt;
}

function localYMD(iso: string, tz: string): [number, number, number] {
  const parts = calendar(tz).formatToParts(toDate(iso));
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  return [get("year"), get("month"), get("day")];
}

/** 07-09-2009 */
function fmtDate(iso: string, tz: string) {
  const [y, m, d] = localYMD(iso, tz);
  return `${pad(d)}-${pad(m)}-${y}`;
}

/** Dasha length in the traditional reckoning of 12 months × 30 days a year: "0Y 3M 18D". */
function duration(years: number) {
  const days = Math.round(years * 360);
  return `${Math.floor(days / 360)}Y ${Math.floor((days % 360) / 30)}M ${days % 30}D`;
}

/** The nine dasha lords in Vimshottari order, beginning with `lord`. */
function sequenceFrom(lord: string) {
  const i = DASHA_ORDER.indexOf(lord);
  return DASHA_ORDER.map((_, k) => DASHA_ORDER[(i + k) % 9]);
}

// ---------------------------------------------------------------------------
// Panel
// ---------------------------------------------------------------------------

export default function KPPanel({ data }: { data: ChartData }) {
  const kp = data.kp;
  if (!kp) {
    return (
      <div className="card">
        <h2>KP (Krishnamurti Paddhati)</h2>
        <p style={{ color: "var(--muted)" }}>
          KP data is not available — restart the backend and generate the chart again.
        </p>
      </div>
    );
  }

  return (
    <>
      <nav className="kp-subnav" aria-label="KP sections">
        {SECTIONS.map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" })}
          >
            {label}
          </button>
        ))}
      </nav>
      <KPDetails data={data} kp={kp} />
      <BhavaChalit kp={kp} />
      <RulingPlanets data={data} kp={kp} />
      <PlanetTable kp={kp} />
      <HouseTable kp={kp} />
      <PlanetSignificators kp={kp} />
      <HouseSignificators kp={kp} />
      <KPDasha dasha={kp.dasha} tz={data.location.timezone} />
    </>
  );
}

function KV({ k, v, title }: { k: string; v: string; title?: string }) {
  return (
    <div className="summary-item" title={title}>
      <div className="k">{k}</div>
      <div className="v">{v}</div>
    </div>
  );
}

function KPDetails({ data, kp }: { data: ChartData; kp: KPData }) {
  const moon = kp.planets.find((p) => p.name === "Moon")!;
  const asc = kp.ascendant;
  const balance = kp.dasha[0];
  const tz = data.location.timezone;
  const [y, m, d] = data.input.date.split("-");
  const time = data.input.time.length === 5 ? `${data.input.time}:00` : data.input.time;

  return (
    <div className="card kp-section" id="kp-details">
      <h2>KP Details</h2>
      <div className="summary-grid">
        <KV k="Date of Birth" v={`${d}/${m}/${y}`} />
        <KV k="Time of Birth" v={time} />
        <KV k="Place" v={data.input.place} title={data.location.address} />
        <KV k="Latitude" v={geo(data.location.latitude, "N", "S")} />
        <KV k="Longitude" v={geo(data.location.longitude, "E", "W")} />
        <KV k="Timezone" v={tz} />
        <KV k="Day" v={kp.details.weekday} />
        <KV k="Vedic Day" v={kp.details.vedic_weekday} title="The Vedic day runs from sunrise to sunrise" />
        <KV k="Sunrise" v={kp.details.sunrise ?? "—"} />
        <KV k="Sunset" v={kp.details.sunset ?? "—"} />
        <KV k="Tithi" v={kp.details.tithi} />
        <KV k="Yoga" v={kp.details.yoga} />
        <KV k="Karana" v={kp.details.karana} />
        <KV k="Ascendant" v={asc.sign} />
        <KV k="Asc Lord" v={withAbbr(asc.sign_lord)} />
        <KV k="Rasi" v={moon.sign} />
        <KV k="Rasi Lord" v={withAbbr(moon.sign_lord)} />
        <KV k="Nakshatra" v={`${moon.nakshatra} (pada ${moon.nakshatra_pada})`} />
        <KV k="Nakshatra Lord" v={withAbbr(moon.star_lord)} />
        <KV k="Balance of Dasha" v={`${balance.lord} ${duration(balance.years)}`} />
        <KV k="Ayanamsa" v={`${kp.settings.ayanamsa} ${dms(kp.settings.ayanamsa_degrees)}`} />
        <KV k="House System" v={kp.settings.house_system} />
        <KV k="Nodes" v={kp.settings.nodes} />
        <KV k="Julian Day" v={kp.julian_day.toFixed(4)} />
      </div>
      <p className="legend-note">
        KP uses its own settings, so its positions differ slightly from the other tabs (Lahiri,
        whole-sign houses): the <strong>Krishnamurti ayanamsa</strong> (about 6′ less than Lahiri),
        <strong> Placidus</strong> house cusps and the <strong>true</strong> lunar node. Its dasha
        is computed from the KP Moon, so its dates can differ from the Dasha tab by several weeks.
      </p>
    </div>
  );
}

function BhavaChalit({ kp }: { kp: KPData }) {
  const bhavaChart: DivChart = {
    chart: "KP",
    label: "Nirayana Bhava Chalit",
    description: "",
    narrative: "",
    ascendant_sign: kp.ascendant.sign,
    ascendant_sign_index: kp.ascendant.sign_index,
    planets: [kp.ascendant, ...kp.planets].map((p) => ({
      name: p.name,
      sign: p.sign,
      sign_index: p.sign_index,
      house: p.house,
      degree: p.degree_in_sign,
      retrograde: p.retrograde,
    })),
  };

  return (
    <div className="card kp-section" id="kp-chalit">
      <h2>Nirayana Bhava Chalit</h2>
      <div className="kp-charts">
        <figure className="kp-chart-box">
          <KPWheelChart
            ascendant={kp.ascendant.longitude}
            cusps={kp.cusps.map((c) => c.longitude)}
            planets={kp.planets}
          />
          <figcaption>KP Wheel Chart</figcaption>
        </figure>
        <figure className="kp-chart-box">
          <NorthIndianChart
            data={bhavaChart}
            houseSigns={kp.cusps.map((c) => c.sign_index + 1)}
            showPlanetSign
          />
          <figcaption>North Indian Chart</figcaption>
        </figure>
      </div>
      <p className="legend-note">
        Each house (bhava) begins at its Placidus cusp, so a house can start mid-sign and two houses
        can share a sign. <strong>North Indian chart:</strong> the number in a house is the sign on its
        cusp; the number in brackets after a planet is the sign it occupies (1 = Aries … 12 =
        Pisces). <strong>Wheel:</strong> the ascendant (1st cusp) is the green line at 9 o&apos;clock,
        orange lines are the other cusps, dots mark each planet&apos;s exact longitude and the outer
        rings are the signs and the 27 nakshatras (hover for full names). ℞ = retrograde.
      </p>
    </div>
  );
}

function RulingPlanets({ data, kp }: { data: ChartData; kp: KPData }) {
  const [now, setNow] = useState<KPRulingPlanets>(kp.ruling_planets.now);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function recast() {
    setBusy(true);
    setError(null);
    try {
      setNow(await fetchRulingPlanets(data.location.latitude, data.location.longitude, data.location.timezone));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="card kp-section" id="kp-ruling">
      <h2>Ruling Planets</h2>
      <div className="kp-rp-grid">
        <RulingTable
          title={
            <>
              <strong>Birth</strong> {fmtLocal(kp.ruling_planets.birth.datetime_local)}
            </>
          }
          rp={kp.ruling_planets.birth}
        />
        <RulingTable
          title={
            <>
              <strong>Casting Time</strong> {fmtLocal(now.datetime_local)}
              <button type="button" className="kp-refresh" onClick={recast} disabled={busy}>
                {busy ? "Casting…" : "↻ Cast now"}
              </button>
            </>
          }
          rp={now}
        />
      </div>
      {error && <p className="kp-error">{error}</p>}
      <p className="legend-note">
        Ruling planets are the lords of the rising degree (Lagna) and of the Moon at a moment, plus
        the lord of the Vedic weekday. KP uses the ruling planets at the time of judgement to confirm
        significators and to fine-tune timing. Casting time uses the birth place.
      </p>
    </div>
  );
}

function RulingTable({ title, rp }: { title: ReactNode; rp: KPRulingPlanets }) {
  return (
    <div>
      <div className="kp-rp-head">{title}</div>
      <div className="table-scroll">
        <table className="planets kp-table">
          <thead>
            <tr>
              <th>Planet</th><th>Rashi Lord</th><th>Nakshatra Lord</th><th>Sub Lord</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Lagna</td>
              <td>{withAbbr(rp.lagna.sign_lord)}</td>
              <td>{withAbbr(rp.lagna.star_lord)}</td>
              <td className="kp-sub">{rp.lagna.sub_lord}</td>
            </tr>
            <tr>
              <td>Moon</td>
              <td>{withAbbr(rp.moon.sign_lord)}</td>
              <td>{withAbbr(rp.moon.star_lord)}</td>
              <td className="kp-sub">{rp.moon.sub_lord}</td>
            </tr>
            <tr>
              <td>Day Lord</td>
              <td>
                {rp.day_lord} ({SANSKRIT[rp.day_lord]})
              </td>
              <td />
              <td />
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}

function PlanetTable({ kp }: { kp: KPData }) {
  return (
    <div className="card kp-section" id="kp-planets">
      <h2>Planet</h2>
      <div className="table-scroll">
        <table className="planets kp-table">
          <thead>
            <tr>
              <th>Planet</th><th>Longitude</th><th>Nakshatra</th><th>Padam</th><th>Sign Lord</th>
              <th>Nakshatra Lord</th><th>Sub Lord</th><th>Sub-Sub Lord</th><th>Full Degree</th>
            </tr>
          </thead>
          <tbody>
            {[kp.ascendant, ...kp.planets].map((p) => (
              <tr key={p.name}>
                <td>
                  {p.name === "Ascendant" ? "Lagna" : p.name}
                  {p.retrograde && <span className="kp-retro"> ℞</span>}
                </td>
                <td>{signLongitude(p)}</td>
                <td>{p.nakshatra}</td>
                <td>{p.nakshatra_pada}</td>
                <td>{p.sign_lord}</td>
                <td>{withAbbr(p.star_lord)}</td>
                <td className="kp-sub">{p.sub_lord}</td>
                <td>{p.sub_sub_lord}</td>
                <td>{dms(p.longitude)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="legend-note">
        Every nakshatra (13°20′) is divided into nine unequal <strong>subs</strong> in proportion to
        the Vimshottari dasha years, starting with the nakshatra lord; each sub is divided the same
        way into sub-subs. In KP the <strong>sub lord</strong> decides whether a planet&apos;s
        promise is fulfilled. ℞ = retrograde (Rahu and Ketu always).
      </p>
    </div>
  );
}

function HouseTable({ kp }: { kp: KPData }) {
  return (
    <div className="card kp-section" id="kp-houses">
      <h2>House</h2>
      <div className="table-scroll">
        <table className="planets kp-table">
          <thead>
            <tr>
              <th>House</th><th>Longitude</th><th>Nakshatra</th><th>Padam</th><th>Sign Lord</th>
              <th>Nakshatra Lord</th><th>Sub Lord</th><th>Sub-Sub Lord</th><th>Full Degree</th>
            </tr>
          </thead>
          <tbody>
            {kp.cusps.map((c) => (
              <tr key={c.house}>
                <td>House {c.house}</td>
                <td>{signLongitude(c)}</td>
                <td>{c.nakshatra}</td>
                <td>{c.nakshatra_pada}</td>
                <td>{c.sign_lord}</td>
                <td>{withAbbr(c.star_lord)}</td>
                <td className="kp-sub">{c.sub_lord}</td>
                <td>{c.sub_sub_lord}</td>
                <td>{dms(c.longitude)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="legend-note">
        Placidus cusps (the start of each house). The <strong>cuspal sub lord</strong> is the key
        to judging each house in KP.
      </p>
    </div>
  );
}

function PlanetSignificators({ kp }: { kp: KPData }) {
  return (
    <div className="card kp-section" id="kp-sig-planets">
      <h2>Significators of Planets</h2>
      <div className="table-scroll">
        <table className="planets kp-table">
          <thead>
            <tr>
              <th>Planet</th><th>Nakshatra Lord</th><th>Nakshatra Lord Position</th>
              <th>Own Position</th><th>Nakshatra Lord Houses</th><th>Own Houses</th>
            </tr>
          </thead>
          <tbody>
            {kp.planet_significators.map((r) => (
              <tr key={r.planet}>
                <td>{r.planet}</td>
                <td>{r.star_lord}</td>
                <td>{r.star_lord_position}</td>
                <td>{r.own_position}</td>
                <td>{houseList(r.star_lord_houses)}</td>
                <td>{houseList(r.own_houses)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="legend-note">
        The houses a planet signifies, strongest first: the house occupied by its nakshatra lord,
        the house it occupies, the houses owned by its nakshatra lord, then the houses it owns. A
        house is owned by the lord of the sign on its cusp, so a planet may own several houses or
        none; Rahu and Ketu own none.
      </p>
    </div>
  );
}

function HouseSignificators({ kp }: { kp: KPData }) {
  return (
    <div className="card kp-section" id="kp-sig-houses">
      <h2>Significators of Houses</h2>
      <div className="table-scroll">
        <table className="planets kp-table">
          <thead>
            <tr>
              <th>House</th>
              <th>
                Occupants Nakshatra<span className="kp-th-sub">A · planets in star of occupants</span>
              </th>
              <th>
                Occupants<span className="kp-th-sub">B</span>
              </th>
              <th>
                Owner Nakshatra<span className="kp-th-sub">C · planets in star of owner</span>
              </th>
              <th>
                Owner<span className="kp-th-sub">D</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {kp.house_significators.map((r) => (
              <tr key={r.house}>
                <td>House {r.house}</td>
                <td>{planetList(r.occupant_star_planets)}</td>
                <td>{planetList(r.occupants)}</td>
                <td>{planetList(r.owner_star_planets)}</td>
                <td>{withAbbr(r.owner)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="legend-note">
        Significators in order of strength: <strong>A</strong> planets in the nakshatra of an
        occupant, <strong>B</strong> the occupants, <strong>C</strong> planets in the nakshatra of the
        house owner, <strong>D</strong> the owner (lord of the cusp sign).
      </p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Vimshottari dasha: Mahadasha → Antar Dasha → Pratyantar Dasha
// ---------------------------------------------------------------------------

const STEPS = ["Mahadasha", "Antar Dasha", "Pratyantar Dasha"];

function KPDasha({ dasha, tz }: { dasha: KPDashaPeriod[]; tz: string }) {
  const now = Date.now();
  const running = (p: KPDashaPeriod) => toDate(p.start).getTime() <= now && now < toDate(p.end).getTime();
  const runMd = dasha.findIndex(running);
  const runAd = runMd >= 0 ? dasha[runMd].sub?.find(running) : undefined;
  const runPd = runAd?.sub?.find(running);

  // Open on the running periods so steps 2 and 3 are one click away.
  const [step, setStep] = useState(0);
  const [mdIdx, setMdIdx] = useState(Math.max(runMd, 0));
  const [adLord, setAdLord] = useState<string | null>(runAd?.lord ?? null);

  const md = dasha[mdIdx];
  const ad = adLord ? md.sub?.find((s) => s.lord === adLord) ?? null : null;
  const balance = dasha[0];

  function openMd(i: number) {
    setMdIdx(i);
    setAdLord(null);
    setStep(1);
  }

  function openAd(lord: string) {
    setAdLord(lord);
    setStep(2);
  }

  const stepContext = [null, md.lord, ad ? `${md.lord} › ${ad.lord}` : null];

  return (
    <div className="card kp-section" id="kp-dasha">
      <h2>Vimshottari Dasha</h2>
      <p className="legend-note" style={{ marginTop: 0 }}>
        Balance at birth:{" "}
        <strong>
          {balance.lord} {duration(balance.years)}
        </strong>
        {runMd >= 0 && (
          <>
            {" · "}Running now:{" "}
            <span className="dasha-current">
              {dasha[runMd].lord}
              {runAd ? ` › ${runAd.lord}` : ""}
              {runPd ? ` › ${runPd.lord}` : ""}
            </span>
          </>
        )}
      </p>

      <div className="kp-steps" role="tablist" aria-label="Dasha level">
        {STEPS.map((label, i) => (
          <button
            key={label}
            type="button"
            role="tab"
            aria-selected={step === i}
            disabled={i === 2 && !ad}
            className={`kp-step ${step === i ? "active" : ""}`}
            onClick={() => setStep(i)}
          >
            <span className="kp-step-num">{i + 1}</span>
            <span className="kp-step-text">
              <span>{label}</span>
              {stepContext[i] && <span className="kp-step-ctx">{stepContext[i]}</span>}
            </span>
          </button>
        ))}
      </div>

      {step === 0 && (
        <PeriodTable
          heading="Mahadasha — click one to see its Antar Dashas"
          levelLabel="Mahadasha"
          rows={dasha.map((p, i) => ({ lord: p.lord, period: p, onOpen: () => openMd(i) }))}
          tz={tz}
          running={running}
          firstIsBalance
        />
      )}

      {step === 1 && (
        <PeriodTable
          heading={`Antar Dashas of ${md.lord} Mahadasha (${fmtDate(md.start, tz)} → ${fmtDate(md.end, tz)})`}
          levelLabel="Antar Dasha"
          rows={sequenceFrom(md.lord).map((lord) => {
            const period = md.sub?.find((s) => s.lord === lord) ?? null;
            return { lord, period, onOpen: period ? () => openAd(lord) : undefined };
          })}
          tz={tz}
          running={running}
        />
      )}

      {step === 2 && ad && (
        <PeriodTable
          heading={`Pratyantar Dashas of ${md.lord} – ${ad.lord} (${fmtDate(ad.start, tz)} → ${fmtDate(ad.end, tz)})`}
          levelLabel="Pratyantar Dasha"
          rows={sequenceFrom(ad.lord).map((lord) => ({
            lord,
            period: ad.sub?.find((s) => s.lord === lord) ?? null,
          }))}
          tz={tz}
          running={running}
        />
      )}
    </div>
  );
}

interface PeriodRow {
  lord: string;
  /** null = the period ran out before birth */
  period: KPDashaPeriod | null;
  onOpen?: () => void;
}

function PeriodTable({
  heading,
  levelLabel,
  rows,
  tz,
  running,
  firstIsBalance = false,
}: {
  heading: string;
  levelLabel: string;
  rows: PeriodRow[];
  tz: string;
  running: (p: KPDashaPeriod) => boolean;
  firstIsBalance?: boolean;
}) {
  const hasPreBirth = rows.some((r) => !r.period);
  return (
    <>
      <h3 className="kp-period-heading">{heading}</h3>
      <div className="table-scroll">
        <table className="planets kp-table">
          <thead>
            <tr>
              <th>{levelLabel}</th><th>Duration</th><th>Start Date</th><th>End Date</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ lord, period, onOpen }, i) => {
              if (!period) {
                return (
                  <tr key={lord} className="kp-pre">
                    <td>{lord}</td><td>—</td><td>—</td><td>—</td>
                  </tr>
                );
              }
              const isRunning = running(period);
              return (
                <tr
                  key={lord}
                  className={`${onOpen ? "kp-click" : ""} ${isRunning ? "kp-running" : ""}`}
                  onClick={onOpen}
                >
                  <td>
                    {onOpen ? (
                      // Keyboard access; the click bubbles to the row.
                      <button type="button" className="kp-link">
                        {lord} <span aria-hidden="true">›</span>
                      </button>
                    ) : (
                      lord
                    )}
                    {firstIsBalance && i === 0 && <span className="kp-tag">balance</span>}
                    {isRunning && <span className="badge">running</span>}
                  </td>
                  <td>{duration(period.years)}</td>
                  <td>{fmtDate(period.start, tz)}</td>
                  <td>{fmtDate(period.end, tz)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {hasPreBirth && (
        <p className="legend-note">— = this period ran out before birth (the dasha at birth starts part-way through).</p>
      )}
    </>
  );
}
