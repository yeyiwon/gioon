import { dayPillarOf, monthPillarOf, type Chart, type Pillar } from "../saju/calc";
import type { Analysis } from "../saju/analysis";
import { ELEMENT_INFO, HIDDEN_STEMS, TEN_GOD_GROUP, stemElement, tenGodOf, type TenGod, type TenGodGroup } from "../saju/constants";
import { luckYearOf, monthLucks, pillarLabel, relationsWith, twelveStage, yearLuck, type RelationKind } from "../saju/detail";

export const FLOW_AREAS = { love: "연애", people: "인간관계", study: "공부", job: "취업", work: "업무", create: "사업·창작", money: "재물", rest: "휴식" } as const;
export type FlowArea = keyof typeof FLOW_AREAS;
export const AREA_KEYS = Object.keys(FLOW_AREAS) as FlowArea[];

export type Period = "day" | "week" | "month" | "year";
/** push: 힘이 실리는 신호만, care: 살필 신호만, both: 둘 다, calm: 신호 없음. 점수나 확률이 아니다 */
export type Tone = "push" | "care" | "both" | "calm";
export const FLOW_TONE: Record<Tone, string> = { push: "힘이 실림", care: "살필 때", both: "엇갈림", calm: "잔잔함" };

/** 천간 십신이 분야마다 뜻하는 것. 맨 앞 글자: + 힘이 실림, - 살필 것, = 어느 쪽도 아님 */
const STEM_SAY: Record<FlowArea, Record<TenGod, string>> = {
  love: {
    비견: "-각자의 시간이 필요한 때라 만남의 횟수보다 약속을 지키는 게 좋아요", 겁재: "-비교하는 말이 서운함이 되기 쉬우니 칭찬을 먼저 꺼내세요", 식신: "+맛있는 것을 나누는 편안한 자리에서 마음이 풀려요", 상관: "=농담이 잘 통하지만 선을 넘지 않게 표정을 살피세요",
    편재: "+새로운 장소에서 보내는 시간이 분위기를 살려요", 정재: "+작은 약속을 꾸준히 지키는 모습이 믿음을 줘요", 편관: "=긴장감이 매력이 되지만 밀어붙이면 부담이 돼요", 정관: "+예의를 갖춘 솔직한 말이 잘 전해져요",
    편인: "-혼자 짐작하기 쉬우니 궁금한 것은 직접 물어보세요", 정인: "=챙김을 주고받기 좋지만 기대만 하면 어긋날 수 있어요",
  },
  people: {
    비견: "+마음 맞는 사람과 나란히 움직이면 편해요", 겁재: "-돈이나 공을 나누는 일에서 선을 분명히 하세요", 식신: "+가벼운 식사 자리가 사이를 부드럽게 해요", 상관: "-솔직함이 지적으로 들리지 않게 한 번 고쳐 말하세요",
    편재: "+발이 넓어지는 때라 처음 보는 사람과도 말이 트여요", 정재: "=오래 알던 사람을 챙기는 쪽이 마음 편해요", 편관: "-부탁이 몰리기 쉬우니 거절할 것을 먼저 정하세요", 정관: "+맡은 역할을 다하면 신뢰가 쌓여요",
    편인: "=혼자 있는 시간이 필요하면 미리 말해 두세요", 정인: "+조언을 구하면 진심으로 도와줄 사람이 보여요",
  },
  study: {
    비견: "=함께 공부하는 사람이 있으면 자극이 돼요", 겁재: "-남의 속도와 비교하면 집중이 흩어져요", 식신: "+배운 것을 직접 써 보거나 설명하면 오래 남아요", 상관: "+응용문제와 발표처럼 꺼내는 공부가 잘돼요",
    편재: "-벌여 둔 과목이 많아지니 하나만 고르세요", 정재: "=계획표대로 조금씩 나가는 방식이 맞아요", 편관: "=마감이 있으면 집중이 올라가요", 정관: "+시험 범위와 규칙을 정리하기 좋아요",
    편인: "+낯선 분야나 깊은 이론에 몰입하기 좋아요", 정인: "+기본서와 강의로 바탕을 다지기 좋아요",
  },
  job: {
    비견: "=같은 길을 가는 사람과 정보를 나눠 보세요", 겁재: "-경쟁을 의식하기보다 내 강점 한 줄을 다듬으세요", 식신: "+결과물을 정리해 보여 주기 좋아요", 상관: "-면접이나 서류에서 비판하는 말투를 줄이세요",
    편재: "+평소 안 보던 공고와 자리도 살펴볼 만해요", 정재: "=조건과 처우를 꼼꼼히 비교하기 좋아요", 편관: "=어려운 과제나 시험에 도전할 힘이 나요", 정관: "+지원과 면접처럼 격식 있는 자리에 힘이 실려요",
    편인: "=자격증이나 새로운 분야를 알아보기 좋아요", 정인: "+추천이나 조언을 부탁하기 좋아요",
  },
  work: {
    비견: "=내 몫과 남의 몫을 나누면 속도가 나요", 겁재: "-공동 작업에서 책임 범위를 먼저 확인하세요", 식신: "+손에 익은 일을 차분히 완성하기 좋아요", 상관: "=개선안을 내기 좋지만 절차는 지키세요",
    편재: "+바깥일과 협상에서 움직인 만큼 얻는 게 있어요", 정재: "+정산과 문서처럼 정확함이 필요한 일이 잘돼요", 편관: "-일이 몰리기 쉬우니 급한 것 하나만 먼저 끝내세요", 정관: "+보고와 결재처럼 공식적인 일이 순조로워요",
    편인: "=기획과 조사에 어울리고 단순 반복은 지루해요", 정인: "+매뉴얼과 자료를 정리해 두면 두고두고 써요",
  },
  create: {
    비견: "=내 색깔을 지키되 비슷한 작업과의 차이를 적어 보세요", 겁재: "-동업이나 공동 비용은 결정을 미루는 게 좋아요", 식신: "+꾸준히 만들어 내는 힘이 살아나요", 상관: "+틀을 깨는 아이디어가 잘 떠올라요",
    편재: "+사람들 반응을 직접 확인하기 좋아요", 정재: "=비용과 일정을 현실적으로 맞추기 좋아요", 편관: "=어려운 의뢰가 실력을 키워 줘요", 정관: "=계약과 규정을 확인하기 좋아요",
    편인: "-구상만 길어지기 쉬우니 작은 시안부터 내놓으세요", 정인: "=자료를 모으고 배우는 데 어울려요",
  },
  money: {
    비견: "-함께 쓰는 돈은 나누는 기준부터 정하세요", 겁재: "-충동적인 지출과 빌려주는 돈을 조심하세요", 식신: "+재능과 결과물이 수입으로 이어질 길을 찾기 좋아요", 상관: "=아이디어에 쓰는 돈은 한도를 정하세요",
    편재: "+들고 나는 돈이 커지는 때라 기록이 힘이 돼요", 정재: "+저축과 정산처럼 쌓는 일이 잘 맞아요", 편관: "-예상 못 한 지출에 대비해 여유를 남기세요", 정관: "=세금과 고정비를 점검하기 좋아요",
    편인: "=배움에 쓰는 돈은 정말 필요한지 하루만 더 생각하세요", 정인: "=문서와 계약서를 다시 읽어 보기 좋아요",
  },
  rest: {
    비견: "=운동 약속을 잡으면 꾸준히 하기 쉬워요", 겁재: "-승부욕에 무리하지 않게 멈출 시간을 정하세요", 식신: "+잘 먹고 잘 자는 기본이 가장 큰 힘이 돼요", 상관: "-말과 생각을 많이 써서 조용한 시간이 필요해요",
    편재: "-바깥일이 많아지니 돌아오는 시간을 정하세요", 정재: "=규칙적인 식사와 잠이 균형을 잡아 줘요", 편관: "-긴장이 쌓이기 쉬우니 어깨 힘을 자주 빼세요", 정관: "=정해 둔 휴식 시간을 약속처럼 지키세요",
    편인: "+혼자 책을 읽거나 멍하니 쉬는 시간이 잘 맞아요", 정인: "+보살핌을 받고 느긋하게 쉬기 좋아요",
  },
};

