/**
 * 계산 엔진을 독립 자료와 대조한다. 사람 자료는 전부 무작위 가상 인물이다.
 * - manseryeok: 한국천문연구원 음력표와 자체 절입표를 쓰는 별도 구현 (MIT)
 * - astronomy-engine: 태양 황경을 직접 계산하는 천문 라이브러리 (MIT)
 */
import { SearchSunLongitude } from "astronomy-engine";
import { Solar } from "lunar-javascript";
import { calculateFourPillars, lunarToSolar as refLunarToSolar, solarToLunar } from "manseryeok";
import { describe, expect, it } from "vitest";
import { fictionalPerson } from "../fictional";
import { computeDaily } from "../fortune/daily";
import { REGIONS, computeChart, jieAround, lunarToSolar, wallOffset, type BirthInput } from "../saju/calc";
import { BRANCHES, BRANCH_KO, HIDDEN_STEMS, STEMS, STEM_KO, tenGodOf, type Branch } from "../saju/constants";
import { computeDaeun, luckYearOf, monthLucks, pillarAtIndex, pillarIndex, pillarLabel, relationsOf, twelveStage, voidBranches, yearLuck } from "../saju/detail";

const PEOPLE = Array.from({ length: 1500 }, (_, i) => fictionalPerson(i));
const korean = (b: BirthInput) => !REGIONS.find((r) => r.id === b.regionId)!.tz;
const ref = (b: BirthInput, gender?: "male" | "female") =>
  calculateFourPillars({
    year: b.year, month: b.month, day: b.day, hour: b.hour!, minute: b.minute!, isLunar: b.calendar === "lunar", isLeapMonth: b.leapMonth, gender, dayBoundary: "jasi",
    trueSolarTime: { longitude: REGIONS.find((r) => r.id === b.regionId)!.lon, applyEquationOfTime: false, applyHistoricalDst: true },
  });
const wall = (y: number, m: number, d: number, h = 12, mi = 0) => Date.UTC(y, m - 1, d, h, mi);
const birth = (o: Partial<BirthInput>): BirthInput => ({ calendar: "solar", leapMonth: false, year: 2000, month: 1, day: 1, hour: 12, minute: 0, regionId: "seoul", ...o });

describe("시진으로 고른 시간", () => {
  it("서머타임·옛 표준시·해외에서도 고른 시진과 그날의 일주가 그대로다", () => {
    for (const [year, month] of [[1988, 7], [1957, 7], [1958, 1], [2001, 3]])
      for (const regionId of REGIONS.filter((r) => r.id !== "abroad").map((r) => r.id))
        for (let h = 0; h < 24; h += 2) {
          const c = computeChart(birth({ year, month, day: 14, hour: h, minute: 30, timeMode: "sijin", regionId }))!;
          expect(c.hour!.branch, `${year} ${regionId} ${h}`).toBe(BRANCHES[h / 2]);
          expect(c.day).toEqual(computeChart(birth({ year, month, day: 14, regionId }))!.day);
        }
  });
});

