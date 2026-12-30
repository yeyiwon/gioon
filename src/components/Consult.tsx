"use client";
import { useMemo, useState } from "react";
import { STARTERS, anonymousBrief, consult, type Answer, type Person } from "@/lib/consult";
import { haptic, usePerson, useToday } from "@/lib/hooks";
import { analyze } from "@/lib/saju/analysis";
import { computeChart } from "@/lib/saju/calc";
import { setState, useAppState } from "@/lib/store";
import type { ZiweiResult } from "@/lib/ziwei/chart";

type Turn = { id: string; q: string; a: Answer; saved?: boolean };

/** 계산 결과만 근거로 답하는 상담. 질문도 답도 기기 밖으로 나가지 않는다 */
export function ConsultSection({ who, result }: { who: string | null; result: ZiweiResult | "error" | null }) {
  const c = usePerson(who);
  const me = usePerson(null);
  const today = useToday();
  const friends = useAppState((s) => s.friends);
  const saved = useAppState((s) => s.saved);
  const [q, setQ] = useState("");
  const [turns, setTurns] = useState<Turn[]>([]);
  const [copied, setCopied] = useState<string | null>(null);

  // 다른 사람의 사주를 보는 중이면 궁합 상대는 나
  const people = useMemo<Person[]>(() => {
    if (who) return me ? [{ id: who, name: "나", relation: friends?.find((f) => f.id === who)?.relation ?? "friend", chart: me.chart, analysis: me.analysis }] : [];
    return (friends ?? []).flatMap((f) => {
      const chart = computeChart(f.birth);
      return chart ? [{ id: f.id, name: f.name, relation: f.relation, chart, analysis: analyze(chart) }] : [];
    });
  }, [who, me, friends]);
  if (!c) return null;
  const ctx = { chart: c.chart, analysis: c.analysis, gender: c.profile.gender, z: result && result !== "error" && result.kind === "chart" ? result.z : null, people, today };

  const ask = (text: string) => {
    const t = text.trim();
    if (!t) return;
    haptic(6);
    setTurns((v) => [{ id: `${Date.now()}`, q: t, a: consult(t, ctx) }, ...v]);
    setQ("");
  };
  const keep = (t: Turn) => {
    haptic();
    const ids = [...new Set([who, t.a.person].filter((x): x is string => !!x))];
    setState((s) => ({ ...s, saved: [{ id: t.id, date: today, people: ids, question: t.q, title: t.a.title, lines: t.a.lines, basis: t.a.basis }, ...(s.saved ?? [])] }));
    setTurns((v) => v.map((x) => (x.id === t.id ? { ...x, saved: true } : x)));
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(anonymousBrief(ctx, q || turns[0]?.q || ""));
      setCopied("복사했어요. 쓰고 있는 AI에 붙여 넣으세요");
    } catch {
      setCopied("이 브라우저에서는 복사할 수 없어요");
    }
  };
  const mine = (saved ?? []).filter((s) => (who ? s.people.includes(who) : true));

  return (
    <section className="section ask">
      <div className="section-head">
        <h2 className="section-title">사주 상담</h2>
        <span className="meta">이 기기 안에서만 답해요</span>
      </div>
      <form
        className="ask-form"
        onSubmit={(e) => {
          e.preventDefault();
          ask(q);
        }}
      >
        <input className="input" value={q} maxLength={120} enterKeyHint="send" aria-label="질문" placeholder="예: 다음 달 재물운은?" onChange={(e) => setQ(e.target.value)} />
        <button className="btn btn-primary" disabled={!q.trim()}>
          묻기
        </button>
      </form>
      {!turns.length && (
        <div className="chips ask-start">
          {STARTERS.map((s) => (
            <button key={s} className="chip" onClick={() => ask(s)}>
              {s}
            </button>
          ))}
        </div>
      )}
      <div aria-live="polite">
        {turns.map((t, i) => (
          <article key={t.id} className="ask-a">
            <p className="ask-q">{t.q}</p>
            <h3>{t.a.title}</h3>
            {t.a.lines.map((l) => (
              <p key={l}>{l}</p>
            ))}
            {t.a.basis.length > 0 && <p className="meta">근거: {t.a.basis.join(" · ")}</p>}
            {t.a.basis.length > 0 && (
              <button className="btn-text" disabled={t.saved} onClick={() => keep(t)}>
                {t.saved ? "저장했어요" : "이 답 저장하기"}
              </button>
            )}
            {i === 0 && t.a.next.length > 0 && (
              <div className="chips">
                {t.a.next.map((n) => (
                  <button key={n} className="chip" onClick={() => ask(n)}>
                    {n}
                  </button>
                ))}
              </div>
            )}
          </article>
        ))}
      </div>

      {mine.length > 0 && (
        <div className="ask-saved">
          <h2 className="section-title">저장한 답</h2>
          {mine.map((s) => (
            <details key={s.id}>
              <summary>
                {s.question}
                <span className="meta">{s.date.replaceAll("-", ".")}</span>
              </summary>
              <b>{s.title}</b>
              {s.lines.map((l) => (
                <p key={l}>{l}</p>
              ))}
              <p className="meta">근거: {s.basis.join(" · ")}</p>
              <button className="btn-text" onClick={() => setState((v) => ({ ...v, saved: v.saved?.filter((x) => x.id !== s.id) }))}>
                지우기
              </button>
            </details>
          ))}
        </div>
      )}

      <div className="ask-out">
        <p className="dd-title">더 길게 이야기하고 싶다면</p>
        <p className="secondary">계산 결과만 담은 요약을 복사해 다른 AI에 붙여 넣을 수 있어요. 이름, 생년월일, 출생 시간, 출생지는 빠져요. 다만 네 기둥으로 태어난 때를 거꾸로 짐작할 수는 있어요.</p>
        <button className="btn" onClick={copy}>
          요약 복사하기
        </button>
        <p className="meta" role="status">{copied}</p>
      </div>
      <p className="meta">정해 둔 규칙으로 질문을 읽어 답해요. 규칙에 없는 질문은 모른다고 말하고, 점수·확률·확정적인 예언은 하지 않아요.</p>
    </section>
  );
}

