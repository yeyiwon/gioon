"use client";
import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useToday } from "@/lib/hooks";
import { buildInsights } from "@/lib/insight";
import type { Analysis } from "@/lib/saju/analysis";
import type { Chart } from "@/lib/saju/calc";
import type { Profile } from "@/lib/store";
import type { PalaceName, ZiweiResult } from "@/lib/ziwei/chart";

/** 영역별 분석: 요약을 먼저, 누르면 강점·살필 점·근거 */
export function InsightSection({ chart, analysis, profile, result, onPalace }: { chart: Chart; analysis: Analysis; profile: Profile; result: ZiweiResult | "error" | null; onPalace: (p: PalaceName) => void }) {
  const today = useToday();
  const [open, setOpen] = useState<string | null>(null);
  const z = result && result !== "error" && result.kind === "chart" ? result.z : null;
  const items = useMemo(() => buildInsights(chart, analysis, z, { gender: profile.gender, today }), [chart, analysis, z, profile.gender, today]);
  return (
    <section className="section ins">
      <div className="section-head">
        <h2 className="section-title">영역별 분석</h2>
        <span className="meta">{z ? "사주와 자미두수" : result === null ? "명반 계산 중" : "사주만 사용"}</span>
      </div>
      {result && !z && (
        <p className="secondary" style={{ margin: "0 0 8px" }}>
          {result !== "error" && result.kind === "candidates" ? "출생 시간을 몰라 자미두수는 쓰지 않고 사주 세 기둥으로만 분석했어요." : "자미두수 명반을 만들지 못해 사주로만 분석했어요."}
        </p>
      )}
      <ul className="ins-list">
        {items.map((x) => {
          const on = open === x.id;
          return (
            <li key={x.id}>
              <button aria-expanded={on} aria-controls={`ins-${x.id}`} onClick={() => setOpen(on ? null : x.id)}>
                <b>{x.title}</b>
                <span className="ins-mark" aria-hidden data-on={on} />
                <span className="ins-sum">{x.summary}</span>
              </button>
              <AnimatePresence initial={false}>
                {on && (
                  <motion.div id={`ins-${x.id}`} className="ins-body" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}>
                    <h3 className="dd-title">강점</h3>
                    <ul>
                      {x.good.map((t) => (
                        <li key={t}>{t}</li>
                      ))}
                    </ul>
                    <h3 className="dd-title">살펴볼 점</h3>
                    <ul className="secondary">
                      {x.care.map((t) => (
                        <li key={t}>{t}</li>
                      ))}
                    </ul>
                    <h3 className="dd-title">이렇게 본 근거</h3>
                    <ul className="ins-ev">
                      {x.evidence.map((e) => (
                        <li key={e.from + e.text}>
                          <span>{e.from}</span>
                          {e.palace ? (
                            <button className="ins-link" onClick={() => onPalace(e.palace!)}>
                              {e.text}
                            </button>
                          ) : (
                            e.text
                          )}
                        </li>
                      ))}
                    </ul>
                  </motion.div>
                )}
              </AnimatePresence>
            </li>
          );
        })}
      </ul>
      <p className="meta" style={{ margin: "12px 0 0" }}>타고난 경향을 전통 해석으로 풀어 쓴 참고용이에요. 실제로 일어날 일이나 다른 사람의 마음을 알려 주지는 않아요.</p>
    </section>
  );
}

export const insightCss = `
.ins-list { list-style: none; margin: 0; padding: 0; }
.ins-list > li { border-top: 1px solid var(--line); }
.ins-list > li:first-child { border-top: 0; }
.ins-list > li > button { display: grid; grid-template-columns: 1fr 24px; gap: 4px 12px; width: 100%; padding: 20px 0; text-align: left; }
.ins-list > li > button b { font-size: 24px; line-height: 1.25; font-weight: 700; letter-spacing: -0.05em; }
.ins-sum { grid-column: 1; font-size: 16px; line-height: 1.6; color: var(--ink-2); }
.ins-mark { position: relative; width: 16px; height: 16px; justify-self: end; align-self: center; }
.ins-mark::before, .ins-mark::after { content: ""; position: absolute; inset: 7px 0; border-radius: 2px; background: var(--cobalt); transition: transform 380ms var(--ease); }
.ins-mark::after { transform: rotate(90deg); }
.ins-mark[data-on="true"]::after { transform: rotate(0deg); }
.ins-body { overflow: hidden; }
.ins-body ul { list-style: none; margin: 0 0 16px; padding: 0; }
.ins-body > ul:not(.ins-ev) li { position: relative; padding: 4px 0 4px 14px; }
.ins-body > ul:not(.ins-ev) li::before { content: ""; position: absolute; left: 0; top: 13px; width: 5px; height: 5px; border-radius: 50%; background: var(--cobalt); }
.ins-body > ul.secondary li::before { background: var(--ink-3); }
.ins-ev { padding: 6px 14px !important; border-radius: var(--r-md); background: var(--surface); font-size: 14px; }
.ins-ev li { display: grid; grid-template-columns: 56px 1fr; gap: 8px; align-items: baseline; padding: 5px 0; }
.ins-ev li > span { font-size: 12px; font-weight: 700; color: var(--ink-3); }
.ins-link { min-height: 44px; text-align: left; text-decoration: underline; text-underline-offset: 3px; text-decoration-color: var(--line-2); }
@media (min-width: 900px) {
  .ins-list { display: grid; grid-template-columns: 1fr 1fr; gap: 0 40px; align-items: start; }
  .ins-list > li:nth-child(2) { border-top: 0; }
}
`;
