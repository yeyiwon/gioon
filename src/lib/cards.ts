import { yearFlow, type Tone } from "./fortune/flow";
import { buildInsights } from "./insight";
import { lifeSpans } from "./life";
import { STRENGTH_KO, type Analysis } from "./saju/analysis";
import type { Chart } from "./saju/calc";
import { DAY_MASTER_TRAITS, ELEMENT_INFO, TEN_GOD_GROUP, TEN_GOD_PLAIN, groupElement, stemElement, tenGodOf, type Element } from "./saju/constants";
import { luckYearOf, pillarLabel, yearLuck } from "./saju/detail";
import type { ZiweiChart } from "./ziwei/chart";

/** 카드 그림. 정령, 큰 글자, 줄 목록, 열두 달 */
export type CardArt = { kind: "spirit" | "crop" } | { kind: "glyph"; glyph: string } | { kind: "rows"; rows: { label: string; text: string; on: boolean }[] } | { kind: "months"; months: { label: string; tone: Tone }[] };
export interface Card {
  id: string;
  title: string;
  head: string;
  lines: string[];
  /** 카드 색을 정하는 오행 */
  element: Element;
  art: CardArt;
}

const YEAR_SAY = { 비겁: "내 자리와 사람", 식상: "표현과 결과물", 재성: "돈과 현실", 관성: "책임과 자리", 인성: "배움과 휴식" } as const;

/**
 * 공유 카드 8장의 글. 생년월일, 출생 시간, 출생지, 나이, 네 기둥은 넣지 않는다.
 * (네 기둥이나 나이를 넣으면 태어난 날을 거꾸로 찾을 수 있다)
 */
export function buildCards(c: Chart, a: Analysis, z: ZiweiChart | null, gender: "female" | "male" | "none", today: string): Card[] {
  const [y, m, d] = today.split("-").map(Number);
  const dm = c.day.stem;
  const de = stemElement(dm);
  const trait = DAY_MASTER_TRAITS[dm];
  const ins = buildInsights(c, a, z, { gender, today });
  const of = (id: string) => ins.find((x) => x.id === id)!;
  const two = (id: string, id2: string) => [of(id).good[1] ?? of(id2).good[0], of(id).care[0]];
  const cy = luckYearOf(y, m, d);
  const yf = yearFlow(c, cy);
  const theme = (yr: number) => YEAR_SAY[TEN_GOD_GROUP[tenGodOf(dm, yearLuck(yr).stem)]];

  const spans = gender === "none" ? [] : lifeSpans(c, gender);
  const at = spans.findIndex((s) => cy >= s.fromYear && cy <= s.toYear);
  const rows =
    at >= 0
      ? spans.slice(at, at + 3).map((s, i) => ({ label: i ? `${s.fromYear}년부터` : "지금", text: s.pillar ? `${pillarLabel(s.pillar)} 대운 · ${TEN_GOD_PLAIN[tenGodOf(dm, s.pillar.stem)].split(" · ")[0]}` : "첫 대운을 준비하는 때", on: !i }))
      : Array.from({ length: 5 }, (_, i) => ({ label: `${cy + i}년`, text: theme(cy + i), on: !i }));

  return [
    { id: "overview", title: "나의 사주 총평", head: trait.image, lines: [trait.nature.split(/\.\s/)[0], `${STRENGTH_KO[a.strength].plain}이에요`], element: de, art: { kind: "spirit" } },
    { id: "charm", title: "타고난 매력과 성향", head: of("charm").good[0], lines: two("charm", "self"), element: a.primary, art: { kind: "crop" } },
    { id: "money", title: "재물복", head: of("money").good[0], lines: two("money", "talent"), element: groupElement(de, "재성"), art: { kind: "glyph", glyph: "財" } },
    { id: "work", title: "직업과 사업복", head: of("work").good[0], lines: two("work", "business"), element: groupElement(de, "관성"), art: { kind: "glyph", glyph: "業" } },
    { id: "love", title: "연애와 배우자복", head: of("love").good[0], lines: two("love", "spouse"), element: groupElement(de, "식상"), art: { kind: "glyph", glyph: "緣" } },
    { id: "people", title: "귀인과 인간관계", head: of("helpers").good[0], lines: [of("people").good[0], of("people").care[0]], element: groupElement(de, "인성"), art: { kind: "glyph", glyph: "貴" } },
    { id: "change", title: "인생의 주요 변화 시기", head: at >= 0 ? "10년마다 바뀌는 큰 흐름" : "앞으로 다섯 해의 주제", lines: ["정해진 사건이 아니라 준비할 거리로 봐요"], element: de, art: { kind: "rows", rows } },
    { id: "year", title: `${cy}년의 운세`, head: `${theme(cy)}에 무게가 실리는 해`, lines: [yf.areas.find((x) => x.key === "work")!.lines[0], yf.areas.find((x) => x.key === "love")!.lines[0]], element: stemElement(yearLuck(cy).stem), art: { kind: "months", months: yf.areas.find((x) => x.key === "work")!.units } },
  ].map((x) => ({ ...x, lines: x.lines.filter((l) => l && l !== x.head) })) as Card[];
}
export const cardColor = (e: Element) => ELEMENT_INFO[e];