describe("독립 만세력 대조", () => {
  const known = PEOPLE.filter((p) => p.birth.hour !== null && korean(p.birth));

  it("한국 출생 가상 인물의 네 기둥·십신·공망이 manseryeok과 모두 일치", () => {
    expect(known.length).toBeGreaterThan(500);
    const bad: string[] = [];
    for (const { birth: b } of known) {
      const c = computeChart(b)!;
      const r = ref(b);
      const ours = [c.year, c.month, c.day, c.hour!].map(pillarLabel);
      const theirs = [r.year, r.month, r.day, r.hour].map((p) => p.heavenlyStem + p.earthlyBranch);
      if (ours.join() !== theirs.join()) bad.push(`${JSON.stringify(b)} ${ours} / ${theirs}`);
      expect(voidBranches(c.day).map((x) => BRANCH_KO[x]).sort()).toEqual([...r.voidBranches].sort());
      expect(tenGodOf(c.day.stem, c.month.stem)).toBe(r.tenGods.month.stem);
      expect(tenGodOf(c.day.stem, HIDDEN_STEMS[c.hour!.branch][0][0])).toBe(r.tenGods.hour.branch);
    }
    expect(bad).toEqual([]);
  });

  it("대운 방향·간지·대운수·시작 시점이 manseryeok과 일치(하루 이내)", () => {
    for (const { birth: b, gender } of known) {
      const d = computeDaeun(computeChart(b)!, gender);
      const r = ref(b, gender).luckPillars!;
      expect(d.forward).toBe(r.forward);
      expect(d.periods.map((x) => pillarLabel(x.pillar))).toEqual(r.pillars.map((x) => x.korean));
      const days = (l: { y: number; m: number; d: number }) => l.y * 360 + l.m * 30 + l.d;
      const gap = days({ y: d.lead.years, m: d.lead.months, d: d.lead.days }) - days({ y: r.startYears, m: r.startMonths, d: r.startDays });
      expect(Math.abs(gap), JSON.stringify(b)).toBeLessThanOrEqual(1);
      // 반올림 경계(절입표 1분 차이)만 아니면 대운수도 같다
      const exact = (d.lead.years * 360 + d.lead.months * 30 + d.lead.days) / 360;
      if (Math.abs((exact % 1) - 0.5) > 0.01) expect(d.number).toBe(r.startAge);
    }
  });

  it("음력↔양력: 1900~2049년 모든 날이 한국천문연구원 자료와 일치, 윤달 포함", () => {
    // 2050년은 대조 자료가 연구원 원자료가 아니라 자체 계산값이라 뺀다
    let leap = 0;
    for (let t = wall(1900, 2, 1, 0); t <= wall(2049, 12, 31, 0); t += 864e5) {
      const D = new Date(t);
      const s = { y: D.getUTCFullYear(), m: D.getUTCMonth() + 1, d: D.getUTCDate() };
      const l = solarToLunar(s.y, s.m, s.d);
      if (l.isLeapMonth) leap++;
      const got = lunarToSolar(l.year, l.month, l.day, l.isLeapMonth);
      if (got?.y !== s.y || got.m !== s.m || got.d !== s.d) expect(got).toEqual(s);
    }
    expect(leap).toBeGreaterThan(1500);
  });

  it("한국과 중국 음력이 다른 날은 한국 기준을 따른다 (1997년 설날은 2월 8일)", () => {
    expect(lunarToSolar(1997, 1, 1, false)).toEqual({ y: 1997, m: 2, d: 8 });
    expect(refLunarToSolar(1997, 1, 1, false)).toEqual({ year: 1997, month: 2, day: 8 });
    // 2012년 윤달은 한국 윤3월, 중국 윤4월
    expect(lunarToSolar(2012, 3, 1, true)).not.toBeNull();
    expect(lunarToSolar(2012, 4, 1, true)).toBeNull();
  });
});

describe("절기 경계", () => {
  it("1900~2100년 절입 시각이 천문 계산과 90초 이내", () => {
    let worst = 0;
    for (let y = 1900; y <= 2100; y++)
      for (let i = 0; i < 12; i++) {
        const lon = (285 + i * 30) % 360;
        const truth = SearchSunLongitude(lon, new Date(Date.UTC(y, i, 1)), 20)!.date.getTime();
        const { prev, next } = jieAround(truth);
        worst = Math.max(worst, Math.min(Math.abs(prev.utc - truth), Math.abs(next.utc - truth)));
      }
    expect(worst).toBeLessThan(90_000);
  });

  it("해마다 입춘 2분 전후로 연주와 월주가 함께 바뀐다", () => {
    for (let y = 1930; y <= 2030; y++) {
      const t = SearchSunLongitude(315, new Date(Date.UTC(y, 1, 1)), 10)!.date.getTime();
      const at = (utc: number) => {
        const off = wallOffset("Asia/Seoul", utc + 540 * 60000).offset;
        const w = new Date(utc + off * 60000);
        return computeChart(birth({ year: y, month: w.getUTCMonth() + 1, day: w.getUTCDate(), hour: w.getUTCHours(), minute: w.getUTCMinutes() }))!;
      };
      const [a, b] = [at(t - 150_000), at(t + 150_000)];
      expect([pillarIndex(a.year), a.month.branch]).toEqual([(y - 5 + 60) % 60, "丑"]);
      expect([pillarIndex(b.year), b.month.branch]).toEqual([(y - 4) % 60, "寅"]);
    }
  });

  it("1월 초 출생은 입춘 전이라 지난해 연주를 쓴다", () => {
    for (let y = 1940; y <= 2020; y += 5) expect(pillarIndex(computeChart(birth({ year: y, month: 1, day: 8, hour: 18 }))!.year)).toBe((y - 5) % 60);
  });
});