export const consultCss = `
.ask-form { display: grid; grid-template-columns: 1fr auto; gap: 8px; }
.ask-form .input { width: 100%; min-width: 0; }
.ask-form .btn { padding: 0 20px; }
.ask-start { margin-top: 14px; }
.ask-a { margin-top: 20px; padding-top: 18px; border-top: 1px solid var(--line); }
.ask-a p { margin: 6px 0 0; word-break: keep-all; overflow-wrap: anywhere; }
.ask-a .ask-q { display: inline-block; margin: 0; padding: 9px 14px; border-radius: 16px 16px 16px 4px; background: var(--ink); color: #fff; font-weight: 700; font-size: 15px; }
.ask-a h3 { margin: 12px 0 0; font-size: 19px; font-weight: 800; letter-spacing: -0.03em; }
.ask-a .chips { margin-top: 6px; }
.ask-saved { margin-top: 32px; }
.ask-saved details { border-top: 1px solid var(--line); padding-bottom: 4px; }
.ask-saved details p { margin: 4px 0 0; word-break: keep-all; }
.ask-saved summary { display: flex; justify-content: space-between; align-items: center; gap: 10px; min-height: 48px; font-weight: 700; cursor: pointer; }
.ask-saved summary .meta { flex: none; }
.ask-out { margin: 32px 0 12px; padding: 16px; border-radius: var(--r-md); background: var(--surface); }
.ask-out .secondary { margin: 4px 0 12px; font-size: 14px; }
.ask-out .btn { width: 100%; background: var(--bg); }
@media (min-width: 900px) { .ask { max-width: 720px; } }
`;
