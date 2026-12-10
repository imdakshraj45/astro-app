export interface PlanetPos {
  name: string;
  longitude: number;
  sign: string;
  sign_index: number;
  degree_in_sign: number;
  nakshatra: string;
  nakshatra_pada: number;
  nakshatra_lord: string;
  house: number;
  retrograde: boolean;
}

export interface DivPlanet {
  name: string;
  sign: string;
  sign_index: number;
  house: number;
  degree: number;
  retrograde: boolean;
}

export interface DivChart {
  chart: string;
  label: string;
  description: string;
  narrative: string;
  ascendant_sign: string;
  ascendant_sign_index: number;
  planets: DivPlanet[];
}

export interface DashaPeriod {
  lord: string;
  start: string;
  end: string;
  sub?: DashaPeriod[];
}

export interface DignityInfo {
  planet: string;
  sign: string;
  house: number;
  degree: number;
  dignity: string;
  retrograde: boolean;
  combust: boolean;
  nature: string;
  karaka: string;
}

export interface Panchanga {
  tithi: string;
  paksha: string;
  vara: string;
  vara_lord: string;
  nakshatra: string;
  nakshatra_lord: string;
  yoga: string;
  karana: string;
}

export interface AspectInfo {
  planet: string;
  from_house: number;
  aspects_houses: number[];
}

export interface HouseInfo {
  house: number;
  sign: string;
  lord: string;
  lord_placed_in_house: number | null;
  occupants: string[];
  significations: string;
}

export interface YogaInfo {
  name: string;
  planets: string[];
  description: string;
}

export interface SavSign {
  sign: string;
  sign_index: number;
  bindus: number;
}

export interface Ashtakavarga {
  sarvashtakavarga: SavSign[];
  total: number;
  bhinna_totals: Record<string, number>;
  bav_grid?: Record<string, number[]>;
}

export interface DoshaInfo {
  name: string;
  present: boolean;
  factors: string[];
  description: string;
}

export interface TransitPlanet {
  name: string;
  longitude: number;
  sign: string;
  sign_index: number;
  degree_in_sign: number;
  nakshatra: string;
  nakshatra_pada: number;
  nakshatra_lord: string;
  retrograde: boolean;
  house_from_lagna: number;
  house_from_moon: number;
}

export interface SadeSatiSegment {
  phase: string;
  saturn_sign: string;
  start: string;
  end: string;
  current: boolean;
}

export interface SadeSati {
  moon_sign: string;
  active: boolean;
  phase: string | null;
  segments: SadeSatiSegment[];
}

export interface Transits {
  datetime_utc: string;
  planets: TransitPlanet[];
  sade_sati: SadeSati;
  panchanga_now?: Panchanga;
}

export interface KootaScore {
  koota: string;
  max: number;
  points: number;
  area: string;
  boy: string;
  girl: string;
}

export interface MatchPersonSummary {
  address: string;
  moon_sign: string;
  nakshatra: string;
  ascendant: string;
}

export interface MatchResult {
  kootas: KootaScore[];
  total: number;
  max_total: number;
  verdict: string;
  manglik: { boy: boolean; girl: boolean; note: string };
  boy_summary: MatchPersonSummary;
  girl_summary: MatchPersonSummary;
}

export interface Analysis {
  dignities: DignityInfo[];
  panchanga: Panchanga | null;
  aspects: AspectInfo[];
  houses: HouseInfo[];
  yogas: YogaInfo[];
  ashtakavarga: Ashtakavarga;
  doshas?: DoshaInfo[];
}

// ---- KP (Krishnamurti Paddhati) ----

export interface KPLords {
  sign_lord: string;
  star_lord: string;
  sub_lord: string;
  sub_sub_lord: string;
}

export interface KPPoint extends KPLords {
  longitude: number;
  sign: string;
  sign_index: number;
  degree_in_sign: number;
  nakshatra: string;
  nakshatra_pada: number;
}

export interface KPPlanet extends KPPoint {
  name: string;
  house: number;
  retrograde: boolean;
}

export interface KPCusp extends KPPoint {
  house: number;
  occupants: string[];
}

export interface KPPlanetSignificator {
  planet: string;
  star_lord: string;
  star_lord_position: number;
  own_position: number;
  star_lord_houses: number[];
  own_houses: number[];
}

export interface KPHouseSignificator {
  house: number;
  occupant_star_planets: string[];
  occupants: string[];
  owner_star_planets: string[];
  owner: string;
}

export interface KPRulingPlanets {
  datetime_local: string;
  timezone: string;
  lagna: Omit<KPLords, "sub_sub_lord">;
  moon: Omit<KPLords, "sub_sub_lord">;
  weekday: string;
  day_lord: string;
}

export interface KPDashaPeriod {
  lord: string;
  /** UTC ISO instant */
  start: string;
  end: string;
  /** Length in dasha years (clipped at birth for the periods running then). */
  years: number;
  sub?: KPDashaPeriod[];
}

export interface KPData {
  settings: { ayanamsa: string; ayanamsa_degrees: number; house_system: string; nodes: string };
  julian_day: number;
  details: {
    weekday: string;
    vedic_weekday: string;
    sunrise: string | null;
    sunset: string | null;
    tithi: string;
    paksha: string;
    yoga: string;
    karana: string;
  };
  ascendant: KPPlanet;
  planets: KPPlanet[];
  cusps: KPCusp[];
  planet_significators: KPPlanetSignificator[];
  house_significators: KPHouseSignificator[];
  ruling_planets: { birth: KPRulingPlanets; now: KPRulingPlanets };
  /** Maha → Antar → Pratyantar, from the KP Moon. */
  dasha: KPDashaPeriod[];
}

export interface ChartData {
  input: { date: string; time: string; place: string };
  location: {
    latitude: number;
    longitude: number;
    address: string;
    timezone: string;
    utc_datetime: string;
  };
  ascendant: { longitude: number; sign: string; sign_index: number; lord: string };
  planets: PlanetPos[];
  divisional_charts: Record<string, DivChart>;
  chart_descriptions: Record<string, string>;
  vimshottari_dasha: DashaPeriod[];
  current_dasha: {
    maha: string | null;
    antar: string | null;
    pratyantar: string | null;
    sookshma: string | null;
    prana: string | null;
  };
  analysis: Analysis;
  transits?: Transits;
  kp?: KPData;
}

export interface BirthInput {
  date: string;
  time: string;
  place: string;
}
