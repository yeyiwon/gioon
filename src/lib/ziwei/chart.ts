import KoreanLunarCalendar from "korean-lunar-calendar";
import type { Chart } from "../saju/calc";
import { BRANCHES, STEMS, type Branch, type Stem } from "../saju/constants";

/** 열두 궁. 명궁부터 지지 역순으로 놓인다 */
export const PALACES = ["명궁", "형제궁", "부부궁", "자녀궁", "재백궁", "질액궁", "천이궁", "교우궁", "관록궁", "전택궁", "복덕궁", "부모궁"] as const;
export type PalaceName = (typeof PALACES)[number];

export const MAJOR_STARS = ["자미", "천기", "태양", "무곡", "천동", "염정", "천부", "태음", "탐랑", "거문", "천상", "천량", "칠살", "파군"] as const;
export type MajorStar = (typeof MAJOR_STARS)[number];
export type Hua = "록" | "권" | "과" | "기";
const HUA: Record<string, Hua> = { 祿: "록", 權: "권", 科: "과", 忌: "기" };

export interface ZwStar {
  name: string;
  hanja: string;
  kind: "major" | "minor" | "adj";
  /** 묘왕득리평불함 (주성과 일부 보조성만). 학파마다 표가 달라 참고값 */
  bright: string;
  hua?: Hua;
}
export interface ZwPalace {
  name: PalaceName;
  /** 지지 순서(子=0). palaces 배열의 자리와 같다 */
  at: number;
  stem: Stem;
  branch: Branch;
  isBody: boolean;
  stars: ZwStar[];
  /** 대한이 이 궁에 머무는 세는나이 범위. 성별을 모르면 null */
  ages: [number, number] | null;
}
export interface ZiweiChart {
  /** 지지 순서(子=0)로 놓인 열두 궁 */
  palaces: ZwPalace[];
  life: number;
  body: number;
  bureau: string;
  yearStem: Stem;
  /** 쓰인 한국 음력 날짜 */
  lunar: { y: number; m: number; d: number; leap: boolean };
  /** 배치에 쓴 달(윤달 16일부터는 다음 달) */
  placeMonth: number;
  hourBranch: Branch;
}

// 원문(번체) → 한국식 이름. 天相·天傷, 天鉞·天月처럼 소리가 같은 별은 한자로 구분해 보여 준다
const STAR_KO: Record<string, string> = Object.fromEntries(
  ("紫微자미 天機천기 太陽태양 武曲무곡 天同천동 廉貞염정 天府천부 太陰태음 貪狼탐랑 巨門거문 天相천상 天梁천량 七殺칠살 破軍파군 " +
    "左輔좌보 右弼우필 文昌문창 文曲문곡 祿存녹존 天馬천마 擎羊경양 陀羅타라 火星화성 鈴星영성 天魁천괴 天鉞천월 地空지공 地劫지겁 " +
    "封誥봉고 天廚천주 孤辰고진 紅鸞홍란 八座팔좌 龍池용지 華蓋화개 旬空순공 天姚천요 天巫천무 月德월덕 破碎파쇄 天貴천귀 天才천재 天壽천수 台輔태보 天福천복 截路절로 陰煞음살 天哭천곡 " +
    "天虛천허 天月천월 空亡공망 蜚廉비렴 天喜천희 咸池함지 天德천덕 鳳閣봉각 寡宿과숙 年解연해 三台삼태 天官천관 天傷천상 解神해신 恩光은광 天空천공 天刑천형 天使천사")
    .split(" ").map((x) => [x.slice(0, 2), x.slice(2)]),
);

const mod = (n: number, m = 12) => ((n % m) + m) % m;

/** 양력 → 한국 음력. 표 밖(2050년 음력 말 이후)이면 null */
export function solarToLunar(y: number, m: number, d: number) {
  const c = new KoreanLunarCalendar();
  if (!c.setSolarDate(y, m, d)) return null;
  const l = c.getLunarCalendar();
  return { y: l.year, m: l.month, d: l.day, leap: !!l.intercalation };
}

