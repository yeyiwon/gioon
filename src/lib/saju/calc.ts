import KoreanLunarCalendar from "korean-lunar-calendar";
import { Solar } from "lunar-javascript";
import { BRANCH_KO, STEM_KO, type Branch, type Stem } from "./constants";

export type CalendarType = "solar" | "lunar";
/** split: 23시(자시)에 일주가 바뀜 · unified: 0시에 바뀜(야자시, 시주 천간은 다음 날 기준) */
export type JasiRule = "split" | "unified";

export interface BirthInput {
  calendar: CalendarType;
  leapMonth: boolean;
  year: number;
  month: number;
  day: number;
  /** null = 출생 시간 모름 */
  hour: number | null;
  minute: number | null;
  /** 입력 방식: 시진(2시간 단위) 선택 · 정확한 시각 · 모름. 없으면 아직 고르지 않은 상태 */
  timeMode?: "sijin" | "exact" | "unknown";
  regionId: string;
  /** regionId === "abroad" 일 때 UTC 오프셋(분) */
  utcOffsetMin?: number;
}

export interface Region {
  id: string;
  name: string;
  lon: number;
  /** 해외 도시만: 나라 이름과 IANA 시간대 (없으면 한국) */
  country?: string;
  tz?: string;
}

export const REGIONS: Region[] = [
  { id: "seoul", name: "서울", lon: 126.98 },
  { id: "incheon", name: "인천", lon: 126.7 },
  { id: "suwon", name: "수원·경기 남부", lon: 127.03 },
  { id: "chuncheon", name: "춘천", lon: 127.73 },
  { id: "wonju", name: "원주", lon: 127.95 },
  { id: "gangneung", name: "강릉", lon: 128.9 },
  { id: "cheongju", name: "청주", lon: 127.49 },
  { id: "daejeon", name: "대전", lon: 127.38 },
  { id: "sejong", name: "세종", lon: 127.29 },
  { id: "jeonju", name: "전주", lon: 127.15 },
  { id: "gwangju", name: "광주", lon: 126.85 },
  { id: "mokpo", name: "목포", lon: 126.39 },
  { id: "daegu", name: "대구", lon: 128.6 },
  { id: "andong", name: "안동", lon: 128.73 },
  { id: "pohang", name: "포항", lon: 129.37 },
  { id: "ulsan", name: "울산", lon: 129.31 },
  { id: "busan", name: "부산", lon: 129.08 },
  { id: "changwon", name: "창원", lon: 128.68 },
  { id: "jeju", name: "제주", lon: 126.53 },
  { id: "seongnam", name: "성남", lon: 127.13 },
  { id: "goyang", name: "고양", lon: 126.83 },
  { id: "yongin", name: "용인", lon: 127.18 },
  { id: "bucheon", name: "부천", lon: 126.78 },
  { id: "ansan", name: "안산", lon: 126.83 },
  { id: "anyang", name: "안양", lon: 126.95 },
  { id: "namyangju", name: "남양주", lon: 127.22 },
  { id: "hwaseong", name: "화성", lon: 126.83 },
  { id: "pyeongtaek", name: "평택", lon: 127.11 },
  { id: "uijeongbu", name: "의정부", lon: 127.04 },
  { id: "paju", name: "파주", lon: 126.78 },
  { id: "gimpo", name: "김포", lon: 126.72 },
  { id: "cheonan", name: "천안", lon: 127.15 },
  { id: "asan", name: "아산", lon: 127.0 },
  { id: "seosan", name: "서산", lon: 126.45 },
  { id: "chungju", name: "충주", lon: 127.93 },
  { id: "jecheon", name: "제천", lon: 128.19 },
  { id: "sokcho", name: "속초", lon: 128.59 },
  { id: "gunsan", name: "군산", lon: 126.74 },
  { id: "iksan", name: "익산", lon: 126.96 },
  { id: "suncheon", name: "순천", lon: 127.49 },
  { id: "yeosu", name: "여수", lon: 127.66 },
  { id: "gumi", name: "구미", lon: 128.34 },
  { id: "gyeongju", name: "경주", lon: 129.22 },
  { id: "jinju", name: "진주", lon: 128.08 },
  { id: "gimhae", name: "김해", lon: 128.89 },
  { id: "yangsan", name: "양산", lon: 129.04 },
  { id: "tongyeong", name: "통영", lon: 128.43 },
  { id: "geoje", name: "거제", lon: 128.62 },
  { id: "newyork", name: "뉴욕", country: "미국", lon: -74.01, tz: "America/New_York" },
  { id: "washington", name: "워싱턴", country: "미국", lon: -77.04, tz: "America/New_York" },
  { id: "atlanta", name: "애틀랜타", country: "미국", lon: -84.39, tz: "America/New_York" },
  { id: "boston", name: "보스턴", country: "미국", lon: -71.06, tz: "America/New_York" },
  { id: "chicago", name: "시카고", country: "미국", lon: -87.63, tz: "America/Chicago" },
  { id: "houston", name: "휴스턴", country: "미국", lon: -95.37, tz: "America/Chicago" },
  { id: "dallas", name: "댈러스", country: "미국", lon: -96.8, tz: "America/Chicago" },
  { id: "denver", name: "덴버", country: "미국", lon: -104.99, tz: "America/Denver" },
  { id: "losangeles", name: "로스앤젤레스", country: "미국", lon: -118.24, tz: "America/Los_Angeles" },
  { id: "sanfrancisco", name: "샌프란시스코", country: "미국", lon: -122.42, tz: "America/Los_Angeles" },
  { id: "seattle", name: "시애틀", country: "미국", lon: -122.33, tz: "America/Los_Angeles" },
  { id: "honolulu", name: "호놀룰루", country: "미국", lon: -157.86, tz: "Pacific/Honolulu" },
  { id: "toronto", name: "토론토", country: "캐나다", lon: -79.38, tz: "America/Toronto" },
  { id: "vancouver", name: "밴쿠버", country: "캐나다", lon: -123.12, tz: "America/Vancouver" },
  { id: "mexicocity", name: "멕시코시티", country: "멕시코", lon: -99.13, tz: "America/Mexico_City" },
  { id: "saopaulo", name: "상파울루", country: "브라질", lon: -46.63, tz: "America/Sao_Paulo" },
  { id: "buenosaires", name: "부에노스아이레스", country: "아르헨티나", lon: -58.38, tz: "America/Argentina/Buenos_Aires" },
  { id: "london", name: "런던", country: "영국", lon: -0.13, tz: "Europe/London" },
  { id: "paris", name: "파리", country: "프랑스", lon: 2.35, tz: "Europe/Paris" },
  { id: "berlin", name: "베를린", country: "독일", lon: 13.4, tz: "Europe/Berlin" },
  { id: "frankfurt", name: "프랑크푸르트", country: "독일", lon: 8.68, tz: "Europe/Berlin" },
  { id: "madrid", name: "마드리드", country: "스페인", lon: -3.7, tz: "Europe/Madrid" },
  { id: "rome", name: "로마", country: "이탈리아", lon: 12.5, tz: "Europe/Rome" },
  { id: "moscow", name: "모스크바", country: "러시아", lon: 37.62, tz: "Europe/Moscow" },
  { id: "istanbul", name: "이스탄불", country: "튀르키예", lon: 28.98, tz: "Europe/Istanbul" },
  { id: "dubai", name: "두바이", country: "아랍에미리트", lon: 55.27, tz: "Asia/Dubai" },
  { id: "almaty", name: "알마티", country: "카자흐스탄", lon: 76.95, tz: "Asia/Almaty" },
  { id: "tashkent", name: "타슈켄트", country: "우즈베키스탄", lon: 69.24, tz: "Asia/Tashkent" },
  { id: "delhi", name: "뉴델리", country: "인도", lon: 77.21, tz: "Asia/Kolkata" },
  { id: "bangkok", name: "방콕", country: "태국", lon: 100.5, tz: "Asia/Bangkok" },
  { id: "hanoi", name: "하노이", country: "베트남", lon: 105.85, tz: "Asia/Bangkok" },
  { id: "hochiminh", name: "호찌민", country: "베트남", lon: 106.7, tz: "Asia/Ho_Chi_Minh" },
  { id: "singapore", name: "싱가포르", country: "싱가포르", lon: 103.85, tz: "Asia/Singapore" },
  { id: "kualalumpur", name: "쿠알라룸푸르", country: "말레이시아", lon: 101.69, tz: "Asia/Kuala_Lumpur" },
  { id: "jakarta", name: "자카르타", country: "인도네시아", lon: 106.85, tz: "Asia/Jakarta" },
  { id: "manila", name: "마닐라", country: "필리핀", lon: 120.98, tz: "Asia/Manila" },
  { id: "hongkong", name: "홍콩", country: "중국", lon: 114.17, tz: "Asia/Hong_Kong" },
  { id: "beijing", name: "베이징", country: "중국", lon: 116.41, tz: "Asia/Shanghai" },
  { id: "shanghai", name: "상하이", country: "중국", lon: 121.47, tz: "Asia/Shanghai" },
  { id: "qingdao", name: "칭다오", country: "중국", lon: 120.38, tz: "Asia/Shanghai" },
  { id: "taipei", name: "타이베이", country: "대만", lon: 121.56, tz: "Asia/Taipei" },
  { id: "tokyo", name: "도쿄", country: "일본", lon: 139.69, tz: "Asia/Tokyo" },
  { id: "osaka", name: "오사카", country: "일본", lon: 135.5, tz: "Asia/Tokyo" },
  { id: "fukuoka", name: "후쿠오카", country: "일본", lon: 130.4, tz: "Asia/Tokyo" },
  { id: "sapporo", name: "삿포로", country: "일본", lon: 141.35, tz: "Asia/Tokyo" },
  { id: "pyongyang", name: "평양", country: "북한", lon: 125.75, tz: "Asia/Pyongyang" },
  { id: "sydney", name: "시드니", country: "호주", lon: 151.21, tz: "Australia/Sydney" },
  { id: "melbourne", name: "멜버른", country: "호주", lon: 144.96, tz: "Australia/Melbourne" },
  { id: "auckland", name: "오클랜드", country: "뉴질랜드", lon: 174.76, tz: "Pacific/Auckland" },
  { id: "cairo", name: "카이로", country: "이집트", lon: 31.24, tz: "Africa/Cairo" },
  { id: "johannesburg", name: "요하네스버그", country: "남아프리카공화국", lon: 28.05, tz: "Africa/Johannesburg" },
  { id: "unknown", name: "모름", lon: 127.5 },
  { id: "abroad", name: "목록에 없는 해외 도시", lon: 0 },
];

