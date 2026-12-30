import type { Chart, Pillar } from "../saju/calc";
import { monthLucks, relationsOf } from "../saju/detail";
import type { Analysis } from "../saju/analysis";
import {
  BRANCHES,
  ELEMENTS,
  ELEMENT_INFO,
  SIX_CLASH,
  SIX_HARMONY,
  STEM_HARMONY,
  STEM_KO,
  TEN_GOD_GROUP,
  pairIn,
  stemElement,
  tenGodOf,
  type Element,
  type TenGod,
  type TenGodGroup,
} from "../saju/constants";

/** partner·friend·family·coworker는 이미 기기에 저장된 값이라 이름을 바꾸지 않는다 */
export type Relation = "partner" | "crush" | "friend" | "family" | "coworker" | "business";
export const RELATION_KO: Record<Relation, string> = { partner: "연인·부부", crush: "썸", friend: "친구", family: "가족", coworker: "직장 동료", business: "사업 파트너" };

/** 근거가 붙은 해석 한 줄 */
export interface Line {
  text: string;
  basis: string;
}
export interface Compat {
  /** 한 줄 요약 */
  type: string;
  synergy: Line[];
  caution: Line[];
  /** 상대 사주에서 본 나의 역할 */
  theirView: Line;
  tip: string;
  myEl: Element;
  theirEl: Element;
}

/** 상대 일간이 내 일간에게 어떤 관계인지 (내 기준 십신 그룹) */
const PAIR_TYPE: Record<TenGodGroup, { type: string; good: string; bad: string }> = {
  비겁: { type: "닮은꼴 친구형", good: "생각과 속도가 비슷해 말이 잘 통해요", bad: "둘 다 고집이 세지면 양보가 어려워요" },
  식상: { type: "내가 챙겨 주는 관계", good: "내 아이디어와 표현이 상대에게 잘 닿아요", bad: "내가 계속 맞춰 주다 지칠 수 있어요" },
  재성: { type: "내가 이끄는 관계", good: "역할 분담이 분명해 일을 같이 하기 좋아요", bad: "주도권이 한쪽에 쏠리면 상대가 답답해해요" },
  관성: { type: "나를 다잡아 주는 관계", good: "상대 덕에 책임감과 추진력이 생겨요", bad: "잔소리나 압박으로 느껴질 때가 있어요" },
  인성: { type: "나를 도와주는 관계", good: "상대가 내 편이 되어 주고 조언이 잘 맞아요", bad: "기대기만 하면 상대가 서운해할 수 있어요" },
};

/** 같은 관계를 상대 일간에서 본 역할. 상대의 실제 마음이 아니라 글자의 관계다 */
const THEIR_VIEW: Record<TenGodGroup, string> = {
  비겁: "상대 사주에서 나는 어깨를 나란히 하는 동료 자리예요",
  식상: "상대 사주에서 나는 돌보고 표현하게 만드는 자리예요",
  재성: "상대 사주에서 나는 챙기고 이끌고 싶은 자리예요",
  관성: "상대 사주에서 나는 기준과 책임을 떠올리게 하는 자리예요",
  인성: "상대 사주에서 나는 기대고 배우는 자리예요",
};

const TIPS: Record<Relation, Record<TenGodGroup, string>> = {
  friend: {
    비겁: "의견이 갈리면 가위바위보처럼 가볍게 정하기",
    식상: "받기만 하지 말고 가끔은 먼저 챙겨 달라고 말하기",
    재성: "약속 장소·메뉴는 번갈아 정하기",
    관성: "조언은 듣되 결정은 내가 하기",
    인성: "고마운 일은 그때그때 말로 표현하기",
  },
  partner: {
    비겁: "각자의 시간을 존중하는 규칙 만들기",
    식상: "애정 표현이 한쪽으로 쏠리지 않게 주고받기",
    재성: "중요한 결정은 함께 정하기",
    관성: "서운한 점은 쌓아 두지 말고 바로 말하기",
    인성: "기념일·작은 선물로 고마움 표현하기",
  },
  crush: {
    비겁: "비슷한 점만큼 다른 점도 가볍게 물어보기",
    식상: "혼자 이야기를 끌고 가지 말고 질문을 남겨 두기",
    재성: "속도를 내가 정하지 말고 상대의 답을 기다리기",
    관성: "잘 보이려 애쓰기보다 편한 모습을 조금씩 보여 주기",
    인성: "받은 호의에는 작게라도 바로 답하기",
  },
  business: {
    비겁: "지분과 최종 결정권을 처음부터 글로 정하기",
    식상: "아이디어를 내는 사람과 실행하는 사람을 나누기",
    재성: "돈의 흐름을 둘 다 볼 수 있게 열어 두기",
    관성: "보고 주기와 기준을 미리 합의하기",
    인성: "조언과 업무를 구분하고 대가를 분명히 하기",
  },
  coworker: {
    비겁: "업무 범위를 처음에 나눠 두기",
    식상: "내가 낸 아이디어는 기록으로 남기기",
    재성: "진행 상황을 자주 공유해 일방적으로 느끼지 않게",
    관성: "피드백은 감정보다 기준 중심으로 받기",
    인성: "배운 점은 결과로 돌려주기",
  },
  family: {
    비겁: "집안일·역할 분담을 분명히 하기",
    식상: "챙겨 주는 쪽도 쉬는 날 정하기",
    재성: "상대 의견을 먼저 묻고 정하기",
    관성: "걱정은 잔소리보다 질문으로 전하기",
    인성: "도움받은 만큼 표현하기",
  },
};

