"use client";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { haptic, useToday } from "@/lib/hooks";
import { josa } from "@/lib/insight";
import { BRANCHES, BRANCH_KO, STEM_KO, type Stem } from "@/lib/saju/constants";
import type { Chart } from "@/lib/saju/calc";
import { PALACES, computeZiwei, flowAt, leadStars, majorsOf, sihuaOf, squareOf, type Hua, type MajorStar, type PalaceName, type ZiweiChart, type ZiweiResult } from "@/lib/ziwei/chart";
import { HUA_TEXT, MINOR_TEXT, PALACE_TEXT, STAR_TEXT } from "@/lib/ziwei/stars";
import { Disclosure } from "./Disclosure";
import { useEnv } from "./env";

/** 명반 계산. 라이브러리를 처음 쓸 때만 내려받는다 */
export function useZiwei(chart: Chart | undefined, gender: "female" | "male" | "none" | undefined) {
  const [state, setState] = useState<{ key: Chart; r: ZiweiResult | "error" } | null>(null);
  useEffect(() => {
    if (!chart || !gender) return;
    let live = true;
    computeZiwei(chart, gender).then(
      (r) => live && setState({ key: chart, r }),
      () => live && setState({ key: chart, r: "error" }),
    );
    return () => {
      live = false;
    };
  }, [chart, gender]);
  return state && state.key === chart ? state.r : null;
}

/** 전통 명반 배치: 巳午未申이 위, 寅丑子亥가 아래. [행, 열] */
const CELL: [number, number][] = [[4, 3], [4, 2], [4, 1], [3, 1], [2, 1], [1, 1], [1, 2], [1, 3], [1, 4], [2, 4], [3, 4], [4, 4]];
/** 궁의 안쪽 모서리(명반 가운데 창의 경계) 위의 점, 0..100. 삼방사정 선은 여기서 만난다 */
const inner = (i: number) => {
  const c = (n: number) => Math.min(75, Math.max(25, n * 25 - 12.5));
  return { x: c(CELL[i][1]), y: c(CELL[i][0]) };
};
const EASE = [0.22, 1, 0.36, 1] as const;
const VIEWS = [
  { v: "natal", l: "타고난" },
  { v: "decade", l: "10년" },
  { v: "year", l: "올해" },
  { v: "month", l: "이번 달" },
] as const;
type View = (typeof VIEWS)[number]["v"];
const mod = (n: number) => ((n % 12) + 12) % 12;
const range = (h: number) => `${String((h * 2 + 23) % 24).padStart(2, "0")}~${String((h * 2 + 1) % 24).padStart(2, "0")}시`;

export function ZiweiSection({ result, focus, onFocus }: { result: ZiweiResult | "error" | null; focus: PalaceName; onFocus: (p: PalaceName) => void }) {
  const { go } = useEnv();
  if (result === null)
    return (
      <section className="section" aria-busy="true">
        <p className="secondary">명반을 계산하고 있어요.</p>
      </section>
    );
  if (result === "error" || result.kind === "none")
    return (
      <section className="section">
        <div className="el-info">
          <p style={{ margin: 0, fontWeight: 700 }}>명반을 만들지 못했어요</p>
          <p className="secondary" style={{ margin: "6px 0 0", fontSize: 14 }}>
            {result === "error" ? "계산 파일을 불러오지 못했어요. 인터넷 연결을 확인하고 이 화면을 다시 열어 주세요." : "한국 음력표가 닿지 않는 날짜예요."}
          </p>
        </div>
      </section>
    );
  if (result.kind === "candidates")
    return (
      <section className="section zw-cands">
        <div className="section-head">
          <h2 className="section-title">열두 가지 후보</h2>
          <span className="meta">출생 시간 모름</span>
        </div>
        <div className="el-info" style={{ marginTop: 0 }}>
          <p style={{ margin: 0, fontWeight: 700 }}>시간을 모르면 명반을 하나로 정할 수 없어요</p>
          <p className="secondary" style={{ margin: "6px 0 0", fontSize: 14 }}>
            자미두수는 두 시간마다 명궁이 옮겨 가요. 아래는 태어난 시간에 따른 후보이고, 이 가운데 무엇이 맞는지는 앱이 고르지 않아요. 분석도 사주만으로 써요.
          </p>
          <button className="btn-text" onClick={() => go("settings")}>
            출생 시간 입력하기
          </button>
        </div>
        <ul className="zw-list">
          {result.list.map((z, h) => {
            const { stars, borrowed } = leadStars(z, z.life);
            return (
              <li key={h}>
                <b>{BRANCH_KO[BRANCHES[h]]}시</b>
                <span className="meta">{range(h)}</span>
                <span>
                  {stars.map((s) => s.name).join(", ")}
                  {borrowed && <span className="meta"> (맞은편에서 빌림)</span>}
                </span>
                <span className="meta">
                  명궁 {BRANCH_KO[BRANCHES[z.life]]}, {z.bureau}
                </span>
              </li>
            );
          })}
        </ul>
        <p className="meta" style={{ margin: "10px 0 0" }}>시각은 출생지 경도로 보정한 지방시예요. 밤 11시 이후 출생이면 다음 날 명반이라 이 목록과 달라요.</p>
      </section>
    );
  return <Board z={result.z} edge={result.edge} focus={focus} onFocus={onFocus} />;
}