const dtf = new Map<string, Intl.DateTimeFormat>();
/** 어떤 순간(UTC ms)의 시간대 오프셋(분). 과거 표준시 변경과 서머타임은 IANA 시간대 자료를 따른다 */
function offsetAt(tz: string, utc: number): number {
  let f = dtf.get(tz);
  if (!f) {
    f = new Intl.DateTimeFormat("en-US", {
      timeZone: tz, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric",
    });
    dtf.set(tz, f);
  }
  const p = Object.fromEntries(f.formatToParts(utc).map((x) => [x.type, +x.value]));
  return (Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - utc) / 60000;
}

/**
 * 현지 시계 시각 → 그때의 UTC 오프셋(분).
 * 서머타임이 끝나며 같은 시각이 두 번 오면 앞선 쪽을, 시작하며 건너뛴 시각이면 바뀌기 전 오프셋을 쓴다.
 */
export function wallOffset(tz: string, wall: number): { offset: number; kind: "normal" | "repeated" | "skipped" } {
  const before = offsetAt(tz, wall - 864e5);
  const after = offsetAt(tz, wall + 864e5);
  const valid = [before, after].filter((o) => offsetAt(tz, wall - o * 60000) === o);
  if (!valid.length) return { offset: before, kind: "skipped" };
  return { offset: valid[0], kind: before !== after && valid.length === 2 ? "repeated" : "normal" };
}