/** 지지 본기의 십신 묶음이 덧붙이는 말 */
const BRANCH_SAY: Record<FlowArea, Record<TenGodGroup, string>> = {
  love: { 비겁: "친구처럼 편한 분위기가 바탕에 깔려요", 식상: "표현을 아끼지 않아도 되는 바탕이에요", 재성: "말보다 함께하는 행동이 통해요", 관성: "서로의 약속과 책임이 화제가 되기 쉬워요", 인성: "조용히 들어주는 태도가 통해요" },
  people: { 비겁: "비슷한 처지의 사람과 가까워져요", 식상: "말할 기회가 늘어요", 재성: "부탁과 거래가 섞이기 쉬워요", 관성: "윗사람이나 공적인 관계가 늘어요", 인성: "오래된 인연이 다시 보여요" },
  study: { 비겁: "내 방식대로 해야 오래 가요", 식상: "써 보고 말해 보는 연습을 곁들이세요", 재성: "실제로 쓸 곳을 정하면 의욕이 붙어요", 관성: "시간을 정해 두면 흐트러지지 않아요", 인성: "읽고 이해하는 힘이 받쳐 줘요" },
  job: { 비겁: "혼자보다 함께 준비하는 편이 나아요", 식상: "말과 작업물로 나를 보여 주세요", 재성: "현실적인 조건을 먼저 정리하세요", 관성: "조직과 규칙을 이해하는 모습이 돋보여요", 인성: "공부한 이력이 뒷받침이 돼요" },
  work: { 비겁: "동료와 손발을 맞추는 일이 많아요", 식상: "아이디어를 낼 자리가 생겨요", 재성: "결과와 숫자를 챙기게 돼요", 관성: "책임질 일이 늘어요", 인성: "배우고 확인하는 시간이 필요해요" },
  create: { 비겁: "내 고집이 작품의 힘이 돼요", 식상: "만드는 재미가 이어져요", 재성: "팔릴 모양을 고민하게 돼요", 관성: "마감과 기준이 완성도를 높여요", 인성: "영감을 채우는 시간이 필요해요" },
  money: { 비겁: "사람 때문에 나가는 돈이 생겨요", 식상: "즐거움에 쓰는 돈이 늘어요", 재성: "돈 이야기가 자주 나와요", 관성: "내야 할 돈을 먼저 챙기세요", 인성: "큰돈보다 안정이 편해요" },
  rest: { 비겁: "몸을 움직이면 개운해져요", 식상: "취미가 기분을 풀어 줘요", 재성: "쉬면서도 할 일을 떠올리기 쉬워요", 관성: "쉬는 것도 계획에 넣으세요", 인성: "잠과 휴식이 잘 채워져요" },
};

