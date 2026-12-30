import { describe, expect, it } from "vitest";
import { STARTERS, anonymousBrief, consult, type ConsultCtx } from "../consult";
import { fictionalPerson } from "../fictional";
import { AREA_KEYS, dayFlow, monthFlow, weekFlow, yearFlow } from "../fortune/flow";
import { analyze } from "../saju/analysis";
import { computeChart } from "../saju/calc";

const of = (seed: number) => {
  const p = fictionalPerson(seed);
  const chart = computeChart(p.birth)!;
  return { p, chart, analysis: analyze(chart) };
};
const BAD = /undefined|NaN|\d+점|\d+%|확률은|\.\.|요요|이이에요/;
const text = (f: ReturnType<typeof yearFlow>) => f.overall + f.areas.map((a) => a.lines.join("|")).join("/");

describe("기간별 흐름", () => {
  it("60갑자가 다른 60일은 서로 다른 문장이 나온다 (날짜만 바꾼 문장 금지)", () => {
    for (let s = 0; s < 12; s++) {
      const { chart, analysis } = of(s);
      const body = new Set<string>();
      for (let i = 0; i < 60; i++) {
        const t = new Date(Date.UTC(2027, 0, 1 + i));
        const f = dayFlow(chart, analysis, { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() });
        expect(f.areas.map((a) => a.key)).toEqual(AREA_KEYS);
        expect(f.areas.every((a) => a.basis.length >= 2)).toBe(true);
        expect(text(f)).not.toMatch(BAD);
        body.add(f.areas.map((a) => a.lines.join("|")).join("/"));
      }
      expect(body.size).toBeGreaterThanOrEqual(45); // 같은 십신 조합의 날은 같을 수 있다
    }
  });
  it("같은 날이라도 원국이 다르면 결과가 다르다", () => {
    const set = new Set(Array.from({ length: 30 }, (_, s) => { const x = of(s); return text(dayFlow(x.chart, x.analysis, { y: 2027, m: 3, d: 9 })); }));
    expect(set.size).toBeGreaterThanOrEqual(24);
  });
  it("주는 월요일부터 7일, 해가 바뀌어도 이어지고 다음 주와 다르다", () => {
    const { chart } = of(4);
    const w = weekFlow(chart, { y: 2026, m: 12, d: 29 });
    expect(w.title).toBe("12월 28일 ~ 1월 3일");
    expect(weekFlow(chart, { y: 2027, m: 1, d: 3 })).toEqual(w);
    expect(text(weekFlow(chart, { y: 2027, m: 1, d: 4 }))).not.toBe(text(w));
  });
  it("월·연 흐름은 달마다, 해마다 다르고 힘이 실리는 날은 그달 안에 있다", () => {
    const { chart } = of(6);
    const months = Array.from({ length: 12 }, (_, i) => monthFlow(chart, 2027, i + 1));
    expect(new Set(months.map(text)).size).toBe(12);
    for (const a of months[1].areas) for (const d of [...a.push, ...a.care]) expect(parseInt(d)).toBeLessThanOrEqual(28);
    expect(new Set(Array.from({ length: 10 }, (_, i) => text(yearFlow(chart, 2026 + i)))).size).toBe(10);
  });
});

describe("표시와 문장", () => {
  it("'살필 때'의 첫 문장은 살필 거리이고, 합이 닿은 분야끼리 같은 문장을 쓰지 않는다", () => {
    for (let s = 0; s < 20; s++) {
      const { chart, analysis } = of(s);
      for (let i = 0; i < 60; i++) {
        const t = new Date(Date.UTC(2027, 4, 1 + i));
        const f = dayFlow(chart, analysis, { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() });
        for (const a of f.areas) if (a.tone === "care") expect(a.lines[0], `${a.key} ${a.basis}`).not.toMatch(/(잘돼요|편해요|좋아요)$(?<!게 좋아요)/);
        const all = f.areas.flatMap((a) => a.lines);
        expect(new Set(all).size).toBe(all.length);
      }
    }
  });
});

describe("상담", () => {
  const ctx = (seed: number, more: Partial<ConsultCtx> = {}): ConsultCtx => {
    const { p, chart, analysis } = of(seed);
    const o = of(seed + 100);
    return { chart, analysis, gender: p.gender, z: null, people: [{ id: "x", name: "가상 노을", relation: "friend", chart: o.chart, analysis: o.analysis }], today: "2026-12-29", ...more };
  };
  it("예시 질문에 모두 근거를 붙여 답하고, 점수나 확률을 만들지 않는다", () => {
    for (let s = 0; s < 15; s++)
      for (const q of [...STARTERS, "가상 노을과 사업 궁합은?", "이 사람과 사업 궁합은?", "다음 주 공부 흐름", "2028년 재물운", "3월 14일 연애운", "나는 어떤 사람이야?"]) {
        const a = consult(q, ctx(s));
        expect(a.basis.length, q).toBeGreaterThan(0);
        expect(a.title + a.lines.join(" "), q).not.toMatch(BAD);
      }
  });
  it("때와 분야를 제대로 읽는다", () => {
    const t = (q: string) => consult(q, ctx(1)).title;
    expect(t("내년의 연애운은 어떨까?")).toMatch(/^2027년 연애/);
    expect(t("이번 달 직업운은?")).toMatch(/^2026년 12월 업무/);
    expect(t("3월 14일 연애운")).toMatch(/^3월 14일 .*연애/);
    expect(t("다음 달 재물운")).toMatch(/^2027년 1월 재물/);
    expect(t("다음 주 공부 흐름")).toMatch(/^1월 4일 ~ 1월 10일 공부/);
    expect(t("가상 노을과 사업 궁합은?")).toContain("사업 파트너");
    expect(t("나는 어떤 사람이야?")).toBe("타고난 성격");
    expect(t("나의 재물복은 어떤 구조야?")).toBe("타고난 재물");
    expect(consult("가상 노을과 궁합은?", ctx(1)).person).toBe("x");
    expect(t("올해와 내년은 뭐가 달라?")).toBe("2026년과 2027년");
  });
  it("알 수 없는 것은 지어내지 않고 거절한다", () => {
    for (const q of ["재회 확률은 몇 퍼센트야?", "그 사람 언제 연락 올까?", "나 언제 결혼할까?", "이 주식 매수해도 돼?", "나 언제 죽어?"]) expect(consult(q, ctx(2)).title, q).toBe("이건 답할 수 없어요");
    expect(consult("안녕", ctx(2)).title).toContain("이해하지 못했어요");
    expect(consult("이 사람과 궁합은?", ctx(2, { people: [] })).title).toContain("저장해");
    expect(consult("내 대운은 언제 바뀌어?", ctx(2, { gender: "none" })).title).toContain("성별");
  });
  it("밖으로 가져갈 요약에는 생년월일, 이름, 출생지, 인물이 없다", () => {
    for (let s = 0; s < 30; s++) {
      const { p } = of(s);
      const t = anonymousBrief(ctx(s), "내년은 어때?");
      const b = p.birth;
      for (const secret of [p.name, "가상 노을", `${b.year}년`, `${b.year}.`, `${b.year}-`, b.regionId]) expect(t).not.toContain(secret);
    }
  });
});