export interface Pillar {
  stem: Stem;
  branch: Branch;
}

export interface Chart {
  year: Pillar;
  month: Pillar;
  day: Pillar;
  hour: Pillar | null;
  /** 실제로 계산에 쓴 양력 날짜/시각(현지 시계 기준) */
  solarDate: { y: number; m: number; d: number };
  /** 경도 보정된 지방평균시 (시주 계산 기준) */
  lmt: { h: number; mi: number } | null;
  /** 지방평균시를 UTC처럼 읽는 ms 값 (시간을 모르면 정오 가정) */
  lmtMs: number;
  correctionMin: number | null;
  /** 출생 순간(UTC ms). 시간을 모르면 현지 정오로 가정한 값 */
  utc: number;
  /** 출생 앞뒤의 절(節) 절입 순간(UTC ms) */
  jie: { prev: { name: string; utc: number }; next: { name: string; utc: number } };
  /** 시간을 몰라 하루 안에서 갈릴 수 있는 기둥의 후보. 하나로 정해지면 비어 있다 */
  candidates: { year?: Pillar[]; month?: Pillar[]; day?: Pillar[] };
  notes: string[];
}

const toPillar = (gz: string): Pillar => ({ stem: gz[0] as Stem, branch: gz[1] as Branch });

/** 음력(윤달 포함) → 양력. 한국천문연구원 기준 음력표(1000~2050년). 존재하지 않는 날짜면 null */
export function lunarToSolar(y: number, m: number, d: number, leap: boolean) {
  const c = new KoreanLunarCalendar();
  if (!c.setLunarDate(y, m, d, leap)) return null;
  const s = c.getSolarCalendar();
  return { y: s.year, m: s.month, d: s.day };
}

