"use client";
import { useId, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { FLOW_TONE, type Flow, type FlowArea, type Tone } from "@/lib/fortune/flow";
import { haptic } from "@/lib/hooks";

export interface FlowView {
  id: string;
  label: string;
  flow: Flow;
}

/** 흐름의 네 가지 결. 오르는 물, 내려앉는 물, 출렁이는 물, 잔잔한 물 */
const LINE: Record<Tone, string> = {
  push: "M1 15C10 15 13 3 23 3h8",
  care: "M1 4c10 0 13 11 22 11h8",
  both: "M1 9c3.5-8 8-8 11.5 0s8 8 11.5 0c2-4.5 4.5-6.5 7-6.5",
  calm: "M1 9h30",
};
export const ToneLine = ({ t }: { t: Tone }) => (
  <svg className="tone" data-tone={t} width="32" height="18" viewBox="0 0 32 18" fill="none" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
    <path d={LINE[t]} />
  </svg>
);

/** 기간을 골라 8개 분야의 흐름을 한눈에 보고, 고른 분야의 풀이와 근거를 읽는다 */
export function FlowSection({ title, views, view, onView }: { title: string; views: FlowView[]; view?: string; onView?: (id: string) => void }) {
  const [own, setOwn] = useState(views[0]?.id);
  const [open, setOpen] = useState<FlowArea | null>(null);
  const uid = useId();
  const cur = views.find((v) => v.id === (view ?? own)) ?? views[0];
  if (!cur) return null;
  const f = cur.flow;
  // 고르기 전에는 가장 할 말이 있는 분야를 먼저 보여 준다
  const a = f.areas.find((x) => x.key === open) ?? f.areas.find((x) => x.tone === "push") ?? f.areas.find((x) => x.tone !== "calm") ?? f.areas[0];
  const Head = title ? "h3" : "h2";
  return (
    <section className="section flow">
      {title && (
        <h2 className="section-title">{title}</h2>
      )}
      {views.length > 1 && <div className="picks" role="group" aria-label="기간 고르기">
        {views.map((v) => (
          <button
            key={v.id}
            aria-pressed={v.id === cur.id}
            onClick={() => {
              haptic(6);
              (onView ?? setOwn)(v.id);
            }}
          >
            {v.label}
          </button>
        ))}
      </div>}
      <div className="fl-head" aria-live="polite">
        <Head>{f.title}</Head>
        <p>{f.overall}</p>
        <p className="meta">{f.range}</p>
      </div>
      <div className="fl-grid" role="group" aria-label="분야 고르기">
        {f.areas.map((x) => (
          <button
            key={x.key}
            aria-pressed={x.key === a.key}
            onClick={() => {
              haptic(6);
              setOpen(x.key);
            }}
          >
            {x.key === a.key && <motion.i layoutId={`fl-${uid}`} transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }} />}
            <ToneLine t={x.tone} />
            <b>{x.label}</b>
            <span>{FLOW_TONE[x.tone]}</span>
          </button>
        ))}
      </div>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={cur.id + a.key} className="fl-more" aria-live="polite" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, transition: { duration: 0.08 } }} transition={{ duration: 0.24 }}>
          <p className="fl-line">{a.lines[0]}</p>
          {a.lines.slice(1).map((l) => (
            <p key={l}>{l}</p>
          ))}
          {a.units.length > 0 && (
            <ul className="fl-units" style={{ gridTemplateColumns: `repeat(${a.units.length > 7 ? 6 : a.units.length}, minmax(0, 1fr))` }}>
              {a.units.map((u) => (
                <li key={u.label} data-tone={u.tone}>
                  <ToneLine t={u.tone} />
                  {u.label}
                  <span className="sr">{FLOW_TONE[u.tone]}</span>
                </li>
              ))}
            </ul>
          )}
          {a.push.length > 0 && (
            <p>
              <b>힘이 실림</b> {a.push.join(", ")}
            </p>
          )}
          {a.care.length > 0 && (
            <p>
              <b>살필 때</b> {a.care.join(", ")}
            </p>
          )}
          <p className="meta">근거는 {a.basis.join(", ")}</p>
        </motion.div>
      </AnimatePresence>
    </section>
  );
}

export const toneCss = `
.tone { stroke: #8d93a3; }
.tone:is([data-tone="push"], [data-tone="both"]) { stroke: var(--cobalt); }
.tone[data-tone="care"] { stroke: var(--ink); }
`;
export const flowCss = toneCss + `
.fl-head { margin: 10px 0 18px; }
.fl-head :is(h2, h3) { margin: 0; font-size: 18px; font-weight: 700; letter-spacing: -0.035em; }
.fl-head p { margin: 6px 0 0; font-size: 16px; line-height: 1.65; color: var(--ink-2); }
.fl-head p.meta { font-size: 13px; color: var(--ink-3); }
.fl-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 4px; margin: 0 -6px; }
.fl-grid button { position: relative; display: grid; justify-items: start; gap: 2px; min-height: 92px; padding: 14px 6px 10px 12px; text-align: left; transition: transform var(--t-press) var(--ease); }
.fl-grid button:active { transform: scale(0.96); }
.fl-grid button > i { position: absolute; inset: 0; border-radius: 18px; background: var(--cobalt-soft); }
.fl-grid button > :not(i) { position: relative; }
.fl-grid b { margin-top: 8px; font-size: 15px; line-height: 20px; font-weight: 700; letter-spacing: -0.045em; white-space: nowrap; }
.fl-grid span { font-size: 12px; line-height: 16px; color: var(--ink-3); }
.fl-grid button[aria-pressed="true"] :is(b, span) { color: var(--cobalt); }
.fl-more { margin-top: 16px; }
.fl-more p { margin: 6px 0 0; font-size: 16px; line-height: 1.65; color: var(--ink-2); }
.fl-more p.fl-line { font-size: 19px; line-height: 1.5; font-weight: 600; letter-spacing: -0.035em; color: var(--ink); text-wrap: pretty; }
.fl-more p b { margin-right: 4px; color: var(--ink); }
.fl-more p.meta { font-size: 13px; color: var(--ink-3); }
.fl-units { display: grid; gap: 10px 0; margin: 14px 0 6px; padding: 0; list-style: none; font-size: 12px; color: var(--ink-3); }
.fl-units li { display: grid; justify-items: center; gap: 4px; min-width: 0; white-space: nowrap; }
.fl-units .tone { width: 100%; max-width: 28px; }
`;
