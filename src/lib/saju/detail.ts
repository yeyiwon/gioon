import { Solar } from "lunar-javascript";
import { jieAround, monthPillarOf, type Chart, type Pillar } from "./calc";
import {
  BRANCHES,
  BRANCH_KO,
  SIX_CLASH,
  SIX_HARMONY,
  STEMS,
  STEM_HARMONY,
  STEM_KO,
  pairIn,
  stemYang,
  type Branch,
  type Stem,
} from "./constants";

/** 60갑자 순번(0=甲子) ↔ 기둥 */
export const pillarIndex = (p: Pillar) => {
  const s = STEMS.indexOf(p.stem);
  return (((6 * s - 5 * BRANCHES.indexOf(p.branch)) % 60) + 60) % 60;
};
export const pillarAtIndex = (i: number): Pillar => {
  const n = ((i % 60) + 60) % 60;
  return { stem: STEMS[n % 10], branch: BRANCHES[n % 12] };
};

// ── 십이운성 ──
export const TWELVE_STAGES = ["장생", "목욕", "관대", "건록", "제왕", "쇠", "병", "사", "묘", "절", "태", "양"] as const;
export type TwelveStage = (typeof TWELVE_STAGES)[number];
const BIRTH_BRANCH: Record<Stem, Branch> = { 甲: "亥", 乙: "午", 丙: "寅", 丁: "酉", 戊: "寅", 己: "酉", 庚: "巳", 辛: "子", 壬: "申", 癸: "卯" };
/** 양간 순행·음간 역행, 화토동법 */
export function twelveStage(stem: Stem, branch: Branch): TwelveStage {
  const d = BRANCHES.indexOf(branch) - BRANCHES.indexOf(BIRTH_BRANCH[stem]);
  return TWELVE_STAGES[((stemYang(stem) ? d : -d) + 12) % 12];
}

/** 공망: 그 기둥이 속한 순(旬)에서 짝이 없는 두 지지 */
export function voidBranches(p: Pillar): [Branch, Branch] {
  const start = Math.floor(pillarIndex(p) / 10) * 10;
  return [BRANCHES[(start + 10) % 12], BRANCHES[(start + 11) % 12]];
}

// ── 합·충·형·파·해 ──
export type RelationKind = "합" | "충" | "형" | "파" | "해";
export interface PillarRelation {
  kind: RelationKind;
  /** 예: 육합, 삼합(수), 천간충 */
  name: string;
  /** 관계를 이루는 글자 */
  chars: string;
  where: string[];
}
const STEM_CLASH: [Stem, Stem][] = [["甲", "庚"], ["乙", "辛"], ["丙", "壬"], ["丁", "癸"]];
const PUNISH: [Branch, Branch][] = [["寅", "巳"], ["巳", "申"], ["寅", "申"], ["丑", "戌"], ["戌", "未"], ["丑", "未"], ["子", "卯"], ["辰", "辰"], ["午", "午"], ["酉", "酉"], ["亥", "亥"]];
const BREAK: [Branch, Branch][] = [["子", "酉"], ["丑", "辰"], ["寅", "亥"], ["卯", "午"], ["巳", "申"], ["戌", "未"]];
const HARM: [Branch, Branch][] = [["子", "未"], ["丑", "午"], ["寅", "巳"], ["卯", "辰"], ["申", "亥"], ["酉", "戌"]];
/** 가운데 글자가 왕지(旺支) */
const TRIPLE: [Branch, Branch, Branch, string][] = [["申", "子", "辰", "수"], ["亥", "卯", "未", "목"], ["寅", "午", "戌", "화"], ["巳", "酉", "丑", "금"]];
const SEASON: [Branch, Branch, Branch, string][] = [["亥", "子", "丑", "수"], ["寅", "卯", "辰", "목"], ["巳", "午", "未", "화"], ["申", "酉", "戌", "금"]];

