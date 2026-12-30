"use client";
import { useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ELEMENT_INFO, stemElement } from "@/lib/saju/constants";
import { monthPillarOf } from "@/lib/saju/calc";
import { computeDaily } from "@/lib/fortune/daily";
import { SOCK_PATTERN_KO } from "@/lib/fortune/items";
import { dayFlow, monthFlow, weekFlow, yearFlow } from "@/lib/fortune/flow";
import { pillarLabel, yearLuck } from "@/lib/saju/detail";
import { haptic, profileKey, useChart } from "@/lib/hooks";
import { setState, useAppState, type DayRecord, type Mood, type Sticker } from "@/lib/store";
import { FlowSection, flowCss } from "../Flow";
import { CharacterSlot, Swatch, ElGlyph } from "../Slots3D";
import { LifeSection, lifeCss } from "../Life";
import { luckCss } from "../Luck";
import { useZiwei } from "../Ziwei";
import { IconChevron } from "../icons";
import { TimeRibbon, wash, type Tick } from "../TimeRibbon";

const WEEK = ["일", "월", "화", "수", "목", "금", "토"];
const iso = (y: number, m: number, d: number) => `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;

export const MOODS: { id: Mood; label: string; path: string }[] = [
  { id: "sunny", label: "맑음", path: "M12 8a4 4 0 1 1 0 8 4 4 0 0 1 0-8zM12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4" },
  { id: "breeze", label: "산들", path: "M3 9h11a3 3 0 1 0-3-3M3 15h15a3 3 0 1 1-3 3M3 12h8" },
  { id: "cloud", label: "흐림", path: "M7 18h10a4 4 0 0 0 .5-8 6 6 0 0 0-11.4 1.5A3.3 3.3 0 0 0 7 18z" },
  { id: "rain", label: "비", path: "M7 14h10a4 4 0 0 0 .5-8 6 6 0 0 0-11.4 1.5A3.3 3.3 0 0 0 7 14zM8 17l-1 3M12 17l-1 3M16 17l-1 3" },
  { id: "storm", label: "천둥", path: "M7 14h10a4 4 0 0 0 .5-8 6 6 0 0 0-11.4 1.5A3.3 3.3 0 0 0 7 14zM12.5 15l-2 3.5h3l-2 3.5" },
];
const MoodIcon = ({ m, size = 18 }: { m: Mood; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d={MOODS.find((x) => x.id === m)!.path} />
  </svg>
);

export function StickerArt({ s, size = 22 }: { s: Sticker; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      {s === "star" && <path d="M12 2.8l2.6 5.6 6.1.7-4.5 4.2 1.2 6-5.4-3.1-5.4 3.1 1.2-6-4.5-4.2 6.1-.7z" fill="#e9b949" stroke="#b3862a" strokeWidth="1" strokeLinejoin="round" />}
      {s === "clover" && (
        <g fill="#7fae6a" stroke="#4f7a3f" strokeWidth="0.8">
          <circle cx="9" cy="8.5" r="3.6" />
          <circle cx="15" cy="8.5" r="3.6" />
          <circle cx="9" cy="14" r="3.6" />
          <circle cx="15" cy="14" r="3.6" />
          <path d="M12 12l3 9" fill="none" strokeWidth="1.4" strokeLinecap="round" />
        </g>
      )}
      {s === "heart" && <path d="M12 20s-7.5-4.6-7.5-10a4.2 4.2 0 0 1 7.5-2.6A4.2 4.2 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z" fill="#e28a7f" stroke="#b25a50" strokeWidth="1" />}
      {s === "ribbon" && (
        <g fill="#8fa3d8" stroke="#5a6fa8" strokeWidth="0.9" strokeLinejoin="round">
          <path d="M12 11C9 6 4 7 4.5 10.5 5 13 9 13 12 11z" />
          <path d="M12 11c3-5 8-4 7.5-.5C19 13 15 13 12 11z" />
          <path d="M11 12l-3 8 2.5-1 1.5 2 .5-9zM13 12l3 8-2.5-1-1.5 2-.5-9z" />
        </g>
      )}
    </svg>
  );
}
const STICKERS: { id: Sticker; label: string }[] = [
  { id: "star", label: "별" },
  { id: "clover", label: "네잎클로버" },
  { id: "heart", label: "하트" },
  { id: "ribbon", label: "리본" },
];

const SCALES = [
  { v: "life", l: "대운" },
  { v: "year", l: "해" },
  { v: "month", l: "달" },
  { v: "week", l: "주" },
  { v: "day", l: "날" },
] as const;
type Scale = (typeof SCALES)[number]["v"];
/** 띠와 달력에 까는 물감. 오행 색을 흰 물에 푼 정도로 낮춘다 */
const parse = (k: string) => k.split("-").map(Number) as [number, number, number];
const move = (k: string, n: number) => {
  const [y, m, d] = parse(k);
  const t = new Date(y, m - 1, d + n);
  return iso(t.getFullYear(), t.getMonth() + 1, t.getDate());
};

/** 흐름: 대운에서 하루까지 같은 날짜를 붙들고 멀어지거나 가까워진다 */
export default function FlowScreen({ today, initial }: { today: string; initial?: string }) {
  const c = useChart();
  const days = useAppState((s) => s.days);
  const [scale, setScale] = useState<Scale>(SCALES.find((x) => x.v === initial)?.v ?? "month");
  const [sel, setSel] = useState(today);
  /** 달력에서 펼친 날 */
  const [open, setOpen] = useState<string | null>(today);
  /** 1: 가까이, -1: 멀리, 0: 같은 거리에서 옆으로 */
  const [zoom, setZoom] = useState<{ z: number; dx: number; ox: number; oy: number }>({ z: 0, dx: 0, ox: 50, oy: 20 });
  const [y, m, d] = parse(sel);
  const stage = useRef<HTMLDivElement>(null);

  /** 누른 자리를 중심으로 다가간다 */
  const to = (next: Scale, day = sel, e?: React.MouseEvent) => {
    haptic(6);
    const i = (v: Scale) => SCALES.findIndex((x) => x.v === v);
    const r = stage.current?.getBoundingClientRect();
    const at = e && r ? { ox: ((e.clientX - r.left) / r.width) * 100, oy: Math.max(0, e.clientY - r.top) } : { ox: 50, oy: 160 };
    setZoom({ z: Math.sign(i(next) - i(scale)), dx: 0, ...at });
    setScale(next);
    setSel(day);
    if (next === "month") setOpen(null);
    if (e) window.scrollTo({ top: 0 });
  };
  const shift = (n: number) => {
    haptic(6);
    setZoom((z) => ({ ...z, z: 0, dx: n }));
    if (scale === "day") return setSel(move(sel, n));
    if (scale === "week") return setSel(move(sel, n * 7));
    const first = scale === "month" ? new Date(y, m - 1 + n, 1) : new Date(y + n, m - 1, 1);
    const [fy, fm] = [first.getFullYear(), first.getMonth() + 1];
    const k = iso(fy, fm, Math.min(d, new Date(fy, fm, 0).getDate()));
    setSel(k);
    setOpen(k);
  };
  const goToday = () => {
    setZoom((z) => ({ ...z, z: 0, dx: sel > today ? -1 : 1 }));
    setSel(today);
    setOpen(today);
  };

  const monday = move(sel, -((new Date(y, m - 1, d).getDay() + 6) % 7));
  // 보이는 날들만 계산한다. 해는 열두 달의 색까지
  const shown = useMemo(() => {
    const out: Record<string, ReturnType<typeof computeDaily>> = {};
    if (!c || scale === "life") return out;
    const keys =
      scale === "day"
        ? [sel]
        : scale === "week"
          ? Array.from({ length: 7 }, (_, i) => move(monday, i))
          : (scale === "month" ? [m] : Array.from({ length: 12 }, (_, i) => i + 1)).flatMap((mm) => Array.from({ length: new Date(y, mm, 0).getDate() }, (_, i) => iso(y, mm, i + 1)));
    for (const k of keys) out[k] = computeDaily(c.chart, profileKey(c.profile), ...parse(k), c.analysis);
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps -- sel은 하루일 때만 쓴다
  }, [c, scale, y, scale === "year" ? 0 : m, scale === "day" ? sel : scale === "week" ? monday : ""]);

  const view = useMemo(() => {
    if (!c || scale === "life") return null;
    const [y, m, d] = parse(sel);
    const flow =
      scale === "day" ? dayFlow(c.chart, c.analysis, { y, m, d }) : scale === "week" ? weekFlow(c.chart, { y, m, d }) : scale === "month" ? monthFlow(c.chart, y, m) : yearFlow(c.chart, y);
    return [{ id: scale, label: "", flow }];
  }, [c, scale, sel]);

  // 시간 띠: 고른 때를 중심으로 앞뒤를 미리 펼쳐 두고, 끝에 가까워지면 중심을 옮긴다
  const mondayOf = (k: string) => move(k, -((new Date(`${k}T00:00:00`).getDay() + 6) % 7));
  const unit = scale === "year" ? `${y}` : scale === "month" ? sel.slice(0, 7) : scale === "week" ? monday : sel;
  const span = scale === "day" ? 45 : scale === "week" ? 20 : scale === "month" ? 24 : 30;
  const dist = (a: string) => {
    const [ay, am, ad] = parse(a);
    if (scale === "year") return Math.abs(y - ay);
    if (scale === "month") return Math.abs((y - ay) * 12 + m - am);
    return Math.abs(Date.UTC(y, m - 1, d) - Date.UTC(ay, am - 1, ad)) / 864e5 / (scale === "week" ? 7 : 1);
  };
  const [base, setBase] = useState({ scale, at: today });
  if (base.scale !== scale || dist(base.at) > span - 6) setBase({ scale, at: sel });
  const ticks = useMemo<Tick[]>(() => {
    if (!c || base.scale === "life") return [];
    const [by, bm] = parse(base.at);
    const need = (k: string) => wash(computeDaily(c.chart, profileKey(c.profile), ...parse(k), c.analysis).need);
    return Array.from({ length: span * 2 + 1 }, (_, i) => i - span).map((n) => {
      if (base.scale === "year") return { key: `${by + n}`, top: `${pillarLabel(yearLuck(by + n))}년`, main: `${by + n}`, colors: [wash(stemElement(yearLuck(by + n).stem))], now: by + n === parse(today)[0] ? "올해" : undefined };
      if (base.scale === "month") {
        const t = new Date(by, bm - 1 + n, 15);
        const [ty, tm] = [t.getFullYear(), t.getMonth() + 1];
        const p = monthPillarOf(ty, tm, 15);
        return { key: iso(ty, tm, 1).slice(0, 7), top: tm === 1 ? `${ty}년` : `${pillarLabel(p)}월`, main: `${tm}월`, colors: [wash(stemElement(p.stem))], now: iso(ty, tm, 1).slice(0, 7) === today.slice(0, 7) ? "이번 달" : undefined };
      }
      if (base.scale === "week") {
        const k = move(mondayOf(base.at), n * 7);
        return { key: k, top: `${parse(k)[1]}월`, main: `${parse(k)[2]}~${parse(move(k, 6))[2]}`, colors: Array.from({ length: 7 }, (_, i) => need(move(k, i))), now: k === mondayOf(today) ? "이번 주" : undefined };
      }
      const k = move(base.at, n);
      return { key: k, top: parse(k)[2] === 1 ? `${parse(k)[1]}월` : WEEK[new Date(`${k}T00:00:00`).getDay()], main: `${parse(k)[2]}`, colors: [need(k)], now: k === today ? "오늘" : undefined };
    });
  }, [c, base, span, today]);
  const pickTick = (k: string) => {
    if (k === unit) return;
    setZoom((z) => ({ ...z, z: 0, dx: k > unit ? 1 : -1 }));
    const last = (yy: number, mm: number) => Math.min(d, new Date(yy, mm, 0).getDate());
    if (scale === "year") setSel(iso(Number(k), m, last(Number(k), m)));
    else if (scale === "month") {
      const [yy, mm] = k.split("-").map(Number);
      const now = k === today.slice(0, 7);
      setSel(now ? today : iso(yy, mm, last(yy, mm)));
      setOpen(now ? today : iso(yy, mm, last(yy, mm)));
    } else if (scale === "week") setSel(k === mondayOf(today) ? today : k);
    else setSel(k);
  };
  const ziwei = useZiwei(scale === "life" ? c?.chart : undefined, c?.profile.gender);
  if (!c) return null;

  const title = scale === "life" ? "대운" : scale === "year" ? `${y}년` : scale === "month" ? `${m}월` : scale === "week" ? `${parse(monday)[1]}월 ${parse(monday)[2]}일 주` : `${m}월 ${d}일`;
  const sub = scale === "life" ? "10년씩 흐르는 큰 물결" : scale === "year" ? `${pillarLabel(yearLuck(y))}년, 입춘부터` : scale === "day" ? `${y}년 ${WEEK[new Date(y, m - 1, d).getDay()]}요일` : `${y}년`;
  const isNow = scale === "life" || (scale === "year" ? y === parse(today)[0] : scale === "month" ? sel.slice(0, 7) === today.slice(0, 7) : scale === "week" ? monday === move(today, -((new Date(`${today}T00:00:00`).getDay() + 6) % 7)) : sel === today);

  const monthRows = (yy: number, mm: number) => {
    const cells: (string | null)[] = [...Array(new Date(yy, mm - 1, 1).getDay()).fill(null), ...Array.from({ length: new Date(yy, mm, 0).getDate() }, (_, i) => iso(yy, mm, i + 1))];
    return Array.from({ length: Math.ceil(cells.length / 7) }, (_, i) => cells.slice(i * 7, i * 7 + 7));
  };

  return (
    <div className="screen flowscreen">
      <style>{css + flowCss + luckCss + lifeCss}</style>
      <header className="fw-head">
        <h1>
          {title}
          {sub && <span>{sub}</span>}
        </h1>
        <div className="fw-ctrl">
          {!isNow && (
            <button className="btn-text" onClick={goToday}>
              오늘로
            </button>
          )}
          {scale !== "life" && (
            <>
              <button className="icon-btn" onClick={() => shift(-1)} aria-label="이전">
                <IconChevron dir="left" />
              </button>
              <button className="icon-btn" onClick={() => shift(1)} aria-label="다음">
                <IconChevron dir="right" />
              </button>
            </>
          )}
        </div>
      </header>
      <div className="picks fw-scale" role="group" aria-label="보는 거리">
        {SCALES.map((x) => (
          <button key={x.v} aria-pressed={scale === x.v} onClick={() => to(x.v)}>
            {x.l}
          </button>
        ))}
      </div>
      {scale !== "life" && ticks.length > 0 && <TimeRibbon width={scale === "week" ? 92 : scale === "year" ? 82 : scale === "month" ? 70 : 60} ticks={ticks} sel={unit} onSel={pickTick} label="시간 띠. 옆으로 밀어 고르기" />}
      {scale === "day" && shown[sel] && <CharacterSlot element={shown[sel].need} word={shown[sel].keyword} className="day-3d" />}

      <div ref={stage} className="fw-stage">
        <AnimatePresence mode="popLayout" initial={false} custom={zoom}>
          <motion.div
            key={scale === "life" ? "life" : scale === "year" ? `y${y}` : scale === "month" ? `m${y}-${m}` : scale === "week" ? `w${monday}` : `d${sel}`}
            className="fw-view"
            custom={zoom}
            variants={{
              in: (z: typeof zoom) => (z.z ? { opacity: 0, scale: z.z > 0 ? 0.86 : 1.14, x: 0 } : { opacity: 0, x: z.dx * 60, scale: 1 }),
              on: { opacity: 1, scale: 1, x: 0 },
              out: (z: typeof zoom) => (z.z ? { opacity: 0, scale: z.z > 0 ? 1.18 : 0.88, transition: { duration: 0.16 } } : { opacity: 0, x: z.dx * -60, transition: { duration: 0.14 } }),
            }}
            initial="in"
            animate="on"
            exit="out"
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            style={{ originX: zoom.ox / 100, originY: `${zoom.oy}px`, touchAction: scale === "life" ? undefined : "pan-y" }}
            onPanEnd={(_, i) => {
              if (scale === "life" || Math.abs(i.offset.x) < 60 || Math.abs(i.offset.x) < Math.abs(i.offset.y) * 1.6) return;
              shift(i.offset.x < 0 ? 1 : -1);
            }}
          >
            {scale === "life" && <LifeSection chart={c.chart} profile={c.profile} result={ziwei} mine onYear={(yy, e) => to("year", iso(yy, yy === parse(today)[0] ? parse(today)[1] : 1, 1), e)} />}

            {scale === "year" && (
              <div className="fw-year">
                {Array.from({ length: 12 }, (_, i) => i + 1).map((mm) => (
                  <button key={mm} onClick={(e) => to("month", iso(y, mm, 1), e)} data-now={iso(y, mm, 1).slice(0, 7) === today.slice(0, 7)} aria-label={`${mm}월 보기`}>
                    <b>{mm}월</b>
                    <svg viewBox="0 0 70 60" aria-hidden>
                      {monthRows(y, mm).map((row, r) => row.map((k, i) => k && <circle key={k} cx={5 + i * 10} cy={5 + r * 10} r={k === today ? 4.6 : 3.4} fill={shown[k] ? wash(shown[k].need) : "#ddd"} />))}
                    </svg>
                  </button>
                ))}
              </div>
            )}

            {scale === "month" && (
              <div className="fw-month">
                <div className="cal-week" aria-hidden>
                  {WEEK.map((w) => (
                    <span key={w}>{w}</span>
                  ))}
                </div>
                {monthRows(y, m).map((row, r) => {
                  const o = open && row.includes(open) ? open : null;
                  const f = o ? shown[o] : null;
                  return (
                    <div key={r}>
                      <div className="cal-row">
                        {Array.from({ length: 7 }, (_, i) => row[i] ?? null).map((k, i) => {
                          if (!k) return <span key={i} />;
                          const g = shown[k];
                          const rc = days[k];
                          return (
                            <button
                              key={k}
                              className="cal-day"
                              data-today={k === today}
                              data-sel={k === sel}
                              aria-expanded={open === k}
                              aria-label={`${m}월 ${parse(k)[2]}일${g ? `, ${ELEMENT_INFO[g.need].ko}의 날, ${g.keyword}` : ""}${rc?.sticker ? ", 스티커" : ""}`}
                              onClick={() => {
                                haptic(5);
                                setSel(k);
                                setOpen(open === k ? null : k);
                              }}
                            >
                              <span className="cal-n">{parse(k)[2]}</span>
                              {g && <ElGlyph el={g.need} size={15} />}
                              {rc?.sticker && (
                                <span className="cal-sticker">
                                  <StickerArt s={rc.sticker} size={14} />
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                      <AnimatePresence initial={false}>
                        {o && f && (
                          <motion.div key="fold" className="cal-fold" initial={{ height: 0 }} animate={{ height: "auto" }} exit={{ height: 0 }} transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}>
                            <div className="cal-open" data-el={f.need}>
                              <p className="cal-kw">{f.keyword}</p>
                              <p className="cal-hl">{f.headline}</p>
                              <p className="cal-more">
                                {ELEMENT_INFO[f.need].ko} 기운이 필요한 {f.pillarKo}일, 행운색은 <Swatch c={f.colors[0].swatch.hex} size={12} /> {f.colors[0].swatch.name}
                              </p>
                              <button className="btn-text" onClick={(e) => to("day", o, e)}>
                                이날 자세히
                              </button>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                })}
                <p className="meta cal-sum">색은 그날 나에게 필요한 오행이에요.</p>
              </div>
            )}

            {scale === "week" && (
              <ul className="fw-week">
                {Array.from({ length: 7 }, (_, i) => move(monday, i)).map((k) => {
                  const f = shown[k];
                  return (
                    f && (
                      <li key={k}>
                        <button data-el={f.need} onClick={(e) => to("day", k, e)} data-today={k === today}>
                          <span className="fw-wd">
                            <b className="num">{parse(k)[2]}</b>
                            {k === today ? "오늘" : WEEK[new Date(`${k}T00:00:00`).getDay()]}
                          </span>
                          <span className="han">{ELEMENT_INFO[f.need].hanja}</span>
                          <span className="fw-ws">
                            <b>{f.keyword}</b>
                            {f.headline}
                          </span>
                        </button>
                      </li>
                    )
                  );
                })}
              </ul>
            )}

            {scale === "day" && shown[sel] && <Day key={sel} f={shown[sel]} sel={sel} today={today} />}

            {view && (
              <div className="fw-flow">
                <FlowSection title="" views={view} />
                {sel > today && <p className="meta">앞으로의 날은 정해진 사건이 아니라 상징적 해석이에요.</p>}
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}

/** 하루 상세와 내 기록 */
function Day({ f: selFortune, sel, today }: { f: ReturnType<typeof computeDaily>; sel: string; today: string }) {
  const rec: DayRecord | undefined = useAppState((s) => s.days)[sel];
  const el = ELEMENT_INFO[selFortune.need];
  const update = (patch: Partial<DayRecord>) => {
    if (!("diary" in patch)) haptic();
    setState((s) => {
      const prev: DayRecord = s.days[sel] ?? {
        openedAt: 0,
        need: selFortune.need,
        pillarKo: selFortune.pillarKo,
        sock: selFortune.items.sock,
        charm: selFortune.charm,
      };
      return { ...s, days: { ...s.days, [sel]: { ...prev, ...patch } } };
    });
  };
  return (
    <div className="day">
      <h2>
        <span className="sr">{selFortune.keyword}. </span>
        {selFortune.headline}
      </h2>
      <dl className="day-list">
        <div>
          <dt>필요한 기운</dt>
          <dd>
            <ElGlyph el={selFortune.need} size={14} /> {el.ko}, {selFortune.pillarKo}일
          </dd>
        </div>
        <div>
          <dt>행운색</dt>
          <dd>
            {selFortune.colors.map((x) => (
              <span key={x.role}>
                <Swatch c={x.swatch.hex} size={14} /> {x.swatch.name}
              </span>
            ))}
          </dd>
        </div>
        <div>
          <dt>하면 좋은 것</dt>
          <dd>{selFortune.dos.join(", ")}</dd>
        </div>
        <div>
          <dt>조심할 것</dt>
          <dd>{selFortune.donts.join(", ")}</dd>
        </div>
        <div>
          <dt>추천 양말</dt>
          <dd>
            {selFortune.items.sock.base.name} {SOCK_PATTERN_KO[selFortune.items.sock.pattern]}
          </dd>
        </div>
      </dl>
          {sel <= today && (
      <div className="my-rec">
        <h3 className="rec-title">내 기록</h3>
        <div className="mood-row" role="group" aria-label="그날 기분">
          {MOODS.map((m) => (
            <button key={m.id} className="mood-btn" aria-pressed={rec?.mood === m.id} onClick={() => update({ mood: rec?.mood === m.id ? undefined : m.id })}>
              <MoodIcon m={m.id} size={20} />
              <span>{m.label}</span>
            </button>
          ))}
        </div>
        <div className="mood-row" role="group" aria-label="스티커" style={{ marginTop: 8 }}>
          {STICKERS.map((st) => (
            <motion.button
              key={st.id}
              className="mood-btn sticker-btn"
              aria-pressed={rec?.sticker === st.id}
              aria-label={st.label}
              whileTap={{ scale: 0.85, rotate: -8 }}
              onClick={() => update({ sticker: rec?.sticker === st.id ? undefined : st.id })}
            >
              <StickerArt s={st.id} size={24} />
            </motion.button>
          ))}
        </div>
        <label className="field" style={{ marginTop: 14 }}>
          <span className="meta">일기</span>
          <textarea className="input diary" rows={3} maxLength={1000} value={rec?.diary ?? ""} placeholder="이날 있었던 일이나 마음을 적어 보세요" onChange={(e) => update({ diary: e.target.value || undefined })} />
        </label>
      </div>
          )}
    </div>
  );
}

const css = `
.fw-head { display: flex; align-items: flex-end; justify-content: space-between; gap: 8px; min-height: 64px; padding-top: 6px; }
.fw-head h1 { margin: 0; font-size: clamp(36px, 11vw, 46px); line-height: 1.05; font-weight: 700; letter-spacing: -0.06em; white-space: nowrap; }
.fw-head h1 span { display: block; min-height: 18px; margin-top: 4px; font-size: 14px; line-height: 18px; font-weight: 400; letter-spacing: 0; color: var(--ink-3); }
.fw-ctrl { display: flex; align-items: center; flex: none; margin-right: -12px; }
.fw-ctrl .btn-text { font-size: 14px; }
.fw-scale { margin-block: 10px 0; }
.fw-stage { margin-top: 14px; }
.fw-stage { position: relative; }
.fw-flow > .section { margin-top: 36px; }
.fw-year { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 22px 18px; }
.fw-year button { min-width: 0; text-align: left; min-height: 44px; transition: transform 160ms var(--ease); }
.fw-year button:active { transform: scale(0.94); }
.fw-year b { display: block; margin-bottom: 6px; font-size: 16px; font-weight: 600; letter-spacing: -0.03em; color: var(--ink-2); }
.fw-year button[data-now="true"] b { color: var(--ink); font-weight: 800; }
.fw-year button[data-now="true"] b::after { content: "지금"; margin-left: 6px; padding: 1px 6px; border-radius: 7px; background: var(--ink); color: #fff; font-size: 11px; letter-spacing: 0; vertical-align: 2px; }
.fw-year svg { display: block; width: 100%; height: auto; }
.cal-week, .cal-row { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); }
.cal-week { font-size: 12px; color: var(--ink-3); text-align: center; }
.cal-week span:first-child { color: #c23368; }
.cal-day { position: relative; min-height: 60px; display: grid; justify-items: center; align-content: center; gap: 4px; transition: transform var(--t-press) var(--ease); }
.cal-day:active { transform: scale(0.9); }
.cal-n { display: grid; place-items: center; min-width: 30px; height: 30px; border-radius: 15px; font-size: 17px; font-weight: 500; font-variant-numeric: tabular-nums; transition: background-color 180ms var(--ease), color 180ms var(--ease); }
/* 오늘은 검은 테두리, 고른 날은 코발트 */
.cal-day[data-today="true"] .cal-n { box-shadow: inset 0 0 0 2px var(--ink); font-weight: 800; }
.cal-day[data-sel="true"] .cal-n { background: var(--cobalt); color: #fff; font-weight: 700; }
.cal-day[data-today="true"][data-sel="true"] .cal-n { box-shadow: 0 0 0 2px #fff, 0 0 0 4px var(--ink); }
.cal-sticker { position: absolute; top: 4px; right: 8%; transform: rotate(12deg); }
.cal-fold { overflow: hidden; margin: 0 calc(var(--gutter) * -1); }
.cal-open { position: relative; margin: 8px 0 12px; padding: 20px var(--gutter) 10px; background: var(--tile-s); }
.cal-kw { margin: 0; font-size: 34px; line-height: 1.12; font-weight: 800; letter-spacing: -0.065em; }
.cal-hl { margin: 6px 0 0; font-size: 17px; line-height: 1.45; font-weight: 500; letter-spacing: -0.03em; }
.cal-more { margin: 8px 0 0; font-size: 14px; color: var(--ink-2); }
.cal-open .btn-text { color: var(--cobalt); font-weight: 700; }
.cal-sum { margin: 10px 0 0; }
.fw-week { list-style: none; margin: 4px calc(var(--gutter) * -1) 0; padding: 0; }
.fw-week button { display: grid; grid-template-columns: 40px 44px 1fr; align-items: center; gap: 12px; width: 100%; min-height: 82px; padding: 0 var(--gutter); background: linear-gradient(90deg, var(--tile-s), #fff 78%); text-align: left; transition: filter var(--t-press) var(--ease); }
.fw-week button:active { filter: brightness(0.97); }
.fw-wd { font-size: 13px; color: var(--ink-2); }
.fw-wd b { display: block; font-size: 25px; line-height: 1.1; font-weight: 700; letter-spacing: -0.05em; color: var(--ink); }
.fw-week button[data-today="true"] .fw-wd { font-weight: 800; color: var(--ink); }
.fw-week button[data-today="true"] { box-shadow: inset 4px 0 0 var(--ink); }
.fw-week .han { font-size: 36px; line-height: 1; color: var(--tile-c); }
.fw-ws { font-size: 14px; line-height: 1.45; color: var(--ink-2); }
.fw-ws b { display: block; font-size: 20px; font-weight: 700; letter-spacing: -0.045em; color: var(--ink); }
.day h2 { margin: 6px 0 18px; text-align: center; font-size: 21px; line-height: 1.4; font-weight: 600; letter-spacing: -0.04em; text-wrap: balance; }
.day-3d { height: clamp(270px, 40dvh, 360px); margin: 0 calc(var(--gutter) * -1); }
.day-list { margin: 8px 0 0; }
.day-list > div { display: grid; grid-template-columns: 92px 1fr; gap: 10px; padding: 13px 0; border-top: 1px solid var(--line); }
.day-list dt { font-size: 14px; line-height: 24px; color: var(--ink-3); }
.day-list dd { margin: 0; display: flex; flex-wrap: wrap; align-items: center; gap: 0 12px; font-size: 16px; line-height: 24px; font-weight: 500; }
.my-rec { margin-top: 20px; padding-top: 24px; border-top: 1px solid var(--ink); }
.diary { width: 100%; font: inherit; font-size: 16px; padding: 14px 16px; line-height: 1.5; resize: vertical; }
.rec-title { margin: 0 0 10px; font-size: 20px; font-weight: 700; letter-spacing: -0.035em; }
.mood-row { display: flex; gap: 2px; }
.mood-btn { flex: 1; min-height: 56px; padding: 6px 4px; border-radius: 14px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px; font-size: 12px; font-weight: 500; color: var(--ink-2); transition: background-color 140ms var(--ease), color 140ms var(--ease); }
.mood-btn[aria-pressed="true"] { background: var(--ink); color: #fff; }
.sticker-btn[aria-pressed="true"] { background: var(--surface-2); }
@media (max-width: 374px) { .fw-head h1 { font-size: 34px; } }
@media (min-width: 900px) {
  .flowscreen { max-width: 760px; }
}
`;