type Iztro = typeof import("iztro");

/** 시(時) 하나의 명반. hour는 지지 순서(子=0) */
function build({ astro }: Iztro, lunar: ZiweiChart["lunar"], hour: number, gender: "female" | "male" | "none"): ZiweiChart {
  const placeMonth = lunar.leap && lunar.d > 15 ? (lunar.m % 12) + 1 : lunar.m;
  // iztro는 중국 음력표로 되짚는다. 한국 음력에만 있는 30일이면, 배치에 쓰이는 값(년 간지·월·일)이 모두 같은 60년 앞뒤 해를 빌린다
  for (const shift of [0, -60, 60, -120, 120, -180, 180, -240, 240]) {
    let a;
    try {
      a = astro.withOptions({
        type: "lunar", dateStr: `${lunar.y + shift}-${placeMonth}-${lunar.d}`, isLeapMonth: false, fixLeap: false,
        timeIndex: hour, gender: gender === "male" ? "男" : "女", language: "zh-TW", config: { yearDivide: "normal", algorithm: "default" },
      });
    } catch {
      continue;
    }
    const got = a.rawDates.lunarDate;
    if (got.lunarMonth !== placeMonth || got.lunarDay !== lunar.d || got.isLeap) continue;
    const palaces = BRANCHES.map((branch, at): ZwPalace => {
      const p = a.palaces.find((x) => x.earthlyBranch === branch)!;
      const toStar = (kind: ZwStar["kind"]) => (s: { name: string; brightness?: string; mutagen?: string }): ZwStar => ({
        name: STAR_KO[s.name], hanja: s.name, kind, bright: s.brightness ?? "", ...(s.mutagen ? { hua: HUA[s.mutagen] } : {}),
      });
      return {
        name: "명궁", at, stem: p.heavenlyStem as Stem, branch, isBody: p.isBodyPalace,
        stars: [
          ...p.majorStars.map(toStar("major")),
          ...p.minorStars.map(toStar("minor")),
          // 天傷·天使는 성별에 따라 자리가 바뀌는 별이라 성별을 모르면 뺀다
          ...p.adjectiveStars.map(toStar("adj")).filter((s) => gender !== "none" || !["天傷", "天使"].includes(s.hanja)),
        ],
        ages: gender === "none" ? null : [p.decadal.range[0], p.decadal.range[1]],
      };
    });
    const life = BRANCHES.indexOf(a.earthlyBranchOfSoulPalace as Branch);
    palaces.forEach((p) => (p.name = PALACES[mod(life - p.at)]));
    return {
      palaces, life, body: BRANCHES.indexOf(a.earthlyBranchOfBodyPalace as Branch), bureau: BUREAU[a.fiveElementsClass] ?? a.fiveElementsClass,
      yearStem: STEMS[mod(lunar.y - 4, 10)], lunar, placeMonth, hourBranch: BRANCHES[hour],
    };
  }
  throw new Error("자미두수 명반을 만들 수 없는 음력 날짜입니다");
}
const BUREAU: Record<string, string> = { 水二局: "수이국", 木三局: "목삼국", 金四局: "금사국", 土五局: "토오국", 火六局: "화육국" };

export type ZiweiResult =
  | { kind: "chart"; z: ZiweiChart; edge: string | null }
  /** 출생 시간을 모르면 하나로 정하지 않고 열두 시의 후보를 모두 낸다 */
  | { kind: "candidates"; list: ZiweiChart[] }
  | { kind: "none" };