function Board({ z, edge, focus, onFocus }: { z: ZiweiChart; edge: string | null; focus: PalaceName; onFocus: (p: PalaceName) => void }) {
  const today = useToday();
  const { go } = useEnv();
  const [y, m, d] = today.split("-").map(Number);
  const [view, setView] = useState<View>("natal");
  const focusOn = (n: PalaceName) => {
    haptic(6);
    onFocus(n);
  };
  const flow = flowAt(z, y, m, d);
  const at = z.palaces.findIndex((p) => p.name === focus);
  const p = z.palaces[at];
  const square = squareOf(at);
  const noGender = z.palaces[0].ages === null;

  // 운의 눈으로 보면 그 운이 머무는 궁이 명궁이 되고, 그 천간이 사화를 새로 일으킨다
  const base = view === "natal" || !flow ? null : view === "decade" ? flow.decade : view === "year" ? flow.year : flow.month;
  const stem: Stem | null = view === "natal" || !flow || base === null ? null : view === "decade" ? z.palaces[base].stem : view === "year" ? flow.yearStem : flow.monthStem;
  const moved = stem ? sihuaOf(z, stem) : null;
  const huaAt = (i: number, star: string, own?: Hua) => (moved ? moved.find((h) => h.at === i && h.star === star)?.hua : own);
  const flowName = (i: number) => (base === null ? null : PALACES[mod(base - i)]);

  const { stars, borrowed } = leadStars(z, at);
  const topic = PALACE_TEXT[p.name].topic;
  const minors = p.stars.filter((s) => s.kind === "minor");
  const adjs = p.stars.filter((s) => s.kind === "adj");
  const here = flow ? [flow.decade === at && "지금 10년", flow.year === at && "올해", flow.month === at && "이번 달"].filter(Boolean) : [];
  return (
    <section className="section zw">
      <div className="picks zw-when" role="group" aria-label="명반 보는 기준">
        {VIEWS.map((o) => (
          <button key={o.v} aria-pressed={view === o.v} onClick={() => { haptic(6); setView(o.v); }}>
            {o.l}
          </button>
        ))}
      </div>
      <div className="zw-board" role="group" aria-label="열두 궁">
        <svg className="zw-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
          {[[0, 1], [1, 2], [2, 0], [0, 3]].map(([a, b], k) => {
            const [s1, s2] = [inner(square[a]), inner(square[b])];
            const to = { x1: s1.x, y1: s1.y, x2: s2.x, y2: s2.y };
            return <motion.line key={k} data-opp={k === 3 || undefined} initial={false} animate={to} transition={{ duration: 0.38, ease: EASE }} vectorEffect="non-scaling-stroke" />;
          })}
        </svg>
        <div className="zw-center">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={focus} initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, transition: { duration: 0.08 } }} transition={{ duration: 0.22, ease: EASE }}>
              <span>{p.name}</span>
              <b>
                {stars.map((x) => (
                  <span key={x.hanja}>{x.name}</span>
                ))}
              </b>
              <small>{borrowed ? "맞은편에서 빌린 별" : STAR_TEXT[stars[0].name as MajorStar].image}</small>
            </motion.div>
          </AnimatePresence>
        </div>
        {z.palaces.map((q, i) => {
          const majors = majorsOf(q);
          const name = flowName(i) ?? q.name;
          const role = square.indexOf(i);
          return (
            <button
              key={q.branch}
              className="zw-cell"
              style={{ gridArea: `${CELL[i][0]} / ${CELL[i][1]}` }}
              aria-pressed={i === at}
              data-link={role > 0 ? (role === 3 ? "opp" : "tri") : undefined}
              aria-label={`${q.name}${base === null ? "" : `, 이 시기의 ${name}`}, ${majors.map((s) => s.name).join(" ") || "공궁, 주성 없음"}${role === 3 ? ", 마주 보는 대궁" : role > 0 ? ", 삼합" : ""}`}
              onClick={() => focusOn(q.name)}
            >
              <span className="zw-name">
                {name}
                {role > 0 && <small>{role === 3 ? "대궁" : "삼합"}</small>}
              </span>
              <span className="zw-stars">
                {majors.length ? (
                  majors.map((s) => {
                    const h = huaAt(i, s.name, s.hua);
                    return (
                      <span key={s.hanja}>
                        {s.name}
                        {h && <em>{h}</em>}
                      </span>
                    );
                  })
                ) : (
                  <span className="zw-empty">공궁</span>
                )}
              </span>
              <span className="zw-foot">
                <span className="han">{q.branch}</span>
                {q.isBody && base === null && <b>신궁</b>}
                {q.ages && view === "decade" && <span>{`${q.ages[0]}~${q.ages[1]}세`}</span>}
              </span>
            </button>
          );
        })}
      </div>

      {view !== "natal" && (
        <p className="zw-base" aria-live="polite">
          {base === null
            ? noGender && view === "decade"
              ? "10년 흐름은 성별에 따라 방향이 달라져서, 설정에서 성별을 고르면 볼 수 있어요."
              : "아직 첫 10년이 시작되기 전이에요."
            : `${z.palaces[base].name} 자리가 이 시기의 명궁이 돼요. ${moved!.filter((h) => h.at >= 0).map((h) => `${h.star} ${HUA_TEXT[h.hua].name}`).join(", ")}.`}
          {base === null && noGender && view === "decade" && (
            <button className="btn-text" style={{ display: "block" }} onClick={() => go("settings")}>
              설정에서 고르기
            </button>
          )}
        </p>
      )}

      <AnimatePresence mode="wait" initial={false}>
        <motion.article key={focus} className="zw-detail" aria-live="polite" initial={{ opacity: 0, clipPath: "inset(0 0 100% 0)" }} animate={{ opacity: 1, clipPath: "inset(0 0 0% 0)" }} exit={{ opacity: 0, transition: { duration: 0.1 } }} transition={{ duration: 0.38, ease: EASE }}>
          <div className="zw-dh">
            <h2>{p.name}</h2>
            <span className="han">
              {p.stem}
              {p.branch}
            </span>
            {here.length > 0 && <span className="zw-now">{here.join(", ")}</span>}
          </div>
          <p>
            {PALACE_TEXT[p.name].about}
            {p.isBody && ". 신궁이 겹쳐 나이가 들수록 비중이 커지는 곳이에요"}
          </p>
          {base !== null && (
            <p className="zw-flow">
              {view === "decade" ? "지금 10년" : view === "year" ? "올해" : "이번 달"}에는 {flowName(at)} 역할을 해요. {PALACE_TEXT[flowName(at)!].about}.
              {moved!.filter((h) => h.at === at).map((h) => ` ${h.star}에 ${josa(`${HUA_TEXT[h.hua].name}이(가)`)} 붙어 ${HUA_TEXT[h.hua].text}이에요.`)}
            </p>
          )}

          {stars.map((x) => {
            const t = STAR_TEXT[x.name as MajorStar];
            return (
              <section key={x.hanja} className="zw-star">
                <span className="han" aria-hidden>
                  {x.hanja}
                </span>
                <div>
                  <h3>{x.name}</h3>
                  <p className="zw-core">{t.core}</p>
                </div>
                <p>
                  {t[topic].g}. {t[topic].b}.
                </p>
                {x.hua && (
                  <p>
                    <b>{HUA_TEXT[x.hua].name}</b> {HUA_TEXT[x.hua].text}
                  </p>
                )}
              </section>
            );
          })}
          {borrowed && <p className="meta">주성이 없는 공궁이라 맞은편 궁의 별을 빌려(차성) 읽어요. 환경의 영향을 많이 받는 자리로 봐요.</p>}

          <div className="zw-with">
            <h3>함께 읽는 궁</h3>
            <div>
              {square.slice(1).map((i, k) => (
                <button key={i} data-opp={k === 2 || undefined} onClick={() => focusOn(z.palaces[i].name)}>
                  <small>{k === 2 ? "마주 보는 대궁" : "삼합"}</small>
                  <b>{z.palaces[i].name}</b>
                  <span>{leadStars(z, i).stars.map((s) => s.name).join(", ")}</span>
                </button>
              ))}
            </div>
          </div>

          {minors.length + adjs.length > 0 && (
            <Disclosure title="보조성과 잡성" sub={[...minors, ...adjs].slice(0, 5).map((s) => s.name).join(", ") + (minors.length + adjs.length > 5 ? " 등" : "")}>
              {minors.length > 0 && (
                <dl className="defs zw-minor">
                  {minors.map((x) => (
                    <div key={x.hanja}>
                      <dt>
                        {x.name} <span className="han">{x.hanja}</span>
                      </dt>
                      <dd>
                        {MINOR_TEXT[x.name].text}
                        {x.hua && (
                          <small>
                            {HUA_TEXT[x.hua].name}, {HUA_TEXT[x.hua].text}
                          </small>
                        )}
                      </dd>
                    </div>
                  ))}
                </dl>
              )}
              {adjs.length > 0 && <p className="meta">잡성 {adjs.map((s) => `${s.name}(${s.hanja})`).join(", ")}</p>}
            </Disclosure>
          )}
        </motion.article>
      </AnimatePresence>

      <div className="zw-basis">
        <Disclosure title={`${z.bureau}, 음력 ${z.lunar.leap ? "윤" : ""}${z.lunar.m}월 ${z.lunar.d}일 ${BRANCH_KO[z.hourBranch]}시`} sub="명반을 만든 기준">
          <ul className="meta">
            <li>
              {STEM_KO[z.yearStem]}
              {BRANCH_KO[BRANCHES[mod(z.lunar.y - 4)]]}년. 한국 음력과 출생지 지방시로 계산하고, 밤 11시부터 다음 날로 봐요. 윤달은 15일까지 이번 달, 16일부터 다음 달로 놓아요.
            </li>
            <li>사화는 학파마다 표가 달라요. 여기서는 경(庚)년에 태양·무곡·태음·천동을 써요.</li>
          </ul>
        </Disclosure>
        {edge && <p className="meta">태어난 시각이 {BRANCH_KO[edge as keyof typeof BRANCH_KO]}시와의 경계에서 16분 안쪽이에요. 시각이 조금만 달라도 명반 전체가 바뀔 수 있어요.</p>}
      </div>
    </section>
  );
}

