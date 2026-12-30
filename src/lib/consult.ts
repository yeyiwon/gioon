import { compatibility, pairMonths, RELATION_KO, TONE_KO, type Relation } from "./fortune/compat";
import { josa } from "./fortune/daily";
import { AREA_KEYS, FLOW_AREAS, FLOW_TONE, dayFlow, monthFlow, weekFlow, yearFlow, type Flow, type FlowArea } from "./fortune/flow";
import { buildInsights } from "./insight";
import { STRENGTH_KO, type Analysis } from "./saju/analysis";
import type { Chart } from "./saju/calc";
import { STEM_KO, TEN_GOD_PLAIN, tenGodOf } from "./saju/constants";
import { computeDaeun, luckYearOf, pillarLabel } from "./saju/detail";
import type { ZiweiChart } from "./ziwei/chart";

export interface Person {
  id: string;
  name: string;
  relation: Relation;
  chart: Chart;
  analysis: Analysis;
}
export interface ConsultCtx {
  chart: Chart;
  analysis: Analysis;
  gender: "female" | "male" | "none";
  z: ZiweiChart | null;
  people: Person[];
  /** YYYY-MM-DD */
  today: string;
}
export interface Answer {
  title: string;
  lines: string[];
  basis: string[];
  /** 이어서 물을 만한 것 */
  next: string[];
  /** 답에 나온 인물. 그 인물을 지우면 저장한 답도 함께 지운다 */
  person?: string;
}

export const STARTERS = ["이번 달 직업운은?", "내년의 연애운은 어떨까?", "요즘 왜 이렇게 지칠까?", "나의 재물복은 어떤 구조야?", "올해와 내년은 뭐가 달라?", "내 대운은 언제 바뀌어?"];

/** 앞에서부터 먼저 걸리는 것을 쓴다 */
const AREA_WORDS: [FlowArea, RegExp][] = [
  ["job", /취업|면접|이직|합격|구직|지원서/],
  ["study", /공부|시험|학업|자격증|배움/],
  ["create", /사업|창업|창작|작업물|콘텐츠|부업/],
  ["money", /재물|돈|금전|수입|지출|저축|투자|재테크/],
  ["work", /직업|직장|업무|회사|커리어|일운|승진/],
  ["love", /연애|사랑|썸|애인|남자친구|여자친구|결혼|배우자|소개팅|데이트/],
  ["people", /친구|인간관계|사람|동료|대인/],
  ["rest", /지치|지칠|지쳐|피곤|힘들|휴식|쉬|번아웃|건강|잠/],
];
const INSIGHT_OF: Record<FlowArea, string> = { job: "work", study: "talent", create: "business", money: "money", work: "work", love: "love", people: "people", rest: "self" };

type When = { flow: (c: Chart, a: Analysis) => Flow; named: boolean };
function whenOf(q: string, today: string): When {
  const [y, m, d] = today.split("-").map(Number);
  const shift = (n: number) => {
    const t = new Date(Date.UTC(y, m - 1, d + n));
    return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() };
  };
  const at = (flow: When["flow"]): When => ({ flow, named: true });
  const yr = q.match(/((?:19|20)\d{2})\s*년/);
  const mo = q.match(/(?:^|\D)(1[0-2]|[1-9])\s*월/);
  const dy = q.match(/(?:^|\D)(3[01]|[12]\d|[1-9])\s*일(?!\s*(?:운|을|이|하|의))/);
  const year = yr ? Number(yr[1]) : /내후년/.test(q) ? y + 2 : /내년/.test(q) ? y + 1 : /작년/.test(q) ? y - 1 : null;
  if (mo) {
    const mm = Number(mo[1]);
    const yy = year ?? (mm < m ? y + 1 : y); // 연도 없이 지난 달을 말하면 다가오는 달로 본다
    const last = new Date(Date.UTC(yy, mm, 0)).getUTCDate();
    if (dy && Number(dy[1]) <= last) return at((c, a) => dayFlow(c, a, { y: yy, m: mm, d: Number(dy[1]) }));
    return at((c) => monthFlow(c, yy, mm));
  }
  if (year) return at((c) => yearFlow(c, year));
  if (/모레/.test(q)) return at((c, a) => dayFlow(c, a, shift(2)));
  if (/내일/.test(q)) return at((c, a) => dayFlow(c, a, shift(1)));
  if (/오늘/.test(q)) return at((c, a) => dayFlow(c, a, { y, m, d }));
  if (/다음\s*주|담주/.test(q)) return at((c) => weekFlow(c, shift(7)));
  if (/이번\s*주|금주/.test(q)) return at((c) => weekFlow(c, { y, m, d }));
  if (/다음\s*달|담달/.test(q)) return at((c) => (m === 12 ? monthFlow(c, y + 1, 1) : monthFlow(c, y, m + 1)));
  if (/올해|금년/.test(q)) return at((c) => yearFlow(c, luckYearOf(y, m, d)));
  if (/이번\s*달|이달|요즘|최근|지금/.test(q)) return at((c) => monthFlow(c, y, m));
  return { flow: (c) => monthFlow(c, y, m), named: false };
}