const MIN = 60000;
/** UTC ms를 오프셋(분)만큼 옮긴 시계로 읽어 라이브러리 날짜로 만든다 */
function solarAt(utc: number, offsetMin: number) {
  const t = new Date(utc + offsetMin * MIN);
  return Solar.fromYmdHms(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate(), t.getUTCHours(), t.getUTCMinutes(), t.getUTCSeconds());
}
/** 라이브러리의 절입 시각은 베이징 시(UTC+8) 기준 */
const CST = 480;
const cstToUtc = (s: Solar) => Date.UTC(s.getYear(), s.getMonth() - 1, s.getDay(), s.getHour(), s.getMinute(), s.getSecond()) - CST * MIN;

/** 어떤 순간의 앞뒤 절(節) */
export function jieAround(utc: number): Chart["jie"] {
  const l = solarAt(utc, CST).getLunar();
  const [p, n] = [l.getPrevJie(), l.getNextJie()];
  return { prev: { name: p.getName(), utc: cstToUtc(p.getSolar()) }, next: { name: n.getName(), utc: cstToUtc(n.getSolar()) } };
}

/** 어떤 순간·경도의 네 기둥. 연·월주는 절입 순간, 일·시주는 지방평균시(UTC + 경도×4분)로 정한다 */
function pillarsAt(utc: number, lon: number, jasi: JasiRule) {
  const ym = solarAt(utc, CST).getLunar().getEightChar();
  const dh = solarAt(utc, lon * 4).getLunar().getEightChar();
  dh.setSect(jasi === "split" ? 1 : 2);
  return { year: toPillar(ym.getYear()), month: toPillar(ym.getMonth()), day: toPillar(dh.getDay()), hour: toPillar(dh.getTime()) };
}

