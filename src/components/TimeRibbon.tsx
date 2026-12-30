"use client";
import { useCallback, useEffect, useLayoutEffect, useRef, type CSSProperties } from "react";
import { haptic } from "@/lib/hooks";
import { ELEMENT_INFO, type Element } from "@/lib/saju/constants";

/** 시간 띠에 까는 오행의 옅은 색 */
export const wash = (e: Element) => `color-mix(in oklab, ${ELEMENT_INFO[e].color} 58%, #fff)`;

export interface Tick {
  key: string;
  top: string;
  main: string;
  /** 이 시간의 기운이 가진 색. 여럿이면 그 안에서도 흐른다 */
  colors: string[];
  /** 지금이면 그 이름(오늘, 이번 주, 이번 달, 올해) */
  now?: string;
}

/**
 * 가로로 이어지는 시간. 가운데 온 것이 선택한 때다.
 * 브라우저의 가로 스크롤을 그대로 쓰므로 세로 스크롤과 다투지 않는다
 */
export function TimeRibbon({ ticks, sel, onSel, label, width: W = 62 }: { ticks: Tick[]; sel: string; onSel: (key: string) => void; label: string; width?: number }) {
  const box = useRef<HTMLDivElement>(null);
  const live = useRef(-1);
  const timer = useRef(0);
  const first = ticks[0]?.key;
  const at = ticks.findIndex((t) => t.key === sel);

  const mark = useCallback((i: number, feel: boolean) => {
    if (i === live.current || !box.current) return;
    box.current.children[live.current]?.removeAttribute("data-c");
    box.current.children[i]?.setAttribute("data-c", "");
    live.current = i;
    if (feel) haptic(3);
  }, []);

  // 눈금 묶음이 바뀌면 움직임 없이 자리를 맞춘다
  useLayoutEffect(() => {
    live.current = -1;
    box.current?.querySelector("[data-c]")?.removeAttribute("data-c");
    if (box.current) box.current.scrollLeft = at * W;
    mark(at, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 묶음이 바뀔 때만
  }, [first]);
  useEffect(() => {
    const b = box.current;
    if (!b || Math.round(b.scrollLeft / W) === at) return;
    b.scrollTo({ left: at * W, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, [at, W]);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const onScroll = () => {
    const i = Math.max(0, Math.min(ticks.length - 1, Math.round(box.current!.scrollLeft / W)));
    mark(i, true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      if (ticks[i] && ticks[i].key !== sel) onSel(ticks[i].key);
    }, 110);
  };

  return (
    <div className="tr" style={{ "--w": `${W}px` } as CSSProperties}>
      <div ref={box} className="tr-box" role="group" aria-label={label} onScroll={onScroll}>
        {ticks.map((t, i) => {
          const prev = ticks[i - 1]?.colors.at(-1) ?? t.colors[0];
          const next = ticks[i + 1]?.colors[0] ?? t.colors.at(-1)!;
          const mid = (a: string, b: string) => `color-mix(in oklab, ${a}, ${b})`;
          return (
            <button key={t.key} aria-pressed={t.key === sel} data-now={t.now} tabIndex={t.key === sel ? 0 : -1} onClick={() => onSel(t.key)}>
              <span>{t.now ?? t.top}</span>
              <b>{t.main}</b>
              <i style={{ background: `linear-gradient(90deg, ${[mid(prev, t.colors[0]), ...t.colors, mid(t.colors.at(-1)!, next)].join(", ")})` }} />
            </button>
          );
        })}
      </div>
      <span className="tr-lens" aria-hidden />
    </div>
  );
}

export const ribbonCss = `
.tr { position: relative; margin: 6px calc(var(--gutter) * -1) 0; }
.tr-box { display: flex; overflow-x: auto; padding: 0 calc(50% - var(--w) / 2); scroll-snap-type: x mandatory; scrollbar-width: none; overscroll-behavior-x: contain; }
.tr-box::-webkit-scrollbar { display: none; }
.tr-box button { position: relative; flex: 0 0 var(--w); display: grid; justify-items: center; align-content: start; height: 116px; padding-top: 10px; scroll-snap-align: center; color: var(--ink-3); }
.tr-box span { font-size: 12px; line-height: 16px; font-weight: 500; white-space: nowrap; }
.tr-box b { margin-top: 3px; font-size: 21px; line-height: 26px; font-weight: 600; letter-spacing: -0.05em; font-variant-numeric: tabular-nums; white-space: nowrap; color: #6b7180; transition: transform 180ms var(--ease), color 180ms var(--ease); }
.tr-box [data-now] span { padding: 0 7px; border-radius: 8px; background: var(--ink); color: #fff; font-weight: 700; }
.tr-box [data-now] b { color: var(--ink); }
.tr-box [data-c] b { transform: scale(1.22); font-weight: 800; color: var(--cobalt); }
.tr-box i { position: absolute; left: 0; right: -0.5px; bottom: 14px; height: 26px; }
/* 선택한 때 위에 놓인 유리 렌즈: 아래 색을 또렷하게 보여 주고 가장자리만 밝다 */
.tr-lens { position: absolute; left: 50%; bottom: 6px; width: calc(var(--w) + 4px); height: 42px; margin-left: calc(var(--w) / -2 - 2px); border-radius: 21px; pointer-events: none; -webkit-backdrop-filter: saturate(1.12) contrast(1.04); backdrop-filter: saturate(1.12) contrast(1.04); box-shadow: inset 0 0 0 2px #fff, inset 0 4px 6px rgba(255,255,255,0.55), inset 0 -5px 8px rgba(20,28,70,0.14), 0 0 0 1px rgba(20,28,70,0.1), 0 8px 18px -6px rgba(20,28,70,0.35); }
@media (min-width: 900px) { .tr { margin-inline: 0; } }
`;
