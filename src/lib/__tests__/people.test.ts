import { describe, expect, it } from "vitest";
import { fictionalPerson } from "../fictional";
import { RELATION_KO, compatibility, pairMonths, type Relation } from "../fortune/compat";
import { eventMatch, lifeSpans, lifeYear } from "../life";
import { analyze } from "../saju/analysis";
import { computeChart } from "../saju/calc";
import type { LifeEvent } from "../store";

const chartOf = (seed: number) => computeChart(fictionalPerson(seed).birth)!;
const NOW = Date.UTC(2026, 11, 29);

describe("궁합", () => {
  it("모든 줄에 근거가 있고 점수·확률·단정 표현이 없다", () => {
    for (let s = 0; s < 40; s++) {
      const [a, b] = [chartOf(s), chartOf(s + 500)];
      for (const rel of Object.keys(RELATION_KO) as Relation[]) {
        const r = compatibility(a, analyze(a), b, analyze(b), rel);
        const lines = [...r.synergy, ...r.caution, r.theirView];
        expect(lines.every((l) => l.text && l.basis)).toBe(true);
        expect(r.tip).toBeTruthy();
        const months = pairMonths(a, b, rel, NOW);
        const text = JSON.stringify([r, months.map((m) => m.advice)]);
        expect(text).not.toMatch(/undefined|NaN|\d+점|\d+%|확률|결혼해|헤어|이별|재회|연락이 와/);
      }
    }
  });
  it("관계 유형에 따라 조언이 달라진다", () => {
    const [a, b] = [chartOf(1), chartOf(2)];
    const tips = (Object.keys(RELATION_KO) as Relation[]).map((r) => compatibility(a, analyze(a), b, analyze(b), r).tip);
    expect(new Set(tips).size).toBe(tips.length);
  });
  it("월별 흐름은 지금 달부터 끊김 없이 열두 달이고 달마다 기둥이 다르다", () => {
    for (const now of [NOW, Date.UTC(2026, 0, 2), Date.UTC(2027, 1, 4), Date.UTC(2027, 1, 5)]) {
      const m = pairMonths(chartOf(3), chartOf(4), "friend", now);
      expect(m.length).toBe(12);
      expect(m[0].start).toBeLessThanOrEqual(now);
      expect(m[0].end).toBeGreaterThan(now);
      expect(m.find((x) => x.name === "입춘")!.pillar.branch).toBe("寅");
      m.slice(1).forEach((x, i) => expect(x.start).toBe(m[i].end));
      expect(new Set(m.map((x) => x.pillar.stem + x.pillar.branch)).size).toBe(12);
    }
  });
});

describe("인생 타임라인", () => {
  it("10년 구간이 태어난 해부터 빈틈없이 이어진다", () => {
    for (let s = 0; s < 200; s++) {
      const p = fictionalPerson(s);
      const c = computeChart(p.birth)!;
      for (const g of [p.gender, "none"] as const) {
        const spans = lifeSpans(c, g);
        expect(spans[0].fromYear).toBe(c.solarDate.y);
        spans.slice(1).forEach((x, i) => expect(x.fromYear).toBe(spans[i].toYear + 1));
        expect(spans.every((x) => x.toYear >= x.fromYear)).toBe(true);
      }
    }
  });
  it("사건 영역 비교: 돈은 재성 해에만 맞고, 몸과 마음은 비교하지 않는다", () => {
    const c = chartOf(7);
    const span = lifeSpans(c, "none")[2];
    const ev = (area: LifeEvent["area"]): LifeEvent => ({ id: "1", year: 0, month: null, area, text: "" });
    for (let y = span.fromYear; y <= span.toYear; y++) {
      const ly = lifeYear(c, span, y);
      expect(eventMatch(ev("돈"), ly, "none")).toBe(ly.main.includes("재성"));
      expect(eventMatch(ev("몸과 마음"), ly, "none")).toBeNull();
      expect(eventMatch(ev("사랑"), ly, "none")).toBeNull();
    }
  });
});