describe("시간대", () => {
  it("한국의 표준시 변경과 서머타임", () => {
    const o = (y: number, m: number, d: number) => wallOffset("Asia/Seoul", wall(y, m, d)).offset;
    expect([o(1910, 6, 1), o(1930, 6, 1), o(1949, 7, 1), o(1953, 7, 1), o(1956, 1, 10), o(1956, 7, 1), o(1970, 7, 1), o(1988, 7, 1)]).toEqual([510, 540, 600, 540, 510, 570, 540, 600]);
  });
  it("해외 도시의 현지 서머타임을 날짜별로 반영", () => {
    const ny = (month: number) => computeChart(birth({ year: 1990, month, day: 15, regionId: "newyork" }))!;
    expect((ny(7).utc - wall(1990, 7, 15)) / 36e5).toBe(4);
    expect((ny(1).utc - wall(1990, 1, 15)) / 36e5).toBe(5);
    // 영국은 1968~1971년 겨울에도 UTC+1을 썼다
    expect(wallOffset("Europe/London", wall(1970, 1, 15)).offset).toBe(60);
  });
  it("같은 순간이면 어디서 태어나도 연·월주가 같다", () => {
    const seoul = computeChart(birth({ year: 1990, month: 7, day: 16, hour: 1 }))!; // UTC 7/15 16:00
    const ny = computeChart(birth({ year: 1990, month: 7, day: 15, hour: 12, regionId: "newyork" }))!;
    expect(ny.utc).toBe(seoul.utc);
    expect([ny.year, ny.month]).toEqual([seoul.year, seoul.month]);
  });
  it("두 번 온 시각과 건너뛴 시각을 구분", () => {
    expect(wallOffset("America/New_York", wall(1990, 10, 28, 1, 30))).toEqual({ offset: -240, kind: "repeated" });
    expect(wallOffset("America/New_York", wall(1990, 4, 1, 2, 30)).kind).toBe("skipped");
  });
  it("기존 '해외' 저장값(UTC 시차 직접 선택)도 그대로 계산된다", () => {
    expect(computeChart(birth({ regionId: "abroad", utcOffsetMin: -300 }))!.correctionMin).toBe(0);
  });
});

describe("출생시간 미상", () => {
  it("시주를 만들지 않고, 하루 안에서 갈리는 기둥은 후보로 남긴다", () => {
    let monthSplit = 0;
    for (let d = 1; d <= 12; d++) {
      const b = birth({ year: 2001, month: 3, day: d, hour: null, minute: null });
      const c = computeChart(b)!;
      expect(c.hour).toBeNull();
      expect(c.candidates.day).toHaveLength(2); // 밤 자시
      expect(c.candidates.year).toBeUndefined();
      if (c.candidates.month) monthSplit++;
    }
    expect(monthSplit).toBe(1); // 경칩이 든 하루
  });
  it("입춘 날이면 연주도 두 후보", () => {
    const c = computeChart(birth({ year: 2024, month: 2, day: 4, hour: null, minute: null }))!;
    expect(c.candidates.year!.map(pillarLabel)).toEqual(["계묘", "갑진"]);
    expect(c.notes.join()).toContain("연주가 시각에 따라");
  });
  it("시간을 알면 후보가 없다", () => expect(computeChart(birth({}))!.candidates).toEqual({}));
});