/** 분야마다 먼저 보는 원국의 자리 */
const SEAT: Record<FlowArea, string> = { love: "일", people: "년", study: "월", job: "월", work: "월", create: "시", money: "일", rest: "일" };
/** 그 자리에 합 / 충 / 형·파·해가 닿을 때 */
const HIT_SAY: Record<FlowArea, { hap: string; chung: string; fine: string }> = {
  love: { hap: "마음이 맞물리기 쉬워 함께할 약속을 잡기 좋아요", chung: "만남이나 약속이 바뀔 수 있어 여유 있게 잡으세요", fine: "작은 서운함이 쌓이지 않게 그때그때 말로 푸세요" },
  people: { hap: "먼저 손 내밀면 이어지는 사람이 있어요", chung: "의견이 부딪힐 수 있어 결론은 하루 뒤로 미루세요", fine: "말이 다르게 전해질 수 있어 한 번 더 확인하세요" },
  study: { hap: "흐름이 이어져 하던 공부를 밀고 나가기 좋아요", chung: "계획이 흐트러지기 쉬우니 꼭 할 분량만 정하세요", fine: "틀린 것을 다시 고치는 데 시간을 쓰세요" },
  job: { hap: "소개나 연결로 길이 이어지기 쉬워요", chung: "일정이나 조건이 바뀔 수 있어 다른 길도 열어 두세요", fine: "서류의 작은 실수를 한 번 더 살피세요" },
  work: { hap: "손발이 맞아 함께 끝낼 일을 묶기 좋아요", chung: "갑작스러운 변경에 대비해 일정에 빈칸을 두세요", fine: "다시 손볼 일이 생기기 쉬우니 확인 단계를 넣으세요" },
  create: { hap: "함께 만들 사람이나 소재가 이어지기 쉬워요", chung: "방향을 바꾸고 싶어질 수 있어 원본을 남겨 두세요", fine: "마무리에서 고칠 것이 보이니 공개 전에 다시 보세요" },
  money: { hap: "나누거나 맞바꾸는 일에서 실속이 생기기 쉬워요", chung: "들고 나는 돈이 갑자기 바뀔 수 있어 여유를 두세요", fine: "새는 돈과 작은 수수료를 살피세요" },
  rest: { hap: "편한 사람과 쉬면 더 잘 풀려요", chung: "생활 리듬이 흔들리기 쉬우니 자는 시간부터 지키세요", fine: "잔피로가 쌓이기 쉬우니 짧게 자주 쉬세요" },
};
const hitOf = (k: RelationKind) => (k === "합" ? "hap" : k === "충" ? "chung" : "fine");
const LOW_STAGE = ["병", "사", "묘", "절"];