/** 사주 계산이 구한 지방시를 그대로 써서 명반을 만든다. 라이브러리가 커서 필요할 때만 불러온다 */
export async function computeZiwei(chart: Chart, gender: "female" | "male" | "none"): Promise<ZiweiResult> {
  const iztro = await import("iztro");
  const lib = "astro" in iztro ? iztro : (iztro as { default: Iztro }).default;
  if (!chart.lmt) {
    const { y, m, d } = chart.solarDate;
    const lunar = solarToLunar(y, m, d);
    return lunar ? { kind: "candidates", list: BRANCHES.map((_, h) => build(lib, lunar, h, gender)) } : { kind: "none" };
  }
  // 23시부터 다음 날(자시)로 본다: 사주 일주와 같은 기준
  const t = new Date(chart.lmtMs + 3600e3);
  const lunar = solarToLunar(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate());
  if (!lunar) return { kind: "none" };
  const hour = Math.floor(t.getUTCHours() / 2);
  // 시의 경계까지 남은 분. 경도 보정과 별개로 균시차(최대 약 16분)를 넣는 학파와 갈릴 수 있는 구간
  const into = (t.getUTCHours() % 2) * 60 + t.getUTCMinutes();
  const other = into <= 16 ? mod(hour - 1) : into >= 104 ? mod(hour + 1) : null;
  return { kind: "chart", z: build(lib, lunar, hour, gender), edge: other === null ? null : BRANCHES[other] };
}

export const majorsOf = (p: ZwPalace) => p.stars.filter((s) => s.kind === "major");
export const oppositeOf = (z: ZiweiChart, at: number) => z.palaces[mod(at + 6)];
/** 삼방사정: 본궁, 삼합 두 궁, 대궁 */
export const squareOf = (at: number) => [at, mod(at + 4), mod(at + 8), mod(at + 6)];
export const palaceOf = (z: ZiweiChart, name: PalaceName) => z.palaces.find((p) => p.name === name)!;
/** 주성. 없으면(공궁) 맞은편 궁의 주성을 빌린다(차성) */
export function leadStars(z: ZiweiChart, at: number): { stars: ZwStar[]; borrowed: boolean } {
  const own = majorsOf(z.palaces[at]);
  return own.length ? { stars: own, borrowed: false } : { stars: majorsOf(oppositeOf(z, at)), borrowed: true };
}

/** 천간별 사화(록·권·과·기). 庚은 태양·무곡·태음·천동을 쓰는 표 */
const SIHUA: Record<Stem, string> = {
  甲: "염정 파군 무곡 태양", 乙: "천기 천량 자미 태음", 丙: "천동 천기 문창 염정", 丁: "태음 천동 천기 거문", 戊: "탐랑 태음 우필 천기",
  己: "무곡 탐랑 천량 문곡", 庚: "태양 무곡 태음 천동", 辛: "거문 태양 문곡 문창", 壬: "천량 자미 좌보 무곡", 癸: "파군 거문 태음 탐랑",
};
export function sihuaOf(z: ZiweiChart, stem: Stem): { hua: Hua; star: string; at: number }[] {
  return SIHUA[stem].split(" ").map((star, i) => ({
    hua: (["록", "권", "과", "기"] as const)[i], star, at: z.palaces.findIndex((p) => p.stars.some((s) => s.kind !== "adj" && s.name === star)),
  }));
}

/** 어떤 양력 날짜의 대한·유년·유월 자리 */
export function flowAt(z: ZiweiChart, y: number, m: number, d: number) {
  const l = solarToLunar(y, m, d);
  if (!l) return null;
  const age = l.y - z.lunar.y + 1;
  const month = l.leap && l.d > 15 ? (l.m % 12) + 1 : l.m;
  const year = mod(l.y - 4);
  return {
    age,
    lunar: l,
    decade: z.palaces.find((p) => p.ages && p.ages[0] <= age && age <= p.ages[1])?.at ?? null,
    year,
    yearStem: STEMS[mod(l.y - 4, 10)],
    // 유년 자리에서 생월만큼 거슬러 가고 생시만큼 나아간 곳이 정월(두군)
    month: mod(year - (z.placeMonth - 1) + BRANCHES.indexOf(z.hourBranch) + month - 1),
    // 월건 천간(오호둔): 정월은 寅월
    monthStem: STEMS[mod(mod(l.y - 4, 10) * 2 + 2 + month - 1, 10)],
  };
}
