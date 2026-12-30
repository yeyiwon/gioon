"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useToday } from "@/lib/hooks";
import { dayPillarOf, monthPillarOf, type Chart, type Pillar } from "@/lib/saju/calc";
import { HIDDEN_STEMS, TEN_GOD_PLAIN, branchElement, stemElement, tenGodOf } from "@/lib/saju/constants";
import { computeDaeun, luckYearOf, pillarLabel, relationsWith, twelveStage, yearLuck, type PillarRelation } from "@/lib/saju/detail";
import type { Profile } from "@/lib/store";
import { useEnv } from "./env";

/** 운의 글자가 원국의 어느 자리와 무슨 관계인지 한 줄로 */
const relationLine = (list: PillarRelation[], pos: string) =>
  list.length ? list.map((r) => `${r.where.filter((w) => w !== pos).join("·")} ${r.name}`).join(", ") : "원국과 묶이거나 부딪히는 글자 없음";

export function PillarGlyph({ p }: { p: Pillar }) {
  return (
    <span className="lk-glyph">
      <span className="tile-g" data-el={stemElement(p.stem)}>
        <span className="han">{p.stem}</span>
      </span>
      <span className="tile-g" data-el={branchElement(p.branch)}>
        <span className="han">{p.branch}</span>
      </span>
    </span>
  );
}

/** 대운(10년)과 지금의 세운·월운·일운 */
export function LuckSection({ chart, profile }: { chart: Chart; profile: Profile }) {
  const { go } = useEnv();
  const today = useToday();
  const [y, m, d] = today.split("-").map(Number);
  const dm = chart.day.stem;
  const gender = profile.gender;
  const daeun = useMemo(() => (gender === "none" ? null : computeDaeun(chart, gender)), [chart, gender]);
  const now = daeun ? daeun.periods.findLastIndex((p) => p.start <= Date.UTC(y, m - 1, d)) : -1;
  const [sel, setSel] = useState<number | null>(null);
  const cur = sel ?? Math.max(0, now);
  const period = daeun?.periods[cur];
  const strip = useRef<HTMLDivElement>(null);
  // 지금 대운이 뒤쪽이면 처음부터 보이게 가로로 옮겨 둔다
  useEffect(() => {
    const b = strip.current?.children[now] as HTMLElement | undefined;
    if (b && strip.current) strip.current.scrollLeft = b.offsetLeft - strip.current.offsetLeft - 140;
  }, [now]);
  const luckYear = luckYearOf(y, m, d);
  const flows = [
    { name: "올해", sub: `${luckYear}년 세운`, pos: "세운", p: yearLuck(luckYear) },
    { name: "이번 달", sub: "절기 기준 월운", pos: "월운", p: monthPillarOf(y, m, d) },
    { name: "오늘", sub: `${m}월 ${d}일 일운`, pos: "일운", p: dayPillarOf(y, m, d) },
  ];
  const ym = (t: number) => `${new Date(t).getUTCFullYear()}년 ${new Date(t).getUTCMonth() + 1}월`;
  const gods = (p: Pillar) => `${tenGodOf(dm, p.stem)} · ${tenGodOf(dm, HIDDEN_STEMS[p.branch][0][0])}`;

  return (
    <section className="section luck">
      <div className="section-head">
        <h2 className="section-title">대운과 지금의 흐름</h2>
        {daeun && (
          <span className="meta">
            {daeun.forward ? "순행" : "역행"} · 대운수 {daeun.number}
          </span>
        )}
      </div>
      {!daeun || !period ? (
        <div className="el-info">
          <p style={{ margin: 0, fontWeight: 700 }}>대운은 성별에 따라 흐르는 방향이 달라져요</p>
          <p className="secondary" style={{ margin: "6px 0 0", fontSize: 14 }}>전통 계산법이 여성과 남성을 반대 방향으로 세기 때문이에요. 설정에서 고르면 10년 흐름을 보여 드려요.</p>
          <button className="btn-text" onClick={() => go("settings")}>
            설정에서 고르기
          </button>
        </div>
      ) : (
        <>
          <div ref={strip} className="lk-strip" role="group" aria-label="대운 고르기">
            {daeun.periods.map((x, i) => (
              <button key={x.start} aria-pressed={i === cur} aria-label={`만 ${x.age}세 ${pillarLabel(x.pillar)} 대운${i === now ? ", 지금" : ""}`} onClick={() => setSel(i)}>
                <span className="lk-age num">{x.age}세</span>
                <PillarGlyph p={x.pillar} />
                <span className="lk-now">{i === now ? "지금" : tenGodOf(dm, x.pillar.stem)}</span>
              </button>
            ))}
          </div>
          <div className="el-info" aria-live="polite">
            <p style={{ margin: 0, fontWeight: 700 }}>
              {pillarLabel(period.pillar)} 대운 · {gods(period.pillar)} · 십이운성 {twelveStage(dm, period.pillar.branch)}
            </p>
            <p className="secondary" style={{ margin: "6px 0 0", fontSize: 14 }}>
              {ym(period.start)}부터 10년. {TEN_GOD_PLAIN[tenGodOf(dm, period.pillar.stem)]}
              {chart.hour ? "" : ". 출생 시간을 몰라 시작 시점은 앞뒤로 두 달쯤 다를 수 있어요"}
            </p>
            <p className="meta" style={{ margin: "6px 0 0" }}>{relationLine(relationsWith(chart, period.pillar, "대운"), "대운")}</p>
          </div>
          {now < 0 && <p className="meta" style={{ margin: "8px 0 0" }}>아직 첫 대운이 시작되기 전이에요.</p>}
        </>
      )}
      <ul className="lk-flows">
        {flows.map((f) => (
            <li key={f.pos}>
              <PillarGlyph p={f.p} />
              <div>
                <b>{f.name}</b> <span className="meta">{f.sub}</span>
                <p>
                  {pillarLabel(f.p)} · {gods(f.p)}
                </p>
                <p className="meta">{relationLine(relationsWith(chart, f.p, f.pos), f.pos)}</p>
              </div>
            </li>
        ))}
      </ul>
    </section>
  );
}

