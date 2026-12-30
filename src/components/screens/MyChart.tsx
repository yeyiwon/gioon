"use client";
import { useState } from "react";
import { haptic, usePerson } from "@/lib/hooks";
import { getState, setState, useAppState } from "@/lib/store";
import { STRENGTH_KO } from "@/lib/saju/analysis";
import {
  BRANCH_ANIMAL,
  BRANCH_KO,
  DAY_MASTER_TRAITS,
  ELEMENT_INFO,
  HIDDEN_STEMS,
  STEM_KO,
  TEN_GOD_PLAIN,
  branchElement,
  stemElement,
  stemYang,
  tenGodOf,
  type Stem,
  type Branch,
} from "@/lib/saju/constants";
import { REGIONS } from "@/lib/saju/calc";
import { timeLabel } from "../ProfileForm";
import { findSinsal, SINSAL_CHECKED } from "@/lib/saju/sinsal";
import { ElementBalance, PillarLinks, balanceCss } from "../Balance";
import { twelveStage } from "@/lib/saju/detail";
import { LuckSection, luckCss } from "../Luck";
import { LifeSection, lifeCss } from "../Life";
import { ShareCards, shareCss } from "../ShareCards";
import { ConsultSection, consultCss } from "../Consult";
import { InsightSection, insightCss } from "../Insights";
import { ZiweiSection, useZiwei, ziweiCss } from "../Ziwei";
import type { PalaceName } from "@/lib/ziwei/chart";
import { Disclosure } from "../Disclosure";
import { AnimatePresence, motion } from "motion/react";
import { IconChevron } from "../icons";

type Pick =
  | { kind: "stem"; s: Stem; pos: string }
  | { kind: "branch"; b: Branch; pos: string };

const TABS = [
  { v: "saju", l: "사주" },
  { v: "ziwei", l: "자미두수" },
  { v: "insight", l: "분석" },
  { v: "ask", l: "상담" },
] as const;
/** 내 인생 타임라인은 '흐름'에 있고, 다른 사람 것은 여기서 본다 */
type Tab = (typeof TABS)[number]["v"] | "life";