describe("부가 계산", () => {
  it("60갑자 순번 왕복", () => {
    for (let i = 0; i < 60; i++) expect(pillarIndex(pillarAtIndex(i))).toBe(i);
  });

  it("십이운성이 조견표와 일치", () => {
    const row = (s: (typeof STEMS)[number]) => BRANCHES.map((b) => twelveStage(s, b)).join(" ");
    expect(row("甲")).toBe("목욕 관대 건록 제왕 쇠 병 사 묘 절 태 양 장생");
    expect(row("乙")).toBe("병 쇠 제왕 건록 관대 목욕 장생 양 태 절 묘 사");
    // 건록·제왕 자리: 양간은 녹 다음, 음간은 녹 앞
    const lok: Record<string, Branch> = { 甲: "寅", 乙: "卯", 丙: "巳", 丁: "午", 戊: "巳", 己: "午", 庚: "申", 辛: "酉", 壬: "亥", 癸: "子" };
    for (const s of STEMS) expect(twelveStage(s, lok[s])).toBe("건록");
  });

  it("합·충·형·파·해", () => {
    const rel = (...gz: string[]) => relationsOf(gz.map((g, i) => ({ pos: "년월일시"[i], p: { stem: g[0], branch: g[1] } as never }))).map((r) => `${r.name}${r.chars}`);
    expect(rel("甲子", "己丑")).toEqual(["천간합甲己", "육합子丑"]);
    expect(rel("甲申", "丙子", "戊辰")).toEqual(["삼합(수)申子辰"]);
    expect(rel("甲申", "丙子")).toEqual(["반합(수)申子"]);
    expect(rel("甲申", "丙辰")).toEqual([]); // 왕지 없는 반합은 인정하지 않음
    expect(rel("甲寅", "庚申")).toEqual(["천간충甲庚", "지지충寅申", "형寅申"]);
    expect(rel("甲午", "丙午")).toEqual(["자형午午"]);
    expect(rel("甲子", "丙未")).toEqual(["해子未"]);
    expect(rel("甲子", "丙酉")).toEqual(["파子酉"]);
  });

  it("세운·월운: 입춘에 해가 바뀌고 열두 달이 이어진다", () => {
    expect([pillarLabel(yearLuck(2024)), pillarLabel(yearLuck(2026))]).toEqual(["갑진", "병오"]);
    expect([luckYearOf(2026, 1, 20), luckYearOf(2026, 2, 3), luckYearOf(2026, 2, 5), luckYearOf(2026, 12, 31)]).toEqual([2025, 2025, 2026, 2026]);
    for (const y of [1984, 2026, 2027]) {
      const ms = monthLucks(y);
      expect(ms.map((m) => m.pillar.branch).join("")).toBe("寅卯辰巳午未申酉戌亥子丑");
      ms.slice(1).forEach((m, i) => expect(pillarIndex(m.pillar)).toBe((pillarIndex(ms[i].pillar) + 1) % 60));
    }
  });
});

describe("가상 인물", () => {
  it("같은 번호는 같은 사람, 다른 번호는 다른 원국", () => {
    expect(fictionalPerson(7)).toEqual(fictionalPerson(7));
    const charts = new Set(PEOPLE.map((p) => { const c = computeChart(p.birth)!; return [c.year, c.month, c.day, c.hour].map((x) => (x ? STEM_KO[x.stem] + BRANCH_KO[x.branch] : "-")).join(); }));
    expect(charts.size).toBeGreaterThan(PEOPLE.length * 0.99);
  });
  it("모든 가상 인물이 30일 동안 오류 없이 운세를 받고, 날마다 일진이 다르다", () => {
    for (const p of PEOPLE.slice(0, 100)) {
      const c = computeChart(p.birth)!;
      const days = Array.from({ length: 30 }, (_, i) => computeDaily(c, `${p.createdAt}`, 2027, 1, i + 1));
      expect(new Set(days.map((d) => d.pillarKo)).size).toBe(30);
      expect(new Set(days.map((d) => d.headline)).size).toBeGreaterThan(5);
    }
  });
  it("라이브러리 일진과 원국 일주가 정오 기준으로 같다", () => {
    for (const p of PEOPLE.slice(0, 200)) {
      const c = computeChart({ ...p.birth, hour: 12, minute: 0 })!;
      const { y, m, d } = c.solarDate;
      expect(c.day.stem + c.day.branch).toBe(Solar.fromYmd(y, m, d).getLunar().getDayInGanZhi());
    }
  });
});