const few = (xs: string[]) => (xs.length > 6 ? `${xs.slice(0, 6).join(", ")} 등` : xs.join(", "));
function areaLines(f: Flow, k: FlowArea) {
  const x = f.areas.find((v) => v.key === k)!;
  const lines = x.lines.map((l) => (/[.?!]$/.test(l) ? l : `${l}.`));
  if (x.push.length) lines.push(`힘이 실리는 때는 ${few(x.push)}이에요.`);
  if (x.care.length) lines.push(`살필 때는 ${few(x.care)}이에요.`);
  return { x, lines };
}

/** 답할 수 없는 질문. 계산 결과에 없는 것을 지어내지 않는다 */
const REFUSE: [RegExp, string, string[]][] = [
  [/확률|몇\s*(퍼센트|%|점)|퍼센트/, "확률이나 점수는 계산할 근거가 없어서 만들지 않아요. 대신 어떤 신호가 있는지는 볼 수 있어요.", ["이번 달 연애운은?", "올해 재물운은?"]],
  [/재회|연락(이|은)?\s*(올|와|언제)|언제\s*연락|나를?\s*(좋아|사랑)|속마음|마음이\s*있/, "상대의 실제 마음이나 연락이 오는 날은 사주로 알 수 없어요. 두 사람의 글자가 어떻게 만나는지까지만 볼 수 있어요.", ["이번 달 연애운은?", "이번 달 인간관계는?"]],
  [/(결혼|이혼|이별|헤어)[^?]*(할까|하게|언제|될까|질까)/, "결혼이나 이별이 일어날지, 언제일지는 단정할 수 없어요. 관계를 대하는 내 방식은 볼 수 있어요.", ["나의 연애 성향은 어떤 구조야?", "올해 연애운은?"]],
  [/주식|코인|종목|로또|복권|매수|매도|투자해도/, "투자나 복권의 결과는 알 수 없고 권하지도 않아요. 돈을 다루는 성향은 볼 수 있어요.", ["나의 재물복은 어떤 구조야?", "이번 달 재물운은?"]],
  [/죽|수명|암\b|병에|아플까|임신|수술/, "건강이나 생명에 관한 일은 사주로 답하지 않아요. 몸이 불편하면 의료진과 이야기해 주세요.", ["이번 주 휴식은 어떻게 할까?"]],
];

