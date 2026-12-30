"use client";
import { ELEMENTS, ELEMENT_INFO, CONTROLS, GENERATES, controlledBy, generatedBy, type Element } from "@/lib/saju/constants";

const R = 104;
const C = 160;
const ang = (e: Element) => -Math.PI / 2 + (ELEMENTS.indexOf(e) * Math.PI * 2) / 5;
const at = (a: number, r = R) => [C + Math.cos(a) * r, C + Math.sin(a) * r] as const;
/** 원의 넓이가 비율에 비례한다 */
const size = (share: number) => Math.min(58, 88 * Math.sqrt(share));

/**
 * 오행의 순환. 둘레를 따라 낳고(상생), 가운데를 가로질러 다듬는다(상극).
 * 첫 사람의 비율은 채운 원, 둘째 사람의 비율은 테두리 원의 넓이다
 */
export function ElementWheel({ shares, focus, pair, onPick, children }: { shares: Record<Element, number>[]; focus?: Element; pair?: [Element, Element]; onPick?: (e: Element) => void; children?: React.ReactNode }) {
  const rad = (e: Element) => Math.max(24, ...shares.map((s) => size(s[e])));
  const links = ELEMENTS.flatMap((e) => [
    { from: e, to: GENERATES[e], kind: "gen" as const },
    { from: e, to: CONTROLS[e], kind: "ctl" as const },
  ]).map((l) => ({
    ...l,
    on: pair ? pair.includes(l.from) && pair.includes(l.to) : focus === l.from || focus === l.to,
  }));
  return (
    <div className="ew">
      <svg viewBox="0 0 320 320" aria-hidden>
        <defs>
          {["on", "off"].map((k) => (
            <marker key={k} id={`ew-${k}`} viewBox="0 0 8 8" refX="6" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto">
              <path d="M1 1l5 3-5 3" className={`ew-l ${k}`} />
            </marker>
          ))}
        </defs>
        {links
          .filter((l) => l.kind === "gen" || l.on)
          .map((l) => {
            const [ra, rb] = [rad(l.from) + 5, rad(l.to) + 7];
            const k = l.on ? "on" : "off";
            let d: string;
            if (l.kind === "gen") {
              const a = ang(l.from) + 2 * Math.asin(Math.min(0.55, ra / (2 * R)));
              const b = ang(l.from) + (Math.PI * 2) / 5 - 2 * Math.asin(Math.min(0.55, rb / (2 * R)));
              if (b - a < 0.05) return null;
              d = `M${at(a)}A${R} ${R} 0 0 1 ${at(b)}`;
            } else {
              const [[x1, y1], [x2, y2]] = [at(ang(l.from)), at(ang(l.to))];
              const len = Math.hypot(x2 - x1, y2 - y1);
              const [ux, uy] = [(x2 - x1) / len, (y2 - y1) / len];
              d = `M${x1 + ux * ra} ${y1 + uy * ra}L${x2 - ux * rb} ${y2 - uy * rb}`;
            }
            return <path key={l.kind + l.from} className={`ew-l ${k}`} d={d} strokeDasharray={l.kind === "ctl" ? "2 5" : undefined} markerEnd={`url(#ew-${k})`} />;
          })}
        {ELEMENTS.map((e) => {
          const [x, y] = at(ang(e));
          return (
            <g key={e} data-el={e} data-on={focus === e}>
              <circle className="ew-a" cx={x} cy={y} r={size(shares[0][e])} />
              {shares[1] && <circle className="ew-b" cx={x} cy={y} r={size(shares[1][e])} />}
            </g>
          );
        })}
      </svg>
      {ELEMENTS.map((e) => {
        const [x, y] = at(ang(e));
        const label = `${ELEMENT_INFO[e].ko} ${shares.map((s) => `${Math.round(s[e] * 100)}%`).join(", ")}`;
        const pos = { left: `${x / 3.2}%`, top: `${y / 3.2}%` };
        const glyph = <span className="han">{ELEMENT_INFO[e].hanja}</span>;
        return onPick ? (
          <button key={e} data-el={e} style={pos} aria-pressed={focus === e} aria-label={label} onClick={() => onPick(e)}>
            {glyph}
          </button>
        ) : (
          <span key={e} className="ew-n" data-el={e} style={pos} role="img" aria-label={label}>
            {glyph}
          </span>
        );
      })}
      {children && <div className="ew-mid">{children}</div>}
    </div>
  );
}

/** 상생과 상극을 말로 */
export const neighbors = (e: Element) => ({ from: generatedBy(e), to: GENERATES[e], by: controlledBy(e), over: CONTROLS[e] });

export const wheelCss = `
.ew { position: relative; width: min(100%, 360px); aspect-ratio: 1; margin: 4px auto 0; }
.ew svg { width: 100%; height: 100%; overflow: visible; }
.ew-l { fill: none; stroke-width: 1.5; stroke-linecap: round; }
.ew-l.off { stroke: #c3c8d4; }
.ew-l.on { stroke: var(--cobalt); stroke-width: 2; }
.ew-a { fill: var(--tile-s); transition: fill 200ms var(--ease); }
.ew g[data-on="true"] .ew-a { fill: var(--tile-c); }
.ew-b { fill: none; stroke: var(--tile-c); stroke-width: 1.5; }
.ew > button, .ew-n { position: absolute; display: grid; place-items: center; width: 64px; height: 64px; margin: -32px 0 0 -32px; border-radius: 50%; font-size: 32px; line-height: 1; color: var(--tile-c); transition: transform var(--t-press) var(--ease), color 200ms var(--ease); }
.ew > button:active { transform: scale(0.92); }
.ew > button[aria-pressed="true"] { color: #fff; }
.ew-mid { position: absolute; left: 50%; top: 50%; translate: -50% -50%; width: 30%; text-align: center; }
`;