export interface AreaFlow {
  key: FlowArea;
  label: string;
  tone: Tone;
  lines: string[];
  basis: string[];
  /** 기간일 때만: 힘이 실리는 날(달)과 살필 날(달) */
  push: string[];
  care: string[];
  /** 기간 안의 날(달)마다의 신호 */
  units: { label: string; tone: Tone }[];
}
export interface Flow {
  period: Period;
  title: string;
  range: string;
  /** 기간 전체를 받치는 흐름 */
  overall: string;
  areas: AreaFlow[];
}

const mainGod = (dm: Chart["day"]["stem"], p: Pillar) => tenGodOf(dm, HIDDEN_STEMS[p.branch][0][0]);

function areaOf(c: Chart, p: Pillar, pos: string, key: FlowArea): AreaFlow {
  const dm = c.day.stem;
  const god = tenGodOf(dm, p.stem);
  const bg = mainGod(dm, p);
  const raw = STEM_SAY[key][god];
  const rel = relationsWith(c, p, pos).filter((r) => r.where.includes(SEAT[key]));
  const lines = [raw.slice(1), BRANCH_SAY[key][TEN_GOD_GROUP[bg]]];
  const basis = [`천간 ${god}`, `지지 ${bg}`];
  let up = raw[0] === "+";
  let down = raw[0] === "-";
  for (const h of new Set(rel.map((r) => hitOf(r.kind)))) {
    // 십신이 어느 쪽도 아니면, 표시를 정한 것은 이 신호이므로 맨 앞에 둔다
    if (raw[0] === "=" && !up && !down) lines.unshift(HIT_SAY[key][h]);
    else lines.push(HIT_SAY[key][h]);
    if (h === "hap") up = true;
    else down = true;
  }
  basis.push(...rel.map((r) => `${SEAT[key]}주와 ${r.name} ${r.chars}`));
  const stage = twelveStage(dm, p.branch);
  if (key === "rest") {
    basis.push(`십이운성 ${stage}`);
    if (LOW_STAGE.includes(stage)) {
      const lead = raw[0] === "=" && !up && !down;
      down = true;
      lines[lead ? "unshift" : "push"]("힘을 아끼는 자리라 평소보다 일찍 쉬는 게 좋아요");
    }
  }
  return { key, label: FLOW_AREAS[key], tone: up && down ? "both" : up ? "push" : down ? "care" : "calm", lines, basis, push: [], care: [], units: [] };
}