export const ziweiCss = `
.zw { margin-top: 0; }
.zw-when { margin-block: -8px 10px; }
.zw-board { position: relative; display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); grid-template-rows: repeat(4, minmax(104px, 1fr)); margin: 0 calc(10px - var(--gutter)); }
.zw-lines { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }
.zw-lines line { stroke: var(--cobalt); stroke-width: 1.5; stroke-linecap: round; }
.zw-lines line[data-opp] { stroke-dasharray: 2 6; }
.zw-cell { position: relative; display: flex; flex-direction: column; justify-content: space-between; min-width: 0; margin: 2px; padding: 9px 8px 8px; border-radius: 14px; background: #f5f6f9; text-align: left; transition: background-color 280ms var(--ease), color 280ms var(--ease), transform var(--t-press) var(--ease); }
.zw-cell:active { transform: scale(0.95); }
.zw-cell[data-link] { background: #dfe6ff; }
.zw-cell[data-link="opp"] { background: #fff; box-shadow: inset 0 0 0 1.5px var(--cobalt); }
.zw-cell[aria-pressed="true"] { background: var(--cobalt); color: #fff; }
.zw-name { display: flex; justify-content: space-between; gap: 2px; font-size: 13px; line-height: 16px; font-weight: 500; letter-spacing: -0.05em; color: var(--ink-2); white-space: nowrap; }
.zw-name small { font-size: 11px; font-weight: 600; color: var(--cobalt); }
.zw-cell[aria-pressed="true"] :is(.zw-name, .zw-foot, .zw-foot b, .zw-empty) { color: #fff; }
.zw-stars { display: grid; font-size: 19px; line-height: 23px; font-weight: 700; letter-spacing: -0.05em; }
.zw-stars em { margin-left: 3px; font-style: normal; font-size: 12px; font-weight: 600; vertical-align: 3px; }
.zw-empty { font-weight: 400; font-size: 15px; color: #545a68; }
.zw-foot { display: flex; justify-content: space-between; align-items: baseline; font-size: 12px; line-height: 14px; color: #545a68; white-space: nowrap; letter-spacing: -0.04em; font-variant-numeric: tabular-nums; }
.zw-foot .han { font-size: 14px; }
.zw-foot b { font-weight: 600; color: var(--ink); }
.zw-center { position: relative; grid-area: 2 / 2 / 4 / 4; display: grid; place-items: center; text-align: center; pointer-events: none; }
.zw-center > div { display: grid; justify-items: center; gap: 2px; padding: 18px 22px; background: radial-gradient(closest-side, #fff 62%, rgba(255,255,255,0)); }
.zw-center > div > span { font-size: 14px; font-weight: 600; color: var(--cobalt); }
.zw-center b { display: grid; font-size: 32px; line-height: 1.1; font-weight: 800; letter-spacing: -0.07em; }
.zw-center small { max-width: 9em; margin-top: 4px; font-size: 13px; line-height: 18px; color: var(--ink-2); text-wrap: balance; }
.zw-base { margin: 14px 0 0; font-size: 14px; line-height: 21px; color: var(--ink-2); }
.zw-detail { margin-top: 30px; }
.zw-detail > p { margin: 6px 0 0; font-size: 16px; line-height: 1.65; color: var(--ink-2); }
.zw-detail > p.meta { margin-top: 12px; font-size: 14px; line-height: 21px; color: var(--ink-3); }
.zw-detail > p.zw-flow { color: var(--ink); font-weight: 500; }
.zw-dh { display: flex; align-items: baseline; gap: 8px; }
.zw-dh h2 { margin: 0; font-size: 34px; line-height: 1.15; font-weight: 700; letter-spacing: -0.055em; }
.zw-dh .han { color: var(--ink-3); }
.zw-now { margin-left: auto; font-size: 14px; font-weight: 600; color: var(--cobalt); }
.zw-star { display: grid; grid-template-columns: auto 1fr; gap: 0 18px; align-items: center; margin-top: 26px; }
.zw-star > .han { font-size: 46px; line-height: 1.04; width: 1em; word-break: break-all; color: var(--cobalt); }
.zw-star h3 { margin: 0; font-size: 26px; line-height: 1.2; font-weight: 700; letter-spacing: -0.05em; }
.zw-star p { grid-column: 1 / -1; margin: 12px 0 0; font-size: 16px; line-height: 1.7; color: var(--ink-2); }
.zw-star .zw-core { margin: 4px 0 0; font-size: 17px; line-height: 1.5; font-weight: 600; letter-spacing: -0.03em; color: var(--ink); }
.zw-star b { color: var(--ink); }
.zw-minor dt { color: var(--ink); }
.zw-minor dt .han { font-size: 12px; color: var(--ink-3); }
.zw-minor dd { font-weight: 400; color: var(--ink-2); }
.zw-with { margin: 34px 0 28px; }
.zw-with h3 { margin: 0 0 12px; font-size: 19px; font-weight: 700; letter-spacing: -0.04em; }
.zw-with > div { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; }
.zw-with button { display: grid; align-content: start; justify-items: start; gap: 2px; min-height: 100px; padding: 14px 10px 12px 12px; border-radius: 16px; background: #dfe6ff; text-align: left; transition: transform var(--t-press) var(--ease); }
.zw-with button:active { transform: scale(0.96); }
.zw-with button[data-opp] { background: #fff; box-shadow: inset 0 0 0 1.5px var(--cobalt); }
.zw-with small { font-size: 12px; letter-spacing: -0.03em; color: var(--cobalt); white-space: nowrap; }
.zw-with b { font-size: 17px; font-weight: 700; letter-spacing: -0.04em; }
.zw-with span { font-size: 14px; line-height: 19px; color: var(--ink-2); }
.zw-basis .disc { border-top: 0; }
.zw-basis ul { list-style: none; margin: 0; padding: 0; }
.zw-basis li { padding: 3px 0; }
.zw-list { list-style: none; margin: 12px 0 0; padding: 0; }
.zw-list li { display: grid; grid-template-columns: 44px 72px 1fr auto; gap: 8px; align-items: baseline; padding: 13px 0; border-top: 1px solid var(--line); }
.zw-list li > span:nth-child(3) { font-weight: 600; }
@media (max-width: 350px) { .zw-center b { font-size: 25px; } .zw-stars { font-size: 16px; line-height: 20px; } .zw-foot { font-size: 11px; } .zw-cell { padding: 8px 5px; } .zw-name { font-size: 12px; } .zw-name small { font-size: 10px; } }
@media (min-width: 900px) {
  .zw { display: grid; grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr); gap: 0 72px; align-items: start; }
  .zw > * { grid-column: 1; }
  .zw-board { grid-template-rows: repeat(4, 134px); margin: 0; }
  .zw-cell { padding: 12px; }
  .zw > .zw-detail { grid-column: 2; grid-row: 1 / span 6; margin-top: 0; }
}
`;