export default function MyChart({ initial }: { initial?: string }) {
  /** 보고 있는 인물. null이면 나 */
  const [who, setWho] = useState<string | null>(initial?.startsWith("who:") ? initial.slice(4) : null);
  const friends = useAppState((s) => s.friends);
  // 화면을 연 때의 순서를 지킨다. 누르자마자 자리가 바뀌면 헷갈린다
  const [order] = useState(() => new Map((getState().friends ?? []).map((f) => [f.id, f.seenAt ?? 0])));
  const recent = [...(friends ?? [])].sort((x, y) => (order.get(y.id) ?? 1e15) - (order.get(x.id) ?? 1e15));
  const c = usePerson(who);
  const [picked, setPick] = useState<Pick | null>(null);
  const [tab, setTab] = useState<Tab>(TABS.find((t) => t.v === initial)?.v ?? "saju");
  const [palace, setPalace] = useState<PalaceName>("명궁");
  const ziwei = useZiwei(tab === "saju" ? undefined : c?.chart, c?.profile.gender);
  const show = (id: string | null) => {
    if (id) setState((s) => ({ ...s, friends: s.friends?.map((f) => (f.id === id ? { ...f, seenAt: Date.now() } : f)) }));
    setWho(id);
    setPick(null);
    if (!id && tab === "life") setTab("saju");
    window.scrollTo(0, 0);
  };
  if (!c) return null;
  const { chart, analysis: a, profile } = c;
  const dm = chart.day.stem;
  const trait = DAY_MASTER_TRAITS[dm];
  const pick: Pick = picked ?? { kind: "stem", s: dm, pos: "태어난 날" };
  const isOn = (kind: Pick["kind"], pos: string) => pick.kind === kind && pick.pos === pos;
  const cols = [
    { pos: "시", name: "태어난 시", p: chart.hour },
    { pos: "일", name: "태어난 날", p: chart.day },
    { pos: "월", name: "태어난 달", p: chart.month },
    { pos: "년", name: "태어난 해", p: chart.year },
  ];
  const b = profile.birth;
  const region = REGIONS.find((r) => r.id === b.regionId)?.name;
  const sinsal = findSinsal(chart);
  return (
    <div className="screen chart">
      <style>{css + luckCss + ziweiCss + insightCss + lifeCss + consultCss + shareCss + balanceCss}</style>
      <header className="ch-head">
        <div className="ch-title">
          <h1 className="h-lg">{who ? `${c.profile.name || "이름 없음"}의 명반` : "나의 명반"}</h1>
          {!!friends?.length && (
            <label className="ch-who">
              <select aria-label="누구의 명반을 볼지" value={who ?? ""} onChange={(e) => show(e.target.value || null)}>
                <option value="">나</option>
                {recent.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name || "이름 없음"}
                  </option>
                ))}
              </select>
              <span aria-hidden>사람 바꾸기</span>
              <IconChevron dir="down" size={16} />
            </label>
          )}
        </div>
        <p>
          {b.calendar === "lunar" ? `음력${b.leapMonth ? "(윤달)" : ""}` : "양력"} {b.year}.{String(b.month).padStart(2, "0")}.{String(b.day).padStart(2, "0")}, {timeLabel(b)}, {b.regionId === "unknown" ? "출생지 모름" : `${region} 출생`}
        </p>
      </header>

      <div className="utabs chart-tabs" role="group" aria-label="보기">
        {[...TABS, ...(who ? [{ v: "life" as const, l: "인생" }] : [])].map((t) => (
          <button key={t.v} aria-pressed={tab === t.v} onClick={() => { haptic(6); setTab(t.v); }}>
            {t.l}
            {tab === t.v && <motion.i layoutId="ch-tab" transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }} />}
          </button>
        ))}
      </div>

      {tab === "ziwei" && <ZiweiSection result={ziwei} focus={palace} onFocus={setPalace} />}
      {tab === "insight" && <ShareCards chart={chart} analysis={a} profile={profile} result={ziwei} />}
      {tab === "insight" && (
        <InsightSection
          chart={chart}
          analysis={a}
          profile={profile}
          result={ziwei}
          onPalace={(p) => {
            setPalace(p);
            setTab("ziwei");
            window.scrollTo(0, 0);
          }}
        />
      )}
      {tab === "life" && <LifeSection key={who ?? "me"} chart={chart} profile={profile} result={ziwei} mine={!who} />}
      {tab === "ask" && <ConsultSection key={who ?? "me"} who={who} result={ziwei} />}
      {tab === "saju" && <div className="chart-grid">
        <section className="dm">
          <span className="dm-glyph han" data-el={a.dayElement}>
            {dm}
          </span>
          <div>
            <h2 className="dm-image">{trait.image}</h2>
            <p>{trait.nature}</p>
            <p className="meta">
              태어난 날의 글자, {stemYang(dm) ? "양" : "음"}의 {ELEMENT_INFO[a.dayElement].short} {STEM_KO[dm]}
              {ELEMENT_INFO[a.dayElement].ko}
            </p>
          </div>
        </section>

        <section className="section pillars" aria-label="사주 원국">
          <h2 className="section-title">사주 원국</h2>
          <div className="pillar-row">
            {cols.map((col) => (
              <div key={col.pos} className="pillar" data-me={col.pos === "일"}>
                <span className="meta">{col.name}</span>
                {col.p ? (
                  <>
                    <span className="tg">{col.pos === "일" ? "나" : tenGodOf(dm, col.p.stem)}</span>
                    <button
                      className="tile-g"
                      data-el={stemElement(col.p.stem)}
                      aria-pressed={isOn("stem", col.name)}
                      onClick={() => setPick({ kind: "stem", s: col.p!.stem, pos: col.name })}
                    >
                      <span className="han">{col.p.stem}</span>
                      <small>
                        {STEM_KO[col.p.stem]} · {ELEMENT_INFO[stemElement(col.p.stem)].ko}
                      </small>
                    </button>
                    <button className="tile-g" data-el={branchElement(col.p.branch)} aria-pressed={isOn("branch", col.name)} onClick={() => setPick({ kind: "branch", b: col.p!.branch, pos: col.name })}>
                      <span className="han">{col.p.branch}</span>
                      <small>
                        {BRANCH_KO[col.p.branch]} · {BRANCH_ANIMAL[col.p.branch]}
                      </small>
                    </button>
                    <span className="tg">{tenGodOf(dm, HIDDEN_STEMS[col.p.branch][0][0])}</span>
                    <span className="meta">{twelveStage(dm, col.p.branch)}</span>
                  </>
                ) : (
                  <div className="tile-empty">
                    <span>시간 미상</span>
                  </div>
                )}
              </div>
            ))}
          </div>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={pick.kind + pick.pos} className="gl" data-el={pick.kind === "stem" ? stemElement(pick.s) : branchElement(pick.b)} aria-live="polite" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, transition: { duration: 0.08 } }} transition={{ duration: 0.22 }}>
              <h3>{pick.kind === "stem" ? `${STEM_KO[pick.s]}${ELEMENT_INFO[stemElement(pick.s)].ko}` : `${BRANCH_KO[pick.b]}${ELEMENT_INFO[branchElement(pick.b)].ko}`}</h3>
        {pick.kind === "stem" && (
          <>
            <p className="meta">
              {pick.pos}의 천간 · 하늘의 기운
            </p>
            <p>
              {stemYang(pick.s) ? "양" : "음"}의 {ELEMENT_INFO[stemElement(pick.s)].short}. {DAY_MASTER_TRAITS[pick.s].image}에 비유해요.
            </p>
            {pick.s !== dm || pick.pos !== "태어난 날" ? (
              <p className="secondary">
                나(일간 {dm})에게는 {tenGodOf(dm, pick.s)}. {TEN_GOD_PLAIN[tenGodOf(dm, pick.s)]}
              </p>
            ) : (
              <p className="secondary">이 글자가 바로 나 자신이에요. 사주의 모든 관계는 이 글자를 기준으로 읽어요.</p>
            )}
          </>
        )}
        {pick.kind === "branch" && (
          <>
            <p className="meta">
              {pick.pos}의 지지 · 땅의 기운 · {BRANCH_ANIMAL[pick.b]}
            </p>
            <p>
              겉으로는 {ELEMENT_INFO[branchElement(pick.b)].short}의 기운이고, 안에는 이런 기운이 숨어 있어요(지장간).
            </p>
            <ul className="hidden-list">
              {HIDDEN_STEMS[pick.b].map(([s, r]) => (
                <li key={s}>
                  <span className="han">{s}</span>
                  <span>
                    {STEM_KO[s]} · {ELEMENT_INFO[stemElement(s)].short}
                  </span>
                  <span className="muted">{tenGodOf(dm, s)}</span>
                  <span className="meta">{Math.round(r * 100)}%</span>
                </li>
              ))}
            </ul>
          </>
        )}
            </motion.div>
          </AnimatePresence>
        </section>

        <ElementBalance analysis={a} />
        <section className="section traits">
          <div>
            <h2 className="dd-title">강점</h2>
            <ul>
              {trait.strength.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="dd-title">주의할 성향</h2>
            <ul className="secondary">
              {trait.caution.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          </div>
        </section>

        <section className="section pro">
          <h2 className="section-title">더 깊이 보기</h2>
          <Disclosure title={`${STRENGTH_KO[a.strength].label}, 반가운 기운 ${ELEMENT_INFO[a.primary].ko}`} sub={STRENGTH_KO[a.strength].plain}>
        <section className="section strength">
          <h2 className="section-title">{STRENGTH_KO[a.strength].label}</h2>
          <p className="ch-note">{STRENGTH_KO[a.strength].plain}</p>
          <div className="strength-bar" aria-hidden>
            <span style={{ left: "40%" }} />
            <span style={{ left: "52%" }} />
            <i style={{ left: `${Math.round(a.supportRatio * 100)}%` }} />
          </div>
          <div className="strength-legend meta">
            <span>신약</span>
            <span>중화</span>
            <span>신강</span>
          </div>
          {a.reasons.map((x) => (
            <p key={x}>{x}</p>
          ))}
          <dl className="defs">
            <div>
              <dt>반가운 기운</dt>
              <dd>
                {ELEMENT_INFO[a.primary].ko}, 다음은 {ELEMENT_INFO[a.secondary].ko}
                {a.seasonal && <small>계절 보정 {ELEMENT_INFO[a.seasonal].ko}</small>}
              </dd>
            </div>
          </dl>
        </section>
          </Disclosure>
          <Disclosure title="대운과 세운" sub="10년, 올해, 이번 달의 글자">
        <LuckSection chart={chart} profile={profile} />
          </Disclosure>
          <Disclosure title="합·충·형·파·해" sub="네 기둥의 글자가 서로 만나는 방식">
            <PillarLinks chart={chart} />
          </Disclosure>
          <Disclosure title="신살" sub={sinsal.length ? sinsal.map((x) => x.name).join(", ") : "해당하는 것이 없어요"}>
        <section className="section sinsal">
          <h2 className="section-title">신살</h2>
          {sinsal.length === 0 ? (
            <p className="secondary" style={{ margin: 0 }}>
              대표 신살 {SINSAL_CHECKED.length}가지 중 원국에 해당하는 게 없어요. 치우침이 적은 편이에요.
            </p>
          ) : (
            <ul className="ss-list">
              {sinsal.map((x) => (
                <li key={x.id}>
                  <div className="ss-top">
                    <b>{x.name}</b>
                    <span className="ss-hanja">{x.hanja}</span>
                    <span className="ss-kind" data-kind={x.kind}>
                      {x.kind}
                    </span>
                    <span className="ss-where">{x.where.join("·")}주</span>
                  </div>
                  <p className="ss-plain">{x.plain}</p>
                  <p className="ss-tip">{x.tip}</p>
                </li>
              ))}
            </ul>
          )}
          <p className="meta" style={{ margin: "10px 0 0" }}>
            신살은 길흉을 단정하지 않고 타고난 기질과 경향을 보는 참고용이에요.
          </p>
        </section>
          </Disclosure>
          <Disclosure title="계산 기준" sub="절기, 지방시, 자시">
        <section className="section notes">
          <h2 className="dd-title">계산 기준</h2>
          <ul className="meta">
            <li>연주·월주는 절기(입춘·절입 시각) 기준, 일주·시주는 출생지 경도로 보정한 지방시 기준이고 밤 11시(자시)에 날이 바뀐다고 봐요.</li>
            <li>십이운성은 양간 순행·음간 역행, 반합은 자·오·묘·유가 낀 경우만 인정해요.</li>
            <li>반가운 기운(용신)은 일간의 강약(억부)으로 먼저 고르고, 한겨울·한여름 출생은 온도(조후)를 더해요.</li>
            {chart.correctionMin !== null && chart.lmt && (
              <li>
                출생지 시계 대비 {chart.correctionMin > 0 ? "+" : ""}
                {chart.correctionMin}분 보정 → 지방시 {String(chart.lmt.h).padStart(2, "0")}:{String(chart.lmt.mi).padStart(2, "0")}
              </li>
            )}
            {chart.notes.map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ul>
        </section>
          </Disclosure>
        </section>
      </div>}
    </div>
  );
}

