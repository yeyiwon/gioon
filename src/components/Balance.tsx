"use client";
import { useMemo, useState } from "react";
import { josa } from "@/lib/fortune/daily";
import { haptic } from "@/lib/hooks";
import { elementShare } from "@/lib/share";
import type { Analysis } from "@/lib/saju/analysis";
import type { Chart } from "@/lib/saju/calc";
import { ELEMENT_INFO, groupElement, type Element, type TenGodGroup } from "@/lib/saju/constants";
import { ElementWheel, neighbors, wheelCss } from "./ElementWheel";
import { natalItems, relationsOf, type RelationKind } from "@/lib/saju/detail";

const GROUP_PLAIN: Record<TenGodGroup, string> = {
  비겁: "나와 같은 기운. 나를 지지하는 친구이자 경쟁자예요",
  식상: "내가 낳는 기운. 표현하고 만들어 내는 힘이에요",
  재성: "내가 다스리는 기운. 재물과 결과를 다루는 힘이에요",
  관성: "나를 다스리는 기운. 책임과 질서, 명예예요",
  인성: "나를 낳는 기운. 배움과 보살핌, 쉼이에요",
};
const ko = (e: Element) => ELEMENT_INFO[e].ko;

/** 다섯 기운의 비율과 순환. 하나를 고르면 그 기운이 무엇과 이어지는지 짚는다 */
export function ElementBalance({ analysis: a }: { analysis: Analysis }) {
  const share = elementShare(a);
  const [e, setE] = useState<Element>(a.dayElement);
  const group = (["비겁", "식상", "재성", "관성", "인성"] as TenGodGroup[]).find((g) => groupElement(a.dayElement, g) === e)!;
  const n = neighbors(e);
  return (
    <section className="section balance">
      <h2 className="section-title">오행의 균형</h2>
      <ElementWheel shares={[share]} focus={e} onPick={(x) => { haptic(6); setE(x); }}>
        <b className="eb-pct">{Math.round(share[e] * 100)}%</b>
      </ElementWheel>
      <div className="eb-say" aria-live="polite">
        <h3>
          {ko(e)}
          <small>{group}</small>
        </h3>
        <p>
          {GROUP_PLAIN[group]}.{" "}
          {a.favorable[e] >= 2 ? "사주의 균형을 잡아 주는 반가운 기운이에요." : a.favorable[e] < 0 ? "이미 넉넉해서 더 채울 필요는 적어요." : "지금은 알맞은 정도예요."}
        </p>
        <p className="meta">
          {ko(n.from)}에서 태어나 {josa(ko(n.to), "을", "를")} 키우고, {ko(n.by)}에게 다듬어지며 {josa(ko(n.over), "을", "를")} 다듬어요. 원의 넓이가 비율이에요.
        </p>
      </div>
    </section>
  );
}

const KIND: Record<RelationKind, string> = {
  합: "서로 끌어당겨 묶이는 관계예요",
  충: "정면으로 부딪혀 움직임과 변화를 만드는 관계예요",
  형: "서로 다듬고 조정하느라 긴장이 생기는 관계예요",
  파: "맞춰 둔 것이 어긋나기 쉬운 관계예요",
  해: "가까운 사이에서 서운함이 쌓이기 쉬운 관계예요",
};
const COL: Record<string, number> = { 시: 0, 일: 1, 월: 2, 년: 3 };

/** 네 기둥 아래에 글자끼리의 합·충·형·파·해를 선으로 잇는다. 줄을 누르면 그 선만 남는다 */
export function PillarLinks({ chart }: { chart: Chart }) {
  const list = useMemo(() => relationsOf(natalItems(chart)), [chart]);
  const [sel, setSel] = useState<number | null>(null);
  if (!list.length) return <p className="pl-none">네 기둥 안에서 서로 묶이거나 부딪히는 글자가 없어요.</p>;
  const h = 16 + list.length * 15;
  return (
    <div className="pl">
      <svg viewBox={`0 0 400 ${h}`} preserveAspectRatio="none" style={{ height: h }} aria-hidden>
        {list.map((r, i) => {
          const xs = r.where.map((w) => COL[w] * 100 + 50).sort((x, y) => x - y);
          const y = 12 + i * 15;
          const on = sel === null || sel === i;
          return (
            <g key={i} style={{ opacity: on ? 1 : 0.14 }} data-kind={r.kind === "합" ? "ok" : "no"}>
              {xs.slice(1).map((x, k) => (
                <path key={x} d={`M${xs[k]} 0V${y}H${x}V0`} vectorEffect="non-scaling-stroke" strokeDasharray={r.kind === "합" ? undefined : "3 4"} />
              ))}
            </g>
          );
        })}
      </svg>
      <ul>
        {list.map((r, i) => (
          <li key={r.name + r.chars + r.where.join()}>
            <button aria-pressed={sel === i} onClick={() => setSel(sel === i ? null : i)}>
              <i data-kind={r.kind === "합" ? "ok" : "no"} aria-hidden />
              <b>{r.name}</b>
              <span className="han">{r.chars}</span>
              <span className="pl-w">{r.where.join(", ")}주</span>
            </button>
            {sel === i && <p>{KIND[r.kind]}.</p>}
          </li>
        ))}
      </ul>
    </div>
  );
}

export const balanceCss = wheelCss + `
.eb-pct { font-size: 34px; line-height: 1; font-weight: 700; letter-spacing: -0.06em; font-variant-numeric: tabular-nums; }
.eb-say { min-height: 148px; }
.eb-say h3 { margin: 0; font-size: 24px; font-weight: 700; letter-spacing: -0.045em; }
.eb-say h3 small { margin-left: 8px; font-size: 15px; font-weight: 500; letter-spacing: 0; color: var(--ink-3); }
.eb-say p { margin: 6px 0 0; font-size: 16px; line-height: 1.65; color: var(--ink-2); }
.eb-say .meta { font-size: 13px; line-height: 20px; color: var(--ink-3); }
.pl { margin-top: 4px; }
.pl svg { display: block; width: 100%; }
.pl path { fill: none; stroke-width: 1.5; }
.pl path { stroke: var(--ink); }
.pl g { transition: opacity 160ms var(--ease); }
.pl ul { list-style: none; margin: 10px 0 0; padding: 0; }
.pl li { border-top: 1px solid var(--line); }
.pl button { display: flex; align-items: center; gap: 10px; width: 100%; min-height: 48px; text-align: left; }
.pl button i { flex: none; width: 18px; height: 0; border-top: 1.5px solid var(--ink); }
.pl button i[data-kind="no"] { border-top: 1.5px dashed var(--ink); }
.pl button b { font-size: 16px; font-weight: 600; }
.pl button .han { color: var(--ink-3); }
.pl-w { margin-left: auto; font-size: 13px; color: var(--ink-3); }
.pl li p { margin: 0 0 12px 28px; font-size: 15px; color: var(--ink-2); }
.pl-none { margin: 14px 0 0; color: var(--ink-3); }
`;