const strongest = (a: Analysis) => [...ELEMENTS].sort((x, y) => a.weighted[y] - a.weighted[x])[0];

const sj = (c: Chart, p: Pillar) => `${STEM_KO[c.day.stem]}(${c.day.stem}) ↔ ${STEM_KO[p.stem]}(${p.stem})`;

/**
 * 두 사람 사주의 관계. 전통 명리학의 일간 관계·합충·오행 보완을 규칙으로 옮긴 상징적 해석.
 * 규칙마다 무게를 정할 근거가 없어 점수로 합치지 않고, 걸린 규칙을 그대로 보여 준다.
 */
export function compatibility(me: Chart, ma: Analysis, them: Chart, ta: Analysis, rel: Relation): Compat {
  const group = TEN_GOD_GROUP[tenGodOf(me.day.stem, them.day.stem)];
  const back = TEN_GOD_GROUP[tenGodOf(them.day.stem, me.day.stem)];
  const t = PAIR_TYPE[group];
  const synergy: Line[] = [{ text: t.good, basis: `일간 ${sj(me, them.day)}, ${group}` }];
  const caution: Line[] = [{ text: t.bad, basis: `일간 ${sj(me, them.day)}, ${group}` }];

  if (pairIn(STEM_HARMONY, me.day.stem, them.day.stem)) synergy.push({ text: "서로의 다른 점에 자연스럽게 끌리는 짝이에요", basis: "일간 천간합" });
  for (const r of relationsOf([{ pos: "나", p: me.day }, { pos: "상대", p: them.day }])) {
    if (r.name === "육합") synergy.push({ text: "생활 리듬을 맞추기 수월한 편이에요", basis: `일지 육합 ${r.chars}` });
    if (r.name.startsWith("반합")) synergy.push({ text: "같은 목표가 생기면 힘이 잘 모여요", basis: `일지 ${r.name} ${r.chars}` });
    if (r.name === "천간충") caution.push({ text: "의견이 갈릴 때 말이 세지기 쉬워 한 박자 쉬는 편이 좋아요", basis: `일간 충 ${r.chars}` });
    if (r.name === "지지충") caution.push({ text: "생활 방식이 달라 가까이 지낼수록 조율할 일이 생겨요", basis: `일지 충 ${r.chars}` });
    if (r.kind === "형") caution.push({ text: "서로 고쳐 주려다 지치기 쉬우니 부탁은 한 번에 하나만 하세요", basis: `일지 형 ${r.chars}` });
    if (r.kind === "파") caution.push({ text: "약속이 어긋나기 쉬우니 중요한 것은 글로 남기세요", basis: `일지 파 ${r.chars}` });
    if (r.kind === "해") caution.push({ text: "작은 서운함이 쌓이기 쉬워 그때그때 말하는 편이 좋아요", basis: `일지 해 ${r.chars}` });
  }
  if (pairIn(SIX_HARMONY, me.year.branch, them.year.branch)) synergy.push({ text: "자라 온 배경이나 첫인상에서 편안함을 느끼기 쉬워요", basis: "년지 육합" });
  if (pairIn(SIX_CLASH, me.year.branch, them.year.branch)) caution.push({ text: "처음에는 서로의 방식이 낯설 수 있어요", basis: "년지 충" });

  // 오행 보완: 상대의 가장 강한 기운이 나에게 반가운 기운인지
  const ts = strongest(ta);
  const ms = strongest(ma);
  const ko = (e: Element) => `${ELEMENT_INFO[e].ko}(${ELEMENT_INFO[e].hanja})`;
  if (ma.favorable[ts] >= 2) synergy.push({ text: `상대의 ${ko(ts)} 기운이 나에게 필요한 부분을 채워 줘요`, basis: `상대에게 가장 많은 ${ELEMENT_INFO[ts].ko}가 나에게 반가운 기운` });
  else if (ma.favorable[ts] < 0) caution.push({ text: `상대의 ${ko(ts)} 기운이 나에게는 이미 넉넉해서 함께 쉬는 시간이 필요해요`, basis: `상대에게 가장 많은 ${ELEMENT_INFO[ts].ko}가 나에게 부담되는 기운` });
  if (ta.favorable[ms] >= 2) synergy.push({ text: `내 ${ko(ms)} 기운이 상대에게 힘이 돼요`, basis: `나에게 가장 많은 ${ELEMENT_INFO[ms].ko}가 상대에게 반가운 기운` });
  if (ms === ts) caution.push({ text: `둘 다 ${ko(ms)} 기운이 강해 같은 방향으로 치우치기 쉬워요`, basis: `두 사람 모두 ${ELEMENT_INFO[ms].ko}가 가장 많음` });

  return {
    type: t.type,
    synergy,
    caution,
    theirView: { text: THEIR_VIEW[back], basis: `일간 ${sj(them, me.day)}, ${back}` },
    tip: TIPS[rel][group],
    myEl: stemElement(me.day.stem),
    theirEl: stemElement(them.day.stem),
  };
}

