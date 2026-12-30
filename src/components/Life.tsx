"use client";
import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useToday } from "@/lib/hooks";
import { GROUPS, GROUP_AREA, eventMatch, lifeSpans, lifeYear } from "@/lib/life";
import type { Chart } from "@/lib/saju/calc";
import { branchElement, stemElement } from "@/lib/saju/constants";
import { luckYearOf, pillarLabel } from "@/lib/saju/detail";
import { LIFE_AREAS, setState, useAppState, type LifeArea, type LifeEvent, type Profile } from "@/lib/store";
import { flowAt, type ZiweiResult } from "@/lib/ziwei/chart";
import { PALACE_TEXT } from "@/lib/ziwei/stars";
import { PillarGlyph } from "./Luck";
import { Picker } from "./ProfileForm";
import { Sheet } from "./Sheet";
import { TimeRibbon, ribbonCss, wash, type Tick } from "./TimeRibbon";
import { useEnv } from "./env";

const NONE: LifeEvent[] = [];
const MATCH = (m: boolean | null) => (m === null ? "견줄 기준 없음" : m ? "그해 주제와 같음" : "그해 주제와 다름");

/** 10년 구간과 한 해를 골라 보고, 실제 사건을 적어 견준다 */
export function LifeSection({ chart, profile, result, mine, onYear }: { chart: Chart; profile: Profile; result: ZiweiResult | "error" | null; mine: boolean; onYear?: (y: number, e: React.MouseEvent) => void }) {
  const { go } = useEnv();
  const today = useToday();
  const [ty, tm, td] = today.split("-").map(Number);
  const thisYear = luckYearOf(ty, tm, td);
  const gender = profile.gender;
  const spans = useMemo(() => lifeSpans(chart, gender), [chart, gender]);
  const [year, setYear] = useState(Math.min(Math.max(thisYear, spans[0].fromYear), spans.at(-1)!.toYear));
  const saved = useAppState((s) => s.events);
  const events = mine ? (saved ?? NONE) : NONE;
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState<{ month: number; area: LifeArea; text: string }>({ month: 0, area: "일·학교", text: "" });

  const at = spans.findIndex((s) => year >= s.fromYear && year <= s.toYear);
  const span = spans[at];
  const ticks: Tick[] = spans.map((s) => ({
    key: `${s.fromYear}`,
    top: `${s.fromYear - chart.solarDate.y}세`,
    main: s.pillar ? pillarLabel(s.pillar) : `${s.fromYear}`,
    colors: s.pillar ? [wash(stemElement(s.pillar.stem)), wash(branchElement(s.pillar.branch))] : ["var(--surface-2)"],
    now: thisYear >= s.fromYear && thisYear <= s.toYear ? "지금" : undefined,
  }));
  const pick = (k: string) => setYear(ticks.find((t) => t.key === k)?.now ? thisYear : +k);
  const y = lifeYear(chart, span, year);
  const z = result && result !== "error" && result.kind === "chart" ? result.z : null;
  const flow = z && flowAt(z, year, 7, 1);
  const inYear = events.filter((e) => e.year === year);
  const spanOf = (yr: number) => spans.find((s) => yr >= s.fromYear && yr <= s.toYear);
  const compared = events
    .map((e) => ({ e, m: spanOf(e.year) ? eventMatch(e, lifeYear(chart, spanOf(e.year)!, e.year), gender) : null }))
    .sort((a, b) => a.e.year - b.e.year || (a.e.month ?? 0) - (b.e.month ?? 0));
  const usable = compared.filter((x) => x.m !== null);

  return (
    <section className="section life">
      <TimeRibbon width={86} ticks={ticks} sel={`${span.fromYear}`} onSel={pick} label="10년 띠. 옆으로 밀어 고르기" />
      <div className="lf-span" aria-live="polite">
        {span.pillar && <PillarGlyph p={span.pillar} />}
        <p>
          <b>{span.pillar ? `${pillarLabel(span.pillar)} 대운` : gender === "none" ? "나이 10년" : "대운이 시작되기 전"}</b>
          <span className="num">
            {span.fromYear}~{span.toYear}년, {span.fromYear - chart.solarDate.y}~{span.toYear - chart.solarDate.y}세
          </span>
        </p>
      </div>
      {gender === "none" && (
        <p className="meta" style={{ margin: "0 0 10px" }}>
          성별을 고르지 않아 대운 대신 나이 10년 단위로 나눴어요.
          {mine && (
            <button className="btn-text" onClick={() => go("settings")}>
              설정에서 고르기
            </button>
          )}
        </p>
      )}

      <div className="lf-years" role="group" aria-label="한 해 고르기">
        {Array.from({ length: span.toYear - span.fromYear + 1 }, (_, i) => span.fromYear + i).map((yr) => {
          const n = events.filter((e) => e.year === yr).length;
          return (
            <button key={yr} data-now={yr === thisYear || undefined} aria-pressed={yr === year} onClick={() => setYear(yr)} aria-label={`${yr} ${yr === thisYear ? "올해, " : ""}${yr - chart.solarDate.y}세${n ? `, 기록 ${n}개` : ""}`}>
              <b className="num">{yr}</b>
              <span>{yr === thisYear ? "올해" : `${yr - chart.solarDate.y}세`}</span>
              {n > 0 && <i aria-hidden />}
            </button>
          );
        })}
      </div>

      <AnimatePresence mode="wait" initial={false}>
        <motion.article key={year} className="lf-detail" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.16 }} aria-live="polite">
          <h2>
            {year}년 <span>{pillarLabel(y.pillar)}년, 만 {y.age}세, {y.god}</span>
          </h2>
          <p>{y.good}</p>
          <p className="secondary">{y.care}</p>
          <ul className="lf-areas" aria-label="영역">
            {GROUPS.map((g) => {
              const lv = y.main.includes(g) ? "main" : y.background.includes(g) ? "back" : "rest";
              return (
                <li key={g} data-lv={lv}>
                  <span>{GROUP_AREA[g]}</span>
                  <small>{lv === "main" ? "그해 주제" : lv === "back" ? "10년 배경" : "평소대로"}</small>
                </li>
              );
            })}
          </ul>
          {y.signals.length > 0 && (
            <ul className="lf-sig">
              {y.signals.map((s) => (
                <li key={s.basis}>
                  {s.text} <span className="meta">{s.basis}</span>
                </li>
              ))}
            </ul>
          )}
          {flow && z && (
            <p className="meta" style={{ margin: "10px 0 0" }}>
              자미두수로는 {z.palaces[flow.year].name} 자리({PALACE_TEXT[z.palaces[flow.year].name].about})가 그해의 중심이에요.
            </p>
          )}
          {onYear && (
            <button className="btn-text lf-go" onClick={(e) => onYear(year, e)}>
              {year}년의 열두 달 보기
            </button>
          )}
          {mine && (
            <div className="lf-mine">
              <p className="dd-title">내가 적은 실제 사건</p>
              {inYear.map((e) => (
                <p key={e.id} className="lf-ev">
                  <b>{e.area}</b>
                  <span>
                    {e.text}
                    {e.month && <span className="meta"> {e.month}월</span>}
                  </span>
                  <button className="btn-text" aria-label={`${e.text} 사건 지우기`} onClick={() => setState((s) => ({ ...s, events: s.events?.filter((x) => x.id !== e.id) }))}>
                    지우기
                  </button>
                </p>
              ))}
              {year <= ty && (
                <button
                  className="btn btn-quiet"
                  onClick={() => {
                    setDraft({ month: 0, area: "일·학교", text: "" });
                    setAdding(true);
                  }}
                >
                  {year}년 사건 적기
                </button>
              )}
            </div>
          )}
        </motion.article>
      </AnimatePresence>

      {mine && compared.length > 0 && (
        <div className="lf-cmp">
          <div className="section-head">
            <h2 className="section-title">기록과 견주기</h2>
            {usable.length > 0 && (
              <span className="meta">
                {usable.length}개 중 {usable.filter((x) => x.m).length}개가 같은 주제
              </span>
            )}
          </div>
          <ul>
            {compared.map(({ e, m }) => (
              <li key={e.id}>
                <button onClick={() => setYear(e.year)}>
                  <b className="num">{e.year}</b>
                  <span>
                    {e.text}
                    <small>
                      {e.area} · {MATCH(m)}
                    </small>
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <p className="meta" style={{ margin: "8px 0 0" }}>한 해에 주제가 하나둘씩 잡히므로 우연히 같을 때도 많아요. 맞고 틀림을 증명하지는 않아요.</p>
        </div>
      )}
      <p className="meta" style={{ margin: "14px 0 0" }}>한 해는 입춘(2월 4일 무렵)부터 세요. 앞으로의 해는 정해진 사건이 아니라 준비할 거리를 보는 참고용이에요.</p>

      <Sheet open={adding} onClose={() => setAdding(false)} title={`${year}년에 있었던 일`}>
        <form
          className="lf-form"
          onSubmit={(ev) => {
            ev.preventDefault();
            const e: LifeEvent = { id: `${Date.now()}`, year, month: draft.month || null, area: draft.area, text: draft.text.trim() };
            setState((s) => ({ ...s, events: [...(s.events ?? []), e] }));
            setAdding(false);
          }}
        >
          <label className="field">
            <span className="meta">무슨 일이 있었나요</span>
            <input className="input" value={draft.text} maxLength={60} placeholder="예: 첫 직장에 들어갔다" onChange={(e) => setDraft({ ...draft, text: e.target.value })} />
          </label>
          <div className="field">
            <span className="meta">영역</span>
            <div className="chips">
              {LIFE_AREAS.map((a) => (
                <button key={a} type="button" className="chip" aria-pressed={draft.area === a} onClick={() => setDraft({ ...draft, area: a })}>
                  {a}
                </button>
              ))}
            </div>
          </div>
          <div className="field">
            <span className="meta">몇 월 (선택)</span>
            <Picker label="몇 월" placeholder="기억나지 않음" cols={3} value={draft.month} options={[{ v: 0, l: "모름" }, ...Array.from({ length: 12 }, (_, i) => ({ v: i + 1, l: `${i + 1}월` }))]} onChange={(month) => setDraft({ ...draft, month })} />
          </div>
          <button className="btn btn-primary" disabled={!draft.text.trim()}>
            기록하기
          </button>
        </form>
      </Sheet>
    </section>
  );
}

export const lifeCss = `${ribbonCss}
.section.life { margin-top: 0; }
.lf-span { display: flex; align-items: center; gap: 16px; min-height: 76px; margin: 6px 0 18px; }
.lf-span .lk-glyph { grid-auto-flow: column; }
.lf-span p { display: grid; margin: 0; }
.lf-span b { font-size: 20px; font-weight: 700; letter-spacing: -0.04em; }
.lf-span p span { font-size: 14px; font-weight: 400; color: var(--ink-3); }
.lf-years { display: grid; grid-template-columns: repeat(5, 1fr); gap: 6px; }
.lf-years button { position: relative; display: grid; gap: 1px; justify-items: center; padding: 9px 0; min-height: 52px; border-radius: 14px; transition: background-color 160ms var(--ease), transform 120ms var(--ease); }
.lf-years button:active { transform: scale(0.95); }
.lf-years b { font-size: 16px; font-weight: 600; }
.lf-years span { font-size: 12px; font-weight: 500; }
.lf-years i { position: absolute; top: 6px; right: 6px; width: 7px; height: 7px; border-radius: 50%; background: var(--pink); }
.lf-years button[data-now] { box-shadow: inset 0 0 0 2px var(--ink); }
.lf-years button[aria-pressed="true"] { background: var(--cobalt); color: #fff; }
.lf-years button[data-now][aria-pressed="true"] { box-shadow: 0 0 0 2px #fff, 0 0 0 4px var(--ink); }
.lf-detail { margin-top: 28px; }
.lf-detail h2 { margin: 0 0 8px; font-size: 32px; font-weight: 700; letter-spacing: -0.055em; }
.lf-detail h2 span { font-size: 13px; font-weight: 600; letter-spacing: 0; color: var(--ink-3); }
.lf-detail > p { margin: 4px 0 0; }
.lf-areas { list-style: none; margin: 18px 0 0; padding: 0; }
.lf-areas li { display: flex; justify-content: space-between; align-items: baseline; padding: 11px 0; border-top: 1px solid var(--line); font-size: 16px; font-weight: 600; }
.lf-areas small { font-size: 13px; font-weight: 400; color: var(--ink-3); }
.lf-areas [data-lv="main"] small { color: var(--el-ink); font-weight: 600; }
.lf-areas [data-lv="rest"] { color: var(--ink-3); font-weight: 400; }
.lf-sig { list-style: none; margin: 12px 0 0; padding: 0; font-size: 14px; }
.lf-sig li { padding: 3px 0; }
.lf-mine { margin-top: 16px; padding-top: 14px; border-top: 1px solid var(--line-2); }
.lf-mine .btn { width: 100%; }
.lf-ev { display: grid; grid-template-columns: auto 1fr auto; gap: 10px; align-items: center; margin: 0; overflow-wrap: anywhere; }
.lf-ev b { font-size: 13px; }
.lf-cmp { margin-top: 32px; }
.lf-cmp ul { list-style: none; margin: 0; padding: 0; }
.lf-cmp li + li { border-top: 1px solid var(--line); }
.lf-cmp li button { display: grid; grid-template-columns: 52px 1fr; gap: 8px; width: 100%; padding: 10px 0; text-align: left; align-items: baseline; overflow-wrap: anywhere; }
.lf-cmp small { display: block; font-size: 12px; color: var(--ink-3); font-weight: 600; }
.lf-form { display: grid; gap: 20px; padding: 4px 0 12px; }
@media (min-width: 900px) { .life { max-width: 720px; } }
`;