export const luckCss = `
.lk-strip { display: flex; gap: 6px; overflow-x: auto; margin: 0 calc(var(--gutter) * -1) 10px; padding: 2px var(--gutter); scroll-padding: var(--gutter); scrollbar-width: none; overscroll-behavior-x: contain; }
.lk-strip::-webkit-scrollbar { display: none; }
.lk-strip button { flex: 0 0 64px; display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 10px 0; border-radius: 16px; transition: background-color 160ms var(--ease), transform 120ms var(--ease); }
.lk-strip button:active { transform: scale(0.94); }
.lk-strip button[aria-pressed="true"] { background: var(--cobalt-soft); }
.lk-age { font-size: 14px; font-weight: 500; color: var(--ink-3); }
.lk-strip button[aria-pressed="true"] .lk-age { font-weight: 700; color: var(--cobalt); }
.lk-now { font-size: 12px; font-weight: 500; color: var(--ink-3); }
.lk-glyph { display: grid; gap: 2px; }
.lk-glyph .tile-g { display: grid; place-items: center; width: 40px; height: 34px; }
.lk-glyph .tile-g .han { font-size: 29px; line-height: 1; }
.lk-flows { list-style: none; margin: 12px 0 0; padding: 0; }
.lk-flows li { display: grid; grid-template-columns: auto 1fr; gap: 12px; align-items: center; padding: 12px 0; border-top: 1px solid var(--line); }
.lk-flows li:first-child { border-top: 0; }
.lk-flows .lk-glyph { grid-auto-flow: column; }
.lk-flows b { font-weight: 700; }
.lk-flows p { margin: 2px 0 0; font-weight: 500; }
.lk-flows p.meta { font-weight: 400; }
`;