const WEEK = ["일", "월", "화", "수", "목", "금", "토"];
type Ymd = { y: number; m: number; d: number };
const add = ({ y, m, d }: Ymd, n: number): Ymd => {
  const t = new Date(Date.UTC(y, m - 1, d + n));
  return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() };
};
const dow = (x: Ymd) => new Date(Date.UTC(x.y, x.m - 1, x.d)).getUTCDay();
const luckText = (c: Chart, name: string, p: Pillar) => `${name} ${pillarLabel(p)}(${tenGodOf(c.day.stem, p.stem)})`;

/** 그날 하루 */
export function dayFlow(c: Chart, a: Analysis, x: Ymd): Flow {
  const p = dayPillarOf(x.y, x.m, x.d);
  const e = stemElement(p.stem);
  const f = a.favorable[e];
  const mood = f >= 2 ? "나에게 반가운 기운이라 하던 일을 밀고 나가기 좋아요" : f < 0 ? "이미 넉넉한 기운이라 속도를 조금 늦추는 편이 좋아요" : "크게 치우치지 않는 기운이라 평소 리듬을 지키기 좋아요";
  return {
    period: "day",
    title: `${x.m}월 ${x.d}일 ${WEEK[dow(x)]}요일`,
    range: [luckText(c, "일진", p), luckText(c, "월운", monthPillarOf(x.y, x.m, x.d)), luckText(c, "세운", yearLuck(luckYearOf(x.y, x.m, x.d)))].join(" · "),
    overall: `${ELEMENT_INFO[e].ko}(${ELEMENT_INFO[e].hanja})의 날. ${mood}`,
    areas: AREA_KEYS.map((k) => areaOf(c, p, "일운", k)),
  };
}

/** 여러 날(달)을 모아, 분야마다 어느 때 힘이 실리고 어느 때 살필지 */
function collect(key: FlowArea, base: AreaFlow | null, parts: { label: string; flow: AreaFlow }[]): AreaFlow {
  const push = parts.filter((x) => x.flow.tone === "push").map((x) => x.label);
  const care = parts.filter((x) => x.flow.tone === "care").map((x) => x.label);
  const units = parts.map((x) => ({ label: x.label, tone: x.flow.tone }));
  if (base) return { ...base, push, care, units };
  const first = (t: Tone) => parts.find((x) => x.flow.tone === t);
  const lines = (["push", "care"] as const).flatMap((t) => {
    const x = first(t);
    return x ? [`${x.label}: ${x.flow.lines[0]}`] : [];
  });
  const basis = (["push", "care"] as const).flatMap((t) => {
    const x = first(t);
    return x ? [`${x.label} ${x.flow.basis.join(", ")}`] : [];
  });
  return {
    key,
    label: FLOW_AREAS[key],
    tone: push.length && care.length ? "both" : push.length ? "push" : care.length ? "care" : "calm",
    lines: lines.length ? lines : [`${parts[0].label}: ${parts[0].flow.lines[0]}`],
    basis: basis.length ? basis : [`${parts[0].label} ${parts[0].flow.basis.join(", ")}`],
    push,
    care,
    units,
  };
}

/** 월요일부터 일요일까지. x가 든 주 */
export function weekFlow(c: Chart, x: Ymd): Flow {
  const mon = add(x, -((dow(x) + 6) % 7));
  const days = Array.from({ length: 7 }, (_, i) => add(mon, i));
  const sun = days[6];
  const p = days.map((d) => dayPillarOf(d.y, d.m, d.d));
  const gods = p.map((q) => TEN_GOD_GROUP[tenGodOf(c.day.stem, q.stem)]);
  const hap = days.filter((_, i) => relationsWith(c, p[i], "일운").some((r) => r.where.includes("일") && r.kind === "합")).map((d) => WEEK[dow(d)]);
  const chung = days.filter((_, i) => relationsWith(c, p[i], "일운").some((r) => r.where.includes("일") && r.kind === "충")).map((d) => WEEK[dow(d)]);
  return {
    period: "week",
    title: `${mon.m}월 ${mon.d}일 ~ ${sun.m}월 ${sun.d}일`,
    range: `${luckText(c, "월운", monthPillarOf(mon.y, mon.m, mon.d))} · 월 ${pillarLabel(p[0])}부터 일 ${pillarLabel(p[6])}까지`,
    overall: `${START_SAY[gods[0]]} 시작해 ${END_SAY[gods[6]]} 마무리하는 주예요.${hap.length ? ` 사람과 맞물리기 쉬운 날은 ${hap.join("·")}요일이에요.` : ""}${chung.length ? ` 일정이 바뀌기 쉬운 날은 ${chung.join("·")}요일이에요.` : ""}`,
    areas: AREA_KEYS.map((k) => collect(k, null, days.map((d, i) => ({ label: `${WEEK[dow(d)]}요일`, flow: areaOf(c, p[i], "일운", k) })))),
  };
}
const START_SAY: Record<TenGodGroup, string> = { 비겁: "내 페이스를 찾으며", 식상: "만들고 표현하며", 재성: "현실적인 일을 챙기며", 관성: "책임을 다하며", 인성: "배우고 정리하며" };
const END_SAY: Record<TenGodGroup, string> = { 비겁: "사람과 어울리며", 식상: "즐길 거리로", 재성: "결과를 챙기며", 관성: "약속을 지키며", 인성: "쉬면서" };

