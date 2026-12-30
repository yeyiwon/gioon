import type { Analysis } from "./saju/analysis";
import { ELEMENTS, type Element } from "./saju/constants";

/** 다섯 기운이 내 사주에서 차지하는 비율. 합은 1 */
export const elementShare = (a: Analysis) => {
  const total = ELEMENTS.reduce((s, e) => s + a.weighted[e], 0);
  return Object.fromEntries(ELEMENTS.map((e) => [e, a.weighted[e] / total])) as Record<Element, number>;
};