const css = `
.ch-head { padding-top: 6px; }
.ch-head h1 { margin: 0; min-width: 0; overflow-wrap: anywhere; }
.ch-title { display: flex; align-items: center; justify-content: space-between; gap: 16px; min-height: 44px; }
.ch-who { position: relative; flex: none; display: inline-flex; align-items: center; gap: 4px; min-height: 44px; font-size: 15px; font-weight: 600; color: var(--ink-2); }
.ch-who select { position: absolute; inset: 0; width: 100%; opacity: 0; font-size: 16px; }
.ch-who:focus-within { outline: 2px solid var(--ink); outline-offset: 2px; }
.ch-head p { margin: 4px 0 0; font-size: 13px; color: var(--ink-3); font-variant-numeric: tabular-nums; }
.chart-tabs { margin: 8px calc(var(--gutter) * -1) 24px; padding: 0 var(--gutter); }
.dm { display: grid; grid-template-columns: auto 1fr; gap: 20px; align-items: center; }
.ch-note { margin: 4px 0 14px; font-size: 14px; color: var(--ink-3); }
.dm-glyph { color: var(--tile-c); font-size: clamp(104px, 31vw, 136px); line-height: 1; letter-spacing: 0; }
.dm-image { margin: 0; font-size: 24px; line-height: 1.25; font-weight: 700; letter-spacing: -0.045em; text-wrap: balance; }
.dm p { margin: 6px 0 0; line-height: 1.55; }
.pillar-row { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; margin: 14px -6px 0; }
.pillar { display: flex; flex-direction: column; align-items: stretch; text-align: center; min-width: 0; gap: 3px; }
.pillar[data-me="true"] :is(.meta:first-child, .tg:nth-child(2)) { color: var(--cobalt); font-weight: 700; }
.pillar > .meta { font-size: 12px; line-height: 16px; }
.tg { font-size: 13px; line-height: 18px; font-weight: 500; color: var(--ink-2); min-height: 18px; }
.tile-g { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px; transition: transform var(--t-press) var(--ease), background-color 200ms var(--ease); }
.pillar .tile-g { min-height: 104px; background: var(--tile-s); }
.pillar .tg + .tile-g { border-radius: 20px 20px 6px 6px; }
.pillar .tile-g + .tile-g { border-radius: 6px 6px 20px 20px; }
.tile-g:active { transform: scale(0.96); }
.pillar .tile-g[aria-pressed="true"] { background: var(--tile-c); }
.pillar .tile-g[aria-pressed="true"] :is(.han, small) { color: #fff; }
.tile-g .han { font-size: clamp(40px, 12.4vw, 54px); line-height: 1; color: var(--tile-c); }
.tile-g small { font-size: 12px; font-weight: 500; color: var(--ink-2); transition: color 200ms var(--ease); }
.tile-empty { flex: 1; display: grid; place-items: center; font-size: 13px; color: var(--ink-3); min-height: 211px; border-radius: 20px; background: var(--surface); }
.gl { min-height: 150px; padding-top: 18px; }
.gl h3 { margin: 0; font-size: 24px; font-weight: 700; letter-spacing: -0.045em; }
.gl p { margin: 6px 0 0; font-size: 16px; line-height: 1.65; }
.gl p.meta { margin-top: 2px; font-size: 13px; }
.ss-list { list-style: none; margin: 0; padding: 0; }
.ss-list li { padding: 15px 0; border-top: 1px solid var(--line); }
.ss-top { display: flex; align-items: baseline; gap: 6px; flex-wrap: wrap; }
.ss-top b { font-size: 18px; font-weight: 700; letter-spacing: -0.03em; }
.ss-hanja { font-family: var(--han); font-size: 13px; color: var(--ink-3); }
.ss-kind { font-size: 13px; color: var(--ink-3); }
.ss-where { margin-left: auto; font-size: 13px; color: var(--ink-3); }
.ss-plain { margin: 4px 0 0; font-size: 16px; }
.ss-tip { margin: 2px 0 0; font-size: 14px; color: var(--ink-3); }
.strength-bar { position: relative; height: 1px; margin-top: 26px; background: var(--line-2); }
.strength-bar i { position: absolute; top: -9px; width: 3px; height: 20px; margin-left: -1.5px; background: var(--ink); }
.strength-bar span { position: absolute; top: -4px; height: 9px; width: 1px; background: var(--ink-3); }
.strength-legend { display: grid; grid-template-columns: 40% 12% 48%; margin-top: 12px; }
.strength-legend span:nth-child(2) { text-align: center; white-space: nowrap; }
.strength-legend span:nth-child(3) { text-align: right; }
.strength > p:not(.ch-note) { margin: 14px 0 0; line-height: 1.6; color: var(--ink-2); }
.traits { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; }
.pro > .section-title { margin-bottom: 12px; }
.traits .dd-title { margin-bottom: 8px; font-size: 18px; font-weight: 700; letter-spacing: -0.03em; color: var(--ink); }
.traits ul, .notes ul { list-style: none; margin: 0; padding: 0; }
.traits li { padding: 5px 0; font-size: 16px; line-height: 1.5; color: var(--ink-2); }
.notes li { padding: 4px 0; line-height: 1.55; }
.dd-title { font-size: 14px; font-weight: 600; color: var(--ink-3); margin: 0 0 6px; }
.hidden-list { list-style: none; padding: 0; margin: 0 0 16px; }
.hidden-list li { display: grid; grid-template-columns: 40px 1fr auto auto; gap: 12px; align-items: center; min-height: 48px; border-top: 1px solid var(--line); }
.hidden-list .han { font-size: 24px; }
@media (min-width: 900px) {
  .chart-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0 72px; align-items: start; }
  .chart-tabs { margin-inline: 0; padding: 0; }
  .dm, .pro { grid-column: 1 / -1; }
}
`;
