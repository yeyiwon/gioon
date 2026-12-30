import type { Chart, Pillar } from "./saju/calc";
import { HIDDEN_STEMS, TEN_GOD_GROUP, tenGodOf, type TenGod, type TenGodGroup } from "./saju/constants";
import { computeDaeun, relationsWith, yearLuck, type PillarRelation } from "./saju/detail";
import type { LifeArea, LifeEvent } from "./store";

/** 십신 묶음이 뜻하는 삶의 영역 */
export const GROUP_AREA: Record<TenGodGroup, string> = { 비겁: "사람과 독립", 식상: "표현과 창작", 재성: "돈과 현실", 관성: "일과 책임", 인성: "배움과 쉼" };
export const GROUPS = Object.keys(GROUP_AREA) as TenGodGroup[];

const YEAR_SAY: Record<TenGod, { g: string; b: string }> = {
  비견: { g: "내 방식대로 해 보려는 마음이 커지는 해예요", b: "비슷한 사람과 몫을 나누는 일은 미리 정해 두세요" },
  겁재: { g: "경쟁이 자극이 되어 속도가 붙는 해예요", b: "빌려주거나 함께 쓰는 돈은 기준을 세워 두세요" },
  식신: { g: "꾸준히 만들고 즐기는 힘이 살아나는 해예요", b: "편안함에 머물다 마감을 놓치지 않게 살피세요" },
  상관: { g: "말과 아이디어가 또렷해지는 해예요", b: "규칙이나 윗사람과 부딪힐 말은 한 번 고쳐 말하세요" },
  편재: { g: "움직이는 만큼 기회가 보이는 해예요", b: "여러 일을 벌이기 전에 쓸 돈의 한도를 정하세요" },
  정재: { g: "차근차근 쌓은 것이 모양을 갖추는 해예요", b: "안정만 고르다 필요한 변화를 미루지 않게 하세요" },
  편관: { g: "어려운 과제를 맡으며 단단해지는 해예요", b: "무리한 일정이 겹치기 쉬워 쉬는 날을 먼저 잡으세요" },
  정관: { g: "역할과 책임이 분명해지는 해예요", b: "평가를 의식하느라 하고 싶은 말을 삼키지 않게 하세요" },
  편인: { g: "새로운 관점과 공부에 끌리는 해예요", b: "생각이 많아지면 작은 것부터 실행하세요" },
  정인: { g: "배우고 도움받기 좋은 해예요", b: "기다리기만 하다 때를 놓치지 않게 하세요" },
};
const KIND_SAY: Record<PillarRelation["kind"], string> = {
  합: "묶이고 이어지는 신호", 충: "자리를 옮기거나 바꾸는 신호", 형: "다듬고 조정하는 신호", 파: "계획이 어긋나기 쉬운 신호", 해: "서운함을 살필 신호",
};

export interface LifeSpan {
  /** 대운 기둥. 첫 대운 전이거나 성별을 고르지 않았으면 null */
  pillar: Pillar | null;
  fromYear: number;
  toYear: number;
}

/** 삶을 10년씩 나눈다. 대운을 셀 수 없으면 만 나이 10년 단위 */
export function lifeSpans(c: Chart, gender: "female" | "male" | "none"): LifeSpan[] {
  const born = c.solarDate.y;
  if (gender === "none") return Array.from({ length: 10 }, (_, i) => ({ pillar: null, fromYear: born + i * 10, toYear: born + i * 10 + 9 }));
  const list = computeDaeun(c, gender).periods.map((p) => ({ pillar: p.pillar as Pillar | null, fromYear: new Date(p.start).getUTCFullYear() }));
  const spans = list.map((p, i) => ({ ...p, toYear: (list[i + 1]?.fromYear ?? p.fromYear + 10) - 1 }));
  return list[0].fromYear > born ? [{ pillar: null, fromYear: born, toYear: list[0].fromYear - 1 }, ...spans] : spans;
}

const groupsOf = (dm: Chart["day"]["stem"], p: Pillar) => [...new Set([tenGodOf(dm, p.stem), tenGodOf(dm, HIDDEN_STEMS[p.branch][0][0])].map((g) => TEN_GOD_GROUP[g]))];

export interface LifeYear {
  year: number;
  /** 만 나이 (생일이 지난 뒤) */
  age: number;
  pillar: Pillar;
  god: TenGod;
  good: string;
  care: string;
  /** 그해 글자가 가리키는 영역과 10년 배경이 가리키는 영역 */
  main: TenGodGroup[];
  background: TenGodGroup[];
  signals: { text: string; basis: string }[];
  moves: boolean;
}

export function lifeYear(c: Chart, span: LifeSpan, year: number): LifeYear {
  const dm = c.day.stem;
  const pillar = yearLuck(year);
  const god = tenGodOf(dm, pillar.stem);
  const rel = relationsWith(c, pillar, "세운");
  return {
    year,
    age: year - c.solarDate.y,
    pillar,
    god,
    good: YEAR_SAY[god].g,
    care: YEAR_SAY[god].b,
    main: groupsOf(dm, pillar),
    background: span.pillar ? groupsOf(dm, span.pillar) : [],
    signals: [...new Set(rel.map((r) => r.kind))].map((k) => ({
      text: KIND_SAY[k],
      basis: rel.filter((r) => r.kind === k).map((r) => `${r.where.filter((w) => w !== "세운").join("·")}주와 ${r.name} ${r.chars}`).join(", "),
    })),
    moves: rel.some((r) => r.kind === "충"),
  };
}

/** 내가 적은 사건의 영역이 그해 글자가 가리키는 영역과 같은지. 견줄 규칙이 없으면 null */
export function eventMatch(e: LifeEvent, y: LifeYear, gender: "female" | "male" | "none"): boolean | null {
  const want: Partial<Record<LifeArea, TenGodGroup>> = {
    "일·학교": "관성", 돈: "재성", 사람: "비겁", 배움: "인성", 창작: "식상",
    ...(gender === "none" ? {} : { 사랑: gender === "male" ? "재성" : "관성" }), // 전통 기준: 남성은 재성, 여성은 관성
  };
  if (e.area === "이동·변화") return y.moves;
  const g = want[e.area];
  return g ? y.main.includes(g) : null;
}
