"use client";
import { useMemo, useState } from "react";
import { motion } from "motion/react";
import { useAppState, isoDate } from "@/lib/store";
import { ELEMENTS, ELEMENT_INFO, type Element } from "@/lib/saju/constants";
import { CHARM_KO, SOCK_PATTERN_KO, SOCK_SHAPE_KO } from "@/lib/fortune/items";
import { CharmArt, MascotArt, SockArt } from "../ItemArt";
import { CharacterSlot, SockThumbSlot } from "../Slots3D";
import { haptic, useChart } from "@/lib/hooks";
import { josa } from "@/lib/fortune/daily";
import type { DayRecord } from "@/lib/store";
import { Sheet } from "../Sheet";
import { StickerArt } from "./Calendar";
import { useEnv } from "../env";
import { IconChevron } from "../icons";

const VIEWS = [
  { v: "sock", l: "양말" },
  { v: "color", l: "컬러" },
  { v: "spirit", l: "정령" },
] as const;

/** 연 날의 메인 컬러를 달력 칸에 채우고, 모은 색을 따로 정리한다 */
function ColorShelf({ days, months }: { days: Record<string, DayRecord>; months: { label: string; keys: string[] }[] }) {
  const [copied, setCopied] = useState<string | null>(null);
  const colors = useMemo(() => {
    const m = new Map<string, { name: string; hex: string; n: number; need: Element }>();
    for (const g of months)
      for (const k of g.keys) {
        const { hex, name } = days[k].sock.base;
        const c = m.get(hex) ?? { name, hex, n: 0, need: days[k].need };
        m.set(hex, { ...c, n: c.n + 1 });
      }
    return [...m.values()].sort((a, b) => b.n - a.n);
  }, [days, months]);
  return (
    <>
      {months.map((g) => {
        const [y, m] = [Number(g.keys[0].slice(0, 4)), Number(g.keys[0].slice(5, 7))];
        const pad = new Date(y, m - 1, 1).getDay();
        const n = new Date(y, m, 0).getDate();
        return (
          <section key={g.label} className="section">
            <h2 className="eyebrow shelf-month">{g.label}</h2>
            <div className="cc" role="img" aria-label={`${g.label}에 모은 색 ${g.keys.length}일`}>
              {Array.from({ length: pad }, (_, i) => (
                <span key={`p${i}`} />
              ))}
              {Array.from({ length: n }, (_, i) => {
                const r = days[`${g.keys[0].slice(0, 7)}-${String(i + 1).padStart(2, "0")}`];
                return <i key={i} data-on={!!r?.openedAt} style={r?.openedAt ? { background: r.sock.base.hex } : undefined} />;
              })}
            </div>
          </section>
        );
      })}
      {colors.length > 0 && (
        <section className="section">
          <div className="section-head">
            <h2 className="section-title">모은 색 {colors.length}가지</h2>
            <span className="meta" role="status">{copied ? `${copied} 복사했어요` : "누르면 코드 복사"}</span>
          </div>
          <ul className="cl">
            {colors.map((c) => (
              <li key={c.hex}>
                <button
                  onClick={() => {
                    haptic(6);
                    navigator.clipboard?.writeText(c.hex).then(() => setCopied(c.hex), () => setCopied(null));
                  }}
                >
                  <i style={{ background: c.hex }} />
                  <span>
                    <b>{c.name}</b>
                    <small>{c.hex}</small>
                  </span>
                  <span className="meta">
                    {ELEMENT_INFO[c.need].ko} · {c.n}일
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

/** 그날 필요한 기운에 따라 만나는 다섯 정령 */
function SpiritShelf({ met }: { met: Set<Element> }) {
  const c = useChart();
  const [sel, setSel] = useState<Element>(() => ELEMENTS.find((e) => met.has(e)) ?? "wood");
  if (!c) return null;
  const info = ELEMENT_INFO[sel];
  const on = met.has(sel);
  return (
    <section className="section">
      <div className="sp-pick" role="group" aria-label="정령 고르기">
        {ELEMENTS.map((e) => (
          <button key={e} className="face" data-el={e} aria-pressed={sel === e} data-met={met.has(e)} onClick={() => setSel(e)}>
            <i>
              <MascotArt element={e} size={48} />
            </i>
            <span>{ELEMENT_INFO[e].ko}</span>
            {!met.has(e) && <span className="sp-yet">아직</span>}
          </button>
        ))}
      </div>
      <div className="sp-stage" data-met={on}>
        <CharacterSlot key={sel} element={sel} className="sp-3d" />
        <p>
          <b>{on ? info.mascot : "아직 못 만난 정령"}</b>
          <span>{on ? `${josa(info.ko, "이", "가")} 필요한 날에 만나요` : `${josa(info.ko, "이", "가")} 필요한 날에 오늘 화면을 열면 만나요`}</span>
        </p>
      </div>
      <p className="meta">오행을 모습으로 옮긴 놀이예요. 정령이 행운을 가져다준다는 뜻은 아니에요.</p>
    </section>
  );
}

export default function Shelf() {
  const [view, setView] = useState<(typeof VIEWS)[number]["v"]>("sock");
  const days = useAppState((s) => s.days);
  const { go } = useEnv();
  const [sel, setSel] = useState<string | null>(null);
  const today = isoDate(new Date());
  const months = useMemo(() => {
    const keys = Object.keys(days)
      .filter((k) => days[k].openedAt > 0)
      .sort()
      .reverse();
    const g: { label: string; keys: string[] }[] = [];
    for (const k of keys) {
      const label = `${k.slice(0, 4)}년 ${+k.slice(5, 7)}월`;
      if (g.at(-1)?.label !== label) g.push({ label, keys: [] });
      g.at(-1)!.keys.push(k);
    }
    return g;
  }, [days]);
  const total = months.reduce((s, m) => s + m.keys.length, 0);
  const charms = new Set(months.flatMap((m) => m.keys.map((k) => days[k].charm))).size;
  const met = new Set(months.flatMap((m) => m.keys.map((k) => days[k].need)));
  const r = sel ? days[sel] : null;

  return (
    <div className="screen shelf">
      <style>{css}</style>
      <button className="back" onClick={() => go("me")}>
        <IconChevron dir="left" size={18} /> 나
      </button>
      <header className="shelf-head">
        <h1 className="shelf-title">수집함</h1>
        <p className="secondary" style={{ margin: 0 }}>
          매일 연 날의 양말과 부적이 한 칸씩 쌓여요
        </p>
        <dl className="shelf-count">
          <div>
            <dt className="meta">양말</dt>
            <dd>{total}켤레</dd>
          </div>
          <div>
            <dt className="meta">부적</dt>
            <dd>{charms}/7</dd>
          </div>
          <div>
            <dt className="meta">정령</dt>
            <dd>{met.size}/5</dd>
          </div>
        </dl>
      </header>
      <div className="utabs shelf-tabs" role="group" aria-label="수집함 보기">
        {VIEWS.map((x) => (
          <button key={x.v} aria-pressed={view === x.v} onClick={() => setView(x.v)}>
            {x.l}
            {view === x.v && <motion.i layoutId="shelf-tab" transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }} />}
          </button>
        ))}
      </div>
      {view === "color" && <ColorShelf days={days} months={months} />}
      {view === "spirit" && <SpiritShelf met={met} />}

      {total === 0 && view !== "spirit" && (
        <div className="shelf-empty">
          <p>아직 비어 있어요. 오늘의 상자를 열면 첫 칸이 채워져요</p>
          <button className="btn btn-quiet" onClick={() => go("today")}>
            오늘 화면으로
          </button>
        </div>
      )}

      {view === "sock" && months.map((m) => (
        <section key={m.label} className="section">
          <h2 className="eyebrow shelf-month">{m.label}</h2>
          <div className="cabinet">
            {m.keys.map((k, i) => {
              const d = days[k];
              return (
                <motion.button
                  key={k}
                  className="cubby"
                  style={{ background: ELEMENT_INFO[d.need].soft }}
                  onClick={() => setSel(k)}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: Math.min(i, 8) * 0.04, duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                  whileTap={{ scale: 0.96 }}
                  aria-label={`${+k.slice(5, 7)}월 ${+k.slice(8)}일 ${d.sock.base.name} 양말과 ${CHARM_KO[d.charm]}`}
                >
                  <SockThumbSlot spec={d.sock} seed={i * 0.7} className="cubby-3d" />
                  <span className="cubby-charm">
                    <CharmArt kind={d.charm} size={30} />
                  </span>
                  {d.sticker && (
                    <span className="cubby-sticker">
                      <StickerArt s={d.sticker} size={16} />
                    </span>
                  )}
                  <span className="cubby-tag">
                    {+k.slice(8)}
                    {k === today && <i className="new-dot" />}
                  </span>
                </motion.button>
              );
            })}
          </div>
        </section>
      ))}

      <Sheet open={!!r} onClose={() => setSel(null)} title={sel ? `${+sel.slice(5, 7)}월 ${+sel.slice(8)}일의 소품` : ""}>
        {r && (
          <div className="shelf-detail">
            <div className="shelf-detail-art">
              <SockArt spec={r.sock} size={120} />
              <CharmArt kind={r.charm} size={64} />
            </div>
            <dl className="tags-mini">
              <div>
                <dt>양말</dt>
                <dd>
                  {r.sock.base.name} {SOCK_PATTERN_KO[r.sock.pattern]} {SOCK_SHAPE_KO[r.sock.shape]}
                </dd>
              </div>
              <div>
                <dt>부적</dt>
                <dd>{CHARM_KO[r.charm]}</dd>
              </div>
              <div>
                <dt>그날의 기운</dt>
                <dd>
                  {r.pillarKo}일 · {ELEMENT_INFO[r.need].hanja} {ELEMENT_INFO[r.need].short}
                </dd>
              </div>
            </dl>
          </div>
        )}
      </Sheet>
    </div>
  );
}

const css = `
.shelf-head { margin-top: 0; }
.shelf-title { font-size: 34px; font-weight: 700; margin: 0 0 4px; letter-spacing: -0.055em; }
.shelf-count { display: flex; gap: 32px; margin: 18px 0 0; }
.shelf-count dd { margin: 0; font-size: 24px; font-weight: 600; letter-spacing: -0.04em; }
.shelf-tabs { margin: 16px calc(var(--gutter) * -1) 0; padding: 0 var(--gutter); }
.shelf-tabs + .section { margin-top: 24px; }
.shelf-count { margin-top: 14px; }
.cc { display: grid; grid-template-columns: repeat(7, 1fr); gap: 4px; }
.cc i { aspect-ratio: 1; border-radius: 10px; box-shadow: inset 0 0 0 1px var(--line); }
.cc i[data-on="true"] { box-shadow: inset 0 0 0 1px rgba(17,18,22,0.08); }
.cl { list-style: none; margin: 0; padding: 0; }
.cl li + li { border-top: 1px solid var(--line); }
.cl button { display: grid; grid-template-columns: 56px 1fr auto; gap: 14px; align-items: center; width: 100%; min-height: 60px; text-align: left; }
.cl i { height: 40px; border-radius: 12px; box-shadow: inset 0 0 0 1px rgba(17,18,22,0.08); }
.cl b { display: block; font-size: 16px; font-weight: 800; }
.cl small { font-size: 13px; font-weight: 600; color: var(--ink-3); }
.sp-stage { margin: 0 calc(var(--gutter) * -1) 24px; text-align: center; }
.sp-3d { height: clamp(200px, 29dvh, 280px); }
.sp-stage[data-met="false"] .sp-3d { filter: grayscale(1) brightness(0.35); opacity: 0.22; pointer-events: none; }
.sp-stage p { margin: 4px var(--gutter) 0; }
.sp-stage p b { display: block; font-size: 32px; font-weight: 700; letter-spacing: -0.055em; }
.sp-stage p span { font-size: 15px; color: var(--ink-2); }
.sp-pick { display: grid; grid-template-columns: repeat(5, 1fr); margin: 0 0 4px; }
.sp-pick .face { min-width: 0; align-content: start; }
.sp-pick .face > i { width: 54px; height: 54px; }
.sp-pick [data-met="false"] > i > * { filter: grayscale(1) brightness(0.35); opacity: 0.22; }
.sp-yet { margin-top: -6px; font-size: 12px; font-weight: 500; color: var(--ink-3); }
@media (min-width: 900px) { .sp-stage { margin-inline: 0; } }
.sp-why { margin: 0 0 12px; }
.sp-why > div { display: grid; grid-template-columns: 84px 1fr; gap: 12px; padding: 11px 0; border-top: 1px solid var(--line); }
.sp-why dt { font-size: 13px; font-weight: 700; color: var(--ink-3); padding-top: 2px; }
.sp-why dd { margin: 0; font-weight: 700; }
.sp-why small { display: block; font-size: 13px; font-weight: 600; color: var(--ink-3); }
.shelf-month { margin: 0 0 10px; }
.cabinet { display: grid; grid-template-columns: repeat(auto-fill, minmax(76px, 1fr)); gap: 8px; }
.cubby { position: relative; aspect-ratio: 1 / 1.12; border-radius: 18px; display: block; overflow: hidden; }
.cubby-3d { position: absolute; inset: 14% 0 18% 0; }
.cubby-charm { position: absolute; right: 6%; bottom: 8%; }
.cubby-sticker { position: absolute; left: 6px; bottom: 6px; transform: rotate(-10deg); }
.cubby-tag { position: absolute; left: 8px; top: 6px; font-size: 12px; font-weight: 800; color: var(--ink); display: flex; align-items: center; gap: 4px; }
.new-dot { width: 6px; height: 6px; border-radius: 50%; background: var(--el); display: inline-block; }
.shelf-empty { margin-top: 32px; padding: 32px 0; text-align: center; }
.shelf-detail-art { display: flex; align-items: flex-end; justify-content: center; gap: 8px; padding: 8px 0 16px; }
.tags-mini { margin: 0 0 16px; }
.tags-mini > div { display: grid; grid-template-columns: 84px 1fr; gap: 12px; min-height: 44px; align-items: center; border-top: 1px solid var(--line); }
.tags-mini dd { font-weight: 700; }
.tags-mini dt { font-size: 13px; color: var(--ink-3); }
.tags-mini dd { margin: 0; }
@media (min-width: 900px) { .shelf { max-width: 860px; } .cabinet { grid-template-columns: repeat(auto-fill, minmax(96px, 1fr)); } }
`;