/** 기둥들 사이의 합·충·형·파·해. 반합은 왕지가 낀 두 글자만 인정하고, 합화(合化) 성립은 판정하지 않는다 */
export function relationsOf(items: { pos: string; p: Pillar }[]): PillarRelation[] {
  const out: PillarRelation[] = [];
  const triples = [...TRIPLE.map((t) => ["삼합", t] as const), ...SEASON.map((t) => ["방합", t] as const)];
  for (const [name, [a, b, c, el]] of triples) {
    const hit = items.filter((x) => [a, b, c].includes(x.p.branch));
    if (new Set(hit.map((x) => x.p.branch)).size === 3) out.push({ kind: "합", name: `${name}(${el})`, chars: a + b + c, where: hit.map((x) => x.pos) });
  }
  const full = new Set(out.map((x) => x.chars));
  items.forEach((x, i) =>
    items.slice(i + 1).forEach((y) => {
      const add = (kind: RelationKind, name: string, chars: string) => out.push({ kind, name, chars, where: [x.pos, y.pos] });
      const [s, t, a, b] = [x.p.stem, y.p.stem, x.p.branch, y.p.branch];
      if (pairIn(STEM_HARMONY, s, t)) add("합", "천간합", s + t);
      if (pairIn(STEM_CLASH, s, t)) add("충", "천간충", s + t);
      if (pairIn(SIX_HARMONY, a, b)) add("합", "육합", a + b);
      const half = TRIPLE.find(([p, q, r]) => pairIn([[p, q], [q, r]], a, b));
      if (half && !full.has(half[0] + half[1] + half[2])) add("합", `반합(${half[3]})`, a + b);
      if (pairIn(SIX_CLASH, a, b)) add("충", "지지충", a + b);
      if (pairIn(PUNISH, a, b)) add("형", a === b ? "자형" : "형", a + b);
      if (pairIn(BREAK, a, b)) add("파", "파", a + b);
      if (pairIn(HARM, a, b)) add("해", "해", a + b);
    }),
  );
  return out;
}

export const natalItems = (c: Chart) =>
  [{ pos: "년", p: c.year }, { pos: "월", p: c.month }, { pos: "일", p: c.day }, { pos: "시", p: c.hour }].filter((x): x is { pos: string; p: Pillar } => !!x.p);

/** 운(대운·세운·월운·일운)의 글자가 원국과 맺는 관계만 */
export const relationsWith = (c: Chart, p: Pillar, pos: string) => relationsOf([...natalItems(c), { pos, p }]).filter((r) => r.where.includes(pos));

// ── 대운 ──
const DAY = 864e5;
export interface DaeunPeriod {
  pillar: Pillar;
  /** 시작 순간(UTC ms)과 그때의 만 나이 */
  start: number;
  age: number;
}
export interface Daeun {
  forward: boolean;
  /** 대운수: 절까지의 일수 ÷ 3을 반올림, 최소 1 */
  number: number;
  /** 태어나서 첫 대운까지. 3일=1년, 1일=4개월, 1개월=30일 환산 */
  lead: { years: number; months: number; days: number };
  periods: DaeunPeriod[];
}

/** 양년생 남·음년생 여는 순행(다음 절까지), 그 반대는 역행(지난 절까지) */
export function computeDaeun(c: Chart, gender: "female" | "male", count = 10): Daeun {
  const forward = stemYang(c.year.stem) === (gender === "male");
  const days = (forward ? c.jie.next.utc - c.utc : c.utc - c.jie.prev.utc) / DAY;
  const lifeDays = Math.round(days * 120); // 절까지 1일 = 삶의 120일(4개월)
  const lead = { years: Math.floor(lifeDays / 360), months: Math.floor((lifeDays % 360) / 30), days: lifeDays % 30 };
  const { y, m, d } = c.solarDate;
  const base = pillarIndex(c.month);
  const periods = Array.from({ length: count }, (_, i) => ({
    pillar: pillarAtIndex(base + (forward ? 1 : -1) * (i + 1)),
    start: Date.UTC(y + lead.years + i * 10, m - 1 + lead.months, d + lead.days),
    age: lead.years + i * 10,
  }));
  return { forward, number: Math.max(1, Math.round(days / 3)), lead, periods };
}

// ── 세운·월운 ──
/** 입춘부터 다음 입춘 전까지의 한 해 */
export const yearLuck = (year: number): Pillar => pillarAtIndex(year - 4);

/** 그해 입춘부터 열두 절기 달. start는 절입 순간(UTC ms) */
export function monthLucks(year: number): { pillar: Pillar; name: string; start: number }[] {
  const out: { pillar: Pillar; name: string; start: number }[] = [];
  let t = Date.UTC(year, 1, 1);
  for (let i = 0; i < 12; i++) {
    const { next } = jieAround(t);
    const mid = new Date(next.utc + 10 * DAY);
    out.push({ pillar: monthPillarOf(mid.getUTCFullYear(), mid.getUTCMonth() + 1, mid.getUTCDate()), name: next.name, start: next.utc });
    t = next.utc + DAY;
  }
  return out;
}

/** 그날 정오(한국) 기준으로 어느 해의 세운에 드는지 */
export function luckYearOf(y: number, m: number, d: number): number {
  return Solar.fromYmdHms(y, m, d, 11, 0, 0).getLunar().getYearInGanZhiExact() === yearLuck(y).stem + yearLuck(y).branch ? y : y - 1;
}

export const pillarLabel = (p: Pillar) => `${STEM_KO[p.stem]}${BRANCH_KO[p.branch]}`;
