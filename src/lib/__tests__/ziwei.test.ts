import { createChart, getDaxianList } from "@orrery/core/ziwei";
import iztro from "iztro";
import { describe, expect, it } from "vitest";
import { fictionalPerson } from "../fictional";
import { computeChart } from "../saju/calc";
import { BRANCHES, STEMS } from "../saju/constants";
import { computeZiwei, flowAt, majorsOf, sihuaOf, solarToLunar, type ZiweiChart } from "../ziwei/chart";

/** 가상 인물의 명반. 한국 출생·시간 아는 사람 */
async function zw(seed: number, fix = {}) {
  const p = fictionalPerson(seed, { calendar: "solar", regionId: "seoul", timeMode: "exact", hour: 9, minute: 20, ...fix });
  const c = computeChart(p.birth)!;
  const r = await computeZiwei(c, p.gender);
  if (r.kind !== "chart") throw new Error(r.kind);
  return { p, c, z: r.z, edge: r.edge };
}
const HJ = (z: ZiweiChart, i: number) => z.palaces[i].stars.filter((s) => s.kind !== "adj").map((s) => s.hanja + (s.hua ? { 록: "祿", 권: "權", 과: "科", 기: "忌" }[s.hua] : "")).sort();

describe("자미두수 명반", () => {
  it("독립 라이브러리(@orrery/core)와 명궁·신궁·오행국·별 28개·생년사화·대한이 같다", async () => {
    let n = 0;
    for (let seed = 0; n < 150; seed++) {
      const { p, c, z } = await zw(seed);
      if (z.lunar.leap) continue; // 윤달 귀속은 학파 차이라 아래에서 따로 본다
      // 대조 라이브러리는 중국 음력·한국 표준시라, 같은 음력 날짜가 되는 사람만 비교한다
      const [y, m, d] = [c.solarDate.y, c.solarDate.m, c.solarDate.d];
      const o = createChart(y, m, d, 8, 30, p.gender === "male");
      if (o.lunarDay !== z.lunar.d || o.lunarMonth !== z.lunar.m || o.isLeapMonth) continue;
      if (y < 1962 || y === 1987 || y === 1988) continue;
      n++;
      expect([BRANCHES[z.life], BRANCHES[z.body]]).toEqual([o.mingGongZhi, o.shenGongZhi]);
      expect("수목금토화"["二三四五六".indexOf(o.wuXingJu.name[1])]).toBe(z.bureau[0]);
      for (const q of Object.values(o.palaces)) {
        const at = BRANCHES.indexOf(q.zhi as (typeof BRANCHES)[number]);
        expect(z.palaces[at].stem).toBe(q.gan);
        expect(HJ(z, at)).toEqual(q.stars.map((s) => s.name + s.siHua.slice(1)).sort());
      }
      for (const dx of getDaxianList(o)) {
        const w = z.palaces.find((x) => x.ages![0] === dx.ageStart);
        if (w) expect(w.stem + w.branch).toBe(dx.ganZhi);
      }
    }
  }, 60_000);

  it("공통 성질: 14주성은 한 번씩만 놓이고, 대궁은 6칸 떨어진다", async () => {
    for (let s = 0; s < 30; s++) {
      const { z } = await zw(s, { hour: s % 24 });
      expect(z.palaces.flatMap(majorsOf).map((x) => x.name).sort()).toHaveLength(14);
      expect(new Set(z.palaces.flatMap(majorsOf).map((x) => x.name)).size).toBe(14);
      expect(z.palaces.flatMap((x) => x.stars).every((x) => x.name)).toBe(true);
      expect(z.palaces.map((x) => x.name).sort()).toHaveLength(12);
    }
  });

  it("자미성 자리가 전통 공식(오행국 수와 음력일)과 같다", async () => {
    const seen = new Set<string>();
    for (let s = 0; s < 400; s++) {
      const p = fictionalPerson(s, { calendar: "solar", timeMode: "exact", hour: s % 23, minute: 30 });
      const r = await computeZiwei(computeChart(p.birth)!, p.gender);
      if (r.kind !== "chart") throw new Error(`명반 없음: ${s}`);
      const n = { 수: 2, 목: 3, 금: 4, 토: 5, 화: 6 }[r.z.bureau[0]]!;
      const q = Math.ceil(r.z.lunar.d / n);
      const x = q * n - r.z.lunar.d;
      const want = (1 + q + (x % 2 ? -x : x) + 12) % 12; // 寅(2)에서 센다
      expect(r.z.palaces.findIndex((c) => c.stars.some((t) => t.name === "자미"))).toBe(want);
      seen.add(`${n}-${r.z.lunar.d}`);
    }
    expect(seen.size).toBeGreaterThan(100);
  });

  it("생년 천간의 사화 표가 명반에 찍힌 생년사화와 같다", async () => {
    const seen = new Set<string>();
    for (let y = 1970; y < 1990; y++) {
      const { z } = await zw(1, { year: y, month: 6, day: 10 });
      seen.add(z.yearStem);
      for (const h of sihuaOf(z, z.yearStem)) expect(z.palaces[h.at].stars.find((s) => s.name === h.star && s.kind !== "adj")!.hua).toBe(h.hua);
    }
    expect(seen.size).toBe(STEMS.length);
  });

  it("유년·유월·대한 자리가 iztro의 운한 계산과 같다", async () => {
    for (let s = 0; s < 40; s++) {
      const { p, z } = await zw(s, { year: 1960 + s, month: 1 + (s % 12), day: 1 + ((s * 7) % 27) });
      const a = iztro.astro.withOptions({ type: "lunar", dateStr: `${z.lunar.y}-${z.lunar.m}-${z.lunar.d}`, isLeapMonth: z.lunar.leap, fixLeap: true, timeIndex: BRANCHES.indexOf(z.hourBranch), gender: p.gender === "male" ? "男" : "女", language: "zh-TW" });
      for (const [y, m, d] of [[2026, 3, 5], [2026, 12, 29], [2031, 1, 10]]) {
        const l = solarToLunar(y, m, d)!;
        const h = a.horoscope(`${y}-${m}-${d}`, 4);
        const f = flowAt(z, y, m, d)!;
        const at = (i: number) => (i + 2) % 12;
        if (l.leap) continue;
        expect([f.year, f.month], `${s} ${y}-${m}`).toEqual([at(h.yearly.index), at(h.monthly.index)]);
        expect(f.monthStem).toBe(h.monthly.heavenlyStem);
        if (f.decade !== null) expect(f.decade).toBe(at(h.decadal.index));
      }
    }
  });

  it("시간을 모르면 결과를 하나로 정하지 않고 열두 후보를 낸다", async () => {
    const p = fictionalPerson(5, { calendar: "solar", hour: null, minute: null, timeMode: "unknown", regionId: "daegu" });
    const r = await computeZiwei(computeChart(p.birth)!, p.gender);
    expect(r.kind).toBe("candidates");
    if (r.kind === "candidates") expect(new Set(r.list.map((z) => z.life)).size).toBe(12);
  });

  it("성별을 고르지 않으면 대한을 만들지 않는다", async () => {
    const p = fictionalPerson(6, { calendar: "solar", hour: 9, minute: 20, timeMode: "exact", regionId: "seoul" });
    const r = await computeZiwei(computeChart(p.birth)!, "none");
    if (r.kind !== "chart") throw new Error();
    expect(r.z.palaces.every((x) => x.ages === null)).toBe(true);
    expect(flowAt(r.z, 2026, 12, 29)!.decade).toBeNull();
  });

  it("밤 11시(지방시)부터 다음 날 자시로 넘어가고, 시 경계 근처면 알려 준다", async () => {
    // 부산(동경 129.08°)은 시계보다 약 24분 늦다
    const a = await zw(1, { regionId: "busan", year: 1995, month: 6, day: 10, hour: 23, minute: 20 });
    const b = await zw(1, { regionId: "busan", year: 1995, month: 6, day: 10, hour: 23, minute: 50 });
    expect([a.z.hourBranch, b.z.hourBranch]).toEqual(["亥", "子"]);
    expect(b.z.lunar.d).toBe(a.z.lunar.d + 1);
    expect([a.edge, b.edge]).toEqual(["子", null]);
  });

  it("한국 음력의 모든 30일에서 명반이 만들어진다 (중국 음력에는 없는 날 포함)", async () => {
    const { default: K } = await import("korean-lunar-calendar");
    let made = 0;
    for (let y = 1901; y <= 2049; y++)
      for (let m = 1; m <= 12; m++)
        for (const leap of [false, true]) {
          const k = new K();
          if (!k.setLunarDate(y, m, 30, leap)) continue;
          if (k.getLunarCalendar().day !== 30 || !!k.getLunarCalendar().intercalation !== leap) continue;
          const s = k.getSolarCalendar();
          const { z } = await zw(1, { year: s.year, month: s.month, day: s.day });
          expect(z.lunar).toEqual({ y, m, d: 30, leap });
          made++;
        }
    expect(made).toBeGreaterThan(500);
  }, 60_000);
});
