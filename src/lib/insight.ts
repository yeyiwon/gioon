import type { Analysis } from "./saju/analysis";
import type { Chart } from "./saju/calc";
import { DAY_MASTER_TRAITS, HIDDEN_STEMS, STEM_KO, TEN_GOD_PLAIN, groupElement, tenGodOf, type TenGod, type TenGodGroup } from "./saju/constants";
import { computeDaeun, natalItems, pillarLabel, relationsOf, twelveStage, voidBranches } from "./saju/detail";
import { findSinsal } from "./saju/sinsal";
import { flowAt, leadStars, palaceOf, type MajorStar, type PalaceName, type ZiweiChart } from "./ziwei/chart";
import { HUA_TEXT, MINOR_TEXT, PALACE_TEXT, STAR_TEXT, type Topic } from "./ziwei/stars";

export interface Evidence {
  from: "사주" | "자미두수";
  text: string;
  /** 자미두수 근거면 눌러서 갈 수 있는 궁 */
  palace?: PalaceName;
}
export interface Insight {
  id: string;
  title: string;
  summary: string;
  good: string[];
  care: string[];
  evidence: Evidence[];
}

type Level = "strong" | "mid" | "light";
type Say = { g: string; b: string };
/** 십신 무리의 많고 적음이 그 영역에서 뜻하는 것 */
const GROUP_SAY: Record<TenGodGroup, Record<Level, Say>> = {
  비겁: {
    strong: { g: "내 생각과 방식이 분명하고 스스로 해내는 힘이 커요", b: "나누고 양보하는 일에서 부딪히기 쉬워요" },
    mid: { g: "내 자리를 지키면서도 남과 맞출 수 있어요", b: "경쟁이 심해지면 평소보다 예민해질 수 있어요" },
    light: { g: "고집을 부리기보다 도움을 받아들이는 편이에요", b: "내 의견을 끝까지 말하는 연습이 필요해요" },
  },
  식상: {
    strong: { g: "생각을 말, 글, 결과물로 꺼내는 힘이 커요", b: "표현이 앞서 말실수나 체력 소모가 생기기 쉬워요" },
    mid: { g: "필요할 때 자기 생각을 자연스럽게 꺼내요", b: "마음이 편해야 표현이 나와서 환경을 타요" },
    light: { g: "말을 아끼고 충분히 익힌 뒤에 내놓아요", b: "좋은 생각을 혼자만 알고 지나칠 수 있어요" },
  },
  재성: {
    strong: { g: "현실 감각과 결과를 챙기는 눈이 좋아요", b: "벌이는 일이 많아 관리할 것도 함께 늘어나요" },
    mid: { g: "벌고 쓰는 균형을 무리 없이 맞춰요", b: "큰 결정 앞에서는 기준을 미리 적어 두면 좋아요" },
    light: { g: "돈보다 의미나 사람을 먼저 보는 편이에요", b: "돈 관리는 감에 맡기지 말고 자동으로 돌아가게 해 두세요" },
  },
  관성: {
    strong: { g: "책임감이 강하고 맡은 자리의 기대에 응해요", b: "스스로를 몰아세워 긴장이 쌓이기 쉬워요" },
    mid: { g: "규칙을 지키면서도 숨 쉴 틈을 남겨요", b: "역할이 모호하면 힘이 빠질 수 있어요" },
    light: { g: "틀에 매이지 않고 자유롭게 일할 때 편해요", b: "마감과 약속은 겉으로 드러나게 정해 두는 편이 좋아요" },
  },
  인성: {
    strong: { g: "배우고 이해하는 힘이 크고 깊이 생각해요", b: "준비가 길어져 시작이 늦어질 수 있어요" },
    mid: { g: "필요한 것을 배워서 바로 써먹어요", b: "쉬는 시간을 일정에 넣어 두어야 지켜져요" },
    light: { g: "책보다 직접 부딪히며 배워요", b: "기댈 곳과 쉬는 시간을 일부러 마련해야 해요" },
  },
};
/** 같은 십신이라도 영역마다 다르게 드러난다 */
const EXPRESS: Record<"charm" | "love", Record<Level, Say>> = {
  charm: {
    strong: { g: "말과 표정이 풍부해서 처음 만난 자리에서도 눈에 띄어요", b: "재치 있는 한마디가 상대에 따라 날카롭게 들릴 수 있어요" },
    mid: { g: "편한 자리일수록 매력이 자연스럽게 나와요", b: "긴장한 자리에서는 평소 모습의 반도 못 보여 줄 때가 있어요" },
    light: { g: "말수가 적은 만큼 차분하고 신뢰가 가는 인상을 줘요", b: "관심이 있어도 무심해 보일 수 있어요" },
  },
  love: {
    strong: { g: "좋아하는 마음을 말과 행동으로 자주 보여 줘요", b: "서운함도 바로 말로 나와서 한 박자 쉬는 연습이 필요해요" },
    mid: { g: "상대의 속도에 맞춰 마음을 표현해요", b: "중요한 이야기일수록 돌려 말하지 않는 편이 좋아요" },
    light: { g: "천천히 마음을 열고 한번 열면 오래가요", b: "표현이 적어 상대가 마음을 확인하고 싶어 할 수 있어요" },
  },
};
const PARTNER: Record<Level, Say> = {
  strong: { g: "혼자서도 밀고 나갈 힘이 있어요", b: "동업한다면 지분과 역할을 처음부터 글로 나눠 두세요" },
  mid: { g: "혼자 하는 일과 함께하는 일을 모두 소화해요", b: "누가 최종 결정을 하는지 미리 정해 두면 편해요" },
  light: { g: "역할을 나눌 동료가 있을 때 힘이 붙어요", b: "모든 책임을 혼자 지는 구조는 피하는 편이 좋아요" },
};
/** 배우자 자리(일지)의 십신이 뜻하는 관계의 모양 */
const SEAT: Record<TenGod, string> = {
  비견: "친구처럼 나란히 걷는 관계가 편해요", 겁재: "서로 자극이 되는 활기찬 관계에 끌려요", 식신: "함께 먹고 쉬는 여유로운 관계가 편해요", 상관: "말이 잘 통하고 틀에 매이지 않는 관계를 좋아해요",
  편재: "함께 움직이고 새로운 것을 해 보는 관계가 잘 맞아요", 정재: "생활을 차근차근 함께 꾸리는 관계가 편해요", 편관: "서로를 단련하고 책임지는 진지한 관계가 되기 쉬워요", 정관: "예의와 약속을 지키는 관계에서 안정을 느껴요",
  편인: "생각과 취향이 깊이 통하는 관계에 끌려요", 정인: "서로 돌보고 배우는 관계에서 편안함을 느껴요",
};
const HELP_AT: Record<PalaceName, string> = {
  명궁: "스스로 먼저 나설 때", 형제궁: "형제자매나 아주 가까운 동료에게서", 부부궁: "연인이나 배우자에게서", 자녀궁: "아랫사람이나 후배에게서", 재백궁: "돈이 오가는 일에서", 질액궁: "몸과 마음을 돌볼 때",
  천이궁: "집을 떠난 곳이나 낯선 환경에서", 교우궁: "친구와 동료에게서", 관록궁: "일터에서", 전택궁: "집과 가족에게서", 복덕궁: "취미나 마음을 쉬는 자리에서", 부모궁: "부모나 윗사람에게서",
};
const HELPERS = ["좌보", "우필", "천괴", "천월"];
const GROUPS = Object.keys(GROUP_SAY) as TenGodGroup[];