/** 질문을 규칙으로 풀어, 계산 엔진이 낸 결과만으로 답한다. 외부로 보내는 것은 없다 */
export function consult(question: string, ctx: ConsultCtx): Answer {
  const q = question.trim();
  const { chart, analysis, today } = ctx;
  const [y, m, d] = today.split("-").map(Number);
  const no = REFUSE.find(([re]) => re.test(q));
  if (no) return { title: "이건 답할 수 없어요", lines: [no[1]], basis: [], next: no[2] };

  if (/대운/.test(q)) {
    if (ctx.gender === "none") return { title: "대운은 성별이 필요해요", lines: ["대운은 성별에 따라 흐르는 방향이 달라져요. 설정에서 성별을 고르면 바뀌는 때를 알려 드려요."], basis: [], next: ["올해와 내년은 뭐가 달라?"] };
    const ps = computeDaeun(chart, ctx.gender).periods;
    const i = ps.findLastIndex((p) => p.start <= Date.UTC(y, m - 1, d));
    const ym = (t: number) => `${new Date(t).getUTCFullYear()}년 ${new Date(t).getUTCMonth() + 1}월`;
    const say = (n: number) => `${pillarLabel(ps[n].pillar)} 대운(${tenGodOf(chart.day.stem, ps[n].pillar.stem)}): ${TEN_GOD_PLAIN[tenGodOf(chart.day.stem, ps[n].pillar.stem)]}`;
    const lines = [i >= 0 ? `지금은 ${ym(ps[i].start)}에 시작한 ${say(i)}.` : "아직 첫 대운이 시작되기 전이에요."];
    if (ps[i + 1]) lines.push(`다음은 ${ym(ps[i + 1].start)} 무렵 ${say(i + 1)}.`, "하루아침에 바뀌기보다 앞뒤 한두 해에 걸쳐 옮겨 간다고 봐요.");
    return { title: ps[i + 1] ? `${ym(ps[i + 1].start)} 무렵이에요` : "지금이 계산한 마지막 대운이에요", lines, basis: ["절기까지의 날수 3일을 1년으로 환산", ...(chart.hour ? [] : ["출생 시간을 몰라 앞뒤로 두 달쯤 다를 수 있음"])], next: ["올해와 내년은 뭐가 달라?"] };
  }

  const self = /어떤\s*사람|성격|성향|재능|적성/.test(q) && !/연애|사랑|재물|돈|사업|직업/.test(q);
  const area = self ? null : (AREA_WORDS.find(([, re]) => re.test(q))?.[0] ?? null);
  const person = ctx.people.find((p) => p.name && (p.name.length > 1 ? q.includes(p.name) : ["과", "와", "랑", "이랑", "하고"].some((j) => q.includes(p.name + j)))) ?? null;
  if (person || /궁합|이\s*사람|그\s*사람/.test(q)) {
    const who = person ?? (ctx.people.length === 1 ? ctx.people[0] : null);
    if (!who)
      return {
        title: ctx.people.length ? "누구와의 궁합인가요?" : "먼저 상대를 저장해 주세요",
        lines: [ctx.people.length ? "저장한 이름을 넣어 다시 물어봐 주세요." : "사주 화면의 궁합에서 상대의 생년월일을 넣으면 여기서도 물어볼 수 있어요."],
        basis: [],
        next: ctx.people.slice(0, 4).filter((p) => p.name).map((p) => `${josa(p.name, "과", "와")} 궁합은?`),
      };
    const rel: Relation = /사업|동업/.test(q) ? "business" : who.relation;
    const r = compatibility(chart, analysis, who.chart, who.analysis, rel);
    const now = pairMonths(chart, who.chart, rel, Date.UTC(y, m - 1, d, 3))[0];
    return {
      title: `${josa(who.name || "상대", "과", "와")} ${RELATION_KO[rel]}: ${r.type}`,
      lines: [`${r.synergy[0].text}.`, `${r.caution.at(-1)!.text}.`, `이렇게 해 보세요: ${r.tip}.`, `지금은 ${josa(TONE_KO[now.tone].label, "이에요", "예요")}. ${now.advice}.`],
      basis: [r.synergy[0].basis, r.caution.at(-1)!.basis, ...now.basis],
      next: ["이번 달 인간관계는?"],
      person: who.id,
    };
  }

  if (/(올해|금년).*(내년)|(내년).*(올해)|다른\s*점|뭐가\s*달라/.test(q)) {
    const cy = luckYearOf(y, m, d);
    const [a, b] = [yearFlow(chart, cy), yearFlow(chart, cy + 1)];
    const keys = area ? [area] : AREA_KEYS;
    const diff = keys.map((k) => [a, b].map((f) => f.areas.find((x) => x.key === k)!)).filter(([p, n]) => area || p.tone !== n.tone);
    return {
      title: `${cy}년과 ${cy + 1}년`,
      lines: [a.overall, b.overall, ...diff.slice(0, 4).map(([p, n]) => `${p.label}: ${cy}년은 ‘${FLOW_TONE[p.tone]}’, ${cy + 1}년은 ‘${FLOW_TONE[n.tone]}’. ${n.lines[0]}.`)],
      basis: [a.range.split(" · ")[0], b.range.split(" · ")[0]],
      next: ["내년의 연애운은 어떨까?", "내년 재물운은?"],
    };
  }

  const when = whenOf(q, today);
  // 때를 말하지 않고 타고난 모습을 물으면 원국 분석으로 답한다
  if (!when.named && (self || /복|구조|타고|성향|체질/.test(q))) {
    const id = area ? INSIGHT_OF[area] : /재능|적성/.test(q) ? "talent" : "self";
    const x = buildInsights(chart, analysis, ctx.z, { gender: ctx.gender, today }).find((v) => v.id === id)!;
    return {
      title: `타고난 ${x.title}`,
      lines: [x.summary, ...x.good.slice(1, 3).map((t) => `${t}.`), ...x.care.slice(1, 2).map((t) => `${t}.`)],
      basis: x.evidence.map((e) => `${e.from} ${e.text}`),
      next: area ? [`올해 ${FLOW_AREAS[area]} 흐름은?`] : ["나의 재물복은 어떤 구조야?"],
    };
  }

  if (!area && !when.named && !/운|흐름|어때|어떨|조심/.test(q))
    return { title: "아직 이 질문은 이해하지 못했어요", lines: ["분야(연애, 공부, 취업, 업무, 사업, 재물, 휴식)와 때(이번 주, 다음 달, 내년)를 함께 적어 주시면 답할 수 있어요."], basis: [], next: STARTERS.slice(0, 4) };

  const f = when.flow(chart, analysis);
  if (area) {
    const { x, lines } = areaLines(f, area);
    if (area === "rest" && /지|피곤|힘들|번아웃/.test(q)) {
      lines.unshift(`${STEM_KO[chart.day.stem]} 일간이고 ${STRENGTH_KO[analysis.strength].label} 쪽이에요. ${STRENGTH_KO[analysis.strength].plain}이에요.`);
      lines.push("사주는 지친 까닭을 다 알려 주지 못해요. 피로가 오래가면 쉬는 것과 함께 진료도 받아 보세요.");
    }
    return { title: `${f.title} ${x.label}: ${FLOW_TONE[x.tone]}`, lines, basis: [f.range.split(" · ")[0], ...x.basis], next: AREA_KEYS.filter((k) => k !== area).slice(0, 2).map((k) => `${f.period === "year" ? `${f.title}` : "이번 달"} ${FLOW_AREAS[k]} 흐름은?`) };
  }
  const by = (t: string) => f.areas.filter((x) => x.tone === t).map((x) => x.label);
  const [push, care] = [by("push"), by("care")];
  return {
    title: `${f.title} 전체 흐름`,
    lines: [f.overall, ...(push.length ? [`힘이 실리는 분야: ${push.join(", ")}.`] : []), ...(care.length ? [`살필 분야: ${care.join(", ")}.`] : [])],
    basis: [f.range],
    next: ["이번 달 직업운은?", "이번 주 연애운은?"],
  };
}