export const pillarKo = (p: Pillar) => `${STEM_KO[p.stem]}${BRANCH_KO[p.branch]}(${p.stem}${p.branch})`;
const fmtOffset = (min: number) => {
  const a = Math.round(Math.abs(min));
  return `UTC${min < 0 ? "−" : "+"}${Math.floor(a / 60)}${a % 60 ? `:${String(a % 60).padStart(2, "0")}` : ""}`;
};

/** 사주팔자 계산. 학파별로 갈리는 기준은 docs/CALCULATION.md에 정리 */
export function computeChart(input: BirthInput, jasi: JasiRule = "split"): Chart | null {
  const notes: string[] = [];
  let date = { y: input.year, m: input.month, d: input.day };
  if (input.calendar === "lunar") {
    const s = lunarToSolar(input.year, input.month, input.day, input.leapMonth);
    if (!s) return null;
    date = s;
    notes.push(`음력 날짜는 한국 음력표로 변환했어요. 양력으로 ${s.y}년 ${s.m}월 ${s.d}일이에요.`);
  } else {
    const check = new Date(Date.UTC(date.y, date.m - 1, date.d));
    if (check.getUTCMonth() !== date.m - 1 || check.getUTCDate() !== date.d) return null;
  }
  if (date.y < 1900 || date.y > 2100) return null;
  // 시각을 입력 중이거나 범위를 벗어나면 계산하지 않는다
  if (input.hour !== null && (input.hour < 0 || input.hour > 23 || input.minute === null || input.minute < 0 || input.minute > 59)) return null;

  const region = REGIONS.find((r) => r.id === input.regionId) ?? REGIONS[0];
  const known = input.hour !== null;
  const isSijin = known && input.timeMode === "sijin";
  const midnight = Date.UTC(date.y, date.m - 1, date.d);
  const wall = midnight + ((input.hour ?? 12) * 60 + (input.minute ?? 0)) * MIN;

  const manual = region.id === "abroad";
  const manualOffset = input.utcOffsetMin ?? 540;
  const zone = manual ? { offset: manualOffset, kind: "normal" as const } : wallOffset(region.tz ?? "Asia/Seoul", wall);
  const { offset } = zone;
  const lon = manual ? manualOffset / 4 : region.lon; // 도시를 모르면 표준 자오선 가정
  if (manual) notes.push("고른 UTC 시차를 그대로 쓰고, 경도는 그 시간대의 표준 자오선으로 가정했어요. 서머타임 중이었다면 한 시간 더한 시차를 골라 주세요.");
  else {
    if (region.id === "unknown") notes.push("출생지를 몰라 한반도 중부(동경 127.5°) 기준으로 시주를 계산했어요. 실제 출생지와 최대 10분 안팎 차이가 날 수 있어요.");
    if (region.tz || offset !== 540) notes.push(`출생 당시 현지 시계는 ${fmtOffset(offset)}였고(표준시 변경·서머타임 포함), 이를 반영했어요.`);
    if (known && !isSijin && zone.kind === "repeated") notes.push("서머타임이 끝나 같은 시각이 두 번 있던 때예요. 앞선 시각으로 계산했어요.");
    if (known && !isSijin && zone.kind === "skipped") notes.push("서머타임이 시작되며 시계가 건너뛴 시각이에요. 출생 기록을 다시 확인해 주세요.");
  }

  // 시진으로 골랐으면 시계가 아니라 그 시진 한가운데(지방시)다. 서머타임이나 옛 표준시에도 고른 시진이 바뀌지 않는다
  const utc = isSijin ? midnight + input.hour! * 60 * MIN - lon * 4 * MIN : wall - offset * MIN;
  const p = pillarsAt(utc, lon, jasi);
  const jie = jieAround(utc);
  const lmt = new Date(utc + lon * 4 * MIN);

  const candidates: Chart["candidates"] = {};
  if (!known) {
    notes.push("출생 시간을 모르면 시주 없이 세 기둥으로 해석해요. 성향과 오행 균형의 약 1/4이 비어 있는 셈입니다.");
    // 하루 전체(10분 간격)를 훑어 시각에 따라 달라지는 기둥을 찾는다
    const seen = { year: new Map<string, Pillar>(), month: new Map<string, Pillar>(), day: new Map<string, Pillar>() };
    for (let m = 0; m < 1440; m += 10) {
      const w = midnight + m * MIN;
      const o = manual ? offset : wallOffset(region.tz ?? "Asia/Seoul", w).offset;
      const q = pillarsAt(w - o * MIN, lon, jasi);
      for (const k of ["year", "month", "day"] as const) seen[k].set(q[k].stem + q[k].branch, q[k]);
    }
    const KO = { year: "연주", month: "월주", day: "일주" };
    for (const k of ["year", "month", "day"] as const) {
      if (seen[k].size < 2) continue;
      candidates[k] = [...seen[k].values()];
      notes.push(
        k === "day"
          ? `밤늦게 태어났다면 자시 기준으로 일주가 ${candidates[k].map(pillarKo).join(" 또는 ")}일 수 있어요. 화면은 정오 기준인 ${pillarKo(p[k])}입니다.`
          : `절기가 바뀌는 날에 태어나 ${KO[k]}가 시각에 따라 ${candidates[k].map(pillarKo).join(" 또는 ")}일 수 있어요. 화면은 정오 기준인 ${pillarKo(p[k])}입니다.`,
      );
    }
  } else {
    if (Math.min(utc - jie.prev.utc, jie.next.utc - utc) < 2 * MIN) notes.push("절기가 바뀌는 순간과 2분 안쪽이라, 출생 시각이 조금만 달라도 월주(입춘이면 연주도)가 바뀔 수 있어요.");
    if (isSijin && input.hour === 0) notes.push("자시를 시간대로 골라 그날 새벽으로 계산했어요. 그날 밤 11시 반부터 자정 사이에 태어났다면 일주가 달라지니 정확한 시각을 입력해 주세요.");
    if (lmt.getUTCHours() === 23) {
      const other = pillarsAt(utc, lon, jasi === "split" ? "unified" : "split").day;
      notes.push(`밤 11시~자정(지방시) 출생이라 자시 기준에 따라 일주가 달라져요. 여기서 쓰는 일주는 ${pillarKo(p.day)}, 다른 학파의 일주는 ${pillarKo(other)}입니다.`);
    }
  }

  return {
    ...p,
    hour: known ? p.hour : null,
    solarDate: date,
    lmt: known ? { h: lmt.getUTCHours(), mi: lmt.getUTCMinutes() } : null,
    lmtMs: lmt.getTime(),
    correctionMin: known && !isSijin ? Math.round(lon * 4 - offset) : null,
    utc,
    jie,
    candidates,
    notes,
  };
}

/** 특정 날짜(현지 달력)의 일진 */
export function dayPillarOf(y: number, m: number, d: number): Pillar {
  return toPillar(Solar.fromYmd(y, m, d).getLunar().getDayInGanZhi());
}
/** 특정 날짜의 한국 정오(베이징 11시) 기준 월운(절기 월) */
export function monthPillarOf(y: number, m: number, d: number): Pillar {
  return toPillar(Solar.fromYmdHms(y, m, d, 11, 0, 0).getLunar().getEightChar().getMonth());
}

/** 그날 한국 시계가 지금(UTC+9)보다 몇 분 빨랐는지. 서머타임은 60, 1954~61년 옛 표준시는 -30 */
export function koreanClockShift(b: BirthInput): number {
  const d = b.calendar === "lunar" ? lunarToSolar(b.year, b.month, b.day, b.leapMonth) : { y: b.year, m: b.month, d: b.day };
  return d ? wallOffset("Asia/Seoul", Date.UTC(d.y, d.m - 1, d.d, 12)).offset - 540 : 0;
}
