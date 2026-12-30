import { expect, it } from "vitest";
import { analyze } from "../saju/analysis";
import { computeChart } from "../saju/calc";
import { ELEMENTS } from "../saju/constants";
import { fictionalPerson } from "../fictional";
import { elementShare } from "../share";

it("오행 비율의 합은 1이다", () => {
  for (let i = 1; i <= 60; i++) {
    const s = elementShare(analyze(computeChart(fictionalPerson(i).birth)!));
    expect(ELEMENTS.reduce((n, e) => n + s[e], 0)).toBeCloseTo(1, 6);
  }
});
