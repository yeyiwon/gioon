import { expect, it } from "vitest";
import { fictionalPerson } from "../fictional";
import { buildInsights, josa } from "../insight";
import { analyze } from "../saju/analysis";
import { computeChart } from "../saju/calc";
import { computeZiwei } from "../ziwei/chart";

async function make(seed: number, fix = {}) {
  const p = fictionalPerson(seed, fix);
  const c = computeChart(p.birth)!;
  const r = await computeZiwei(c, p.gender);
  return buildInsights(c, analyze(c), r.kind === "chart" ? r.z : null, { gender: p.gender, today: "2026-12-29" });
}

it("열두 영역 모두 강점·살필 점·근거를 함께 낸다", async () => {
  for (let s = 0; s < 80; s++) {
    const xs = await make(s);
    expect(xs).toHaveLength(12);
    for (const x of xs) {
      expect(x.good.length, x.id).toBeGreaterThan(0);
      expect(x.care.length, x.id).toBeGreaterThan(0);
      expect(x.evidence.length, x.id).toBeGreaterThan(0);
      const all = [x.summary, ...x.good, ...x.care, ...x.evidence.map((e) => e.text)].join(" ");
      expect(all).not.toMatch(/undefined|NaN|\(가\)|\(는\)|\(를\)|반드시|무조건|확률/);
    }
  }
});

it("시간을 모르면 자미두수 근거를 쓰지 않는다", async () => {
  const xs = await make(3, { hour: null, minute: null, timeMode: "unknown" });
  expect(xs.flatMap((x) => x.evidence).every((e) => e.from === "사주")).toBe(true);
});

it("사람이 다르면 내용도 다르다", async () => {
  const seen = new Set<string>();
  for (let s = 0; s < 40; s++) seen.add(JSON.stringify((await make(s, { hour: 9, minute: 20, timeMode: "exact" })).map((x) => x.summary)));
  expect(seen.size).toBe(40);
});

it("조사를 받침에 맞춘다", () => {
  expect([josa("산이(가)"), josa("나무이(가)"), josa("질서을(를)"), josa("힘은(는)")]).toEqual(["산이", "나무가", "질서를", "힘은"]);
});