/** 일간 자신을 뺀 십신 무리의 비중 */
export function groupShares(a: Analysis): Record<TenGodGroup, number> {
  const raw = Object.fromEntries(GROUPS.map((g) => [g, a.weighted[groupElement(a.dayElement, g)] - (g === "비겁" ? 1 : 0)])) as Record<TenGodGroup, number>;
  const sum = GROUPS.reduce((s, g) => s + raw[g], 0);
  return Object.fromEntries(GROUPS.map((g) => [g, raw[g] / sum])) as Record<TenGodGroup, number>;
}
const levelOf = (share: number): Level => (share >= 0.28 ? "strong" : share < 0.1 ? "light" : "mid");
const LEVEL_KO: Record<Level, string> = { strong: "많은 편", mid: "적당한 편", light: "적은 편" };
const lower = (s: string) => s.replace(/[.。]$/, "");

/**
 * 영역별 개인 분석. 계산된 명식·명반만 읽고, 문장마다 근거를 함께 낸다.
 * z가 없으면(시간 모름 등) 사주만으로 쓴다. 점수나 확률은 만들지 않는다.
 */
export function buildInsights(chart: Chart, a: Analysis, z: ZiweiChart | null, opts: { gender: "female" | "male" | "none"; today: string }): Insight[] {
  const dm = chart.day.stem;
  const share = groupShares(a);
  const sinsal = findSinsal(chart);
  const out: Insight[] = [];

  /** 궁 하나를 주어진 영역의 눈으로 읽는다 */
  const palace = (name: PalaceName, topic: Topic = PALACE_TEXT[name].topic) => {
    if (!z) return null;
    const p = palaceOf(z, name);
    const { stars, borrowed } = leadStars(z, p.at);
    const good: string[] = [];
    const care: string[] = [];
    for (const s of stars) {
      const t = STAR_TEXT[s.name as MajorStar][topic];
      good.push(t.g);
      care.push(t.b);
    }
    for (const s of p.stars) {
      const t = s.kind === "minor" ? MINOR_TEXT[s.name] : undefined;
      if (t) (t.tone === "+" ? good : care).push(t.text);
    }
    const hua = [...new Map([...p.stars, ...(borrowed ? stars : [])].filter((s) => s.hua).map((s) => [s.hanja, s])).values()];
    const names = stars.map((s) => s.name + (s.hua ? ` ${HUA_TEXT[s.hua].name}` : "")).join("·");
    const evidence: Evidence[] = [
      { from: "자미두수", palace: name, text: borrowed ? `${name}에 주성이 없어 맞은편의 ${names}을 빌려 읽음` : `${name}에 ${names}` },
      ...hua.map((s): Evidence => ({ from: "자미두수", palace: name, text: `${s.name} ${HUA_TEXT[s.hua!].name}: ${HUA_TEXT[s.hua!].text}` })),
    ];
    // 화기나 긴장을 주는 별이 둘 이상이면 살필 점을 먼저 말한다
    const tense = hua.some((s) => s.hua === "기") || p.stars.filter((s) => s.kind === "minor" && MINOR_TEXT[s.name]?.tone === "-").length >= 2;
    return { good, care, evidence, tense, p };
  };
  const push = (id: string, title: string, parts: { good?: string[]; care?: string[]; evidence?: Evidence[]; tense?: boolean }[]) => {
    const good = [...new Set(parts.flatMap((x) => x.good ?? []))];
    const care = [...new Set(parts.flatMap((x) => x.care ?? []))];
    const [first, second] = parts[0].tense ? [care[0], good[0]] : [good[0], care[0]];
    out.push({ id, title, summary: `${lower(first)}. ${parts[0].tense ? "그래도" : "다만"} ${lower(second)}.`, good: good.slice(0, 5), care: care.slice(0, 5), evidence: parts.flatMap((x) => x.evidence ?? []).filter((e, i, xs) => xs.findIndex((o) => o.text === e.text) === i) });
  };
  const fromGroup = (g: TenGodGroup, table: Record<Level, Say> = GROUP_SAY[g]) => {
    const lv = levelOf(share[g]);
    return { good: [table[lv].g], care: [table[lv].b], evidence: [{ from: "사주", text: `${g} ${Math.round(share[g] * 100)}%, ${LEVEL_KO[lv]}` } as Evidence] };
  };
  const ss = (ids: string[]) =>
    sinsal.filter((s) => ids.includes(s.id)).map((s) => ({ good: [josa(`${s.plain}이(가) 있어요`)], evidence: [{ from: "사주", text: `${s.name} (${s.where.join("·")}주)` } as Evidence] }));
  const list = (...xs: (ReturnType<typeof palace> | { good?: string[]; care?: string[]; evidence?: Evidence[] } | null)[]) => xs.filter((x) => x !== null);

  const trait = DAY_MASTER_TRAITS[dm];
  const self = { good: [trait.nature.split(". ")[0], `${trait.strength.join(", ")}도 돋보여요`], care: [josa(`${trait.caution.join(", ")}은(는) 미리 알아차리는 연습이 도움이 돼요`)], evidence: [{ from: "사주", text: `일간 ${STEM_KO[dm]}(${dm}), ${trait.image}` } as Evidence] };

  push("self", "성격", list(palace("명궁"), self));
  push("charm", "매력과 인상", list(palace("천이궁", "people"), fromGroup("식상", EXPRESS.charm), ...ss(["dohwa", "hongyeom", "goegang"])));
  const top = [...GROUPS].sort((x, y) => share[y] - share[x])[0];
  push("talent", "재능", list(fromGroup(top), palace("명궁", "work"), ...ss(["munchang", "hwagae"])));
  push("money", "재물", list(palace("재백궁"), fromGroup("재성")));
  push("work", "직업", list(palace("관록궁"), fromGroup("관성")));
  const biz: { good: string[]; care: string[]; evidence: Evidence[] } =
    share.식상 >= 0.1 && share.재성 >= 0.1
      ? { good: ["만들어 내는 힘이 결과와 수입으로 이어지는 구조예요"], care: ["잘될 때일수록 고정비를 천천히 늘리세요"], evidence: [{ from: "사주", text: "식상과 재성이 함께 있음(식상생재)" }] }
      : share.식상 < 0.1
        ? { good: ["알려진 방식을 꾸준히 운영하는 쪽이 편해요"], care: ["새로 만들고 알리는 역할은 함께할 사람을 찾는 편이 좋아요"], evidence: [{ from: "사주", text: "식상이 적음" }] }
        : { good: ["만들어 내는 힘은 충분해요"], care: ["값을 매기고 받는 과정은 따로 정해 두어야 해요"], evidence: [{ from: "사주", text: "식상에 비해 재성이 적음" }] };
  push("business", "사업", list(biz, fromGroup("비겁", PARTNER), palace("천이궁", "work"), palace("전택궁")));
  push("love", "연애", list(palace("명궁", "love"), fromGroup("식상", EXPRESS.love), ...ss(["dohwa", "hongyeom"])));

  // 배우자: 일지(배우자 자리)와 부부궁
  const seat = chart.day.branch;
  const seatGod = tenGodOf(dm, HIDDEN_STEMS[seat][0][0]);
  const seatRel = relationsOf(natalItems(chart)).filter((r) => r.where.includes("일") && r.where.length === 2 && !/천간/.test(r.name));
  const clash = seatRel.some((r) => r.kind !== "합");
  push("spouse", "배우자와의 관계", list(palace("부부궁"), {
    good: [SEAT[seatGod]],
    care: [clash ? "가까워질수록 생활 방식의 차이를 말로 맞추는 시간이 필요해요" : "편안함이 당연해지지 않게 고마움을 말로 남겨 주세요"],
    evidence: [
      { from: "사주", text: `배우자 자리(일지) ${seat}: ${seatGod}, 십이운성 ${twelveStage(dm, seat)}` },
      ...seatRel.map((r): Evidence => ({ from: "사주", text: `일지 ${r.name} (${r.where.join("·")})` })),
      ...(["년", "월", "시"] as const).filter((_, i) => { const p = [chart.year, chart.month, chart.hour][i]; return p && voidBranches(p).includes(seat); }).map((w): Evidence => ({ from: "사주", text: `${w}주 기준 일지가 공망` })),
    ],
  }));

  const helpers = ss(["cheoneul", "woldeok", "munchang"]);
  const helperPalaces = z ? z.palaces.filter((p) => p.stars.some((s) => s.kind === "minor" && HELPERS.includes(s.name))) : [];
  push("helpers", "귀인", list(
    helpers.length
      ? { good: helpers.flatMap((h) => h.good), care: ["도움은 청해야 닿아요. 혼자 버티는 시간을 줄여 보세요"], evidence: helpers.flatMap((h) => h.evidence) }
      : { good: ["정해진 귀인보다 스스로 쌓은 신뢰에서 도움이 와요"], care: ["평소에 안부를 나누는 관계를 몇 명 정해 두세요"], evidence: [{ from: "사주", text: "대표 귀인성이 원국에 없음" }] },
    fromGroup("인성"),
    helperPalaces.length
      ? { good: helperPalaces.map((p) => `${HELP_AT[p.name]} 도움을 만나기 쉬워요`), evidence: helperPalaces.map((p): Evidence => ({ from: "자미두수", palace: p.name, text: `${p.name}에 ${p.stars.filter((s) => s.kind === "minor" && HELPERS.includes(s.name)).map((s) => s.name).join("·")}` })) }
      : null,
  ));
  push("people", "인간관계", list(palace("교우궁"), fromGroup("비겁"), palace("형제궁")));
  push("create", "창작", list(fromGroup("식상"), palace("자녀궁", "work"), palace("복덕궁"), ...ss(["hwagae"])));

  // 장기 변화: 지금과 다음 대운, 지금 대한
  const [y, m, d] = opts.today.split("-").map(Number);
  const parts: { good: string[]; care: string[]; evidence: Evidence[] }[] = [];
  if (opts.gender !== "none") {
    const { periods } = computeDaeun(chart, opts.gender);
    const now = periods.findLastIndex((p) => p.start <= Date.UTC(y, m - 1, d));
    const say = (i: number) => {
      const p = periods[i];
      const g = tenGodOf(dm, p.pillar.stem);
      return { p, g, plain: TEN_GOD_PLAIN[g].split(" · ")[1] };
    };
    const c = say(Math.max(0, now));
    const n = periods[now + 1] ? say(now + 1) : null;
    parts.push({
      good: [`${now < 0 ? "첫 대운은" : "지금 10년은"} ${c.plain}에 무게가 실리는 시기예요`],
      care: [n && now >= 0 ? `${new Date(n.p.start).getUTCFullYear()}년 무렵부터 ${n.plain} 쪽으로 무게가 옮겨 가니 미리 익혀 두면 좋아요` : "시작하는 시기의 습관이 오래가요"],
      evidence: [
        { from: "사주", text: `${pillarLabel(c.p.pillar)} 대운 (${new Date(c.p.start).getUTCFullYear()}년부터): ${c.g}` },
        ...(n && now >= 0 ? [{ from: "사주", text: `${pillarLabel(n.p.pillar)} 대운 (${new Date(n.p.start).getUTCFullYear()}년부터): ${n.g}` } as Evidence] : []),
      ],
    });
    const f = z && flowAt(z, y, m, d);
    if (z && f && f.decade !== null) {
      const p = z.palaces[f.decade];
      const r = palace(p.name)!;
      parts.push({ good: [`자미두수로는 ${PALACE_TEXT[p.name].about}이(가) 지금 10년의 주제예요`, ...r.good.slice(0, 1)].map(josa), care: r.care.slice(0, 1), evidence: [{ from: "자미두수", palace: p.name, text: `대한 ${p.ages![0]}~${p.ages![1]}세(세는나이)가 ${p.name}` }] });
    }
  } else {
    parts.push({ good: ["성별을 고르면 10년 단위의 흐름을 계산해 드려요"], care: ["대운은 성별에 따라 흐르는 방향이 달라져 지금은 정하지 않았어요"], evidence: [{ from: "사주", text: "성별 미선택: 대운·대한 계산 안 함" }] });
  }
  push("change", "장기적인 변화", parts);
  return out;
}

/** '이(가)·은(는)·을(를)'을 앞 글자 받침에 맞춰 고른다 */
export function josa(s: string) {
  return s.replace(/(.)(이\(가\)|은\(는\)|을\(를\))/g, (_, c: string, j: string) => {
    const code = c.charCodeAt(0) - 0xac00;
    const has = code >= 0 && code < 11172 && code % 28 > 0;
    return c + (has ? j[0] : j[2]);
  });
}
