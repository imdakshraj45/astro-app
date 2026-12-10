"use client";

import type { ChartData } from "@/lib/types";

// Classical lore for the 27 nakshatras: deity, symbol, nature/quality.
const NAKSHATRA_LORE: Record<string, { deity: string; symbol: string; quality: string }> = {
  Ashwini: { deity: "Ashwini Kumaras (healers)", symbol: "Horse's head", quality: "Swift, healing, pioneering" },
  Bharani: { deity: "Yama (dharma)", symbol: "Yoni", quality: "Transformative, disciplined, intense" },
  Krittika: { deity: "Agni (fire)", symbol: "Razor / flame", quality: "Sharp, purifying, ambitious" },
  Rohini: { deity: "Brahma (creation)", symbol: "Ox cart", quality: "Fertile, artistic, sensual" },
  Mrigashira: { deity: "Soma (Moon)", symbol: "Deer's head", quality: "Curious, seeking, gentle" },
  Ardra: { deity: "Rudra (storm)", symbol: "Teardrop", quality: "Stormy, transformative, intellectual" },
  Punarvasu: { deity: "Aditi (boundlessness)", symbol: "Bow & quiver", quality: "Renewing, optimistic, generous" },
  Pushya: { deity: "Brihaspati (guru)", symbol: "Cow's udder", quality: "Nourishing, devout, most auspicious" },
  Ashlesha: { deity: "Nagas (serpents)", symbol: "Coiled serpent", quality: "Penetrating, hypnotic, secretive" },
  Magha: { deity: "Pitris (ancestors)", symbol: "Royal throne", quality: "Regal, traditional, authoritative" },
  "Purva Phalguni": { deity: "Bhaga (delight)", symbol: "Front legs of bed", quality: "Pleasure-loving, creative, social" },
  "Uttara Phalguni": { deity: "Aryaman (patronage)", symbol: "Back legs of bed", quality: "Helpful, dutiful, steady" },
  Hasta: { deity: "Savitar (Sun)", symbol: "Open hand", quality: "Skilful, clever, dexterous" },
  Chitra: { deity: "Tvashtar (architect)", symbol: "Bright jewel", quality: "Artistic, charismatic, striking" },
  Swati: { deity: "Vayu (wind)", symbol: "Young sprout in wind", quality: "Independent, adaptable, diplomatic" },
  Vishakha: { deity: "Indra-Agni", symbol: "Triumphal arch", quality: "Determined, goal-driven, ambitious" },
  Anuradha: { deity: "Mitra (friendship)", symbol: "Lotus", quality: "Devoted, friendly, disciplined" },
  Jyeshtha: { deity: "Indra (chief)", symbol: "Earring / talisman", quality: "Protective, senior, penetrating" },
  Mula: { deity: "Nirriti (dissolution)", symbol: "Bundle of roots", quality: "Root-seeking, radical, philosophical" },
  "Purva Ashadha": { deity: "Apas (waters)", symbol: "Fan / winnowing basket", quality: "Invincible, purifying, declarative" },
  "Uttara Ashadha": { deity: "Vishvadevas", symbol: "Elephant tusk", quality: "Enduring victory, righteous, lasting" },
  Shravana: { deity: "Vishnu", symbol: "Ear / three footprints", quality: "Listening, learned, connective" },
  Dhanishta: { deity: "Eight Vasus", symbol: "Drum", quality: "Rhythmic, wealthy, generous" },
  Shatabhisha: { deity: "Varuna (cosmic waters)", symbol: "Empty circle", quality: "Healing, mystical, reclusive" },
  "Purva Bhadrapada": { deity: "Aja Ekapada", symbol: "Front of funeral cot", quality: "Intense, transformative, idealistic" },
  "Uttara Bhadrapada": { deity: "Ahirbudhnya (deep serpent)", symbol: "Back of funeral cot", quality: "Deep, wise, compassionate" },
  Revati: { deity: "Pushan (nourisher)", symbol: "Fish", quality: "Nurturing, safe travels, completion" },
};

export default function NakshatraCard({ data }: { data: ChartData }) {
  return (
    <div className="card">
      <h2>Nakshatra Insights</h2>
      <p className="legend-note" style={{ marginTop: 0 }}>
        Each planet occupies one of the 27 lunar mansions (nakshatras). The nakshatra of the{" "}
        <strong>Moon</strong> (your Janma Nakshatra) matters most — it sets your Vimshottari dasha
        sequence and core temperament.
      </p>
      <div className="table-scroll">
        <table className="planets">
          <thead>
            <tr>
              <th>Planet</th><th>Nakshatra</th><th>Pada</th><th>Lord</th><th>Deity</th><th>Symbol</th><th>Nature</th>
            </tr>
          </thead>
          <tbody>
            {data.planets.map((p) => {
              const lore = NAKSHATRA_LORE[p.nakshatra];
              const isMoon = p.name === "Moon";
              return (
                <tr key={p.name} className={isMoon ? "nk-moon-row" : ""}>
                  <td>{p.name}{isMoon ? " ★" : ""}</td>
                  <td>{p.nakshatra}</td>
                  <td>{p.nakshatra_pada}</td>
                  <td>{p.nakshatra_lord}</td>
                  <td>{lore?.deity ?? "—"}</td>
                  <td>{lore?.symbol ?? "—"}</td>
                  <td style={{ color: "var(--muted)", fontSize: 12 }}>{lore?.quality ?? "—"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="legend-note">
        ★ = Janma Nakshatra (birth star). Its lord ({data.planets.find((p) => p.name === "Moon")?.nakshatra_lord}) started your Vimshottari Mahadasha sequence.
      </p>
    </div>
  );
}