/** 다른 AI에 붙여 넣을 요약. 이름, 생년월일, 출생 시간, 출생지, 인물 정보는 넣지 않는다 */
export function anonymousBrief(ctx: ConsultCtx, question: string): string {
  const { chart: c, analysis: a, today } = ctx;
  const [y, m] = today.split("-").map(Number);
  const pillars = [["년", c.year], ["월", c.month], ["일", c.day], ["시", c.hour]] as const;
  const ins = buildInsights(c, a, ctx.z, { gender: ctx.gender, today });
  const mf = monthFlow(c, y, m);
  return [
    "아래는 사주·자미두수 계산 프로그램이 낸 결과입니다. 이 결과만 근거로 답해 주세요. 새로운 별이나 글자를 지어내지 말고, 확률·점수·확정적 예언은 하지 마세요.",
    `[네 기둥] ${pillars.map(([n, p]) => `${n}주 ${p ? p.stem + p.branch : "모름"}`).join(", ")}`,
    `[강약] ${STRENGTH_KO[a.strength].label}`,
    ...(ctx.z ? [`[자미두수] ${ctx.z.bureau}. ${ctx.z.palaces.map((p) => `${p.name}: ${p.stars.filter((s) => s.kind === "major").map((s) => s.name + (s.hua ? `(화${s.hua})` : "")).join(" ") || "주성 없음"}`).join(" / ")}`] : ["[자미두수] 출생 시간을 몰라 제외"]),
    `[영역 요약] ${ins.map((x) => `${x.title}: ${x.summary}`).join(" ")}`,
    `[이번 달] ${mf.overall} ${mf.areas.map((x) => `${x.label} ${FLOW_TONE[x.tone]}`).join(", ")}`,
    ...(question.trim() ? [`[질문] ${question.trim()}`] : []),
  ].join("\n");
}