// ── 월별 흐름 ──
export type MonthTone = "gather" | "move" | "mixed" | "calm";
export const TONE_KO: Record<MonthTone, { label: string; short: string }> = {
  gather: { label: "모이는 달", short: "모임" }, move: { label: "조율하는 달", short: "조율" }, mixed: { label: "모이고 조율하는 달", short: "둘 다" }, calm: { label: "잔잔한 달", short: "잔잔" },
};
/** 절기 달은 늘 입춘(寅월)부터 차례대로 온다 */
const JIE_KO = ["입춘", "경칩", "청명", "입하", "망종", "소서", "입추", "백로", "한로", "입동", "대설", "소한"];
export interface PairMonth {
  pillar: Pillar;
  name: string;
  /** 절입 순간(UTC ms)과 다음 절입 순간 */
  start: number;
  end: number;
  tone: MonthTone;
  mine: TenGod;
  theirs: TenGod;
  basis: string[];
  advice: string;
}

const MONTH_ADVICE: Record<Relation, Record<MonthTone, string>> = {
  partner: { gather: "함께 보낼 시간을 먼저 정해 두기 좋아요", move: "생활 습관이나 일정 이야기를 차분히 꺼내기 좋아요", mixed: "가까워지는 만큼 조율할 일도 생기니 하루쯤은 각자 쉬세요", calm: "평소의 작은 표현을 이어 가면 충분해요" },
  crush: { gather: "가볍게 만나 이야기할 자리를 제안해 보기 좋아요", move: "서두르지 말고 대화의 속도를 맞춰 보세요", mixed: "반가움과 어색함이 섞일 수 있어 짧은 만남이 편해요", calm: "부담 없는 안부가 잘 어울려요" },
  friend: { gather: "미뤄 둔 약속을 잡기 좋아요", move: "계획이 바뀔 수 있어 여유 있게 잡으세요", mixed: "여럿이 함께 보는 자리가 편해요", calm: "안부 한마디로도 충분해요" },
  family: { gather: "함께 밥 먹는 자리를 만들기 좋아요", move: "집안일이나 역할을 다시 나누기 좋아요", mixed: "반가움과 잔소리가 같이 오니 짧고 자주 만나세요", calm: "평소의 리듬을 지키면 편해요" },
  coworker: { gather: "함께 끝낼 일을 이때 묶어 두기 좋아요", move: "업무 범위와 기한을 다시 확인하세요", mixed: "협업은 잘 되지만 변경도 잦으니 기록을 남기세요", calm: "각자 맡은 일에 집중하기 좋아요" },
  business: { gather: "계획을 맞추고 합의할 안건을 올리기 좋아요", move: "계약과 비용을 다시 점검하기 좋아요", mixed: "기회와 변수가 함께 보이니 결정은 글로 남기세요", calm: "정기 점검만으로도 충분해요" },
};

/** 앞으로 열두 절기 달의 글자가 두 사람의 일주와 각각 어떻게 만나는지 */
export function pairMonths(me: Chart, them: Chart, rel: Relation, now: number): PairMonth[] {
  const y = new Date(now).getUTCFullYear();
  const all = [...monthLucks(y - 1), ...monthLucks(y), ...monthLucks(y + 1), ...monthLucks(y + 2).slice(0, 1)];
  const from = all.findLastIndex((x) => x.start <= now);
  return all.slice(from, from + 12).map((x, i) => {
    const hits = [["나", me], ["상대", them]].flatMap(([who, c]) => relationsOf([{ pos: "일", p: (c as Chart).day }, { pos: "월운", p: x.pillar }]).map((r) => ({ who, r })));
    const gather = hits.some((h) => h.r.kind === "합");
    const move = hits.some((h) => h.r.kind !== "합");
    const tone: MonthTone = gather && move ? "mixed" : gather ? "gather" : move ? "move" : "calm";
    return {
      ...x,
      name: JIE_KO[(BRANCHES.indexOf(x.pillar.branch) + 10) % 12],
      end: all[from + i + 1].start,
      tone,
      mine: tenGodOf(me.day.stem, x.pillar.stem),
      theirs: tenGodOf(them.day.stem, x.pillar.stem),
      basis: hits.map((h) => `${h.who} 일주와 ${h.r.name} ${h.r.chars}`),
      advice: MONTH_ADVICE[rel][tone],
    };
  });
}