/** 달력의 한 달. 큰 흐름은 그달 15일이 든 절기 달의 월운으로 본다 */
export function monthFlow(c: Chart, y: number, m: number): Flow {
  const p = monthPillarOf(y, m, 15);
  const n = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const days = Array.from({ length: n }, (_, i) => ({ label: `${i + 1}일`, p: dayPillarOf(y, m, i + 1) }));
  const rel = relationsWith(c, p, "월운");
  return {
    period: "month",
    title: `${y}년 ${m}월`,
    range: `${luckText(c, "월운", p)} · ${luckText(c, "세운", yearLuck(luckYearOf(y, m, 15)))} · 절기가 바뀌기 전 며칠은 지난달 월운이 이어져요`,
    overall: `${pillarLabel(p)}월은 ${THEME[TEN_GOD_GROUP[tenGodOf(c.day.stem, p.stem)]]} 달이에요. ${rel.length ? rel.slice(0, 2).map((r) => `${r.where.filter((w) => w !== "월운").join("·")}주와 ${r.name}`).join(", ") + "의 관계가 있어요." : "원국과 크게 부딪히는 글자는 없어요."}`,
    areas: AREA_KEYS.map((k) => collect(k, areaOf(c, p, "월운", k), days.map((d) => ({ label: d.label, flow: areaOf(c, d.p, "일운", k) })))),
  };
}
const THEME: Record<TenGodGroup, string> = { 비겁: "내 자리와 사람을 돌아보는", 식상: "꺼내고 만들어 보는", 재성: "돈과 현실을 챙기는", 관성: "맡은 일에 무게가 실리는", 인성: "배우고 채우는" };

/** 입춘부터 다음 입춘까지의 한 해 */
export function yearFlow(c: Chart, y: number): Flow {
  const p = yearLuck(y);
  const kst = (t: number) => new Date(t + 9 * 36e5);
  const months = monthLucks(y).map((x) => ({ label: `${kst(x.start).getUTCFullYear() > y ? "이듬해 " : ""}${kst(x.start).getUTCMonth() + 1}월`, p: x.pillar }));
  const rel = relationsWith(c, p, "세운");
  return {
    period: "year",
    title: `${y}년`,
    range: `${luckText(c, "세운", p)} · 입춘부터 다음 입춘 전까지 · 달은 절기로 시작하는 달이에요`,
    overall: `${pillarLabel(p)}년은 ${THEME[TEN_GOD_GROUP[tenGodOf(c.day.stem, p.stem)]]} 해예요. ${rel.length ? rel.slice(0, 3).map((r) => `${r.where.filter((w) => w !== "세운").join("·")}주와 ${r.name}`).join(", ") + "의 관계가 있어요." : "원국과 크게 부딪히는 글자는 없어요."}`,
    areas: AREA_KEYS.map((k) => collect(k, areaOf(c, p, "세운", k), months.map((x) => ({ label: x.label, flow: areaOf(c, x.p, "월운", k) })))),
  };
}
